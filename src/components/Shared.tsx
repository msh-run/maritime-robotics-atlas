import { useMemo } from "react"
import { ArrowRight, ArrowUpRight, ChevronDown, ChevronUp, X } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  KIND, MECH, MECHS, OFFER_KIND, ROLE, SEGMENT_LABEL, statusTone, STANCES, chain, host, logoUrl, safeUrl, usd,
  type Atlas, type Index, type Link, type Org, type Perspective, type Role,
} from "@/lib/atlas"

export function Swatch({ role, className }: { role: Role; className?: string }) {
  return (
    <span aria-hidden className={cn("sw om", role, className)} style={{ ["--c" as string]: `var(--r-${role})` }}>
      <i />
    </span>
  )
}

/** An organization's favicon in a ring of its role color, or the role shape when there is no favicon. */
export function OrgIcon({ org, className }: { org: Pick<Org, "id" | "role">; className?: string }) {
  const logo = logoUrl(org.id)
  if (!logo) return <Swatch role={org.role} className={className} />
  return (
    <span aria-hidden className={cn("sw om logo", org.role, className)} style={{ ["--c" as string]: `var(--r-${org.role})` }}>
      <img src={logo} alt="" loading="lazy" draggable={false} />
    </span>
  )
}

export function MechLine({ m }: { m: keyof typeof MECH }) {
  const x = MECH[m]
  return (
    <svg aria-hidden width="22" height="8" className="flex-none">
      <line x1="1" y1="4" x2="21" y2="4" stroke={x.color} strokeWidth="2" strokeDasharray={x.dash ? "3 3" : undefined} />
    </svg>
  )
}

export function Ext({ href, children, className }: { href: string | null | undefined; children?: React.ReactNode; className?: string }) {
  const u = safeUrl(href)
  if (!u) return null
  return (
    <a href={u} target="_blank" rel="noopener noreferrer" className={cn("glink inline-flex items-center gap-1 text-text-2 hover:text-foreground", className)}>
      {children ?? host(u)}
      <ArrowUpRight className="size-3.5 flex-none" aria-hidden />
    </a>
  )
}

export function StatusTag({ s }: { s: string }) {
  const tone = statusTone(s)
  return <span className={cn("mono-xs px-1.5 py-0.5 whitespace-nowrap", tone === "watch" ? "bg-watch-bg text-watch" : tone === "info" ? "bg-info-bg text-info" : "bg-good-bg text-good")}>{s}</span>
}

export function Evidence({ e }: { e: Link["evidence"] }) {
  return (
    <span className={cn("mono-xs px-1.5 py-0.5", e === "assessment" ? "bg-watch-bg text-watch" : e === "announced" ? "bg-info-bg text-info" : "bg-clay-bg text-clay")}>
      {e}
    </span>
  )
}

