import seed from "@/data/seed.json"
import logos from "@/data/logos.json"

export type Role = "government" | "shipyard" | "autonomy" | "robotics" | "enabler" | "capital"
export type Kind = "contract" | "funding" | "investment" | "partnership" | "supply" | "deployment" | "workforce" | "oversight" | "bid"
export type Stance = "affected" | "addressing" | "funding" | "owner"

export interface Org {
  id: string
  name: string
  short: string | null
  role: Role
  segment: string | null
  city: string | null
  country: string | null
  lat: number | null
  lng: number | null
  summary: string | null
  website: string | null
  sources: string[]
  added_on_site?: boolean
}
export interface Link {
  id: string
  source: string
  target: string
  kind: Kind
  label: string
  detail: string | null
  amount_usd: number | null
  date_label: string | null
  evidence: "reported" | "announced" | "assessment"
  source_url: string | null
  added_on_site?: boolean
}
export interface Problem {
  id: string
  title: string
  short: string
  summary: string
  metric: string
  metric_label: string
  source_url: string
  sort: number
}
export interface ProblemOrg {
  problem_id: string
  org_id: string
  stance: Stance
  note: string | null
  source_url: string | null
}
export interface Perspective {
  id: string
  label: string
  roles: Role[]
  question: string
  goals: string[]
  watch: string[]
  problems: string[]
  kinds: Kind[]
  moves: string
}
export type OfferingKind = "product" | "software" | "service" | "capacity" | "program" | "policy" | "training" | "capital"
export interface Offering {
  id: string
  org_id: string
  title: string
  kind: OfferingKind
  status: string
  summary: string | null
  for_whom: string | null
  source_url: string
  page_url: string | null
  added_on_site?: boolean
}
export type PubType = "executive" | "law" | "directive" | "strategy" | "standard" | "oversight" | "guide"
export interface Publication {
  id: string
  title: string
  issuer: string
  type: PubType
  date: string
  jurisdiction: "US" | "CA" | "Intl"
  status: string
  objectives: string[]
  problems: string[]
  tldr: string | null
  why: string | null
  url: string
  added_on_site?: boolean
}
export interface Atlas {
  offerings: Offering[]
  publications: Publication[]
  orgs: Org[]
  links: Link[]
  problems: Problem[]
  problem_orgs: ProblemOrg[]
  perspectives: Perspective[]
}

export const SEED = seed as unknown as Atlas

/** Favicons downloaded by scripts/fetch-logos.py; orgs without one keep their role shape. */
const LOGOS = logos as Record<string, string>
export const logoUrl = (id: string) => (LOGOS[id] ? `logos/${id}.png` : null)

export const ROLES: { k: Role; label: string; plural: string; blurb: string }[] = [
  { k: "government", label: "Government", plural: "Navy & government", blurb: "Buyers, program offices and funders" },
  { k: "shipyard", label: "Shipyard", plural: "Shipyards", blurb: "Crewed new construction and public maintenance yards" },
  { k: "autonomy", label: "Uncrewed builder", plural: "Uncrewed builders", blurb: "Autonomous vessel makers and new-entrant yards" },
  { k: "robotics", label: "Robotics & automation", plural: "Robotics & automation", blurb: "Welding, inspection, manufacturing and software" },
  { k: "enabler", label: "Supplier & enabler", plural: "Suppliers & enablers", blurb: "Suppliers, nonprofits, research and workforce" },
  { k: "capital", label: "Capital", plural: "Capital", blurb: "Venture, growth and corporate investors" },
]
export const ROLE: Record<Role, (typeof ROLES)[number]> = Object.fromEntries(ROLES.map((r) => [r.k, r])) as never
export const roleColor = (r: Role) => `var(--r-${r})`

