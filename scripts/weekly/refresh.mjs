#!/usr/bin/env node
/* Weekly refresh for the Maritime Robotics Atlas.

   node scripts/weekly/refresh.mjs snapshot          diff the live atlas against last week, print JSON, save the new snapshot
   node scripts/weekly/refresh.mjs apply <file.json> add and edit entries, print what changed (add --dry-run to check first)

   State lives outside the repo in ATLAS_STATE_DIR (default ~/maritime-atlas-watch): last.json, runs/<date>.json.
   The owner key comes from OWNER_KEY or ATLAS_STATE_DIR/.owner_key. It is never printed or committed.

   Changes file:
   {
     "add":  [{ "type": "org" | "link" | "offering" | "publication", ...same fields as the public add form }],
     "edit": [{ "type": "org" | "link" | "offering" | "publication", "id": "...", "set": { "status": "Enacted" }, "add_source": "https://...", "evidence_url": "https://...", "reason": "..." }]
   }
   After a real run, the new entries and status changes are saved as that week's "New this week" card on the atlas.
   Every add needs its source link; every edit needs evidence_url. Links may name organizations by id, name or short name,
   including organizations added earlier in the same file. */
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

const API = process.env.ATLAS_API || "https://maritime-robotics-atlas.vercel.app/api/atlas"
const DIR = process.env.ATLAS_STATE_DIR || path.join(os.homedir(), "maritime-atlas-watch")
const MAX = { add: 15, edit: 15 }
const TIME_SENSITIVE = ["Proposed", "Open", "Closed", "In progress", "Announced"]
const TABLES = { orgs: "name", links: "label", offerings: "title", publications: "title" }

const [cmd, file] = process.argv.slice(2).filter((a) => !a.startsWith("--"))
const dry = process.argv.includes("--dry-run")
fs.mkdirSync(path.join(DIR, "runs"), { recursive: true })

async function fetchAtlas() {
  const r = await fetch(API, { headers: { accept: "application/json" } })
  if (!r.ok) throw new Error(`atlas fetch failed: ${r.status}`)
  return r.json()
}
const norm = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
const keyOf = (t, row) => (t === "links" ? String(row.id) : row.id)

async function snapshot() {
  const data = await fetchAtlas()
  const cur = { taken_at: new Date().toISOString().slice(0, 16) }
  for (const t of Object.keys(TABLES)) cur[t] = Object.fromEntries(data[t].map((r) => [keyOf(t, r), r]))
  const p = path.join(DIR, "last.json")
  const prev = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : {}
  const diff = { previous_snapshot: prev.taken_at ?? null, current_snapshot: cur.taken_at, counts: {} }
  for (const [t, label] of Object.entries(TABLES)) {
    const a = prev[t] || {}, b = cur[t]
    diff.counts[t] = Object.keys(b).length
    const strip = (r) => { const { updated_at, created_at, ...x } = r || {}; return x }
    diff[t] = {
      added: Object.keys(b).filter((k) => !(k in a)).map((k) => b[k]),
      removed: Object.keys(a).filter((k) => !(k in b)).map((k) => ({ id: k, [label]: a[k][label] })),
      changed: Object.keys(b).filter((k) => k in a && JSON.stringify(strip(a[k])) !== JSON.stringify(strip(b[k])))
        .map((k) => ({ id: k, [label]: b[k][label], changes: Object.fromEntries(Object.keys(strip(b[k])).filter((f) => JSON.stringify(a[k][f]) !== JSON.stringify(b[k][f])).map((f) => [f, [a[k][f], b[k][f]]])) })),
    }
  }
  diff.watch_list = {
    publications: data.publications.filter((p) => TIME_SENSITIVE.includes(p.status)).map((p) => ({ id: p.id, title: p.title, status: p.status, date: p.date, url: p.url })),
    offerings: data.offerings.filter((o) => ["Announced", "In development", "Pilot", "Under construction"].includes(o.status)).map((o) => ({ id: o.id, org_id: o.org_id, title: o.title, status: o.status, source_url: o.source_url })),
  }
  diff.known = {
    org_names: data.orgs.map((o) => `${o.id}: ${o.name}`),
    publication_urls: data.publications.map((p) => p.url),
  }
  console.log(JSON.stringify(diff, null, 1))
  if (!dry) {
    if (fs.existsSync(p)) fs.copyFileSync(p, path.join(DIR, "prev.json"))
    fs.writeFileSync(p, JSON.stringify(cur))
  }
}

function ownerKey() {
  if (process.env.OWNER_KEY) return process.env.OWNER_KEY.trim()
  const f = path.join(DIR, ".owner_key")
  if (fs.existsSync(f)) return fs.readFileSync(f, "utf8").trim()
  throw new Error(`no owner key: set OWNER_KEY or write ${f}`)
}

