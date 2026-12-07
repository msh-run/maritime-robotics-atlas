import { useMemo, useRef, useState } from "react"
import { LayoutGrid, Map as MapIcon, Search, SlidersHorizontal, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { MapView, REGIONS, type MapHandle } from "./MapView"
import { HeatMap, type HeatGroup, type HeatSize } from "./HeatMap"
import { LensCard, MechLine, OrgDrawer, OrgIcon, Swatch } from "./Shared"
import { KIND, MECHS, ROLES, subOrgs, type Atlas, type Index, type Mech, type Perspective, type Role } from "@/lib/atlas"

const allRoles = Object.fromEntries(ROLES.map((r) => [r.k, true])) as Record<Role, boolean>
const allMechs = Object.fromEntries(MECHS.map((m) => [m.k, true])) as Record<Mech, boolean>

export function MapPage({ atlas, ix, dark, persp, focus, sel, setSel }: {
  atlas: Atlas; ix: Index; dark: boolean; persp: Perspective | null
  focus: { core: Set<string>; near: Set<string> } | null
  sel: string | null; setSel: (id: string | null) => void
}) {
  const map = useRef<MapHandle>(null)
  const [roles, setRoles] = useState(allRoles)
  const [mechs, setMechs] = useState(allMechs)
  const [q, setQ] = useState("")
  const [scope, setScope] = useState<"all" | "sub">(() => (location.hash.includes("scope=sub") ? "sub" : "all"))
  const sub = useMemo(() => subOrgs(atlas), [atlas])
  const only = scope === "sub" ? sub : null
  const [path, setPath] = useState<string[] | null>(null)
  const [pane, setPane] = useState(false) // mobile filter pane
  // the heat map (dollars, by role) is the default; #map/view=map opens the geographic map directly
  const [view, setViewRaw] = useState<"geo" | "heat">(() => (location.hash.includes("view=map") ? "geo" : "heat"))
  const [hSize, setHSize] = useState<HeatSize>("usd")
  const [hGroup, setHGroup] = useState<HeatGroup>("role")
  const setView = (v: "geo" | "heat") => {
    setViewRaw(v)
    history.replaceState(null, "", v === "geo" ? "#map/view=map" : "#map")
  }
  const mobile = () => window.matchMedia("(max-width: 767px)").matches

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return atlas.orgs
      .filter((o) => roles[o.role])
      .filter((o) => !only || only.has(o.id))
      .filter((o) => !s || `${o.name} ${o.short ?? ""} ${o.city ?? ""}`.toLowerCase().includes(s))
      .sort((a, b) => {
        if (focus) {
          const ra = focus.core.has(a.id) ? 0 : focus.near.has(a.id) ? 1 : 2
          const rb = focus.core.has(b.id) ? 0 : focus.near.has(b.id) ? 1 : 2
          if (ra !== rb) return ra - rb
        }
        return ix.deg(b.id) - ix.deg(a.id) || a.name.localeCompare(b.name)
      })
  }, [atlas.orgs, roles, q, focus, ix, only])

  const mechCount = useMemo(() => {
    const c: Record<string, number> = {}
    for (const l of ix.links) c[KIND[l.kind].group] = (c[KIND[l.kind].group] ?? 0) + 1
    return c
  }, [ix])

  const pick = (id: string) => {
    setSel(id)
    setPath(null)
    setPane(false)
    const o = ix.org[id]
    if (o && view === "geo") map.current?.flyToOrg(o, mobile())
  }
  const pathSet = useMemo(() => (path ? new Set(path) : null), [path])

  const panel = (
    <div className="flex flex-col gap-5 p-4">
      {persp && <LensCard p={persp} compact />}
      <label className="relative block">
        <span className="sr-only">Search organizations</span>
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-text-3" aria-hidden />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search organizations"
          className="w-full h-10 pl-8 pr-3 bg-background border border-border text-[16px] md:text-[13px] placeholder:text-text-3 focus:outline-none focus:border-clay"
        />
      </label>
      <fieldset>
        <legend className="mono-xs text-text-3 mb-2">Program</legend>
        <div className="grid grid-cols-2 gap-px border border-border bg-border" role="radiogroup" aria-label="Program">
          {([["all", "All maritime", atlas.orgs.length], ["sub", "Submarine base", sub.size]] as const).map(([k, label, n]) => (
            <button key={k} type="button" role="radio" aria-checked={scope === k} onClick={() => setScope(k)}
              className={cn("press flex items-center justify-between gap-2 px-2.5 h-10 text-[13px] bg-card", scope === k ? "bg-clay-bg text-foreground font-medium" : "text-text-2 hover:text-foreground")}>
              <span className="truncate">{label}</span><span className="tnum text-text-3">{n}</span>
            </button>
          ))}
        </div>
        {scope === "sub" && <p className="text-[13px] text-text-3 mt-2">Submarine builders, suppliers, robotics vendors and funders: anyone in the submarine segment or tied to a submarine problem, plus their investors.</p>}
      </fieldset>
      <fieldset>
        <legend className="mono-xs text-text-3 mb-2">Who</legend>
        <p className="text-[13px] text-text-3 mb-2">Logo rings use these colors. Shapes mark organizations without a usable favicon.</p>
        <div className="grid grid-cols-1 gap-1">
          {ROLES.map((r) => {
            const n = atlas.orgs.filter((o) => o.role === r.k && (!only || only.has(o.id))).length
            return (
              <label key={r.k} className="flex items-center gap-2.5 py-1 cursor-pointer text-[13px]">
                <input type="checkbox" checked={roles[r.k]} onChange={(e) => setRoles({ ...roles, [r.k]: e.target.checked })} className="accent-[var(--clay)] size-4" />
                <Swatch role={r.k} />
                <span className="flex-1">{r.plural}</span>
                <span className="tnum text-text-3">{n}</span>
              </label>
            )
          })}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mono-xs text-text-3 mb-2">Connecting mechanism</legend>
        <div className="grid grid-cols-1 gap-1">
          {MECHS.map((m) => (
            <label key={m.k} className="flex items-center gap-2.5 py-1 cursor-pointer text-[13px]">
              <input type="checkbox" checked={mechs[m.k]} onChange={(e) => setMechs({ ...mechs, [m.k]: e.target.checked })} className="accent-[var(--clay)] size-4" />
              <MechLine m={m.k} />
              <span className="flex-1">{m.label} <span className="text-text-3">· {m.blurb}</span></span>
              <span className="tnum text-text-3">{mechCount[m.k] ?? 0}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <div className="mono-xs text-text-3 mb-2">Jump to</div>
        <div className="flex flex-wrap gap-1.5">
          {REGIONS.map((r, i) => (
            <button key={r.k} type="button" onClick={() => (map.current?.fitRegion(i), setPane(false))} className="press px-2 py-1 border border-border text-[13px] text-text-2 hover:text-foreground hover:border-text-3">{r.k}</button>
          ))}
        </div>
      </div>
      <div>
        <div className="mono-xs text-text-3 mb-1">Organizations · {list.length}</div>
        <ul className="-mx-2">
          {list.map((o) => {
            const off = focus && !focus.core.has(o.id) && !focus.near.has(o.id)
            return (
              <li key={o.id}>
                <button
                  type="button"
                  onClick={() => pick(o.id)}
                  aria-current={sel === o.id}
                  className={cn("press w-full flex items-center gap-2.5 px-2 py-1.5 text-left text-[13px] hover:bg-soft aria-[current=true]:bg-clay-bg", off && "opacity-45")}
                >
                  <OrgIcon org={o} />
                  <span className="flex-1 truncate">{o.name}</span>
                  {o.lat == null && <span className="mono-xs text-text-3">no pin</span>}
                  <span className="tnum text-text-3">{ix.deg(o.id)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )

  return (
    <div className="relative flex-1 min-h-0 flex">
      <aside aria-label="Map filters" className="hidden md:block w-[320px] flex-none border-r border-border bg-card overflow-y-auto">{panel}</aside>
      <div className="relative flex-1 min-w-0 flex flex-col">
        <div className="flex-none flex flex-wrap items-center gap-2 md:gap-3 px-2 md:px-3 py-1.5 min-h-12 border-b border-border bg-card">
          <button
            type="button"
            onClick={() => setPane(true)}
            className="md:hidden flex-none press inline-flex items-center gap-1.5 h-9 px-2.5 border border-border text-[13px] font-medium"
          >
            <SlidersHorizontal className="size-4" aria-hidden /> Filters
          </button>
          <Toggle label="View" value={view} onChange={setView} options={[["geo", "Map", <MapIcon key="m" className="size-3.5" aria-hidden />], ["heat", "Heat map", <LayoutGrid key="h" className="size-3.5" aria-hidden />]]} />
          {view === "heat" && (
            <>
              <Toggle label="Tile size" value={hSize} onChange={setHSize} options={[["links", "Links"], ["usd", "Dollars"]]} prefix="Size" />
              <Toggle label="Group by" value={hGroup} onChange={setHGroup} options={[["role", "Role"], ["segment", "Segment"]]} prefix="Group" />
            </>
          )}
        </div>
        <div className="relative flex-1 min-h-0">
        <MapView
          ref={map}
          ix={ix}
          dark={dark}
          roles={roles}
          only={only}
          mechs={mechs}
          sel={sel}
          focus={focus}
          path={pathSet}
          onSelect={pick}
          onBackground={() => (setSel(null), setPath(null))}
        />
        {view === "heat" && (
          <div className="absolute inset-0 z-[5]">
            <HeatMap ix={ix} dark={dark} roles={roles} mechs={mechs} only={only} q={q} focus={focus} sel={sel} size={hSize} group={hGroup} onSelect={pick} />
          </div>
        )}
        <div className={cn("hidden absolute left-3 bottom-8 z-10 bg-card/95 border border-border px-3 py-2 gap-4 text-[13px] text-text-2", view === "geo" && "md:flex")}>
          {MECHS.map((m) => <span key={m.k} className="flex items-center gap-1.5"><MechLine m={m.k} />{m.label}</span>)}
        </div>
        {sel && (
          <OrgDrawer atlas={atlas} ix={ix} id={sel} onSelect={pick} onClose={() => (setSel(null), setPath(null))} onPath={(ids) => {
            setPath(ids)
            if (ids) {
              const os = new Set<string>()
              for (const l of ix.links) if (ids.includes(l.id)) (os.add(l.source), os.add(l.target))
              map.current?.fitOrgs([...os].map((id) => ix.org[id]))
            }
          }} pathOn={!!path} />
        )}
        </div>
      </div>
      {pane && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div className="w-[88%] max-w-[360px] bg-card border-r border-border overflow-y-auto">
            <div className="flex items-center justify-between px-4 pt-4">
              <span className="mono-xs text-text-3">Filters & list</span>
              <button type="button" onClick={() => setPane(false)} aria-label="Close filters" className="press p-2 -m-2"><X className="size-5" /></button>
            </div>
            {panel}
          </div>
          <button type="button" aria-label="Close filters" className="flex-1 bg-black/50" onClick={() => setPane(false)} />
        </div>
      )}
    </div>
  )
}

function Toggle<T extends string>({ label, value, onChange, options, prefix }: {
  label: string; value: T; onChange: (v: T) => void; options: [T, string, React.ReactNode?][]; prefix?: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex-none flex items-center border border-border">
      {prefix && <span className="hidden lg:block mono-xs text-text-3 px-2">{prefix}</span>}
      {options.map(([v, text, icon]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className={cn("press inline-flex items-center gap-1.5 h-9 px-2.5 text-[13px] whitespace-nowrap", value === v ? "bg-clay-bg text-foreground font-medium" : "text-text-2 hover:text-foreground")}>
          {icon}{text}
        </button>
      ))}
    </div>
  )
}
