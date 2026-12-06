// Shared, read-only data layer for the public pages (api/pages.js), the open data API (api/v1.js)
// and the MCP connector (api/mcp.js). Uses the restricted atlas_app role through DATABASE_URL (SELECT and INSERT only).
import postgres from "postgres"

export const BASE = "https://www.greendeck.io/maritime-robotics-atlas"
export const REPO = "https://github.com/msh-run/maritime-robotics-atlas"
export const NAME = "Maritime Robotics Atlas"
export const ABOUT =
  "A sourced systems view of robotics in North American maritime production: who builds ships (crewed and uncrewed), which robotics and automation companies sell into shipyards, who supplies and trains, who funds it, and how Navy and Canadian government programs tie it together."
export const VISITOR_NOTE = "Added by a site visitor. Not reviewed; treat as unverified and check the source."

export const ROLES = {
  government: { label: "Government", plural: "Navy & government", blurb: "Buyers, program offices and funders" },
  shipyard: { label: "Shipyard", plural: "Shipyards", blurb: "Crewed new construction and public maintenance yards" },
  autonomy: { label: "Uncrewed builder", plural: "Uncrewed builders", blurb: "Autonomous vessel makers and new-entrant yards" },
  robotics: { label: "Robotics & automation", plural: "Robotics & automation", blurb: "Welding, inspection, manufacturing and software" },
  enabler: { label: "Supplier & enabler", plural: "Suppliers & enablers", blurb: "Suppliers, nonprofits, research and workforce" },
  capital: { label: "Capital", plural: "Capital", blurb: "Venture, growth and corporate investors" },
}
export const SEGMENTS = { crewed: "Crewed", uncrewed: "Uncrewed", both: "Crewed and uncrewed", sustainment: "Sustainment", cross: "Cross-cutting", submarine: "Submarine industrial base" }
export const KINDS = {
  contract: { label: "Contract", mech: "contracts" },
  bid: { label: "Bid or competition", mech: "contracts" },
  funding: { label: "Program funding", mech: "money" },
  investment: { label: "Investment", mech: "money" },
  deployment: { label: "Deployment", mech: "work" },
  supply: { label: "Supply", mech: "work" },
  partnership: { label: "Partnership", mech: "work" },
  workforce: { label: "Workforce", mech: "work" },
  oversight: { label: "Oversight", mech: "oversight" },
}
export const MECHS = { money: "Money", contracts: "Contracts", work: "Work", oversight: "Oversight" }
export const STANCES = { owner: "Owns the problem", affected: "Feels it", addressing: "Working on it", funding: "Pays for fixes" }
export const EVIDENCE = { reported: "Reported", announced: "Announced", assessment: "Assessment (analysis, not reported fact)" }
export const OFFER_KINDS = {
  product: "Products & platforms", software: "Software", service: "Services & contract vehicles", capacity: "Shipyard & factory capacity",
  program: "Programs & funding", policy: "Policy & rules", training: "Workforce & training", capital: "Capital",
}
export const PUB_TYPES = {
  executive: "Executive actions", law: "Laws & bills", directive: "Directives & policy", strategy: "Strategies & plans",
  standard: "Standards & specs", oversight: "Oversight & analysis", guide: "Funding & how-to",
}
export const OBJECTIVES = {
  demand: { label: "Size the demand", q: "What will governments buy, how many, and when?" },
  sell: { label: "Sell to government", q: "Which contract paths and buying rules apply to me?" },
  fund: { label: "Get funded", q: "Which grants, loans, SBIR topics or cost-shared R&D can pay for this?" },
  qualify: { label: "Qualify a process", q: "What must a weld, inspection, robot or vessel meet to be accepted?" },
  uncrewed: { label: "Field uncrewed systems", q: "What rules govern autonomous and uncrewed vessels?" },
  capacity: { label: "Build capacity", q: "Where are yards, infrastructure and suppliers being expanded or reformed?" },
  workforce: { label: "Grow the workforce", q: "What drives hiring, training and labor terms?" },
  canada: { label: "Work in Canada", q: "How do Canada's shipbuilding and industrial policies work?" },
}

