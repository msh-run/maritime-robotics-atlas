import { Count } from "./Count"
import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowRight, Check, ChevronDown, Plus, Search, Store, Trash2, X } from "lucide-react"
import { AnimatePresence, MotionConfig, motion } from "motion/react"
import { BlurFade } from "@/components/ui/blur-fade"
import { cn } from "@/lib/utils"
import { Chevron, More, Notes, Open } from "./Analytics"
import { FormFoot, Saved } from "./Directory"
import { Ext, OrgDrawer, OrgIcon, StatusTag } from "./Shared"
import { OFFER_KINDS, OFFER_KIND, OFFER_STATUSES, ROLES, ROLE, addOffering, delOffering, type Atlas, type Index, type Offering, type OfferingKind, type Role } from "@/lib/atlas"

const field = "w-full h-10 px-3 bg-background border border-border text-[16px] md:text-[13px] placeholder:text-text-3 focus:outline-none focus:border-clay"

/**
 * A browsable catalog of what each organization offers, funds, sets or buys.
 * Grouped by role and listing type; every listing links to its public source. Prices are never shown.
 */
export function Marketplace({ nav, sub, atlas, ix, live, owner, sel, setSel, onChange }: {
  nav?: number; sub: string | null; atlas: Atlas; ix: Index; live: boolean; owner: boolean; sel: string | null; setSel: (id: string | null) => void
  onChange: (fn: (a: Atlas) => Atlas) => void
}) {
  const [form, setForm] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const formBox = useRef<HTMLDivElement>(null)
  const remove = async (x: Offering) => {
    if (!confirm(`Remove the listing "${x.title}"?`)) return
    try {
      await delOffering(x.id)
      onChange((a) => ({ ...a, offerings: a.offerings.filter((o) => o.id !== x.id) }))
    } catch (e) { setErr((e as Error).message) }
  }
  // empty selection means no filter: every role, any organization
  const [roles, setRoles] = useState<Role[]>([])
  const [kind, setKind] = useState<OfferingKind | "all">("product")
  const storeBox = useRef<HTMLDivElement>(null)
  const [stores, setStores] = useState<string[]>([])
  // the storefront panel shows when exactly one organization is picked
  const store = stores.length === 1 ? stores[0] : null
  const [q, setQ] = useState("")
  // links from search and the Contribute menu: #marketplace/add, /org=<id>
  useEffect(() => {
    if (sub === "add") {
      setForm(true); setErr(null); setOk(null)
      // wait one commit so the form exists before moving focus into it
      setTimeout(() => {
        formBox.current?.scrollIntoView({ block: "center", behavior: "smooth" })
        formBox.current?.querySelector<HTMLElement>("input, select")?.focus({ preventScroll: true })
      }, 50)
    } else if (sub?.startsWith("org=")) (setRoles([]), setKind("all"), setQ(""), setStores([sub.slice(4)]))
  }, [sub, nav])

  const all = useMemo(() => (atlas.offerings ?? []).filter((x) => ix.org[x.org_id]), [atlas.offerings, ix])
  const inRole = useMemo(() => all.filter((x) => !roles.length || roles.includes(ix.org[x.org_id].role)), [all, roles, ix])
  // everything that matches the role, the storefront and the search, before the type filter, so each type tile shows its own count
  const pool = useMemo(() => {
    const s = q.trim().toLowerCase()
    return inRole
      .filter((x) => !stores.length || stores.includes(x.org_id))
      .filter((x) => {
        if (!s) return true
        const o = ix.org[x.org_id]
        return `${x.title} ${x.summary ?? ""} ${x.for_whom ?? ""} ${o.name} ${o.short ?? ""}`.toLowerCase().includes(s)
      })
  }, [inRole, stores, q, ix])

  const roleCount = (r: Role) => all.filter((x) => ix.org[x.org_id].role === r).length
  const kindCount = (k: OfferingKind) => pool.filter((x) => x.kind === k).length
  const kindMax = Math.max(1, ...OFFER_KINDS.map((k) => kindCount(k.k)))
  const sellers = useMemo(() => {
    const n: Record<string, number> = {}
    for (const x of inRole) n[x.org_id] = (n[x.org_id] ?? 0) + 1
    return Object.entries(n).sort((a, b) => b[1] - a[1] || ix.org[a[0]].name.localeCompare(ix.org[b[0]].name)).map(([id, c]) => ({ o: ix.org[id], c }))
  }, [inRole, ix])
  const sections = OFFER_KINDS.filter((k) => kind === "all" || k.k === kind).map((k) => ({ k, items: pool.filter((x) => x.kind === k.k) })).filter((s) => s.items.length)
  const storeOrg = store ? ix.org[store] : null
  // organizations outside the chosen roles drop out of the selection, so the two filters never contradict
  const pickRoles = (r: Role[]) => {
    setRoles(r)
    if (r.length) setStores((v) => v.filter((id) => r.includes(ix.org[id]?.role)))
  }
  const [allOrgs, setAllOrgs] = useState(false)
  const toggleStore = (id: string) => {
    setStores((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]))
    if (!stores.includes(id)) setKind("all")
  }
  // picked organizations outside the top five stay visible while the full list is closed
  const hiddenPicked = sellers.slice(5).filter(({ o }) => stores.includes(o.id))
  const orgChip = ({ o, c }: { o: Index["org"][string]; c: number }) => {
    const on = stores.includes(o.id)
    return (
      <li key={o.id}>
        <button type="button" aria-pressed={on} onClick={() => toggleStore(o.id)} title={`${o.name}: ${c} ${c === 1 ? "listing" : "listings"}`}
          className={cn("press inline-flex items-center gap-2 h-9 px-3 border text-[13px]", on ? "border-clay bg-clay-solid" : "border-border bg-card hover:border-text-3")}>
          <OrgIcon org={o} />{o.short || o.name}<span className="mono-xs text-text-3 tnum">{c}</span>
        </button>
      </li>
    )
  }
  const clear = () => (setQ(""), setRoles([]), setStores([]))
  const pickStore = (id: string) => {
    setStores([id])
    setKind("all")
    requestAnimationFrame(() => storeBox.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }))
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="relative flex-1 min-h-0">
      <div className="h-full overflow-y-auto">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-8 md:py-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mono text-text-3">Maritime Robotics Atlas marketplace: what organizations offer, fund or buy. No prices. Pick a type.</p>
              <h1 className="mt-3 text-[32px] md:text-[40px] leading-[1.05] font-semibold tracking-tight text-balance">
                <Count v={all.length} /> listings from <Count v={new Set(all.map((x) => x.org_id)).size} /> organizations
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {!live && <span className="mono-xs text-text-3">Offline copy: adding is unavailable.</span>}
              <button type="button" disabled={!live} onClick={() => (setForm(!form), setErr(null), setOk(null))}
                className="press inline-flex items-center gap-2 h-10 px-4 bg-clay text-on-clay hover:bg-clay-strong text-[13px] font-medium disabled:opacity-40">
                <Plus className="size-4" aria-hidden /> Add a listing
              </button>
            </div>
          </div>
          {err && <p role="alert" className="mt-4 text-[13px] text-bad bg-bad-bg px-3 py-2">{err}</p>}
          {ok && <Saved msg={ok} onClose={() => setOk(null)} />}
          <div ref={formBox}>
          {form && live && (
            <OfferForm atlas={atlas} defaultOrg={store} onErr={setErr} onCancel={() => setForm(false)}
              onDone={(o) => (onChange((a) => ({ ...a, offerings: [...a.offerings, o] })), setForm(false), setStores([o.org_id]), setKind("all"), setRoles([]), setOk(`“${o.title}” is now listed.`))} />
          )}
          </div>

          {/* the type filter doubles as the chart of what is on offer */}
          <BlurFade duration={0.3} className="mt-7">
            <div role="group" aria-label="Filter by listing type" className="grid grid-cols-2 md:grid-cols-4 gap-px bg-border border border-border">
              {OFFER_KINDS.map((k) => {
                const n = kindCount(k.k), on = kind === k.k
                return (
                  <button key={k.k} type="button" aria-pressed={on} title={k.blurb} onClick={() => setKind(on ? "all" : k.k)}
                    className={cn("press p-3 md:p-4 text-left bg-card hover:bg-secondary", on && "bg-clay-solid hover:bg-clay-solid", !on && (kind !== "all" || !n) && "text-text-3")}>
                    <span className="block text-[13px] leading-tight truncate">{k.label}</span>
                    <span className="mt-2 block text-[28px] leading-none font-semibold tracking-tight tnum">{n}</span>
                    <span className="mt-2.5 block h-1 bg-border" aria-hidden>
                      <span className="block h-full bg-clay transition-[width] duration-300 ease-(--ease-out)" style={{ width: `${(n / kindMax) * 100}%` }} />
                    </span>
                  </button>
                )
              })}
            </div>
          </BlurFade>

          <div className="mt-6 flex flex-wrap items-center gap-2 justify-between">
            <div className="flex flex-wrap gap-2 w-full md:w-auto">
              <MultiSelect label="Filter by role" all={`All roles (${all.length})`} noun="roles" value={roles} onChange={(v) => pickRoles(v as Role[])} className="md:w-[230px]"
                options={ROLES.map((r) => ({ v: r.k, label: r.plural, n: roleCount(r.k) }))} />
              <MultiSelect label="Filter by organization" all="Any organization" noun="organizations" value={stores} onChange={setStores} className="md:w-[260px]"
                options={sellers.map(({ o, c }) => ({ v: o.id, label: o.short || o.name, n: c }))} />
            </div>
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              {(roles.length > 0 || stores.length > 0 || q.trim()) && (
                <button type="button" onClick={clear} className="press glink text-[13px] text-text-2 hover:text-clay">Clear</button>
              )}
              <label className="relative flex-1 md:w-[300px]">
                <span className="sr-only">Search listings</span>
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-text-3" aria-hidden />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search listings, organizations or buyers" className={cn(field, "pl-8")} />
              </label>
            </div>
          </div>

          {/* every organization with a listing, largest first: five up front, the rest one click away */}
          <div className="mt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <span className="mono-xs text-text-3">{sellers.length} organizations with listings, most first</span>
              {sellers.length > 5 && (
                <button type="button" aria-expanded={allOrgs} onClick={() => setAllOrgs(!allOrgs)} className="press mono-xs text-clay hover:text-foreground inline-flex items-center gap-1.5">
                  {allOrgs ? "Show top 5" : `Show all ${sellers.length}`}<Chevron open={allOrgs} />
                </button>
              )}
            </div>
            <ul aria-label="Organizations with listings" className="mt-2 flex flex-wrap gap-2">
              {sellers.slice(0, 5).map(orgChip)}
              {!allOrgs && hiddenPicked.map(orgChip)}
            </ul>
            <Open open={allOrgs}>
              <ul aria-label="More organizations with listings" className="pt-2 flex flex-wrap gap-2">{sellers.slice(5).map(orgChip)}</ul>
            </Open>
          </div>

          <div ref={storeBox} className="scroll-mt-4">
          <Open open={!!storeOrg}>
            {storeOrg && (
            <div className="mt-4 border border-border bg-card p-4 flex flex-wrap items-start gap-4 justify-between">
              <div className="min-w-0 max-w-[80ch]">
                <div className="mono-xs text-text-3 flex items-center gap-2"><Store className="size-3.5" aria-hidden /> Storefront · {ROLE[storeOrg.role].label}</div>
                <h2 className="mt-1 text-[22px] font-semibold flex items-center gap-2.5"><OrgIcon org={storeOrg} />{storeOrg.name}</h2>
                <p className="mt-1 text-[13px] text-text-2">{all.filter((x) => x.org_id === storeOrg.id).length} listings{storeOrg.city ? ` · ${storeOrg.city}` : ""}. <Ext href={storeOrg.website}>Website</Ext></p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setSel(storeOrg.id)} className="press inline-flex items-center gap-2 h-9 px-3 bg-clay text-on-clay hover:bg-clay-strong text-[13px] font-medium">
                  Connections <ArrowRight className="size-4" aria-hidden />
                </button>
                <button type="button" onClick={() => setStores([])} aria-label="Close storefront" className="press grid place-items-center size-9 border border-border text-text-3 hover:text-foreground"><X className="size-4" /></button>
              </div>
            </div>
            )}
          </Open>
          </div>

          <AnimatePresence mode="wait" initial={false}>
          <motion.div key={kind} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}>
          {sections.length === 0 && (
            <div className="mt-6 border border-border px-4 py-10 text-center">
              <p className="text-text-2">No {kind === "all" ? "listings" : OFFER_KIND[kind].label.toLowerCase()} match.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {kind !== "all" && pool.length > 0 && <button type="button" onClick={() => setKind("all")} className="press h-9 px-3 border border-border text-[13px] hover:border-clay">Show {pool.length} in other types</button>}
                <button type="button" onClick={clear} className="press h-9 px-3 border border-border text-[13px] hover:border-text-3">Clear filters</button>
              </div>
            </div>
          )}
          {sections.map(({ k, items }) => (
            <Section key={k.k} title={k.label} items={items} cap={kind === "all" ? 3 : 9} onAll={kind === "all" && sections.length > 1 ? () => setKind(k.k) : undefined}
              render={(x) => <Card key={x.id} x={x} ix={ix} onOrg={setSel} onRemove={live && owner ? () => remove(x) : undefined} onStore={pickStore} />} />
          ))}
          </motion.div>
          </AnimatePresence>

          <div className="mt-10 border-t border-border">
            <More label="Method">
              <Notes>
                <li>Listings cover products, software, services, shipyard capacity, programs, policy and capital. Each listing links to its public source.</li>
                <li>Listings describe what each organization publicly offers, funds, sets or buys, drawn from the cited sources. Statuses reflect those sources and may lag.</li>
                <li>The catalog deliberately leaves out prices and contract values; see each source for terms.</li>
              </Notes>
            </More>
          </div>
        </div>
      </div>
      {sel && <OrgDrawer atlas={atlas} ix={ix} id={sel} onSelect={setSel} onClose={() => setSel(null)} />}
    </div>
    </MotionConfig>
  )
}

