import { useEffect, useMemo, useRef, useState } from "react"
import * as d3 from "d3"
import { Segmented } from "./Segmented"
import { ArchifyPanel, MAX_PICK, mapSet } from "./ArchifyPanel"
import { LensCard, MechLine, OrgDrawer, Swatch } from "./Shared"
import { KIND, MECH, MECHS, ROLES, logoUrl, type Atlas, type Index, type Perspective, type Role } from "@/lib/atlas"

type N = d3.SimulationNodeDatum & { id: string; role: Role; r: number }
const COL: Record<Role, number> = { capital: 0, robotics: 1, autonomy: 1, enabler: 2, shipyard: 3, government: 4 }
const COLS = ["Capital", "Robotics & uncrewed builders", "Suppliers & enablers", "Shipyards", "Navy & government"]
const COLS_SHORT = ["Capital", "Robotics", "Suppliers", "Shipyards", "Navy"]

function layout(ix: Index, mode: "flow" | "web", w: number, h: number) {
  const nodes: N[] = Object.values(ix.org).map((o) => ({ id: o.id, role: o.role, r: 9 + Math.sqrt(ix.deg(o.id)) * 2.4 }))
  const links = ix.links.map((l) => ({ source: l.source, target: l.target }))
  const sim = d3
    .forceSimulation(nodes)
    .force("link", d3.forceLink<N, { source: string; target: string }>(links).id((d) => d.id).distance(mode === "flow" ? 60 : 70).strength(mode === "flow" ? 0.15 : 0.5))
    .force("charge", d3.forceManyBody().strength(mode === "flow" ? -90 : -160))
    .force("collide", d3.forceCollide<N>().radius((d) => d.r + 10))
    .stop()
  if (mode === "flow") {
    const pad = Math.min(110, w * 0.1)
    const x = (r: Role) => pad + (COL[r] * (w - pad * 2)) / 4
    sim.force("x", d3.forceX<N>((d) => x(d.role)).strength(1)).force("y", d3.forceY(h / 2).strength(0.06))
  } else {
    sim.force("center", d3.forceCenter(w / 2, h / 2)).force("x", d3.forceX(w / 2).strength(0.04)).force("y", d3.forceY(h / 2).strength(0.06))
  }
  for (let i = 0; i < 320; i++) sim.tick()
  return Object.fromEntries(nodes.map((n) => [n.id, n])) as Record<string, N>
}

/** #network/pick=gecko,navsea&near=1 reopens a stakeholder selection. */
function readPick(sub: string | null) {
  // fall back to this tab's last selection, so leaving the Network tab and coming back keeps it
  const p = new URLSearchParams(sub?.startsWith("pick=") ? sub : sessionStorage.getItem("atlas-pick") || "")
  return { ids: (p.get("pick") || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, MAX_PICK), near: p.get("near") === "1" }
}