let sql
const seq = async (fns) => {
  const out = []
  for (const f of fns) out.push(await f())
  return out
}
const db = () => (sql ??= postgres(process.env.DATABASE_URL, { ssl: "require", prepare: false, max: 1, idle_timeout: 20, connect_timeout: 10 }))

let cache = null
const TTL = 60_000
/** Whole atlas, cached per function instance for a minute. */
export async function load() {
  if (cache && Date.now() - cache.at < TTL) return cache.ix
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
  const plain = (rows) => rows.map((r) => ({ ...r }))
  const data = {
    orgs: plain(orgs), links: plain(links), problems: plain(problems), problem_orgs: plain(problem_orgs),
    perspectives: plain(perspectives), offerings: plain(offerings), publications: plain(publications),
  }
  const ix = index(data)
  cache = { at: Date.now(), ix }
  return ix
}

export function index(data) {
  const by = (rows) => Object.fromEntries(rows.map((r) => [r.id, r]))
  const ix = {
    data,
    org: by(data.orgs), problem: by(data.problems), perspective: by(data.perspectives),
    offering: by(data.offerings), publication: by(data.publications), link: by(data.links),
    linksOf: {}, problemsOf: {}, orgsOfProblem: {}, offeringsOf: {},
  }
  for (const l of data.links) {
    ;(ix.linksOf[l.source] ??= []).push(l)
    ;(ix.linksOf[l.target] ??= []).push(l)
  }
  for (const p of data.problem_orgs) {
    ;(ix.problemsOf[p.org_id] ??= []).push(p)
    ;(ix.orgsOfProblem[p.problem_id] ??= []).push(p)
  }
  for (const o of data.offerings) (ix.offeringsOf[o.org_id] ??= []).push(o)
  return ix
}

export const counts = (ix) => ({
  organizations: ix.data.orgs.length, connections: ix.data.links.length, problems: ix.data.problems.length,
  problem_roles: ix.data.problem_orgs.length, perspectives: ix.data.perspectives.length,
  listings: ix.data.offerings.length, documents: ix.data.publications.length,
})

// ---------- addresses ----------
export const TYPES = ["org", "problem", "perspective", "listing", "doc", "connection"]
export const pagePath = (type, id) => `${type}/${encodeURIComponent(id)}`
export const pageUrl = (type, id) => `${BASE}/${pagePath(type, id)}`
/** Deep link into the interactive app for the same entity. */
export const appHash = (type, id, ix) =>
  ({
    org: `#directory/org=${id}`,
    problem: `#problems/${id}`,
    perspective: `#map/persp=${id}`,
    listing: `#marketplace/org=${ix?.offering[id]?.org_id || ""}`,
    doc: `#library/q=${encodeURIComponent(ix?.publication[id]?.title || "")}`,
    connection: `#directory/org=${ix?.link[id]?.source || ""}`,
  })[type] || ""

export function get(ix, type, id) {
  const t = { org: "org", problem: "problem", perspective: "perspective", listing: "offering", doc: "publication", connection: "link" }[type]
  return t ? ix[t][id] || null : null
}
export const titleOf = (ix, type, e) =>
  type === "org" ? e.name
  : type === "problem" ? e.title
  : type === "perspective" ? `${e.label} perspective`
  : type === "listing" ? `${e.title} (${ix.org[e.org_id]?.name || e.org_id})`
  : type === "doc" ? e.title
  : type === "connection" ? `${ix.org[e.source]?.name || e.source} → ${ix.org[e.target]?.name || e.target}: ${e.label}`
  : e.id

