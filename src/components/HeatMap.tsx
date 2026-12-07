import { useEffect, useMemo, useRef, useState } from "react"
import * as d3 from "d3"
import { KIND, ROLE, ROLES, SEGMENT_LABEL, usd, type Index, type Mech, type Role } from "@/lib/atlas"

export type HeatSize = "links" | "usd"
export type HeatGroup = "role" | "segment"

/** "2026-10" → months since year 0. A bare year counts as mid-year; text with no year is undated. */
const monthOf = (s: string | null | undefined) => {
  const m = /(20\d\d)(?:-(\d\d))?/.exec(s ?? "")
  return m ? +m[1] * 12 + (m[2] ? +m[2] - 1 : 5) : null
}
const monthLabel = (v: number) => `${Math.floor(v / 12)}-${String((v % 12) + 1).padStart(2, "0")}`

interface Cell { id: string; name: string; role: Role; segment: string; n: number; usd: number; last: number | null }

let ctx: CanvasRenderingContext2D | null = null
const measure = (t: string, font: string) => {
  ctx ??= document.createElement("canvas").getContext("2d")
  if (!ctx) return t.length * 7
  ctx.font = font
  return ctx.measureText(t).width
}
/** Longest prefix of t (with an ellipsis) that fits w, or null when fewer than 4 letters would show. */
function fit(t: string, w: number, font: string, track = 0): string | null {
  const width = (x: string) => measure(x, font) + track * x.length
  if (width(t) <= w) return t
  for (let k = t.length - 1; k >= 4; k--) {
    const s = t.slice(0, k).trimEnd() + "…"
    if (width(s) <= w) return s
  }
  return null
}

/**
 * Treemap of every organization in view: area is sourced connections (or reported dollars),
 * color is role, and brightness is how recent the latest dated connection is.
 */
