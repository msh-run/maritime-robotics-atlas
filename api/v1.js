// Open, read-only JSON API. No key. CORS enabled. vercel.json rewrites /api/v1/<collection>[/<id>], /api/openapi.json and /data/*.csv here.
import { ABOUT, BASE, KINDS, NAME, OBJECTIVES, OFFER_KINDS, PUB_TYPES, ROLES, SEGMENTS, STANCES, counts, csv, docFacts, findPath, linkFacts, load, offeringFacts, orgFacts, perspectiveFacts, problemFacts, search, TYPES } from "../lib/core.js"

const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, OPTIONS", "access-control-allow-headers": "content-type" }
const json = (data, status = 200) =>
  new Response(JSON.stringify(data, null, 1), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": status === 200 ? "public, max-age=0, s-maxage=300, stale-while-revalidate=86400" : "no-store", ...CORS } })
const bad = (error, status = 400) => json({ error }, status)
const lim = (q, d = 100) => Math.min(Math.max(Number(q.get("limit")) || d, 1), 500)
const many = (q, k) => (q.get(k) || "").split(",").map((s) => s.trim()).filter(Boolean)

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS })
}

export async function GET(req) {
  const q = new URL(req.url).searchParams
  const r = q.get("r") || ""
  const id = q.get("id") || ""
  if (r === "openapi") return json(openapi())
  if (!process.env.DATABASE_URL) return bad("database not configured", 503)
  let ix
  try {
    ix = await load()
  } catch (e) {
    console.error(e)
    return bad("could not load the atlas", 502)
  }
  const d = ix.data
  const text = (s) => (s || "").toLowerCase()
  const has = (row, needle) => !needle || JSON.stringify(row).toLowerCase().includes(needle.toLowerCase())

  if (r === "" || r === "index")
    return json({ name: NAME, about: ABOUT, counts: counts(ix), docs: `${BASE}/developers`, openapi: `${BASE}/api/openapi.json`, mcp: `${BASE}/mcp`, license: "CC BY 4.0" })
  if (r === "csv") {
    const t = q.get("t")
    const rows = { orgs: d.orgs, links: d.links, problems: d.problems, problem_orgs: d.problem_orgs, perspectives: d.perspectives, offerings: d.offerings, publications: d.publications }[t]
    if (!rows) return bad("unknown file. Use orgs, links, problems, problem_orgs, perspectives, offerings or publications", 404)
    return new Response(csv(rows), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `inline; filename="${t}.csv"`, "cache-control": "public, max-age=0, s-maxage=300", ...CORS } })
  }
  if (r === "all") return json(d)
  if (r === "search") {
    const query = q.get("q") || ""
    if (!query.trim()) return bad("add ?q=")
    const types = many(q, "type").filter((t) => TYPES.includes(t))
    return json({ query, results: search(ix, query, { types, limit: lim(q, 10) }) })
  }
  if (r === "path") {
    const from = q.get("from"), to = q.get("to")
    if (!ix.org[from] || !ix.org[to]) return bad("from and to must be organization ids, e.g. ?from=saronic&to=navy", 404)
    const p = findPath(ix, from, to, { maxHops: Math.min(Number(q.get("max_hops")) || 5, 8), kinds: many(q, "kind") })
    return json({ from, to, ...p })
  }
  if (r === "orgs") {
    if (id) return (o => o ? json(o) : bad("not found", 404))(orgFacts(ix, id))
    const role = many(q, "role"), seg = many(q, "segment"), country = q.get("country"), problem = q.get("problem"), stance = q.get("stance")
    let rows = d.orgs
    if (role.length) rows = rows.filter((o) => role.includes(o.role))
    if (seg.length) rows = rows.filter((o) => seg.includes(o.segment))
    if (country) rows = rows.filter((o) => text(o.country) === country.toLowerCase())
    if (problem) {
      const ids = new Set((ix.orgsOfProblem[problem] || []).filter((p) => !stance || p.stance === stance).map((p) => p.org_id))
      rows = rows.filter((o) => ids.has(o.id))
    }
    rows = rows.filter((o) => has(o, q.get("q")))
    return json({ count: rows.length, results: rows.slice(0, lim(q, 500)).map((o) => ({ ...o, added_by_visitor: !!o.added_on_site, url: `${BASE}/org/${o.id}`, connection_count: (ix.linksOf[o.id] || []).length })) })
  }
  if (r === "links") {
    if (id) return ix.link[id] ? json(linkFacts(ix, ix.link[id])) : bad("not found", 404)
    const org = q.get("org"), kind = many(q, "kind"), ev = many(q, "evidence")
    let rows = d.links
    if (org) rows = rows.filter((l) => l.source === org || l.target === org)
    if (kind.length) rows = rows.filter((l) => kind.includes(l.kind))
    if (ev.length) rows = rows.filter((l) => ev.includes(l.evidence))
    rows = rows.filter((l) => has(l, q.get("q")))
    return json({ count: rows.length, results: rows.slice(0, lim(q, 500)).map((l) => linkFacts(ix, l, org || undefined)) })
  }
  if (r === "problems") {
    if (id) return (p => p ? json(p) : bad("not found", 404))(problemFacts(ix, id))
    return json({ count: d.problems.length, results: d.problems.map((p) => problemFacts(ix, p.id)) })
  }
  if (r === "perspectives") {
    if (id) return (p => p ? json(p) : bad("not found", 404))(perspectiveFacts(ix, id))
    return json({ count: d.perspectives.length, results: d.perspectives.map((p) => perspectiveFacts(ix, p.id)) })
  }
  if (r === "offerings") {
    if (id) return (x => x ? json(x) : bad("not found", 404))(offeringFacts(ix, id))
    const org = q.get("org"), kind = many(q, "kind"), status = q.get("status"), role = many(q, "role")
    let rows = d.offerings
    if (org) rows = rows.filter((x) => x.org_id === org)
    if (kind.length) rows = rows.filter((x) => kind.includes(x.kind))
    if (status) rows = rows.filter((x) => text(x.status) === status.toLowerCase())
    if (role.length) rows = rows.filter((x) => role.includes(ix.org[x.org_id]?.role))
    rows = rows.filter((x) => has(x, q.get("q")))
    return json({ count: rows.length, results: rows.slice(0, lim(q, 500)).map((x) => offeringFacts(ix, x.id)) })
  }
  if (r === "publications") {
    if (id) return (x => x ? json(x) : bad("not found", 404))(docFacts(ix, id))
    const obj = many(q, "objective"), prob = many(q, "problem"), type = many(q, "type"), jur = q.get("jurisdiction"), year = q.get("year")
    let rows = d.publications
    if (obj.length) rows = rows.filter((x) => (x.objectives || []).some((k) => obj.includes(k)))
    if (prob.length) rows = rows.filter((x) => (x.problems || []).some((k) => prob.includes(k)))
    if (type.length) rows = rows.filter((x) => type.includes(x.type))
    if (jur) rows = rows.filter((x) => text(x.jurisdiction) === jur.toLowerCase())
    if (year) rows = rows.filter((x) => String(x.date || "").startsWith(year))
    rows = rows.filter((x) => has(x, q.get("q")))
    return json({ count: rows.length, results: rows.slice(0, lim(q, 500)).map((x) => docFacts(ix, x.id)) })
  }
  if (r === "vocab") return json({ roles: ROLES, segments: SEGMENTS, connection_kinds: KINDS, stances: STANCES, listing_kinds: OFFER_KINDS, document_types: PUB_TYPES, objectives: OBJECTIVES })
  return bad("unknown endpoint. See /api/openapi.json", 404)
}