/** Marketplace listing types, in the order sections appear. No prices anywhere. */
export const OFFER_KINDS: { k: OfferingKind; label: string; blurb: string }[] = [
  { k: "product", label: "Products & platforms", blurb: "Robots, vessels and hardware that can be bought or deployed." },
  { k: "software", label: "Software", blurb: "Autonomy, inspection data and production-planning software." },
  { k: "service", label: "Services & contract vehicles", blurb: "Work delivered for others, including performance-based deals and IDIQs." },
  { k: "capacity", label: "Shipyard & factory capacity", blurb: "Places that build, repair or fabricate ships and parts." },
  { k: "program", label: "Programs & funding", blurb: "Government and industry programs that pay for ships, pilots or suppliers." },
  { k: "policy", label: "Policy & rules", blurb: "Orders, strategies, acceptance rules and labor terms that shape what can be sold." },
  { k: "training", label: "Workforce & training", blurb: "Pipelines that produce welders, fitters and technicians." },
  { k: "capital", label: "Capital", blurb: "Investors and lenders, and what they back." },
]
export const OFFER_STATUSES = ["In service", "In production", "In development", "Pilot", "Announced", "Active", "In effect", "Under construction", "Open program"]
export const OFFER_KIND: Record<OfferingKind, (typeof OFFER_KINDS)[number]> = Object.fromEntries(OFFER_KINDS.map((k) => [k.k, k])) as never
/** good = available now, watch = coming, info = open to applicants */
export const statusTone = (s: string) =>
  s === "Open program" ? "info" : ["Pilot", "In development", "Announced", "Under construction"].includes(s) ? "watch" : "good"

/** Library buckets: what a document is. */
export const PUB_TYPES: { k: PubType; label: string; blurb: string }[] = [
  { k: "executive", label: "Executive actions", blurb: "Executive orders, presidential memoranda and White House plans." },
  { k: "law", label: "Laws & bills", blurb: "Statutes, enacted authorization and funding acts, and pending bills." },
  { k: "directive", label: "Directives & policy", blurb: "Department directives, memos, instructions and national policies." },
  { k: "strategy", label: "Strategies & plans", blurb: "Shipbuilding plans, national strategies and program reports." },
  { k: "standard", label: "Standards & specs", blurb: "Technical requirements a weld, inspection, robot or vessel must meet." },
  { k: "oversight", label: "Oversight & analysis", blurb: "GAO, CRS and CBO reports and testimony." },
  { k: "guide", label: "Funding & how-to", blurb: "Solicitations, grant and loan programs, and contracting guides." },
]
export const PUB_TYPE: Record<PubType, (typeof PUB_TYPES)[number]> = Object.fromEntries(PUB_TYPES.map((k) => [k.k, k])) as never
/** Library buckets: what a stakeholder is trying to do. Perspectives match the atlas lenses. */
export const OBJECTIVES: { k: string; label: string; q: string; persp: string[] }[] = [
  { k: "demand", label: "Size the demand", q: "What will governments buy, how many, and when?", persp: ["buyer", "shipyard", "newbuilder", "investor"] },
  { k: "sell", label: "Sell to government", q: "Which contract paths and buying rules apply to me?", persp: ["robotics", "newbuilder", "enabler"] },
  { k: "fund", label: "Get funded", q: "Which grants, loans, SBIR topics or cost-shared R&D can pay for this?", persp: ["robotics", "enabler", "shipyard", "investor"] },
  { k: "qualify", label: "Qualify a process", q: "What must a weld, inspection, robot or vessel meet to be accepted?", persp: ["robotics", "enabler", "shipyard", "newbuilder"] },
  { k: "uncrewed", label: "Field uncrewed systems", q: "What rules govern autonomous and uncrewed vessels?", persp: ["newbuilder", "buyer", "investor", "robotics"] },
  { k: "capacity", label: "Build capacity", q: "Where are yards, infrastructure and suppliers being expanded or reformed?", persp: ["shipyard", "buyer", "investor", "enabler"] },
  { k: "workforce", label: "Grow the workforce", q: "What drives hiring, training and labor terms?", persp: ["shipyard", "enabler", "robotics"] },
  { k: "canada", label: "Work in Canada", q: "How do Canada's shipbuilding and industrial policies work?", persp: ["buyer", "shipyard", "enabler", "robotics", "investor"] },
]
export const OBJECTIVE = Object.fromEntries(OBJECTIVES.map((o) => [o.k, o])) as Record<string, (typeof OBJECTIVES)[number]>
export const PUB_STATUSES = ["In effect", "Enacted", "Proposed", "Published", "Announced", "Open", "Closed", "In progress"]
export const pubTone = (s: string) => (s === "Open" ? "info" : ["Proposed", "Announced", "In progress"].includes(s) ? "watch" : s === "Closed" ? "muted" : "good")
export const pubDate = (d: string) => {
  if (d === "current") return "Current"
  const [y, m, day] = d.split("-")
  if (!m) return y
  const mon = new Date(Number(y), Number(m) - 1, 1).toLocaleString("en-US", { month: "short" })
  return day ? `${mon} ${Number(day)}, ${y}` : `${mon} ${y}`
}

