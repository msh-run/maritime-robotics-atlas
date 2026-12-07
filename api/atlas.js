// Atlas API. Runs on the server only. Reads and adds are public; deletes need OWNER_KEY.
// DATABASE_URL uses the restricted atlas_app role: read everything and add organizations, connections, listings and documents. It cannot delete.
// Deleting is owner-only: the request must carry the OWNER_KEY in an x-owner-key header, and runs on OWNER_DATABASE_URL (atlas_owner role).
import postgres from "postgres"

let sql
// Supavisor transaction mode stalls when queries are pipelined on one connection, so run them in order.
const seq = async (fns) => {
  const out = []
  for (const f of fns) out.push(await f())
  return out
}
const db = () => (sql ??= postgres(process.env.DATABASE_URL, { ssl: "require", prepare: false, max: 1, idle_timeout: 20, connect_timeout: 10 }))
let ownerSql
const ownerDb = () => (ownerSql ??= postgres(process.env.OWNER_DATABASE_URL, { ssl: "require", prepare: false, max: 1, idle_timeout: 20, connect_timeout: 10 }))

// constant-time comparison of the owner key
async function isOwner(req) {
  const want = process.env.OWNER_KEY
  const got = req.headers.get("x-owner-key") || ""
  if (!want || !got) return false
  const enc = new TextEncoder()
  const [a, b] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(want)), crypto.subtle.digest("SHA-256", enc.encode(got))])
  const x = new Uint8Array(a), y = new Uint8Array(b)
  let d = 0
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]
  return d === 0
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "access-control-allow-origin": "*" } })
const bad = (msg, status = 400) => json({ error: msg }, status)

const ROLES = ["government", "shipyard", "autonomy", "robotics", "enabler", "capital"]
const SEGMENTS = ["crewed", "uncrewed", "both", "sustainment", "cross", "submarine"]
const KINDS = ["contract", "funding", "investment", "partnership", "supply", "deployment", "workforce", "oversight", "bid"]
const EVIDENCE = ["reported", "announced", "assessment"]
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ID = /^[a-z0-9_]{2,40}$/
const RID = /^[a-z0-9_]{2,60}$/
const OFFER_KINDS = ["product", "software", "service", "capacity", "program", "policy", "training", "capital"]
const OFFER_STATUS = ["In service", "In production", "In development", "Pilot", "Announced", "Active", "In effect", "Under construction", "Open program"]
const PUB_TYPES = ["executive", "law", "directive", "strategy", "standard", "oversight", "guide"]
const PUB_OBJ = ["demand", "sell", "fund", "qualify", "uncrewed", "capacity", "workforce", "canada"]
const PUB_STATUS = ["In effect", "Enacted", "Proposed", "Published", "Announced", "Open", "Closed", "In progress"]
const PROBLEM_IDS = ["workforce", "sub_rate", "supplier", "quality", "weld", "visibility", "infra", "usv_scale", "adoption", "capital"]
const noPrice = (...v) => {
  if (v.some((x) => x && /\$/.test(x))) throw new Error("invalid: prices and dollar figures are not allowed")
}
const list = (v, allowed) => (Array.isArray(v) ? v : []).filter((x) => allowed.includes(x)).slice(0, 10)
const pubDate = (v) => {
  const s = str(v, 10, true)
  if (!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(s)) throw new Error("invalid date, use YYYY, YYYY-MM or YYYY-MM-DD")
  return s
}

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
  const [orgs, links, problems, problem_orgs, perspectives, offerings, publications] = await seq([
    () => s`select id, name, short, role, segment, city, country, lat, lng, summary, website, sources, added_on_site from orgs order by name`,
    () => s`select id, source, target, kind, label, detail, amount_usd::float8 as amount_usd, date_label, evidence, source_url, added_on_site from links order by created_at`,
    () => s`select id, title, short, summary, metric, metric_label, source_url, sort from problems order by sort`,
    () => s`select problem_id, org_id, stance, note, source_url from problem_orgs`,
    () => s`select id, label, roles, question, goals, watch, problems, kinds, moves from perspectives order by sort`,
    () => s`select id, org_id, title, kind, status, summary, for_whom, source_url, page_url, added_on_site from offerings order by sort, created_at`,
    () => s`select id, title, issuer, type, date, jurisdiction, status, objectives, problems, tldr, why, url, added_on_site from publications order by sort, created_at`,
  ])
  return { orgs, links, problems, problem_orgs, perspectives, offerings, publications }
}