/** One listing type: a heading with its count, the first cards, and the rest one click away. */
/** A dropdown that takes several choices. Nothing ticked means no filter. */
function MultiSelect({ label, all, noun, options, value, onChange, className }: {
  label: string; all: string; noun: string; options: { v: string; label: string; n: number }[]; value: string[]; onChange: (v: string[]) => void; className?: string
}) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); box.current?.querySelector("button")?.focus() } }
    document.addEventListener("pointerdown", out)
    document.addEventListener("keydown", esc)
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc) }
  }, [open])
  const picked = options.filter((o) => value.includes(o.v))
  const text = !picked.length ? all : picked.length === 1 ? `${picked[0].label} (${picked[0].n})` : `${picked.length} ${noun}`
  return (
    <div ref={box} className={cn("relative w-full", className)}>
      <button type="button" aria-haspopup="true" aria-expanded={open} aria-label={`${label}: ${text}`} onClick={() => setOpen(!open)}
        className={cn(field, "flex items-center justify-between gap-2 text-left", picked.length > 0 && "border-clay")}>
        <span className="truncate">{text}</span>
        <ChevronDown className={cn("size-4 flex-none text-text-3 transition-transform duration-150", open && "rotate-180")} aria-hidden />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="group" aria-label={label} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
            className="absolute z-30 left-0 top-full mt-1 w-full min-w-[240px] max-h-[320px] overflow-y-auto overscroll-contain border border-border bg-card shadow-lg">
            <div className="sticky top-0 flex items-center justify-between gap-2 px-3 h-9 bg-card border-b border-border">
              <span className="mono-xs text-text-3 tnum">{picked.length ? `${picked.length} picked` : "Pick any number"}</span>
              {picked.length > 0 && <button type="button" onClick={() => onChange([])} className="press mono-xs text-clay hover:text-foreground">Clear</button>}
            </div>
            {options.map((o) => {
              const on = value.includes(o.v)
              return (
                <label key={o.v} className={cn("flex items-center gap-2.5 px-3 min-h-10 md:min-h-9 text-[15px] md:text-[13px] cursor-pointer hover:bg-secondary", !o.n && "text-text-3")}>
                  <input type="checkbox" checked={on} onChange={() => onChange(on ? value.filter((v) => v !== o.v) : [...value, o.v])} className="peer sr-only" />
                  <span className={cn("grid place-items-center size-4 flex-none border peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-clay", on ? "bg-clay border-clay text-on-clay" : "border-text-3")} aria-hidden>
                    {on && <Check className="size-3" strokeWidth={3} />}
                  </span>
                  <span className="flex-1 truncate">{o.label}</span>
                  <span className="mono-xs text-text-3 tnum">{o.n}</span>
                </label>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Section({ title, items, cap, onAll, render }: { title: string; items: Offering[]; cap: number; onAll?: () => void; render: (x: Offering) => React.ReactNode }) {
  const [all, setAll] = useState(false)
  const rest = items.slice(cap)
  const grid = "grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
  return (
    <section className="mt-8" aria-label={title}>
      <h2 className="flex items-baseline justify-between gap-3 border-b border-border pb-2 text-[22px] font-semibold tracking-tight">
        {title}<span className="text-text-3 font-normal tnum">{items.length}</span>
      </h2>
      <div className={cn(grid, "mt-4")}>{items.slice(0, cap).map(render)}</div>
      {!onAll && <Open open={all}><div className={cn(grid, "pt-3")}>{rest.map(render)}</div></Open>}
      {rest.length > 0 && (
        <button type="button" aria-expanded={onAll ? undefined : all} onClick={onAll ?? (() => setAll(!all))} className="press mono mt-4 inline-flex items-center gap-1.5 text-text-2 hover:text-foreground">
          {onAll ? <>Show all {items.length}<ArrowRight className="size-3.5" aria-hidden /></> : <>{all ? `Show first ${cap}` : `Show ${rest.length} more`}<Chevron open={all} /></>}
        </button>
      )}
    </section>
  )
}

function Card({ x, ix, onOrg, onStore, onRemove }: { x: Offering; ix: Index; onOrg: (id: string) => void; onStore: (id: string) => void; onRemove?: () => void }) {
  const o = ix.org[x.org_id]
  return (
    <article className="flex flex-col border border-border bg-card p-4 hover:border-text-3 transition-colors">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => onStore(o.id)} className="press min-w-0 inline-flex items-center gap-2 text-[13px] text-text-2 hover:text-foreground" title={`${o.name} storefront`}>
          <OrgIcon org={o} /><span className="truncate">{o.short || o.name}</span>
        </button>
        <StatusTag s={x.status} />
      </div>
      <div className="mt-3 mono-xs text-text-3 flex items-center gap-2">
        {OFFER_KIND[x.kind].label}
        {x.added_on_site && <span className="px-1.5 py-0.5 bg-clay-bg text-clay">Added by a visitor</span>}
        {onRemove && (
          <button type="button" onClick={onRemove} aria-label={`Remove ${x.title}`} title="Remove this listing" className="press ml-auto grid place-items-center size-7 text-text-3 hover:text-bad">
            <Trash2 className="size-3.5" />
          </button>
        )}
      </div>
      <h3 className="mt-1 text-[16px] leading-snug font-semibold text-balance">{x.title}</h3>
      {x.summary && <p className="mt-1.5 text-[13px] text-text-2 text-pretty">{x.summary}</p>}
      {x.for_whom && <p className="mt-2 text-[13px]"><span className="text-text-3">For </span>{x.for_whom}</p>}
      <div className="mt-auto pt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-[13px]">
        <span className="inline-flex items-center gap-3 min-w-0">
          <Ext href={x.source_url} className="truncate max-w-[180px]" />
          {x.page_url && <Ext href={x.page_url}>Official page</Ext>}
        </span>
        <button type="button" onClick={() => onOrg(o.id)} className="press inline-flex items-center gap-1 text-clay hover:underline">Connections <ArrowRight className="size-3.5" aria-hidden /></button>
      </div>
    </article>
  )
}

function OfferForm({ atlas, defaultOrg, onDone, onErr, onCancel }: { atlas: Atlas; defaultOrg: string | null; onDone: (o: Offering) => void; onErr: (e: string | null) => void; onCancel: () => void }) {
  const [busy, setBusy] = useState(false)
  const opts = [...atlas.orgs].sort((a, b) => a.name.localeCompare(b.name))
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    if (/\$/.test(`${f.title}${f.summary}${f.for_whom}`)) return onErr("Please leave out prices and dollar figures.")
    setBusy(true); onErr(null)
    try { onDone(await addOffering(f)) } catch (x) { onErr((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="mt-5 border border-border bg-card p-4 grid md:grid-cols-3 gap-3" aria-label="Add a listing">
      <p className="md:col-span-3 text-[13px] text-text-2">Add something an organization offers, funds, sets or buys. A public source link is required, and prices or dollar figures are not allowed. The organization must already be in the Directory. Only the site owner can remove listings.</p>
      <label className="text-[13px]">Organization<select name="org_id" required defaultValue={defaultOrg ?? undefined} className={cn(field, "mt-1")}>{opts.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
      <label className="text-[13px]">Type<select name="kind" required className={cn(field, "mt-1")}>{OFFER_KINDS.map((k) => <option key={k.k} value={k.k}>{k.label}</option>)}</select></label>
      <label className="text-[13px]">Status<select name="status" required className={cn(field, "mt-1")}>{OFFER_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
      <label className="md:col-span-3 text-[13px]">Listing title<input name="title" required maxLength={160} placeholder="e.g. Robotic weld inspection cell" className={cn(field, "mt-1")} /></label>
      <label className="md:col-span-2 text-[13px]">What it is<input name="summary" maxLength={600} className={cn(field, "mt-1")} /></label>
      <label className="text-[13px]">Who it's for<input name="for_whom" maxLength={200} placeholder="e.g. Repair yards" className={cn(field, "mt-1")} /></label>
      <label className="md:col-span-2 text-[13px]">Source URL (required)<input name="source_url" type="url" required placeholder="https://" className={cn(field, "mt-1")} /></label>
      <label className="text-[13px]">Official page<input name="page_url" type="url" placeholder="https://" className={cn(field, "mt-1")} /></label>
      <FormFoot busy={busy} label="Save listing" onCancel={onCancel} />
    </form>
  )
}