/** Connection kinds, grouped into the four mechanisms a systems view needs. */
export const KINDS: { k: Kind; label: string; group: Mech }[] = [
  { k: "contract", label: "Contract", group: "contracts" },
  { k: "bid", label: "Bid or competition", group: "contracts" },
  { k: "funding", label: "Program funding", group: "money" },
  { k: "investment", label: "Investment", group: "money" },
  { k: "deployment", label: "Deployment", group: "work" },
  { k: "supply", label: "Supply", group: "work" },
  { k: "partnership", label: "Partnership", group: "work" },
  { k: "workforce", label: "Workforce", group: "work" },
  { k: "oversight", label: "Oversight", group: "oversight" },
]
export const KIND: Record<Kind, (typeof KINDS)[number]> = Object.fromEntries(KINDS.map((k) => [k.k, k])) as never
export type Mech = "money" | "contracts" | "work" | "oversight"
export const MECHS: { k: Mech; label: string; blurb: string; color: string; dash?: boolean }[] = [
  { k: "money", label: "Money", blurb: "Investment and program funding", color: "var(--r-capital)" },
  { k: "contracts", label: "Contracts", blurb: "Awards, bids and competitions", color: "var(--clay)" },
  { k: "work", label: "Work", blurb: "Deployments, supply, partnerships, training", color: "var(--r-robotics)" },
  { k: "oversight", label: "Oversight", blurb: "Who manages whom", color: "var(--text-3)", dash: true },
]
export const MECH: Record<Mech, (typeof MECHS)[number]> = Object.fromEntries(MECHS.map((m) => [m.k, m])) as never

export const STANCES: { k: Stance; label: string }[] = [
  { k: "owner", label: "Owns the problem" },
  { k: "affected", label: "Feels it" },
  { k: "addressing", label: "Working on it" },
  { k: "funding", label: "Pays for fixes" },
]

export const usd = (n: number | null | undefined) => {
  if (n == null) return ""
  if (n >= 1e9) return `$${+(n / 1e9).toFixed(2)}B`
  if (n >= 1e6) return `$${Math.round(n / 1e6)}M`
  if (n >= 1e3) return `$${Math.round(n / 1e3)}K`
  return `$${n}`
}
export const host = (u: string | null | undefined) => {
  if (!u) return ""
  try {
    return new URL(u).hostname.replace(/^www\./, "")
  } catch {
    return u
  }
}
export const safeUrl = (u: string | null | undefined) => (u && /^https?:\/\//i.test(u) ? u : undefined)

export async function loadAtlas(): Promise<{ data: Atlas; live: boolean }> {
  try {
    const r = await fetch("api/atlas", { headers: { accept: "application/json" } })
    if (!r.ok) throw new Error(String(r.status))
    const data = (await r.json()) as Atlas
    if (!Array.isArray(data.orgs)) throw new Error("bad shape")
    if (!Array.isArray(data.offerings)) data.offerings = SEED.offerings.filter((o) => data.orgs.some((x) => x.id === o.org_id))
    if (!Array.isArray(data.publications)) data.publications = SEED.publications
    return { data, live: true }
  } catch {
    return { data: SEED, live: false }
  }
}

/** Owner key, kept only in this browser. Deleting anything requires it; the server checks it. */
export const OWNER_KEY = "atlas-owner-key"
export const ownerKey = () => localStorage.getItem(OWNER_KEY) || ""
async function send(method: string, path: string, body?: unknown) {
  const headers: Record<string, string> = {}
  if (body) headers["content-type"] = "application/json"
  if (method === "DELETE" && ownerKey()) headers["x-owner-key"] = ownerKey()
  const r = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || `Request failed (${r.status})`)
  return j
}
export async function checkOwner(key: string) {
  const r = await fetch("api/atlas", { method: "POST", headers: { "content-type": "application/json", "x-owner-key": key }, body: JSON.stringify({ type: "owner_check" }) })
  return r.ok
}
export const addOrg = (o: Record<string, unknown>) => send("POST", "api/atlas", { type: "org", ...o }) as Promise<Org>
export const addLink = (l: Record<string, unknown>) => send("POST", "api/atlas", { type: "link", ...l }) as Promise<Link>
export const delOrg = (id: string) => send("DELETE", `api/atlas?type=org&id=${encodeURIComponent(id)}`)
export const addOffering = (o: Record<string, unknown>) => send("POST", "api/atlas", { ...o, type: "offering" }) as Promise<Offering>
export const delOffering = (id: string) => send("DELETE", `api/atlas?type=offering&id=${encodeURIComponent(id)}`)
export const addPublication = (o: Record<string, unknown>) => send("POST", "api/atlas", { ...o, type: "publication" }) as Promise<Publication>
export const delPublication = (id: string) => send("DELETE", `api/atlas?type=publication&id=${encodeURIComponent(id)}`)
export const delLink = (id: string) => send("DELETE", `api/atlas?type=link&id=${encodeURIComponent(id)}`)