export async function GET(req) {
  if (!process.env.DATABASE_URL) return bad("database not configured", 503)
  try {
    // ?weekly=1 returns the latest weekly refresh for the "New this week" card
    if (req && new URL(req.url).searchParams.get("weekly")) {
      const [row] = await db()`select week::text as week, published_at, items from weekly_updates order by week desc limit 1`
      return json(row || null)
    }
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
  if (body.type === "owner_check") return (await isOwner(req)) ? json({ owner: true }) : bad("That owner key is not right.", 403)
  if (body.type === "weekly_update") return weeklyUpdate(req, body)
  const s = db()
  // entries added with the owner key (the weekly refresh) are curated, not visitor submissions
  const site = !(await isOwner(req))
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
                ${str(body.country, 4) || "US"}, ${lat}, ${lng}, ${str(body.summary, 600)}, ${url(body.website)}, ${sources}, ${site})
        returning id, name, short, role, segment, city, country, lat, lng, summary, website, sources, added_on_site`
      return json(row, 201)
    }
    if (body.type === "link") {
      const source = str(body.source, 40, true)
      const target = str(body.target, 40, true)
      if (source === target) throw new Error("pick two different organizations")
      const [row] = await s`insert into links (source, target, kind, label, detail, amount_usd, date_label, evidence, source_url, added_on_site)
        values (${source}, ${target}, ${pick(body.kind, KINDS, true)}, ${str(body.label, 140, true)}, ${str(body.detail, 600)}, ${money(body.amount_usd)},
                ${str(body.date_label, 40)}, ${pick(body.evidence, EVIDENCE) || "reported"}, ${url(body.source_url)}, ${site})
        returning id, source, target, kind, label, detail, amount_usd::float8 as amount_usd, date_label, evidence, source_url, added_on_site`
      return json(row, 201)
    }
    // listings and documents added with the owner key are saved through atlas_owner, which may only add curated rows
    const add = site || !process.env.OWNER_DATABASE_URL ? s : ownerDb()
    if (body.type === "offering") {
      const s = add
      const org_id = str(body.org_id, 40, true)
      if (!ID.test(org_id)) throw new Error("invalid organization")
      const title = str(body.title, 160, true)
      const summary = str(body.summary, 600)
      const for_whom = str(body.for_whom, 200)
      noPrice(title, summary, for_whom)
      const source_url = url(body.source_url)
      if (!source_url) throw new Error("add a source link")
      const n = await s`select count(*)::int as n from offerings where org_id = ${org_id}`
      const id = `${org_id}_${n[0].n + 1}_${Math.random().toString(36).slice(2, 6)}`
      const [row] = await s`insert into offerings (id, org_id, title, kind, status, summary, for_whom, source_url, page_url, sort, added_on_site)
        values (${id}, ${org_id}, ${title}, ${pick(body.kind, OFFER_KINDS, true)}, ${pick(body.status, OFFER_STATUS, true)}, ${summary}, ${for_whom},
                ${source_url}, ${url(body.page_url)}, 10000, ${site})
        returning id, org_id, title, kind, status, summary, for_whom, source_url, page_url, added_on_site`
      return json(row, 201)
    }
    if (body.type === "publication") {
      const s = add
      const title = str(body.title, 300, true)
      const tldr = str(body.tldr, 800)
      const why = str(body.why, 400)
      noPrice(title, tldr, why)
      const link = url(body.url)
      if (!link) throw new Error("add a source link")
      const id = `v_${slug(title).slice(0, 40)}_${Math.random().toString(36).slice(2, 6)}`
      const [row] = await s`insert into publications (id, title, issuer, type, date, jurisdiction, status, objectives, problems, tldr, why, url, sort, added_on_site)
        values (${id}, ${title}, ${str(body.issuer, 160, true)}, ${pick(body.type_of, PUB_TYPES, true)}, ${pubDate(body.date)},
                ${pick(body.jurisdiction, ["US", "CA", "Intl"]) || "US"}, ${pick(body.status, PUB_STATUS) || "Published"},
                ${list(body.objectives, PUB_OBJ)}, ${list(body.problems, PROBLEM_IDS)}, ${tldr}, ${why}, ${link}, 10000, ${site})
        returning id, title, issuer, type, date, jurisdiction, status, objectives, problems, tldr, why, url, added_on_site`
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

// Owner-only: record what a weekly refresh published, for the "New this week" card.
// A second run in the same week adds to that week's list instead of replacing it.
const WEEKLY_TYPES = ["org", "connection", "listing", "doc"]
async function weeklyUpdate(req, body) {
  if (!(await isOwner(req))) return bad("Only the site owner can publish a weekly update.", 403)
  if (!process.env.OWNER_DATABASE_URL) return bad("owner database not configured", 503)
  let week, items
  try {
    week = str(body.week, 10, true)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(week)) throw new Error("invalid week, use YYYY-MM-DD")
    if (!Array.isArray(body.items) || body.items.length > 60) throw new Error("invalid items")
    items = body.items.map((x) => {
      const kind = pick(x.kind, ["new", "status"], true)
      const it = { kind, type: pick(x.type, WEEKLY_TYPES, true), id: str(x.id, 80, true), title: str(x.title, 200, true), source_url: url(x.source_url) }
      if (!it.source_url) throw new Error("add a source link")
      noPrice(it.title)
      const org = str(x.org, 40)
      if (org) it.org = org
      if (kind === "status") Object.assign(it, { from: str(x.from, 40), to: str(x.to, 40, true) })
      return it
    })
  } catch (e) {
    return bad(String(e?.message || e))
  }
  try {
    const s = ownerDb()
    const [row] = await s`insert into weekly_updates (week, items) values (${week}, ${s.json(items)})
      on conflict (week) do update set items = weekly_updates.items || excluded.items, published_at = now()
      returning week::text as week, published_at, jsonb_array_length(items) as count`
    return json(row, 201)
  } catch (e) {
    console.error(e)
    return bad("could not save", 502)
  }
}

// Owner-only edits for the weekly refresh: move a status, fix a date, summary or source. Ids, names and roles never change.
const EDITABLE = {
  org: { table: "orgs", fields: { summary: (v) => str(v, 600), website: (v) => url(v), city: (v) => str(v, 120) } },
  link: { table: "links", fields: { detail: (v) => str(v, 600), date_label: (v) => str(v, 40), evidence: (v) => pick(v, EVIDENCE, true), source_url: (v) => url(v) } },
  offering: { table: "offerings", fields: { status: (v) => pick(v, OFFER_STATUS, true), summary: (v) => (noPrice(v), str(v, 600)), source_url: (v) => url(v), page_url: (v) => url(v) } },
  publication: { table: "publications", fields: { status: (v) => pick(v, PUB_STATUS, true), date: (v) => pubDate(v), tldr: (v) => (noPrice(v), str(v, 800)), why: (v) => (noPrice(v), str(v, 400)), url: (v) => url(v) } },
}

export async function PATCH(req) {
  if (!(await isOwner(req))) return bad("Only the site owner can edit.", 403)
  if (!process.env.OWNER_DATABASE_URL) return bad("owner database not configured", 503)
  let body
  try {
    body = await req.json()
  } catch {
    return bad("expected JSON")
  }
  const spec = EDITABLE[body.type]
  if (!spec) return bad("unknown type")
  const id = String(body.id ?? "")
  if (!id || id.length > 80) return bad("missing id")
  const set = {}
  try {
    for (const [k, v] of Object.entries(body.set || {})) {
      if (!spec.fields[k]) throw new Error(`invalid field ${k}`)
      set[k] = spec.fields[k](v)
    }
    if (body.type === "org" && body.add_source) {
      const u = url(body.add_source)
      if (!u) throw new Error("invalid source")
      set.add_source = u
    }
  } catch (e) {
    return bad(String(e?.message || e))
  }
  if (!Object.keys(set).length) return bad("nothing to change")
  const s = ownerDb()
  try {
    const { add_source, ...cols } = set
    const key = id
    let row
    if (Object.keys(cols).length) [row] = await s`update ${s(spec.table)} set ${s({ ...cols, updated_at: new Date() })} where id = ${key} returning *`
    if (add_source) [row] = await s`update orgs set sources = array_append(sources, ${add_source}), updated_at = now() where id = ${key} and not (${add_source} = any(sources)) returning *`
    if (!row) [row] = await s`select * from ${s(spec.table)} where id = ${key}`
    return row ? json(row) : bad("not found", 404)
  } catch (e) {
    console.error(e)
    return bad("could not update", 502)
  }
}

export async function DELETE(req) {
  if (!(await isOwner(req))) return bad("Only the site owner can delete.", 403)
  if (!process.env.OWNER_DATABASE_URL) return bad("owner database not configured", 503)
  const q = new URL(req.url).searchParams
  const s = ownerDb()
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
    const t = q.get("type")
    if (t === "offering" || t === "publication") {
      const id = q.get("id") || ""
      if (!RID.test(id)) return bad("invalid id")
      const r =
        t === "offering"
          ? await s`delete from offerings where id = ${id} returning id`
          : await s`delete from publications where id = ${id} returning id`
      return r.length ? json({ ok: true }) : bad("not found", 404)
    }
    return bad("unknown type")
  } catch (e) {
    console.error(e)
    return bad("could not delete", 502)
  }
}