async function call(method, body, key) {
  const r = await fetch(API, { method, headers: { "content-type": "application/json", "x-owner-key": key }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`)
  return j
}

async function apply() {
  if (!file) throw new Error("usage: apply <changes.json> [--dry-run]")
  const ch = JSON.parse(fs.readFileSync(file, "utf8"))
  const adds = ch.add || [], edits = ch.edit || []
  if (adds.length > MAX.add || edits.length > MAX.edit) throw new Error(`too many changes for one run (max ${MAX.add} adds, ${MAX.edit} edits)`)
  const key = ownerKey()
  const data = await fetchAtlas()
  const orgByName = new Map()
  for (const o of data.orgs) for (const n of [o.id, o.name, o.short]) if (n) orgByName.set(norm(n), o.id)
  const seen = {
    org: new Set(data.orgs.map((o) => norm(o.name))),
    publication: new Set(data.publications.flatMap((p) => [norm(p.title), p.url])),
    offering: new Set(data.offerings.map((o) => `${o.org_id}|${norm(o.title)}`)),
    link: new Set(data.links.map((l) => `${l.source}|${l.target}|${l.kind}|${norm(l.label)}`)),
  }
  const out = { at: new Date().toISOString(), dry_run: dry, added: [], edited: [], skipped: [], failed: [] }
  const resolve = (v) => orgByName.get(norm(v))
  const newOrgs = new Map()
  const order = { org: 0, publication: 1, offering: 2, link: 3 }
  for (const a of [...adds].sort((x, y) => order[x.type] - order[y.type])) {
    const label = a.name || a.title || a.label
    try {
      const src = a.type === "link" ? a.source_url : a.type === "org" ? a.source : a.source_url || a.url
      if (!src || !/^https?:\/\//.test(src)) throw new Error("needs a source link")
      const body = { ...a }
      if (a.type === "org") { if (seen.org.has(norm(a.name)) || resolve(a.name)) { out.skipped.push({ type: a.type, label, why: "already in the atlas" }); continue } }
      if (a.type === "publication") { body.type_of = a.type_of || a.kind; body.type = "publication"; if (seen.publication.has(norm(a.title)) || seen.publication.has(a.url)) { out.skipped.push({ type: a.type, label, why: "already in the atlas" }); continue } }
      if (a.type === "offering") { body.org_id = resolve(a.org_id || a.org); if (!body.org_id) throw new Error(`unknown organization ${a.org_id || a.org}`); if (seen.offering.has(`${body.org_id}|${norm(a.title)}`)) { out.skipped.push({ type: a.type, label, why: "already in the atlas" }); continue } }
      if (a.type === "link") {
        body.source = resolve(a.source); body.target = resolve(a.target)
        if (!body.source || !body.target) throw new Error(`unknown organization ${!body.source ? a.source : a.target}`)
        body.source_url = a.source_url
        if (seen.link.has(`${body.source}|${body.target}|${a.kind}|${norm(a.label)}`)) { out.skipped.push({ type: a.type, label, why: "already in the atlas" }); continue }
      }
      if (dry) { out.added.push({ type: a.type, label, dry_run: true }); if (a.type === "org") orgByName.set(norm(a.name), `(new) ${a.name}`); continue }
      const row = await call("POST", body, key)
      out.added.push({ type: a.type, id: row.id, label })
      if (a.type === "org") { for (const n of [row.name, row.short, row.id]) orgByName.set(norm(n), row.id); newOrgs.set(row.id, row.name) }
    } catch (e) {
      out.failed.push({ type: a.type, label, error: String(e.message || e) })
    }
  }
  for (const e of edits) {
    try {
      if (!e.evidence_url || !/^https?:\/\//.test(e.evidence_url)) throw new Error("needs evidence_url")
      const body = { type: e.type, id: e.id, set: e.set || {} }
      if (e.add_source) body.add_source = e.add_source
      if (dry) { out.edited.push({ type: e.type, id: e.id, set: e.set, dry_run: true }); continue }
      await call("PATCH", body, key)
      out.edited.push({ type: e.type, id: e.id, set: e.set, add_source: e.add_source, reason: e.reason, evidence_url: e.evidence_url })
    } catch (err) {
      out.failed.push({ type: e.type, id: e.id, error: String(err.message || err) })
    }
  }
  if (!dry) {
    // the "New this week" card on the atlas: what was published and which statuses moved
    const nameOf = (id) => data.orgs.find((o) => o.id === id)?.name || newOrgs.get(id) || id
    const PAGE = { org: "org", link: "connection", offering: "listing", publication: "doc" }
    const items = [
      ...out.added.map((a) => {
        const src = adds.find((x) => (x.name || x.title || x.label) === a.label && x.type === a.type) || {}
        const it = { kind: "new", type: PAGE[a.type], id: String(a.id), source_url: a.type === "org" ? src.source : src.source_url || src.url }
        if (a.type === "link") { it.title = `${nameOf(resolve(src.source))} and ${nameOf(resolve(src.target))}: ${a.label}`; it.org = resolve(src.source) }
        else if (a.type === "offering") { it.title = `${nameOf(resolve(src.org_id || src.org))}: ${a.label}`; it.org = resolve(src.org_id || src.org) }
        else it.title = a.label
        return it
      }),
      ...out.edited.filter((e) => e.set?.status).map((e) => {
        const t = { org: "orgs", link: "links", offering: "offerings", publication: "publications" }[e.type]
        const row = (data[t] || []).find((r) => String(r.id) === String(e.id)) || {}
        return { kind: "status", type: PAGE[e.type], id: String(e.id), title: row.title || row.name || row.label || e.id, org: row.org_id || undefined, from: row.status || null, to: e.set.status, source_url: e.evidence_url }
      }),
    ]
    if (items.length) {
      const d = new Date(out.at), monday = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 864e5)
      try { out.weekly_update = await call("POST", { type: "weekly_update", week: monday.toISOString().slice(0, 10), items }, key) }
      catch (err) { out.failed.push({ type: "weekly_update", error: String(err.message || err) }) }
    }
    fs.writeFileSync(path.join(DIR, "runs", `${out.at.slice(0, 10)}.json`), JSON.stringify(out, null, 1))
  }
  console.log(JSON.stringify(out, null, 1))
}

try {
  if (cmd === "snapshot") await snapshot()
  else if (cmd === "apply") await apply()
  else throw new Error("usage: refresh.mjs snapshot | apply <changes.json> [--dry-run]")
} catch (e) {
  console.error(String(e.message || e))
  process.exit(1)
}