/** Graph helpers shared by the map, the network and the drawer. */
export function index(a: Atlas) {
  const org = Object.fromEntries(a.orgs.map((o) => [o.id, o])) as Record<string, Org>
  const links = a.links.filter((l) => org[l.source] && org[l.target])
  const byOrg: Record<string, Link[]> = {}
  for (const l of links) {
    ;(byOrg[l.source] ??= []).push(l)
    ;(byOrg[l.target] ??= []).push(l)
  }
  const deg = (id: string) => byOrg[id]?.length ?? 0
  return { org, links, byOrg, deg }
}
export type Index = ReturnType<typeof index>

/** Shortest chain of connections from one org to another (undirected), as a list of links. */
export function chain(ix: Index, from: string, to: string, skip: (l: Link) => boolean = () => false): Link[] | null {
  if (from === to) return []
  const prev: Record<string, Link> = {}
  const seen = new Set([from])
  const q = [from]
  while (q.length) {
    const cur = q.shift()!
    for (const l of ix.byOrg[cur] ?? []) {
      if (skip(l)) continue
      const nxt = l.source === cur ? l.target : l.source
      if (seen.has(nxt)) continue
      seen.add(nxt)
      prev[nxt] = l
      if (nxt === to) {
        const out: Link[] = []
        let n = to
        while (n !== from) {
          const e = prev[n]
          out.unshift(e)
          n = e.source === n ? e.target : e.source
        }
        return out
      }
      q.push(nxt)
    }
  }
  return null
}

/** Submarine industrial base view: submarine-segment orgs plus anyone tied to a submarine problem. */
export const SUB_PROBLEMS = ["sub_rate", "castings", "outsourcing", "sub_qualify", "sub_maint"]
export const SEGMENT_LABEL: Record<string, string> = { crewed: "Crewed", uncrewed: "Uncrewed", both: "Crewed and uncrewed", sustainment: "Sustainment", cross: "Cross-cutting", submarine: "Submarine industrial base" }
export function subOrgs(a: Atlas) {
  const s = new Set(a.orgs.filter((o) => o.segment === "submarine").map((o) => o.id))
  for (const p of a.problem_orgs) if (SUB_PROBLEMS.includes(p.problem_id)) s.add(p.org_id)
  // investors that back an org already in the view
  const seg = new Set(s)
  const role = Object.fromEntries(a.orgs.map((o) => [o.id, o.role]))
  for (const l of a.links) {
    if (role[l.source] === "capital" && seg.has(l.target)) s.add(l.source)
    if (role[l.target] === "capital" && seg.has(l.source)) s.add(l.target)
  }
  return s
}

/** Which orgs a perspective lights up: its own role plus everyone one connection away. */
export function lens(ix: Index, p: Perspective | null) {
  if (!p) return null
  const core = new Set(Object.values(ix.org).filter((o) => p.roles.includes(o.role)).map((o) => o.id))
  const near = new Set<string>()
  for (const id of core) for (const l of ix.byOrg[id] ?? []) near.add(l.source === id ? l.target : l.source)
  return { core, near }
}