// ---------- plain facts for each entity (used by the API and MCP) ----------
export const usd = (n) => {
  if (n == null) return null
  if (n >= 1e9) return `$${+(n / 1e9).toFixed(2)}B`
  if (n >= 1e6) return `$${+(n / 1e6).toFixed(1)}M`
  return `$${Math.round(n).toLocaleString("en-US")}`
}
export const linkFacts = (ix, l, from) => ({
  id: l.id,
  from: l.source, from_name: ix.org[l.source]?.name || l.source,
  to: l.target, to_name: ix.org[l.target]?.name || l.target,
  direction: from ? (l.source === from ? "outgoing" : "incoming") : undefined,
  kind: l.kind, kind_label: KINDS[l.kind]?.label, mechanism: KINDS[l.kind]?.mech,
  label: l.label, detail: l.detail || null, amount_usd: l.amount_usd, amount: usd(l.amount_usd),
  date: l.date_label || null, evidence: l.evidence, source_url: l.source_url || null,
  added_by_visitor: !!l.added_on_site, url: pageUrl("connection", l.id),
})
export function orgFacts(ix, id) {
  const o = ix.org[id]
  if (!o) return null
  return {
    id: o.id, name: o.name, short: o.short, role: o.role, role_label: ROLES[o.role]?.label,
    segment: o.segment, segment_label: SEGMENTS[o.segment] || null, city: o.city, country: o.country, lat: o.lat, lng: o.lng,
    summary: o.summary, website: o.website, sources: o.sources || [], added_by_visitor: !!o.added_on_site,
    url: pageUrl("org", o.id), app_url: `${BASE}/${appHash("org", o.id, ix)}`,
    connections: (ix.linksOf[o.id] || []).map((l) => linkFacts(ix, l, o.id)),
    problems: (ix.problemsOf[o.id] || []).map((p) => ({
      problem_id: p.problem_id, problem: ix.problem[p.problem_id]?.title, stance: p.stance, stance_label: STANCES[p.stance], note: p.note, source_url: p.source_url,
    })),
    listings: (ix.offeringsOf[o.id] || []).map((x) => offeringFacts(ix, x.id, false)),
  }
}
export function offeringFacts(ix, id, withOrg = true) {
  const x = ix.offering[id]
  if (!x) return null
  return {
    id: x.id, title: x.title, org_id: x.org_id, ...(withOrg ? { org_name: ix.org[x.org_id]?.name } : {}),
    kind: x.kind, kind_label: OFFER_KINDS[x.kind], status: x.status, summary: x.summary, for_whom: x.for_whom,
    source_url: x.source_url, page_url: x.page_url, added_by_visitor: !!x.added_on_site, url: pageUrl("listing", x.id),
  }
}
export function docFacts(ix, id) {
  const d = ix.publication[id]
  if (!d) return null
  return {
    id: d.id, title: d.title, issuer: d.issuer, type: d.type, type_label: PUB_TYPES[d.type], date: d.date, jurisdiction: d.jurisdiction,
    status: d.status, objectives: d.objectives || [], objective_labels: (d.objectives || []).map((k) => OBJECTIVES[k]?.label).filter(Boolean),
    problems: d.problems || [], tldr: d.tldr, why_it_matters: d.why, source_url: d.url, added_by_visitor: !!d.added_on_site, url: pageUrl("doc", d.id),
  }
}
export function problemFacts(ix, id) {
  const p = ix.problem[id]
  if (!p) return null
  const rows = ix.orgsOfProblem[id] || []
  return {
    id: p.id, title: p.title, short: p.short, summary: p.summary, metric: p.metric, metric_label: p.metric_label, source_url: p.source_url,
    url: pageUrl("problem", p.id),
    organizations: Object.fromEntries(
      Object.keys(STANCES).map((s) => [s, rows.filter((r) => r.stance === s).map((r) => ({ org_id: r.org_id, name: ix.org[r.org_id]?.name, note: r.note, source_url: r.source_url }))]),
    ),
    documents: ix.data.publications.filter((d) => (d.problems || []).includes(id)).map((d) => ({ id: d.id, title: d.title, issuer: d.issuer, url: pageUrl("doc", d.id) })),
  }
}
export function perspectiveFacts(ix, id) {
  const p = ix.perspective[id]
  if (!p) return null
  return {
    id: p.id, label: p.label, roles: p.roles, question: p.question, goals: p.goals, watch: p.watch, moves: p.moves,
    problems_in_priority_order: (p.problems || []).map((k) => ({ id: k, title: ix.problem[k]?.title })),
    connection_kinds: p.kinds, organizations: ix.data.orgs.filter((o) => (p.roles || []).includes(o.role)).map((o) => ({ id: o.id, name: o.name })),
    objectives: Object.entries(OBJECTIVES).filter(([k]) => PERSP_OBJ[k]?.includes(p.id)).map(([k, v]) => ({ id: k, ...v })),
    url: pageUrl("perspective", p.id),
  }
}
const PERSP_OBJ = {
  demand: ["buyer", "shipyard", "newbuilder", "investor"], sell: ["robotics", "newbuilder", "enabler"], fund: ["robotics", "enabler", "shipyard", "investor"],
  qualify: ["robotics", "enabler", "shipyard", "newbuilder"], uncrewed: ["newbuilder", "buyer", "investor", "robotics"],
  capacity: ["shipyard", "buyer", "investor", "enabler"], workforce: ["shipyard", "enabler", "robotics"], canada: ["buyer", "shipyard", "enabler", "robotics", "investor"],
}
export const facts = (ix, type, id) =>
  type === "org" ? orgFacts(ix, id)
  : type === "problem" ? problemFacts(ix, id)
  : type === "perspective" ? perspectiveFacts(ix, id)
  : type === "listing" ? offeringFacts(ix, id)
  : type === "doc" ? docFacts(ix, id)
  : type === "connection" ? (ix.link[id] ? linkFacts(ix, ix.link[id]) : null)
  : null