/** "View as" bar: pick whose eyes to see the system through. */
export function PerspectiveBar({ atlas, value, onChange }: { atlas: Atlas; value: string; onChange: (v: string) => void }) {
  const opts = [{ id: "all", label: "Whole system" }, ...atlas.perspectives.map((p) => ({ id: p.id, label: p.label }))]
  return (
    <div className="flex items-center gap-3 overflow-x-auto px-4 md:px-6 py-2 border-b border-border bg-background [scrollbar-width:none]">
      <span className="mono-xs text-text-3 flex-none">View as</span>
      <div role="radiogroup" aria-label="Perspective" className="flex gap-1.5">
        {opts.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            onClick={() => onChange(o.id)}
            className={cn(
              "press whitespace-nowrap px-2.5 py-1.5 text-[13px] border transition-colors",
              value === o.id ? "border-clay bg-clay-bg text-foreground" : "border-border text-text-2 hover:text-foreground hover:border-text-3",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function LensCard({ p, compact }: { p: Perspective; compact?: boolean }) {
  return (
    <div className="border border-border bg-card p-4 space-y-3">
      <div>
        <div className="mono-xs text-clay">Seen as {p.label}</div>
        <p className="mt-1.5 text-[16px] leading-snug font-medium text-pretty">"{p.question}"</p>
      </div>
      {!compact && (
        <>
          <div>
            <div className="mono-xs text-text-3 mb-1">Goals</div>
            <ul className="space-y-1 text-[13px] text-text-2">{p.goals.map((g) => <li key={g}>· {g}</li>)}</ul>
          </div>
          <div>
            <div className="mono-xs text-text-3 mb-1">Watches</div>
            <ul className="space-y-1 text-[13px] text-text-2">{p.watch.map((g) => <li key={g}>· {g}</li>)}</ul>
          </div>
        </>
      )}
      <div>
        <div className="mono-xs text-text-3 mb-1 flex items-center gap-2">Moves <span className="bg-watch-bg text-watch px-1.5 py-0.5">Assessment</span></div>
        <p className="text-[13px] text-text-2 text-pretty">{p.moves.replace(/\s*Assessment\.?$/, "")}</p>
      </div>
    </div>
  )
}

function LinkRow({ l, me, ix, onSelect }: { l: Link; me: string; ix: Index; onSelect: (id: string) => void }) {
  const out = l.source === me
  const other = ix.org[out ? l.target : l.source]
  return (
    <li className="py-3 border-t border-border first:border-t-0">
      <div className="flex items-start justify-between gap-3">
        <button type="button" onClick={() => onSelect(other.id)} className="press text-left flex items-center gap-2 min-w-0 hover:text-clay">
          <OrgIcon org={other} />
          <span className="font-medium truncate">{other.name}</span>
        </button>
        <span className="mono-xs text-text-3 flex-none">{out ? "to" : "from"}</span>
      </div>
      <div className="mt-1 text-[13px] text-text-2">
        <span className="text-foreground">{KIND[l.kind].label}:</span> {l.label}
        {l.amount_usd ? <span className="tnum text-foreground"> · {usd(l.amount_usd)}</span> : null}
        {l.date_label ? <span className="text-text-3"> · {l.date_label}</span> : null}
      </div>
      {l.detail && <p className="mt-1 text-[13px] text-text-3 text-pretty">{l.detail}</p>}
      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[13px]">
        <Evidence e={l.evidence} />
        <Ext href={l.source_url} />
      </div>
    </li>
  )
}

/** Detail drawer for one organization: who it is, how it connects, and its chain to the Navy. */
/**
 * `peek` applies to phones only: the sheet shows just its header and a "View details" row, so the view behind it
 * (the network graph) stays visible. `onPeek` switches between that and the full sheet. Wider screens ignore both.
 */
export function OrgDrawer({ atlas, ix, id, onSelect, onClose, onPath, pathOn, peek, onPeek }: {
  atlas: Atlas; ix: Index; id: string; onSelect: (id: string) => void; onClose: () => void
  onPath?: (ids: string[] | null) => void; pathOn?: boolean
  peek?: boolean; onPeek?: (peek: boolean) => void
}) {
  const o: Org | undefined = ix.org[id]
  const links = useMemo(() => ix.byOrg[id] ?? [], [ix, id])
  const navy = useMemo(() => (o && ix.org.navy && id !== "navy" ? chain(ix, id, "navy", (l) => l.kind === "oversight") ?? chain(ix, id, "navy") : null), [ix, id, o])
  const probs = atlas.problem_orgs.filter((p) => p.org_id === id)
  const offers = (atlas.offerings ?? []).filter((x) => x.org_id === id)
  if (!o) return null
  const grouped = MECHS.map((m) => ({ m, ls: links.filter((l) => KIND[l.kind].group === m.k) })).filter((g) => g.ls.length)

  const steps: string[] = [id]
  if (navy) for (const l of navy) steps.push(l.source === steps[steps.length - 1] ? l.target : l.source)

  return (
    <aside
      aria-label={`${o.name} details`}
      className="absolute z-20 inset-x-0 bottom-0 max-h-[min(72dvh,100%)] md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[420px] bg-card border-t md:border-t-0 md:border-l border-border flex flex-col shadow-[0_-8px_24px_rgba(0,0,0,.25)] md:shadow-none"
    >
      <div className="flex items-start justify-between gap-3 p-4 border-b border-border">
        <div className="min-w-0">
          <div className={cn("mono-xs text-text-3 flex items-center gap-2 mb-1.5", peek && "max-md:hidden")}><Swatch role={o.role} />{ROLE[o.role].label}{o.segment ? ` · ${SEGMENT_LABEL[o.segment] ?? o.segment}` : ""}</div>
          <h2 className="flex items-center gap-2.5 text-[22px] leading-tight font-semibold text-balance">
            {logoUrl(o.id) && <img src={logoUrl(o.id)!} alt="" className="size-8 flex-none rounded-full bg-white p-0.5 object-contain" style={{ border: `2px solid var(--r-${o.role})` }} />}
            {o.name}
          </h2>
          {o.city && <div className={cn("text-[13px] text-text-3 mt-0.5", peek && "max-md:hidden")}>{o.city}{o.country && o.country !== "US" ? `, ${o.country}` : ""}</div>}
        </div>
        <button type="button" onClick={onClose} aria-label="Close details" className="press p-2 -m-1 text-text-3 hover:text-foreground"><X className="size-5" /></button>
      </div>
      {onPeek && (
        <button
          type="button"
          onClick={() => onPeek(!peek)}
          aria-expanded={!peek}
          className="press md:hidden flex min-h-11 items-center justify-between gap-3 border-b border-border px-4 text-[13px] text-text-2 hover:text-foreground"
        >
          <span>{links.length} {links.length === 1 ? "connection" : "connections"} highlighted</span>
          <span className="mono-xs flex items-center gap-1.5 text-clay">
            {peek ? "View details" : "Back to map"}
            {peek ? <ChevronUp className="size-4" aria-hidden /> : <ChevronDown className="size-4" aria-hidden />}
          </span>
        </button>
      )}
      <div className={cn("overflow-y-auto overscroll-contain p-4 space-y-6", peek && "max-md:hidden")}>
        {o.summary && <p className="text-[16px] text-text-2 text-pretty">{o.summary}</p>}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
          <Ext href={o.website}>Website</Ext>
          {o.sources.slice(0, 3).map((s) => <Ext key={s} href={s} />)}
        </div>

        {offers.length > 0 && (
          <section>
            <h3 className="mono-xs text-text-3">In the marketplace · {offers.length}</h3>
            <ul className="mt-2 space-y-2">
              {offers.map((x) => (
                <li key={x.id} className="border border-border p-2.5">
                  <div className="mono-xs text-text-3">{OFFER_KIND[x.kind].label}</div>
                  <div className="font-medium text-[13px] mt-0.5">{x.title}</div>
                  <div className="mt-1 flex items-center gap-3 text-[13px]"><StatusTag s={x.status} /><Ext href={x.source_url} /></div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {navy && navy.length > 0 && (
          <section>
            <div className="flex items-center justify-between">
              <h3 className="mono-xs text-text-3">Path to the Navy · {navy.length} {navy.length === 1 ? "step" : "steps"}</h3>
              {onPath && (
                <button type="button" onClick={() => onPath(pathOn ? null : navy.map((l) => l.id))} className="press mono-xs text-clay hover:underline">
                  {pathOn ? "Clear" : "Show on map"}
                </button>
              )}
            </div>
            <ol className="mt-2 space-y-0">
              {navy.map((l, i) => {
                const a = ix.org[steps[i]]
                const b = ix.org[steps[i + 1]]
                return (
                  <li key={l.id} className="grid grid-cols-[14px_1fr] gap-x-3">
                    <OrgIcon org={a} className="mt-0.5" />
                    <div className="pb-3 border-l border-border -ml-[20px] pl-[20px]">
                      <button type="button" onClick={() => onSelect(a.id)} className="press font-medium hover:text-clay text-left">{a.short || a.name}</button>
                      <div className="text-[13px] text-text-2 flex items-center gap-1.5 flex-wrap">
                        <ArrowRight className="size-3.5 text-text-3" aria-hidden /> {KIND[l.kind].label.toLowerCase()}: {l.label}{l.amount_usd ? ` · ${usd(l.amount_usd)}` : ""}
                      </div>
                      {i === navy.length - 1 && (
                        <div className="mt-2 flex items-center gap-2"><OrgIcon org={b} /><button type="button" onClick={() => onSelect(b.id)} className="press font-medium hover:text-clay">{b.short || b.name}</button></div>
                      )}
                    </div>
                  </li>
                )
              })}
            </ol>
          </section>
        )}

        {probs.length > 0 && (
          <section>
            <h3 className="mono-xs text-text-3">Problems it touches</h3>
            <ul className="mt-2 space-y-2">
              {probs.map((p) => {
                const pr = atlas.problems.find((x) => x.id === p.problem_id)
                if (!pr) return null
                return (
                  <li key={p.problem_id} className="text-[13px]">
                    <a href={`#problems/${pr.id}`} className="font-medium hover:text-clay">{pr.title}</a>
                    <span className="text-text-3"> · {STANCES.find((s) => s.k === p.stance)?.label}</span>
                    {p.note && <p className="text-text-2 text-pretty">{p.note}</p>}
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        <section>
          <h3 className="mono-xs text-text-3">Connections · {links.length}</h3>
          {grouped.map((g) => (
            <div key={g.m.k} className="mt-3">
              <div className="flex items-center gap-2 text-[13px] font-medium"><MechLine m={g.m.k} />{g.m.label} <span className="text-text-3 tnum">{g.ls.length}</span></div>
              <ul className="mt-1">{g.ls.map((l) => <LinkRow key={l.id} l={l} me={id} ix={ix} onSelect={onSelect} />)}</ul>
            </div>
          ))}
          {!links.length && <p className="mt-2 text-[13px] text-text-3">No connections recorded yet. Add one in the Directory.</p>}
        </section>
      </div>
    </aside>
  )
}