export function Network({ atlas, ix, persp, focus, sel, setSel, sub, nav }: {
  atlas: Atlas; ix: Index; persp: Perspective | null
  focus: { core: Set<string>; near: Set<string> } | null
  sel: string | null; setSel: (id: string | null) => void
  sub?: string | null; nav?: number
}) {
  const box = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState({ w: 900, h: 600 })
  const [mode, setMode] = useState<"flow" | "web">("flow")
  const [hover, setHover] = useState<string | null>(null)
  // on a phone the details sheet opens as a short strip so the highlighted connections stay in view
  const [peek, setPeek] = useState(true)
  const pickNode = (id: string) => (setPeek(true), setSel(id))
  const [tf, setTf] = useState(d3.zoomIdentity)
  const [picked, setPicked] = useState<string[]>(() => readPick(sub ?? null).ids)
  const [near, setNear] = useState(() => readPick(sub ?? null).near)
  useEffect(() => {
    const r = readPick(sub ?? null)
    if (r.ids.length) (setPicked(r.ids), setNear(r.near))
  }, [sub, nav])
  // keep the selection in the address so it can be shared; replaceState doesn't fire hashchange
  useEffect(() => {
    const h = picked.length ? `#network/pick=${picked.map(encodeURIComponent).join(",")}${near ? "&near=1" : ""}` : "#network"
    if (window.location.hash !== h) history.replaceState(null, "", h)
    sessionStorage.setItem("atlas-pick", h.replace(/^#network\/?/, ""))
  }, [picked, near])
  const mapped = useMemo(() => (picked.length ? mapSet(ix, picked, near) : null), [ix, picked, near])
  const pickSet = useMemo(() => new Set(picked), [picked])

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.max(320, e.contentRect.width), h: Math.max(420, e.contentRect.height) }))
    ro.observe(box.current!)
    return () => ro.disconnect()
  }, [])
  const W = Math.max(size.w, mode === "flow" ? 760 : 0)
  const pos = useMemo(() => layout(ix, mode, W, size.h), [ix, mode, W, size.h])

  useEffect(() => {
    const z = d3.zoom<SVGSVGElement, unknown>().scaleExtent([0.4, 4]).on("zoom", (e) => setTf(e.transform))
    const s = d3.select(svg.current!)
    s.call(z)
    const fit = size.w / W
    s.call(z.transform, fit < 1 ? d3.zoomIdentity.translate(0, (size.h * (1 - fit)) / 2).scale(fit) : d3.zoomIdentity)
    return () => void s.on(".zoom", null)
  }, [W, size.w, size.h])

  const act = hover ?? sel
  const nearAct = useMemo(() => {
    if (!act) return null
    const s = new Set([act])
    for (const l of ix.byOrg[act] ?? []) s.add(l.source === act ? l.target : l.source)
    return s
  }, [act, ix])
  const lit = (id: string) => (nearAct ? nearAct.has(id) : mapped ? mapped.set.has(id) : focus ? focus.core.has(id) || focus.near.has(id) : true)
  const linkLit = (s: string, t: string) =>
    act ? s === act || t === act : mapped ? mapped.set.has(s) && mapped.set.has(t) : focus ? focus.core.has(s) || focus.core.has(t) : true
  const pad = Math.min(110, W * 0.1)

  return (
    <div className="relative flex-1 min-h-0 flex flex-col md:flex-row">
      <aside className="md:w-[320px] flex-none border-b md:border-b-0 md:border-r border-border bg-card p-4 space-y-4 md:overflow-y-auto">
        <Segmented id="netmode" label="Layout" value={mode} onChange={setMode} options={[{ v: "flow", label: "Flow" }, { v: "web", label: "Web" }]} />
        <p className="text-[13px] text-text-2 text-pretty hidden md:block">
          {mode === "flow"
            ? "Flow lines organizations up from capital, through robotics and suppliers, into the shipyards and the Navy. Read it left to right to see how money becomes ships."
            : "Web clusters organizations by how tightly they are connected. Hubs sit in the middle; bigger circles have more connections."}
        </p>
        <ArchifyPanel ix={ix} picked={picked} setPicked={setPicked} near={near} setNear={setNear} sel={sel} />
        {persp && <div className="hidden md:block"><LensCard p={persp} compact /></div>}
        <div className="hidden md:block space-y-1.5 text-[13px]">
          {ROLES.map((r) => <div key={r.k} className="flex items-center gap-2"><Swatch role={r.k} />{r.plural}</div>)}
          <div className="pt-2 space-y-1.5">{MECHS.map((m) => <div key={m.k} className="flex items-center gap-2"><MechLine m={m.k} />{m.label}</div>)}</div>
        </div>
      </aside>
      <div ref={box} className="relative flex-1 min-h-[480px] overflow-hidden bg-background">
        <svg ref={svg} width={size.w} height={size.h} className="block touch-none cursor-grab active:cursor-grabbing" role="img" aria-label="Network of organizations and their connections" onClick={(e) => e.target === svg.current && setSel(null)}>
          <defs>
            <clipPath id="nclip" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".46" /></clipPath>
            {MECHS.map((m) => (
              <marker key={m.k} id={`ar-${m.k}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M0,0L10,5L0,10z" fill={m.color} />
              </marker>
            ))}
          </defs>
          <g transform={tf.toString()}>
            {mode === "flow" && (size.w < 760 ? COLS_SHORT : COLS).map((c, i) => (
              <text key={c} x={pad + (i * (W - pad * 2)) / 4} y={28} textAnchor="middle" className="mono-xs" fill="var(--text-3)" style={{ fontSize: size.w < 760 ? 18 : 11 }}>{c.toUpperCase()}</text>
            ))}
            {ix.links.map((l) => {
              const a = pos[l.source]
              const b = pos[l.target]
              if (!a || !b) return null
              const m = KIND[l.kind].group
              const on = linkLit(l.source, l.target)
              const dx = b.x! - a.x!
              const dy = b.y! - a.y!
              const d = Math.hypot(dx, dy) || 1
              const ex = b.x! - (dx / d) * (b.r + 3)
              const ey = b.y! - (dy / d) * (b.r + 3)
              const cx = (a.x! + ex) / 2 - dy * 0.12
              const cy = (a.y! + ey) / 2 + dx * 0.12
              return (
                <path
                  key={l.id}
                  d={`M${a.x},${a.y}Q${cx},${cy} ${ex},${ey}`}
                  fill="none"
                  stroke={MECH[m].color}
                  strokeWidth={on && act ? 2 : 1.2}
                  strokeOpacity={on ? (act ? 0.95 : 0.5) : 0.06}
                  strokeDasharray={MECH[m].dash ? "3 3" : undefined}
                  markerEnd={on ? `url(#ar-${m})` : undefined}
                >
                  <title>{`${ix.org[l.source].name} → ${ix.org[l.target].name}: ${l.label}`}</title>
                </path>
              )
            })}
            {Object.values(pos).map((n) => {
              const o = ix.org[n.id]
              const on = lit(n.id)
              const label = on && (n.r > 11 || (nearAct && nearAct.has(n.id)) || n.id === sel || pickSet.has(n.id) || (mapped && mapped.set.size <= 45 && mapped.set.has(n.id)))
              return (
                <g
                  key={n.id}
                  transform={`translate(${n.x},${n.y})`}
                  opacity={on ? 1 : 0.14}
                  className="cursor-pointer"
                  onMouseEnter={() => setHover(n.id)}
                  onMouseLeave={() => setHover(null)}
                  onClick={(e) => (e.stopPropagation(), pickNode(n.id))}
                  role="button"
                  tabIndex={0}
                  aria-label={o.name}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && pickNode(n.id)}
                >
                  {logoUrl(n.id) ? (
                    <>
                      <circle r={n.r + 1} fill="#fff" stroke={`var(--r-${n.role})`} strokeWidth={2.5} />
                      <image href={logoUrl(n.id)!} x={-n.r} y={-n.r} width={n.r * 2} height={n.r * 2} clipPath="url(#nclip)" preserveAspectRatio="xMidYMid meet" style={{ pointerEvents: "none" }} />
                      {n.id === sel && <circle r={n.r + 4} fill="none" stroke="var(--clay)" strokeWidth={2.5} />}
                    </>
                  ) : (
                    <circle r={n.r} fill={`var(--r-${n.role})`} stroke={n.id === sel ? "var(--clay)" : "var(--card)"} strokeWidth={n.id === sel ? 3 : 1.5} />
                  )}
                  {pickSet.has(n.id) && <circle r={n.r + 7} fill="none" stroke="var(--clay)" strokeWidth={2} strokeDasharray="4 3" style={{ pointerEvents: "none" }} />}
                  {label && (
                    <text y={n.r + 13} textAnchor="middle" fontSize={12} fill="var(--text)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke" style={{ pointerEvents: "none" }}>
                      {o.short || o.name}
                    </text>
                  )}
                  <title>{o.name}</title>
                </g>
              )
            })}
          </g>
        </svg>
        <div className="absolute right-3 bottom-3 text-[13px] text-text-3 bg-card/90 border border-border px-2 py-1 pointer-events-none">Drag to pan · scroll or pinch to zoom</div>
        {sel && <OrgDrawer atlas={atlas} ix={ix} id={sel} onSelect={setSel} onClose={() => setSel(null)} peek={peek} onPeek={setPeek} />}
      </div>
    </div>
  )
}