// ---------- plain-text (Markdown) rendering, for fetch, llms-full.txt and MCP ----------
const line = (k, v) => (v == null || v === "" || (Array.isArray(v) && !v.length) ? "" : `- ${k}: ${Array.isArray(v) ? v.join(", ") : v}\n`)
export function markdown(ix, type, id) {
  const f = facts(ix, type, id)
  if (!f) return null
  let t = ""
  if (type === "org") {
    t += `# ${f.name}\n\n${f.summary || ""}\n\n`
    t += line("Role", f.role_label) + line("Segment", f.segment_label) + line("Location", [f.city, f.country].filter(Boolean).join(", ")) + line("Website", f.website) + line("Sources", f.sources)
    if (f.added_by_visitor) t += `- Note: ${VISITOR_NOTE}\n`
    t += `- Atlas page: ${f.url}\n`
    if (f.connections.length) {
      t += `\n## Connections (${f.connections.length})\n`
      for (const c of f.connections)
        t += `- ${c.direction === "outgoing" ? `→ ${c.to_name}` : `← ${c.from_name}`} [${c.kind_label}; ${c.evidence}${c.date ? `; ${c.date}` : ""}${c.amount ? `; ${c.amount}` : ""}]: ${c.label}${c.detail ? `. ${c.detail}` : ""}${c.source_url ? ` (source: ${c.source_url})` : ""}${c.added_by_visitor ? " (visitor-added, unverified)" : ""}\n`
    }
    if (f.problems.length) {
      t += `\n## Problems\n`
      for (const p of f.problems) t += `- ${p.problem}: ${p.stance_label}${p.note ? `. ${p.note}` : ""}${p.source_url ? ` (source: ${p.source_url})` : ""}\n`
    }
    if (f.listings.length) {
      t += `\n## Marketplace listings\n`
      for (const x of f.listings) t += `- ${x.title} [${x.kind_label}; ${x.status}]: ${x.summary || ""}${x.for_whom ? ` For: ${x.for_whom}.` : ""} (source: ${x.source_url})\n`
    }
  } else if (type === "problem") {
    t += `# Problem: ${f.title}\n\n${f.short}\n\n${f.summary}\n\n` + line("Key metric", `${f.metric} (${f.metric_label})`) + line("Source", f.source_url) + `- Atlas page: ${f.url}\n`
    for (const [s, rows] of Object.entries(f.organizations)) {
      if (!rows.length) continue
      t += `\n## ${STANCES[s]}\n`
      for (const r of rows) t += `- ${r.name}${r.note ? `: ${r.note}` : ""}${r.source_url ? ` (source: ${r.source_url})` : ""}\n`
    }
    if (f.documents.length) t += `\n## Related documents\n` + f.documents.map((d) => `- ${d.title} (${d.issuer}) ${d.url}\n`).join("")
  } else if (type === "perspective") {
    t += `# Perspective: ${f.label}\n\nCore question: ${f.question}\n\n`
    t += `## Goals\n${f.goals.map((g) => `- ${g}\n`).join("")}\n## What to watch\n${f.watch.map((g) => `- ${g}\n`).join("")}\n## Moves\n${f.moves}\n\n`
    t += `## Problems, in priority order for this perspective\n${f.problems_in_priority_order.map((p, i) => `${i + 1}. ${p.title}\n`).join("")}\n`
    t += `## Organizations in this role (${f.organizations.length})\n${f.organizations.map((o) => o.name).join(", ")}\n`
    if (f.objectives.length) t += `\n## Library objectives\n${f.objectives.map((o) => `- ${o.label}: ${o.q}\n`).join("")}`
    t += `\n- Atlas page: ${f.url}\n`
  } else if (type === "listing") {
    t += `# ${f.title}\n\nOffered by ${f.org_name}. ${f.summary || ""}\n\n` + line("Type", f.kind_label) + line("Status", f.status) + line("For", f.for_whom) + line("Source", f.source_url) + line("Product page", f.page_url)
    if (f.added_by_visitor) t += `- Note: ${VISITOR_NOTE}\n`
    t += `- Atlas page: ${f.url}\n`
  } else if (type === "doc") {
    t += `# ${f.title}\n\n${f.tldr || ""}\n\nWhy it matters: ${f.why_it_matters || ""}\n\n`
    t += line("Issuer", f.issuer) + line("Type", f.type_label) + line("Date", f.date) + line("Jurisdiction", f.jurisdiction) + line("Status", f.status) + line("Objectives", f.objective_labels) + line("Problems", f.problems.map((k) => ix.problem[k]?.title).filter(Boolean)) + line("Read it", f.source_url)
    if (f.added_by_visitor) t += `- Note: ${VISITOR_NOTE}\n`
    t += `- Atlas page: ${f.url}\n`
  } else if (type === "connection") {
    t += `# ${f.from_name} → ${f.to_name}\n\n${f.label}${f.detail ? `. ${f.detail}` : ""}\n\n` + line("Kind", `${f.kind_label} (${MECHS[f.mechanism]})`) + line("Evidence", EVIDENCE[f.evidence]) + line("Date", f.date) + line("Amount", f.amount) + line("Source", f.source_url)
    if (f.added_by_visitor) t += `- Note: ${VISITOR_NOTE}\n`
    t += `- Atlas page: ${f.url}\n`
  }
  return t
}

