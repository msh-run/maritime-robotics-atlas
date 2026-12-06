// Turns a set of atlas organizations into an Archify architecture diagram (JSON IR).
// Pure: no I/O. Shared by api/archify.js (rendered HTML and the downloadable file).
import { BASE, EVIDENCE, KINDS, MECHS, NAME, ROLES } from "./core.js"

export const MAX_PICK = 30
export const MAX_NODES = 45

// Archify has seven node types; each atlas role takes one, and the legend is relabeled to match.
const TYPE = { government: "security", shipyard: "database", autonomy: "frontend", robotics: "backend", enabler: "cloud", capital: "messagebus" }
const LEGEND = Object.fromEntries(Object.entries(TYPE).map(([role, t]) => [t, { label: ROLES[role].plural }]))
const VARIANT = { money: "emphasis", contracts: "default", work: "default", oversight: "dashed" }

const nid = (id) => "o-" + String(id).replace(/[^a-zA-Z0-9_-]/g, "-")
const cut = (s, n) => {
  s = String(s ?? "").replace(/\s+/g, " ").trim()
  return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s
}
const host = (u) => {
  try { return new URL(u).hostname.replace(/^www\./, "") } catch { return "" }
}
const neighbors = (ix, id) => (ix.linksOf[id] ?? []).map((l) => (l.source === id ? l.target : l.source))

/** Resolve the picked ids (and optionally their direct connections) to the orgs and links to draw. */
export function selection(ix, ids, near) {
  const picked = [...new Set(ids)].filter((id) => ix.org[id]).slice(0, MAX_PICK)
  const set = new Set(picked)
  let trimmed = 0
  if (near) {
    // add neighbors, best-connected first, until the diagram would get too crowded to read
    const cand = new Map()
    for (const id of picked) for (const n of neighbors(ix, id)) if (!set.has(n) && ix.org[n]) cand.set(n, (cand.get(n) ?? 0) + 1)
    const order = [...cand.keys()].sort((a, b) => cand.get(b) - cand.get(a) || (ix.linksOf[b]?.length ?? 0) - (ix.linksOf[a]?.length ?? 0))
    for (const n of order) {
      if (set.size >= MAX_NODES) { trimmed++; continue }
      set.add(n)
    }
  }
  const links = ix.data.links.filter((l) => set.has(l.source) && set.has(l.target))
  return { picked, ids: [...set], links, trimmed }
}

// Ring layout: orgs sit on a circle grouped by role, in the Network tab's Flow order
// (capital → robotics → uncrewed builders → suppliers → shipyards → Navy and government).
// Each line leaves its box toward the center, crosses the inner disc, and comes back out, so a line
// never runs behind an unrelated box (Archify treats that as an error).
const ORDER = ["capital", "robotics", "autonomy", "enabler", "shipyard", "government"]
const BOX = [168, 56]
const PITCH = 250 // arc length per org on the ring

function ring(ix, ids) {
  const deg = (id) => ix.linksOf[id]?.length ?? 0
  const sorted = [...ids].sort((a, b) => ORDER.indexOf(ix.org[a].role) - ORDER.indexOf(ix.org[b].role) || deg(b) - deg(a))
  const n = sorted.length
  const R = Math.max(300, (n * PITCH) / (2 * Math.PI))
  const inner = R - Math.max(120, R * 0.22)
  const cx = R + BOX[0] / 2 + 40
  const cy = R + BOX[1] / 2 + 40
  const ang = {}
  sorted.forEach((id, i) => (ang[id] = -Math.PI / 2 + (i * 2 * Math.PI) / n))
  const at = (id, r) => [Math.round(cx + r * Math.cos(ang[id])), Math.round(cy + r * Math.sin(ang[id]))]
  const pos = Object.fromEntries(sorted.map((id) => { const [x, y] = at(id, R); return [id, [x - BOX[0] / 2, y - BOX[1] / 2]] }))
  return { pos, via: (a, b) => [at(a, inner), at(b, inner)], size: [Math.round(cx * 2), Math.round(cy * 2) + 90] }
}