function openapi() {
  const p = (name, desc, schema = { type: "string" }, required = false, inn = "query") => ({ name, in: inn, description: desc, required, schema })
  const ok = (desc) => ({ 200: { description: desc, content: { "application/json": {} } } })
  const enumOf = (o) => ({ type: "string", enum: Object.keys(o) })
  const idPath = (desc) => p("id", desc, { type: "string" }, true, "path")
  return {
    openapi: "3.1.0",
    info: {
      title: `${NAME} API`, version: "1.0.0",
      description: `${ABOUT}\n\nRead-only, no key, CORS enabled. Every item carries a source link. Items with added_by_visitor=true are unverified. Responses are cached for up to 5 minutes. Data license CC BY 4.0.`,
      license: { name: "CC BY 4.0 (data)", url: "https://creativecommons.org/licenses/by/4.0/" },
    },
    servers: [{ url: BASE }],
    paths: {
      "/api/atlas": { get: { summary: "Everything in one response", operationId: "getAtlas", responses: ok("orgs, links, problems, problem_orgs, perspectives, offerings, publications") } },
      "/api/v1": { get: { summary: "Counts and pointers", operationId: "getIndex", responses: ok("index") } },
      "/api/v1/search": { get: { summary: "Search across every entity", operationId: "search", parameters: [p("q", "Search text", { type: "string" }, true), p("type", "Comma list: org, problem, perspective, listing, doc, connection"), p("limit", "Max results (default 10)", { type: "integer" })], responses: ok("results with id, type, title, url, snippet") } },
      "/api/v1/orgs": { get: { summary: "List organizations", operationId: "listOrgs", parameters: [p("role", "Comma list", enumOf(ROLES)), p("segment", "Comma list", enumOf(SEGMENTS)), p("country", "US or CA"), p("problem", "Problem id: only orgs tied to it"), p("stance", "With problem", enumOf(STANCES)), p("q", "Text filter"), p("limit", "", { type: "integer" })], responses: ok("organizations") } },
      "/api/v1/orgs/{id}": { get: { summary: "One organization with its connections, problems and listings", operationId: "getOrg", parameters: [idPath("Organization id, e.g. saronic")], responses: ok("organization") } },
      "/api/v1/links": { get: { summary: "List connections", operationId: "listLinks", parameters: [p("org", "Organization id: connections in or out"), p("kind", "Comma list", enumOf(KINDS)), p("evidence", "reported, announced, assessment"), p("q", "Text filter")], responses: ok("connections") } },
      "/api/v1/links/{id}": { get: { summary: "One connection", operationId: "getLink", parameters: [idPath("Connection UUID")], responses: ok("connection") } },
      "/api/v1/path": { get: { summary: "Shortest chain of sourced connections between two organizations", operationId: "findPath", parameters: [p("from", "Org id", { type: "string" }, true), p("to", "Org id", { type: "string" }, true), p("kind", "Only follow these connection kinds (comma list)"), p("max_hops", "Default 5", { type: "integer" })], responses: ok("path") } },
      "/api/v1/problems": { get: { summary: "All problems with owners, affected orgs, who is working on them and who pays", operationId: "listProblems", responses: ok("problems") } },
      "/api/v1/problems/{id}": { get: { summary: "One problem", operationId: "getProblem", parameters: [idPath("Problem id, e.g. workforce")], responses: ok("problem") } },
      "/api/v1/perspectives": { get: { summary: "Stakeholder perspectives", operationId: "listPerspectives", responses: ok("perspectives") } },
      "/api/v1/perspectives/{id}": { get: { summary: "One perspective: question, goals, watch list, moves and problem priority", operationId: "getPerspective", parameters: [idPath("buyer, shipyard, newbuilder, robotics, enabler, investor")], responses: ok("perspective") } },
      "/api/v1/offerings": { get: { summary: "Marketplace listings (no prices)", operationId: "listOfferings", parameters: [p("org", "Org id"), p("kind", "Comma list", enumOf(OFFER_KINDS)), p("role", "Provider role (comma list)"), p("status", "e.g. In service"), p("q", "Text filter")], responses: ok("listings") } },
      "/api/v1/offerings/{id}": { get: { summary: "One listing", operationId: "getOffering", parameters: [idPath("Listing id")], responses: ok("listing") } },
      "/api/v1/publications": { get: { summary: "Library documents", operationId: "listPublications", parameters: [p("objective", "Comma list", enumOf(OBJECTIVES)), p("problem", "Comma list of problem ids"), p("type", "Comma list", enumOf(PUB_TYPES)), p("jurisdiction", "US, CA or Intl"), p("year", "e.g. 2025"), p("q", "Text filter")], responses: ok("documents") } },
      "/api/v1/publications/{id}": { get: { summary: "One document", operationId: "getPublication", parameters: [idPath("Document id")], responses: ok("document") } },
      "/api/v1/vocab": { get: { summary: "Labels for every code used in the data", operationId: "getVocab", responses: ok("vocabulary") } },
      "/data/{table}.csv": { get: { summary: "Download a table as CSV", operationId: "getCsv", parameters: [p("table", "orgs, links, problems, problem_orgs, perspectives, offerings, publications", { type: "string" }, true, "path")], responses: { 200: { description: "CSV", content: { "text/csv": {} } } } } },
    },
  }
}