// ---------- search ----------
const norm = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9$]+/g, " ").trim()
function docsFor(ix) {
  if (ix._docs) return ix._docs
  const d = []
  for (const o of ix.data.orgs) d.push({ type: "org", id: o.id, title: o.name, head: `${o.name} ${o.short}`, body: [o.summary, ROLES[o.role]?.label, o.city, o.country, SEGMENTS[o.segment]].join(" ") })
  for (const p of ix.data.problems) d.push({ type: "problem", id: p.id, title: p.title, head: p.title, body: [p.short, p.summary, p.metric_label].join(" ") })
  for (const p of ix.data.perspectives) d.push({ type: "perspective", id: p.id, title: `${p.label} perspective`, head: p.label, body: [p.question, ...(p.goals || []), ...(p.watch || []), p.moves].join(" ") })
  for (const x of ix.data.offerings) d.push({ type: "listing", id: x.id, title: titleOf(ix, "listing", x), head: x.title, body: [x.summary, x.for_whom, OFFER_KINDS[x.kind], x.status, ix.org[x.org_id]?.name].join(" ") })
  for (const x of ix.data.publications) d.push({ type: "doc", id: x.id, title: x.title, head: `${x.title} ${x.issuer}`, body: [x.tldr, x.why, PUB_TYPES[x.type], x.status, x.date, ...(x.objectives || []).map((k) => OBJECTIVES[k]?.label)].join(" ") })
  for (const l of ix.data.links) d.push({ type: "connection", id: l.id, title: titleOf(ix, "connection", l), head: `${ix.org[l.source]?.name} ${ix.org[l.target]?.name} ${l.label}`, body: [l.detail, KINDS[l.kind]?.label, l.date_label].join(" ") })
  for (const x of d) (x.h = ` ${norm(x.head)} `), (x.b = ` ${norm(x.body)} `)
  return (ix._docs = d)
}
const STOP = new Set("a an and the of for to in on at by with who what which is are how do does i my me we our it its that this from or as be".split(" "))
export function search(ix, query, { types, limit = 10 } = {}) {
  const terms = norm(query).split(" ").filter((w) => w && !STOP.has(w))
  if (!terms.length) return []
  const out = []
  for (const d of docsFor(ix)) {
    if (types?.length && !types.includes(d.type)) continue
    let score = 0, hit = 0
    for (const w of terms) {
      const wb = new RegExp(`\\s${w.replace(/[$]/g, "\\$")}`)
      const inH = d.h.includes(` ${w} `) ? 6 : wb.test(d.h) ? 4 : 0
      const inB = d.b.includes(` ${w} `) ? 2 : wb.test(d.b) ? 1 : 0
      if (inH || inB) hit++
      score += inH + inB
    }
    if (!hit) continue
    if (d.h.includes(` ${norm(query)} `)) score += 10
    score *= hit / terms.length
    out.push({ ...d, score })
  }
  out.sort((a, b) => b.score - a.score)
  return out.slice(0, Math.min(Math.max(1, limit), 50)).map((d) => ({
    id: `${d.type}:${d.id}`, type: d.type, title: d.title, url: pageUrl(d.type, d.id), snippet: d.body.replace(/\s+/g, " ").trim().slice(0, 220),
  }))
}
/** "org:saronic" or a page URL → [type, id] */
export function parseRef(ref) {
  const s = String(ref || "").trim()
  const m = s.match(/^(org|problem|perspective|listing|doc|connection):(.+)$/) || s.match(/\/(org|problem|perspective|listing|doc|connection)\/([^/?#]+)/)
  return m ? [m[1], decodeURIComponent(m[2])] : null
}

// ---------- paths between organizations ----------
export function findPath(ix, from, to, { maxHops = 5, kinds } = {}) {
  if (!ix.org[from] || !ix.org[to]) return null
  if (from === to) return { hops: 0, steps: [] }
  const prev = { [from]: null }
  const q = [from]
  while (q.length) {
    const cur = q.shift()
    const depth = depthOf(prev, cur)
    if (depth >= maxHops) continue
    for (const l of ix.linksOf[cur] || []) {
      if (kinds?.length && !kinds.includes(l.kind)) continue
      const nxt = l.source === cur ? l.target : l.source
      if (nxt in prev) continue
      prev[nxt] = { from: cur, link: l }
      if (nxt === to) {
        const steps = []
        for (let n = to; prev[n]; n = prev[n].from) steps.unshift({ ...linkFacts(ix, prev[n].link), step_from: prev[n].from, step_to: n })
        return { hops: steps.length, steps }
      }
      q.push(nxt)
    }
  }
  return { hops: null, steps: [] }
}
const depthOf = (prev, n) => {
  let d = 0
  for (let c = n; prev[c]; c = prev[c].from) d++
  return d
}

// ---------- CSV ----------
const cell = (v) => {
  if (v == null) return ""
  const s = Array.isArray(v) ? v.join("; ") : String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
export const csv = (rows) => {
  if (!rows.length) return ""
  const cols = Object.keys(rows[0])
  return [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n") + "\r\n"
}
