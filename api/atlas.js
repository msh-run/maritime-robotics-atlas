// Atlas API. Runs on the server only; the passcode middleware gates every /api request.
// DATABASE_URL uses the restricted atlas_app role: read everything; add or delete organizations and connections.
import postgres from "postgres"

let sql
// Supavisor transaction mode stalls when queries are pipelined on one connection, so run them in order.
const seq = async (fns) => {
  const out = []
  for (const f of fns) out.push(await f())
  return out
}
const db = () => (sql ??= postgres(process.env.DATABASE_URL, { ssl: "require", prepare: false, max: 1, idle_timeout: 20, connect_timeout: 10 }))

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" } })
const bad = (msg, status = 400) => json({ error: msg }, status)

const ROLES = ["government", "shipyard", "autonomy", "robotics", "enabler", "capital"]
const SEGMENTS = ["crewed", "uncrewed", "both", "sustainment", "cross"]
const KINDS = ["contract", "funding", "investment", "partnership", "supply", "deployment", "workforce", "oversight", "bid"]
const EVIDENCE = ["reported", "announced", "assessment"]
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ID = /^[a-z0-9_]{2,40}$/

function str(v, max, required = false) {
  if (v == null || v === "") {
    if (required) throw new Error("missing")
    return null
  }
  const s = String(v).trim()
  if (required && !s) throw new Error("missing")
  if (s.length > max) throw new Error("too long")
  return s || null
}
const pick = (v, list, required = false) => {
  if (v == null || v === "") {
    if (required) throw new Error("missing")
    return null
  }
  if (!list.includes(v)) throw new Error("invalid choice")
  return v
}
const url = (v) => {
  const s = str(v, 600)
  if (s && !/^https?:\/\//i.test(s)) throw new Error("source must be a web address")
  return s
}
const coord = (v, lim) => {
  if (v == null || v === "") return null
  const n = Number(v)
  if (!Number.isFinite(n) || Math.abs(n) > lim) throw new Error("coordinates out of range")
  return n
}
const money = (v) => {
  if (v == null || v === "") return null
  const n = Number(v)
  if (!Number.isFinite(n) || n < 0) throw new Error("amount must be a number")
  return n
}
const slug = (name) =>
  name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 32) || "org"

async function all() {
  const s = db()
  const [orgs, links, problems, problem_orgs, perspectives, offerings] = await seq([
    () => s`select id, name, short, role, segment, city, country, lat, lng, summary, website, sources, added_on_site from orgs order by name`,
    () => s`select id, source, target, kind, label, detail, amount_usd::float8 as amount_usd, date_label, evidence, source_url, added_on_site from links order by created_at`,
    () => s`select id, title, short, summary, metric, metric_label, source_url, sort from problems order by sort`,
    () => s`select problem_id, org_id, stance, note, source_url from problem_orgs`,
    () => s`select id, label, roles, question, goals, watch, problems, kinds, moves from perspectives order by sort`,
    () => s`select id, org_id, title, kind, status, summary, for_whom, source_url, page_url from offerings order by sort`,
  ])
  return { orgs, links, problems, problem_orgs, perspectives, offerings }
}

export async function GET() {
  if (!process.env.DATABASE_URL) return bad("database not configured", 503)
  try {
    return json(await all())
  } catch (e) {
    console.error(e)
    return bad("could not load the atlas", 502)
  }
}

export async function POST(req) {
  if (!process.env.DATABASE_URL) return bad("database not configured", 503)
  let body
  try {
    body = await req.json()
  } catch {
    return bad("expected JSON")
  }
  const s = db()
  try {
    if (body.type === "org") {
      const name = str(body.name, 140, true)
      const sources = [url(body.source)].filter(Boolean)
      if (!sources.length) throw new Error("add a source link")
      let id = slug(name)
      const taken = await s`select id from orgs where id like ${id + "%"}`
      if (taken.some((r) => r.id === id)) id = `${id.slice(0, 30)}_${taken.length + 1}`
      if (!ID.test(id)) throw new Error("invalid name")
      const lat = coord(body.lat, 90)
      const lng = coord(body.lng, 180)
      const [row] = await s`insert into orgs (id, name, short, role, segment, city, country, lat, lng, summary, website, sources, added_on_site)
        values (${id}, ${name}, ${str(body.short, 40) || name}, ${pick(body.role, ROLES, true)}, ${pick(body.segment, SEGMENTS)}, ${str(body.city, 120)},
                ${str(body.country, 4) || "US"}, ${lat}, ${lng}, ${str(body.summary, 600)}, ${url(body.website)}, ${sources}, true)
        returning id, name, short, role, segment, city, country, lat, lng, summary, website, sources, added_on_site`
      return json(row, 201)
    }
    if (body.type === "link") {
      const source = str(body.source, 40, true)
      const target = str(body.target, 40, true)
      if (source === target) throw new Error("pick two different organizations")
      const [row] = await s`insert into links (source, target, kind, label, detail, amount_usd, date_label, evidence, source_url, added_on_site)
        values (${source}, ${target}, ${pick(body.kind, KINDS, true)}, ${str(body.label, 140, true)}, ${str(body.detail, 600)}, ${money(body.amount_usd)},
                ${str(body.date_label, 40)}, ${pick(body.evidence, EVIDENCE) || "reported"}, ${url(body.source_url)}, true)
        returning id, source, target, kind, label, detail, amount_usd::float8 as amount_usd, date_label, evidence, source_url, added_on_site`
      return json(row, 201)
    }
    return bad("unknown type")
  } catch (e) {
    const m = String(e?.message || e)
    if (/foreign key/.test(m)) return bad("unknown organization")
    if (/missing|invalid|too long|source|coordinates|amount|pick two|add a/.test(m)) return bad(m)
    console.error(e)
    return bad("could not save", 502)
  }
}

export async function DELETE(req) {
  if (!process.env.DATABASE_URL) return bad("database not configured", 503)
  const q = new URL(req.url).searchParams
  const s = db()
  try {
    if (q.get("type") === "org") {
      const id = q.get("id") || ""
      if (!ID.test(id)) return bad("invalid id")
      const r = await s`delete from orgs where id = ${id} returning id`
      return r.length ? json({ ok: true }) : bad("not found", 404)
    }
    if (q.get("type") === "link") {
      const id = q.get("id") || ""
      if (!UUID.test(id)) return bad("invalid id")
      const r = await s`delete from links where id = ${id} returning id`
      return r.length ? json({ ok: true }) : bad("not found", 404)
    }
    return bad("unknown type")
  } catch (e) {
    console.error(e)
    return bad("could not delete", 502)
  }
}