export function buildIr(ix, { ids, near = false, title, labels = true, layout = "ring" } = {}) {
  const sel = selection(ix, ids, near)
  if (!sel.picked.length) throw Object.assign(new Error("pick at least one organization"), { status: 400 })
  const pickedSet = new Set(sel.picked)
  const names = sel.picked.map((id) => ix.org[id].short || ix.org[id].name)
  const today = new Date().toISOString().slice(0, 10)

  const geo = layout === "ring" ? ring(ix, sel.ids) : null
  const components = sel.ids.map((id) => {
    const o = ix.org[id]
    const bits = [o.summary, o.city && o.country ? `${o.city}, ${o.country}` : o.city || o.country, (o.sources ?? [])[0] && `Source: ${o.sources[0]}`]
    const c = {
      id: nid(id),
      type: TYPE[o.role] ?? "external",
      label: cut(o.short || o.name, 28),
      sublabel: ROLES[o.role]?.label ?? o.role,
      ...(geo ? { pos: geo.pos[id], size: BOX } : {}),
    }
    const ex = cut(bits.filter(Boolean).join(" · "), 1200)
    if (ex) c.explanation = ex
    if (pickedSet.has(id) && near) c.emphasis = true
    if (o.added_on_site) c.tag = "visitor-added"
    return c
  })

  const connections = sel.links.map((l, i) => {
    const mech = KINDS[l.kind]?.mech ?? "work"
    const c = { id: `c${i}`, from: nid(l.source), to: nid(l.target), variant: VARIANT[mech] }
    if (geo) {
      const v = geo.via(l.source, l.target)
      c.route = "straight"
      c.via = v
      if (labels) c.labelAt = [Math.round((v[0][0] + v[1][0]) / 2), Math.round((v[0][1] + v[1][1]) / 2)]
    }
    if (labels) c.label = cut(l.label || KINDS[l.kind]?.label, 30)
    return c
  })

  // one guided view per mechanism present, so readers can isolate money, contracts, work or oversight
  const views = []
  for (const m of Object.keys(MECHS)) {
    const ls = sel.links.filter((l) => (KINDS[l.kind]?.mech ?? "work") === m)
    if (!ls.length) continue
    const focus = [...new Set(ls.flatMap((l) => [nid(l.source), nid(l.target)]))]
    views.push({ id: `view-${m}`, label: MECHS[m], focus, note: cut(`${ls.length} ${MECHS[m].toLowerCase()} connection${ls.length === 1 ? "" : "s"}`, 140) })
  }

  const rows = sel.links.slice(0, 14).map((l) => {
    const a = ix.org[l.source], b = ix.org[l.target]
    const ev = EVIDENCE[l.evidence]?.split(" ")[0] ?? l.evidence
    return cut(`${a.short || a.name} → ${b.short || b.name}: ${l.label} (${ev}${l.source_url ? `, ${host(l.source_url)}` : ""})`, 160)
  })
  if (sel.links.length > 14) rows.push(`…and ${sel.links.length - 14} more in the atlas`)

  const cards = [
    { dot: "cyan", title: "How to read", items: [
      "Colors are atlas roles; see the legend.",
      "Thick lines are money, dashed lines are oversight, plain lines are contracts and work.",
      near ? "Bold boxes are the organizations you picked; the rest are their direct connections." : "Only connections between the organizations you picked are drawn.",
    ] },
  ]
  if (rows.length) cards.push({ dot: "amber", title: "Connections and sources", items: rows })
  cards.push({ dot: "slate", title: "About this map", items: [
    `Generated ${today} from the ${NAME}: ${BASE}`,
    "Every connection carries a public source in the atlas. Assessment items are analysis, not reported fact.",
    ...(sel.trimmed ? [`${sel.trimmed} more direct connections were left out to keep the diagram readable.`] : []),
  ] })

  const ir = {
    schema_version: 1,
    diagram_type: "architecture",
    meta: {
      title: cut(title || `Stakeholder map: ${names.slice(0, 4).join(", ")}${names.length > 4 ? ` +${names.length - 4}` : ""}`, 120),
      subtitle: `${sel.ids.length} organizations · ${sel.links.length} connections · ${NAME}`,
      output: "stakeholder-map.html",
      feedback_links: false,
      legend: { mode: "auto", entries: LEGEND },
      ...(views.length > 1 ? { views: views.slice(0, 5) } : {}),
      ...(geo ? { viewBox: geo.size } : {}),
    },
    ...(geo ? {} : { layout: { mode: "auto" } }),
    components,
    connections,
    cards,
  }
  return { ir, sel }
}

/** A ready-to-paste instruction for someone with Archify installed in their own AI agent. */
export function agentPrompt(ir) {
  return `Use Archify to render this stakeholder map from the Maritime Robotics Atlas as an architecture diagram. Keep every organization and connection as given; do not add connections that are not in the data. Then I may ask you to highlight paths or regroup it.

\`\`\`json
${JSON.stringify(ir, null, 1)}
\`\`\``
}
