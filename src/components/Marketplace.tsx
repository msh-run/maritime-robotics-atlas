import { Count } from "./Count"
import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowRight, Plus, Search, Store, Trash2, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { FormFoot, Saved } from "./Directory"
import { Ext, OrgDrawer, OrgIcon, StatusTag, Swatch } from "./Shared"
import { OFFER_KINDS, OFFER_KIND, OFFER_STATUSES, ROLES, ROLE, addOffering, delOffering, type Atlas, type Index, type Offering, type OfferingKind, type Role } from "@/lib/atlas"

const field = "w-full h-10 px-3 bg-background border border-border text-[16px] md:text-[13px] placeholder:text-text-3 focus:outline-none focus:border-clay"
const chip = "press inline-flex items-center gap-2 h-9 px-3 border text-[13px] whitespace-nowrap"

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
  const [role, setRole] = useState<Role | "all">("all")
  const [kind, setKind] = useState<OfferingKind | "all">("all")
  const [store, setStore] = useState<string | null>(null)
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
    } else if (sub?.startsWith("org=")) (setRole("all"), setKind("all"), setQ(""), setStore(sub.slice(4)))
  }, [sub, nav])

  const all = useMemo(() => (atlas.offerings ?? []).filter((x) => ix.org[x.org_id]), [atlas.offerings, ix])
  const inRole = useMemo(() => all.filter((x) => role === "all" || ix.org[x.org_id].role === role), [all, role, ix])
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return inRole
      .filter((x) => !store || x.org_id === store)
      .filter((x) => kind === "all" || x.kind === kind)
      .filter((x) => {
        if (!s) return true
        const o = ix.org[x.org_id]
        return `${x.title} ${x.summary ?? ""} ${x.for_whom ?? ""} ${o.name} ${o.short ?? ""}`.toLowerCase().includes(s)
      })
  }, [inRole, store, kind, q, ix])

  const roleCount = (r: Role | "all") => (r === "all" ? all.length : all.filter((x) => ix.org[x.org_id].role === r).length)
  const kindCount = (k: OfferingKind) => inRole.filter((x) => (!store || x.org_id === store) && x.kind === k).length
  const sellers = useMemo(() => {
    const n: Record<string, number> = {}
    for (const x of inRole) n[x.org_id] = (n[x.org_id] ?? 0) + 1
    return Object.entries(n).sort((a, b) => b[1] - a[1] || ix.org[a[0]].name.localeCompare(ix.org[b[0]].name)).map(([id, c]) => ({ o: ix.org[id], c }))
  }, [inRole, ix])
  const sections = OFFER_KINDS.map((k) => ({ k, items: shown.filter((x) => x.kind === k.k) })).filter((s) => s.items.length)
  const storeOrg = store ? ix.org[store] : null
  const pickRole = (r: Role | "all") => (setRole(r), setStore(null), setKind("all"))

  return (
    <div className="relative flex-1 min-h-0">
      <div className="h-full overflow-y-auto">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-[32px] leading-tight font-semibold tracking-tight text-balance">What's in play across the maritime industrial base</h1>
              <p className="mt-2 max-w-[60ch] text-text-2 text-[16px] text-pretty">
                <Count v={all.length} /> listings from <Count v={new Set(all.map((x) => x.org_id)).size} /> organizations: products, software, services, shipyard capacity, programs, policy and capital.
                Each listing links to its public source. No prices are listed.
              </p>
            </div>
            <button type="button" disabled={!live} onClick={() => (setForm(!form), setErr(null), setOk(null))} title={live ? undefined : "Offline copy: adding is unavailable"}
              className="press inline-flex items-center gap-2 h-10 px-4 bg-clay text-on-clay hover:bg-clay-strong text-[13px] font-medium disabled:opacity-40">
              <Plus className="size-4" aria-hidden /> Add a listing
            </button>
          </div>
          {err && <p role="alert" className="mt-4 text-[13px] text-bad bg-bad-bg px-3 py-2">{err}</p>}
          {ok && <Saved msg={ok} onClose={() => setOk(null)} />}
          <div ref={formBox}>
          {form && live && (
            <OfferForm atlas={atlas} defaultOrg={store} onErr={setErr} onCancel={() => setForm(false)}
              onDone={(o) => (onChange((a) => ({ ...a, offerings: [...a.offerings, o] })), setForm(false), setStore(o.org_id), setKind("all"), setRole("all"), setOk(`“${o.title}” is now listed.`))} />
          )}
          </div>

          {/* role storefront tabs */}
          <div role="tablist" aria-label="Filter by role" className="mt-6 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            {([{ k: "all" as const, plural: "All roles" }, ...ROLES]).map((r) => {
              const on = role === r.k
              return (
                <button key={r.k} type="button" role="tab" aria-selected={on} onClick={() => pickRole(r.k)}
                  className={cn(chip, on ? "border-foreground bg-foreground text-background" : "border-border text-text-2 hover:text-foreground hover:border-text-3")}>
                  {r.k !== "all" && <Swatch role={r.k} />}
                  {r.plural}
                  <span className={cn("tnum mono-xs", on ? "opacity-70" : "text-text-3")}>{roleCount(r.k)}</span>
                </button>
              )
            })}
          </div>
          {role !== "all" && <p className="mt-2 text-[13px] text-text-3">{ROLE[role].blurb}</p>}

          {/* featured storefronts */}
          <section aria-label="Organizations" className="mt-6">
            <div className="flex items-baseline justify-between">
              <h2 className="mono-xs text-text-3">{role === "all" ? "Organizations" : ROLE[role].plural} · pick one to see its storefront</h2>
              {store && <button type="button" onClick={() => setStore(null)} className="press mono-xs text-clay hover:underline">Show all</button>}
            </div>
            <div className="mt-2 -mx-1 flex gap-2 overflow-x-auto px-1 pt-1 pb-2 scroll-px-1 [scrollbar-width:thin]">
              {sellers.map(({ o, c }) => {
                const on = store === o.id
                return (
                  <button key={o.id} type="button" aria-pressed={on} onClick={() => setStore(on ? null : o.id)} title={o.name}
                    className={cn("press flex-none w-[104px] h-[92px] flex flex-col items-center justify-center gap-1.5 border px-2 text-center",
                      on ? "border-clay bg-clay-bg" : "border-border bg-card hover:border-text-3")}>
                    <OrgIcon org={o} className="scale-[1.6] origin-center my-1" />
                    <span className="text-[12px] leading-tight font-medium line-clamp-2">{o.short || o.name}</span>
                    <span className="mono-xs text-text-3 tnum">{c} {c === 1 ? "listing" : "listings"}</span>
                  </button>
                )
              })}
            </div>
          </section>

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
                <button type="button" onClick={() => setStore(null)} aria-label="Close storefront" className="press grid place-items-center size-9 border border-border text-text-3 hover:text-foreground"><X className="size-4" /></button>
              </div>
            </div>
          )}

          {/* type filter + search */}
          <div className="mt-6 flex flex-wrap items-center gap-3 justify-between">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by listing type">
              <button type="button" aria-pressed={kind === "all"} onClick={() => setKind("all")}
                className={cn(chip, "h-8", kind === "all" ? "border-clay text-clay bg-clay-bg" : "border-border text-text-2 hover:text-foreground")}>All types</button>
              {OFFER_KINDS.map((k) => {
                const n = kindCount(k.k)
                if (!n) return null
                return (
                  <button key={k.k} type="button" aria-pressed={kind === k.k} onClick={() => setKind(kind === k.k ? "all" : k.k)}
                    className={cn(chip, "h-8", kind === k.k ? "border-clay text-clay bg-clay-bg" : "border-border text-text-2 hover:text-foreground")}>
                    {k.label}<span className="mono-xs text-text-3 tnum">{n}</span>
                  </button>
                )
              })}
            </div>
            <label className="relative w-full md:w-[280px]">
              <span className="sr-only">Search listings</span>
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-text-3" aria-hidden />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search listings, organizations or buyers" className={cn(field, "pl-8")} />
            </label>
          </div>

          {sections.length === 0 && (
            <p className="mt-10 text-text-2">No listings match. <button type="button" onClick={() => (setQ(""), setKind("all"), setStore(null))} className="press text-clay hover:underline">Clear filters</button></p>
          )}

          {sections.map(({ k, items }) => (
            <section key={k.k} className="mt-10" aria-labelledby={`mk-${k.k}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-2">
                <div>
                  <h2 id={`mk-${k.k}`} className="text-[22px] font-semibold tracking-tight">{k.label} <span className="text-text-3 font-normal tnum">{items.length}</span></h2>
                  <p className="text-[13px] text-text-2">{k.blurb}</p>
                </div>
                {kind === "all" && items.length > 3 && sections.length > 1 && (
                  <button type="button" onClick={() => setKind(k.k)} className="press mono-xs text-clay hover:underline inline-flex items-center gap-1">View only these <ArrowRight className="size-3.5" aria-hidden /></button>
                )}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((x) => <Card key={x.id} x={x} ix={ix} onOrg={setSel} onRemove={live && owner ? () => remove(x) : undefined} onStore={(id) => (setStore(id), window.scrollTo?.(0, 0))} />)}
              </div>
            </section>
          ))}

          <p className="mt-12 text-[13px] text-text-3 max-w-[58ch]">
            Listings describe what each organization publicly offers, funds, sets or buys, drawn from the cited sources. Statuses reflect those sources and may lag.
            The catalog deliberately leaves out prices and contract values; see each source for terms.
          </p>
        </div>
      </div>
      {sel && <OrgDrawer atlas={atlas} ix={ix} id={sel} onSelect={setSel} onClose={() => setSel(null)} />}
    </div>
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