export function HeatMap({ ix, dark, roles, mechs, only, q, focus, sel, size, group, onSelect }: {
  ix: Index; dark: boolean; roles: Record<Role, boolean>; mechs: Record<Mech, boolean>
  only: Set<string> | null; q: string; focus: { core: Set<string>; near: Set<string> } | null
  sel: string | null; size: HeatSize; group: HeatGroup; onSelect: (id: string) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const [dim, setDim] = useState({ w: 0, h: 0 })
  const [, setFonts] = useState(0)
  useEffect(() => void document.fonts?.ready.then(() => setFonts((n) => n + 1)), [])
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setDim({ w: Math.floor(e.contentRect.width), h: Math.floor(e.contentRect.height) }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // role colors and surfaces come from the live theme so light and dark both read
  const pal = useMemo(() => {
    const cs = getComputedStyle(document.documentElement)
    const v = (k: string) => cs.getPropertyValue(k).trim()
    return { bg: v("--soft") || (dark ? "#0f0d0b" : "#ebe5da"), text: v("--text"), text3: v("--text-3"), line: v("--line"), clay: v("--clay"), role: Object.fromEntries(ROLES.map((r) => [r.k, v(`--r-${r.k}`)])) as Record<Role, string> }
  }, [dark])

  const cells = useMemo(() => {
    const out: Cell[] = []
    for (const o of Object.values(ix.org)) {
      if (!roles[o.role] || (only && !only.has(o.id))) continue
      const ls = (ix.byOrg[o.id] ?? []).filter((l) => mechs[KIND[l.kind].group])
      let last: number | null = null
      let dollars = 0
      for (const l of ls) {
        dollars += l.amount_usd ?? 0
        const m = monthOf(l.date_label)
        if (m != null && (last == null || m > last)) last = m
      }
      out.push({ id: o.id, name: o.short || o.name, role: o.role, segment: o.segment || "cross", n: ls.length, usd: dollars, last })
    }
    return out
  }, [ix, roles, mechs, only])

  const range = useMemo(() => {
    const vs = cells.map((c) => c.last).filter((v): v is number => v != null)
    return vs.length ? [Math.min(...vs), Math.max(...vs)] : [0, 1]
  }, [cells])

  const shown = size === "usd" ? cells.filter((c) => c.usd > 0) : cells
  const layout = useMemo(() => {
    const { w, h } = dim
    if (!w || !h || !shown.length) return null
    const groups = d3.group(shown, (c) => (group === "role" ? c.role : c.segment))
    const root = d3
      .hierarchy<{ k?: string; children?: unknown[] } | Cell>({ children: [...groups].map(([k, children]) => ({ k, children })) } as never)
      .sum((d) => ("id" in d ? (size === "usd" ? Math.sqrt((d as Cell).usd) : Math.max((d as Cell).n, 1)) : 0))
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
    const head = w < 480 ? 16 : 18
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    d3.treemap<any>().size([w, h]).paddingOuter(2).paddingTop(head).paddingInner(1.5).tile(d3.treemapSquarify.ratio(1.15))(root as never)
    return root as unknown as d3.HierarchyRectangularNode<{ k?: string } & Partial<Cell>>
  }, [dim, shown, size, group])

  const s = q.trim().toLowerCase()
  const match = (c: Cell) => {
    const o = ix.org[c.id]
    return !s || `${o.name} ${o.short ?? ""} ${o.city ?? ""}`.toLowerCase().includes(s)
  }
  const bright = (c: Cell) => {
    if (c.last == null) return 0.18
    const t = range[1] === range[0] ? 1 : (c.last - range[0]) / (range[1] - range[0])
    return 0.3 + 0.7 * Math.pow(t, 1.4)
  }
  const ink = (fill: string) => {
    const r = d3.rgb(fill)
    return (0.299 * r.r + 0.587 * r.g + 0.114 * r.b) / 255 > 0.55 ? "#0c0a08" : "#f2eee6"
  }
  const groupLabel = (k: string) => (group === "role" ? ROLE[k as Role]?.plural : SEGMENT_LABEL[k] ?? k) ?? k

  return (
    <div className="absolute inset-0 flex flex-col bg-background">
      <div ref={box} className="relative flex-1 min-h-0 m-2 md:m-3">
        {layout && (
          <svg width={dim.w} height={dim.h} role="img" aria-label="Heat map of organizations sized by connections and colored by role" className="block select-none">
            {(layout.children ?? []).map((g) => {
              const w = g.x1 - g.x0
              const px = w < 120 ? 10 : 11
              const font = `500 ${px}px "Roboto Mono Variable", ui-monospace, monospace`
              const label = fit(groupLabel(g.data.k ?? "").toUpperCase(), w - 10, font, px * 0.06)
              const color = group === "role" ? pal.role[g.data.k as Role] : pal.text3
              return label ? (
                <text key={g.data.k} x={g.x0 + 4} y={g.y0 + 12} fill={color} style={{ font, letterSpacing: "0.06em" }}>{label}</text>
              ) : null
            })}
            {layout.leaves().map((leaf) => {
              const c = leaf.data as Cell
              const w = leaf.x1 - leaf.x0, h = leaf.y1 - leaf.y0
              const fill = d3.interpolateRgb(pal.bg, pal.role[c.role])(bright(c))
              const color = ink(fill)
              const off = !match(c) || (focus && !focus.core.has(c.id) && !focus.near.has(c.id))
              // name size scales with the tile, then the name, the stat line, or both drop out if they would clip
              const fs = Math.max(11, Math.min(18, Math.sqrt(w * h) / 6.5))
              const nameFont = `600 ${fs}px "Inter Tight Variable", sans-serif`
              const name = w >= 28 && h >= fs + 6 ? fit(c.name, w - 10, nameFont) : null
              const statFont = `400 10px "Roboto Mono Variable", ui-monospace, monospace`
              const when = c.last != null ? monthLabel(c.last) : null
              const primary = size === "usd" ? usd(c.usd) : `${c.n} link${c.n === 1 ? "" : "s"}`
              const room = name && h >= fs + 22
              const stat = room ? [when ? `${primary} · ${when}` : primary, primary].find((t) => measure(t, statFont) <= w - 10) ?? null : null
              return (
                <g
                  key={c.id}
                  transform={`translate(${leaf.x0},${leaf.y0})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${ix.org[c.id].name}, ${ROLE[c.role].label}, ${c.n} connections${c.usd ? `, ${usd(c.usd)} reported` : ""}${when ? `, latest ${when}` : ""}`}
                  onClick={() => onSelect(c.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(c.id) }
                  }}
                  className="cursor-pointer outline-none [&:hover>rect]:stroke-[var(--text)] [&:focus-visible>rect]:stroke-[var(--clay)]"
                  opacity={off ? 0.14 : 1}
                >
                  <title>{`${ix.org[c.id].name} · ${c.n} connections${c.usd ? ` · ${usd(c.usd)}` : ""}${when ? ` · latest ${when}` : ""}`}</title>
                  <rect width={Math.max(0, w)} height={Math.max(0, h)} fill={fill} stroke={sel === c.id ? pal.clay : "transparent"} strokeWidth={sel === c.id ? 3 : 2} />
                  {name && <text x={5} y={fs + 3} fill={color} style={{ font: nameFont }}>{name}</text>}
                  {stat && <text x={5} y={fs + 17} fill={color} opacity={0.75} style={{ font: statFont }}>{stat}</text>}
                </g>
              )
            })}
          </svg>
        )}
        {!shown.length && <p className="absolute inset-0 grid place-items-center text-[13px] text-text-3">No organizations match these filters.</p>}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-3 pb-3 md:pb-4 text-[12px] text-text-2">
        {ROLES.filter((r) => roles[r.k]).map((r) => (
          <span key={r.k} className="flex items-center gap-1.5"><i className="inline-block size-2.5" style={{ background: `var(--r-${r.k})` }} />{r.plural}</span>
        ))}
        <span className="flex items-center gap-1.5">
          <i className="inline-block h-2 w-10" style={{ background: `linear-gradient(90deg, ${pal.bg}, ${pal.text3})` }} />
          Brighter · more recent activity
        </span>
        <span className="text-text-3">
          {size === "usd" ? `${shown.length} of ${cells.length} with reported dollars · area by √$` : "Area · sourced connections"}
        </span>
      </div>
    </div>
  )
}
