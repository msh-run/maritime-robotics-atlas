import { Count } from "./Count"
import { useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, MotionConfig, motion } from "motion/react"
import { ArrowDown, ArrowUpDown, Check, Plus, Search, Trash2, X } from "lucide-react"
import { BlurFade } from "@/components/ui/blur-fade"
import { cn } from "@/lib/utils"
import { Segmented } from "./Segmented"
import { Evidence, Ext, OrgDrawer, OrgIcon, Swatch } from "./Shared"
import { KINDS, KIND, ROLES, ROLE, subOrgs, addLink, addOrg, delLink, delOrg, roleColor, usd, type Atlas, type Index, type Link, type Org, type Role } from "@/lib/atlas"

const field = "w-full h-10 px-3 bg-background border border-border text-[16px] md:text-[13px] placeholder:text-text-3 focus:outline-none focus:border-clay"

export function Directory({ nav, sub, atlas, ix, live, owner, sel, setSel, onChange }: {
  nav?: number; sub: string | null; atlas: Atlas; ix: Index; live: boolean; owner: boolean; sel: string | null; setSel: (id: string | null) => void
  onChange: (fn: (a: Atlas) => Atlas) => void
}) {
  const [tab, setTab] = useState<"orgs" | "links">("orgs")
  const [role, setRole] = useState<Role | "all">("all")
  const [q, setQ] = useState("")
  const [scope, setScope] = useState<"all" | "sub">("all")
  const subSet = useMemo(() => subOrgs(atlas), [atlas])
  const [form, setForm] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const formBox = useRef<HTMLDivElement>(null)
  // links from search and the Contribute menu: #directory/add, /add-link, /org=<id>, /q=<text>
  useEffect(() => {
    if (!sub) return
    if (sub === "add" || sub === "add-link") {
      setTab(sub === "add" ? "orgs" : "links"); setForm(true); setErr(null); setOk(null)
      // wait one commit so the form exists before moving focus into it
      setTimeout(() => {
        formBox.current?.scrollIntoView({ block: "center", behavior: "smooth" })
        formBox.current?.querySelector<HTMLElement>("input, select")?.focus({ preventScroll: true })
      }, 50)
    } else if (sub.startsWith("org=")) setSel(sub.slice(4))
    else if (sub.startsWith("q=")) (setTab("orgs"), setRole("all"), setQ(sub.slice(2)))
  }, [sub, nav]) // eslint-disable-line react-hooks/exhaustive-deps

  const [orgSort, setOrgSort] = useState<"name" | "links">("name")
  const [linkSort, setLinkSort] = useState<"atlas" | "amount">("atlas")
  // everything that matches the program and the search, before the role filter, so each role tile can show its own count
  const orgPool = useMemo(() => {
    const s = q.trim().toLowerCase()
    return atlas.orgs
      .filter((o) => scope === "all" || subSet.has(o.id))
      .filter((o) => !s || `${o.name} ${o.short ?? ""} ${o.city ?? ""} ${o.summary ?? ""}`.toLowerCase().includes(s))
  }, [atlas.orgs, q, scope, subSet])
  const linkPool = useMemo(() => {
    const s = q.trim().toLowerCase()
    return ix.links.filter((l) => {
      if (scope === "sub" && !(subSet.has(l.source) && subSet.has(l.target))) return false
      return !s || `${ix.org[l.source].name} ${ix.org[l.target].name} ${l.label} ${l.detail ?? ""}`.toLowerCase().includes(s)
    })
  }, [ix, q, scope, subSet])
  const orgs = useMemo(() => orgPool
    .filter((o) => role === "all" || o.role === role)
    .sort((a, b) => (orgSort === "links" ? ix.deg(b.id) - ix.deg(a.id) : 0) || a.name.localeCompare(b.name)),
  [orgPool, role, orgSort, ix])
  const links = useMemo(() => {
    const l = linkPool.filter((x) => role === "all" || ix.org[x.source].role === role || ix.org[x.target].role === role)
    return linkSort === "amount" ? [...l].sort((a, b) => (b.amount_usd ?? -1) - (a.amount_usd ?? -1)) : l
  }, [linkPool, role, linkSort, ix])
  const facet = (r: Role) => tab === "orgs"
    ? orgPool.filter((o) => o.role === r).length
    : linkPool.filter((l) => ix.org[l.source].role === r || ix.org[l.target].role === r).length
  const facetMax = Math.max(1, ...ROLES.map((r) => facet(r.k)))
  const maxDeg = Math.max(1, ...atlas.orgs.map((o) => ix.deg(o.id)))
  const shown = tab === "orgs" ? orgs.length : links.length
  const all = tab === "orgs" ? atlas.orgs.length : ix.links.length
  const filtered = role !== "all" || scope !== "all" || q.trim() !== ""
  const nm = (id: string) => ix.org[id].short || ix.org[id].name

  const removeOrg = async (o: Org) => {
    if (!confirm(`Delete ${o.name} and its ${ix.deg(o.id)} connections? This can't be undone.`)) return
    try {
      await delOrg(o.id)
      onChange((a) => ({ ...a, orgs: a.orgs.filter((x) => x.id !== o.id), links: a.links.filter((l) => l.source !== o.id && l.target !== o.id), problem_orgs: a.problem_orgs.filter((p) => p.org_id !== o.id), offerings: a.offerings.filter((x) => x.org_id !== o.id) }))
      if (sel === o.id) setSel(null)
    } catch (e) { setErr((e as Error).message) }
  }
  const removeLink = async (l: Link) => {
    if (!confirm(`Delete the connection "${l.label}"?`)) return
    try {
      await delLink(l.id)
      onChange((a) => ({ ...a, links: a.links.filter((x) => x.id !== l.id) }))
    } catch (e) { setErr((e as Error).message) }
  }

  const th = "px-3 py-2.5 font-normal"
  const sortBtn = (label: string, on: boolean, toggle: () => void, right = false) => (
    <button type="button" onClick={toggle} className={cn("press mono-xs inline-flex items-center gap-1.5 hover:text-foreground", on && "text-foreground", right && "flex-row-reverse")}>
      {label}{on ? <ArrowDown className="size-3 text-clay" aria-hidden /> : <ArrowUpDown className="size-3" aria-hidden />}
    </button>
  )

  return (
    <MotionConfig reducedMotion="user">
    <div className="relative flex-1 min-h-0">
      <div className="h-full overflow-y-auto">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-8 md:py-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mono text-text-3">Maritime Robotics Atlas directory: every entry carries a public source. Find one, or add one.</p>
              <h1 className="mt-3 text-[32px] md:text-[40px] leading-[1.05] font-semibold tracking-tight text-balance"><Count v={atlas.orgs.length} /> organizations, <Count v={ix.links.length} /> connections</h1>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {(!live || owner) && <span className="mono-xs text-text-3">{live ? "Owner mode: you can delete entries." : "Offline copy: editing is unavailable."}</span>}
              <button type="button" disabled={!live} onClick={() => (setForm(!form), setErr(null), setOk(null))} className="press inline-flex items-center gap-2 h-10 px-4 bg-clay text-on-clay hover:bg-clay-strong text-[13px] font-medium disabled:opacity-40">
                <Plus className="size-4" aria-hidden /> {tab === "orgs" ? "Add organization" : "Add connection"}
              </button>
            </div>
          </div>
          {err && <p role="alert" className="mt-4 text-[13px] text-bad bg-bad-bg px-3 py-2">{err}</p>}
          {ok && <Saved msg={ok} onClose={() => setOk(null)} />}
          <div ref={formBox}>
          {form && live && (tab === "orgs"
            ? <OrgForm onCancel={() => setForm(false)} onDone={(o) => (onChange((a) => ({ ...a, orgs: [...a.orgs, o] })), setForm(false), setOk(`${o.name} is now in the directory.`), setSel(o.id))} onErr={setErr} />
            : <LinkForm atlas={atlas} onCancel={() => setForm(false)} onDone={(l) => (onChange((a) => ({ ...a, links: [...a.links, l] })), setForm(false), setOk(`Connection saved: ${l.label}.`))} onErr={setErr} />)}
          </div>

          {/* the role filter doubles as the chart of what the directory holds */}
          <BlurFade duration={0.3} className="mt-7">
            <div role="group" aria-label="Filter by role" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-px bg-border border border-border">
              {ROLES.map((r) => {
                const n = facet(r.k), on = role === r.k
                return (
                  <button key={r.k} type="button" aria-pressed={on} onClick={() => setRole(on ? "all" : r.k)}
                    className={cn("press p-3 md:p-4 text-left bg-card hover:bg-secondary", on && "bg-clay-solid hover:bg-clay-solid", role !== "all" && !on && "text-text-3")}>
                    <span className="flex items-center gap-2 text-[13px] leading-tight"><Swatch role={r.k} /><span className="truncate">{r.plural}</span></span>
                    <span className="mt-2 block text-[28px] leading-none font-semibold tracking-tight tnum">{n}</span>
                    <span className="mt-2.5 block h-1 bg-border" aria-hidden>
                      <span className="block h-full transition-[width] duration-300 ease-(--ease-out)" style={{ width: `${(n / facetMax) * 100}%`, background: roleColor(r.k) }} />
                    </span>
                  </button>
                )
              })}
            </div>
          </BlurFade>

          <div className="mt-6 flex flex-wrap items-center gap-4 justify-between">
            <Segmented id="dirtab" label="Table" value={tab} onChange={(v) => (setTab(v), setForm(false))} options={[{ v: "orgs", label: "Organizations" }, { v: "links", label: "Connections" }]} />
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              {filtered && (
                <span className="flex items-center gap-3 text-[13px] text-text-2 md:mr-2">
                  <span className="tnum" aria-live="polite">Showing {shown} of {all}</span>
                  <button type="button" onClick={() => (setQ(""), setRole("all"), setScope("all"))} className="press glink hover:text-clay">Clear</button>
                </span>
              )}
              <select value={scope} onChange={(e) => setScope(e.target.value as "all" | "sub")} aria-label="Filter by program" className={cn(field, "md:w-[210px]")}>
                <option value="all">All maritime</option>
                <option value="sub">Submarine industrial base</option>
              </select>
              <label className="relative flex-1 md:w-[260px]">
                <span className="sr-only">Search</span>
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-text-3" aria-hidden />
                <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tab === "orgs" ? "Search name, city or summary" : "Search connections"} className={cn(field, "pl-8")} />
              </label>
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} initial={{ opacity: 0, x: tab === "links" ? 10 : -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}>
          {shown === 0 ? (
            <div className="mt-4 border border-border px-4 py-10 text-center">
              <p className="text-text-2">No {tab === "orgs" ? "organizations" : "connections"} match{q.trim() ? ` “${q.trim()}”` : ""}{role !== "all" ? ` in ${ROLE[role].plural.toLowerCase()}` : ""}.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => (setQ(""), setRole("all"), setScope("all"))} className="press h-9 px-3 border border-border text-[13px] hover:border-text-3">Clear filters</button>
                {live && <button type="button" onClick={() => (setForm(true), setOk(null))} className="press inline-flex items-center gap-1.5 h-9 px-3 border border-border text-[13px] hover:border-clay"><Plus className="size-3.5 text-clay" aria-hidden />{tab === "orgs" ? "Add it" : "Add a connection"}</button>}
              </div>
            </div>
          ) : tab === "orgs" ? (<>
            {/* phones get one tappable row per organization instead of a sideways table */}
            <ul className="mt-4 md:hidden border border-border divide-y divide-border">
              {orgs.map((o) => (
                <li key={o.id} className="flex items-center">
                  <button type="button" onClick={() => setSel(o.id)} className="press flex-1 min-w-0 flex items-center gap-3 px-3 py-3 text-left">
                    <OrgIcon org={o} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium truncate">{o.name}</span>
                      <span className="flex items-center gap-1.5 text-[13px] text-text-3 truncate"><Swatch role={o.role} />{ROLE[o.role].label}{o.city ? ` · ${o.city}` : ""}</span>
                    </span>
                    <span className="text-[13px] text-text-3 tnum flex-none">{ix.deg(o.id)} links</span>
                  </button>
                  {owner && <button type="button" disabled={!live} onClick={() => removeOrg(o)} aria-label={`Delete ${o.name}`} className="press grid place-items-center size-11 text-text-3 hover:text-bad disabled:opacity-30"><Trash2 className="size-4" /></button>}
                </li>
              ))}
            </ul>
            <div className="mt-4 border border-border max-md:hidden">
              <table className="w-full text-[13px]">
                <thead className="bg-soft text-left"><tr className="mono-xs text-text-3">
                  <th className={th} aria-sort={orgSort === "name" ? "ascending" : "none"}>{sortBtn("Organization", orgSort === "name", () => setOrgSort("name"))}</th>
                  <th className={th}>Role</th><th className={th}>Location</th>
                  <th className={cn(th, "w-[150px]")} aria-sort={orgSort === "links" ? "descending" : "none"}>{sortBtn("Links", orgSort === "links", () => setOrgSort(orgSort === "links" ? "name" : "links"))}</th>
                  <th className={th}>Source</th>{owner && <th className="w-10" />}
                </tr></thead>
                <tbody>
                  {orgs.map((o) => (
                    <tr key={o.id} className="border-t border-border hover:bg-soft/60">
                      <td className="px-3 py-2.5"><button type="button" onClick={() => setSel(o.id)} className="press font-medium hover:text-clay text-left inline-flex items-center gap-2"><OrgIcon org={o} />{o.name}</button>{o.added_on_site && <span className="ml-2 mono-xs text-info">added</span>}</td>
                      <td className="px-3 py-2.5"><span className="inline-flex items-center gap-2"><Swatch role={o.role} />{ROLE[o.role].label}</span></td>
                      <td className="px-3 py-2.5 text-text-2">{o.city ?? "—"}</td>
                      <td className="px-3 py-2.5">
                        <span className="flex items-center gap-2.5">
                          <span className="w-5 text-right tnum">{ix.deg(o.id)}</span>
                          <span className="flex-1 h-1 bg-border" aria-hidden><span className="block h-full" style={{ width: `${(ix.deg(o.id) / maxDeg) * 100}%`, background: roleColor(o.role) }} /></span>
                        </span>
                      </td>
                      <td className="px-3 py-2.5"><Ext href={o.sources[0]} /></td>
                      {owner && <td className="px-2"><button type="button" disabled={!live} onClick={() => removeOrg(o)} aria-label={`Delete ${o.name}`} className="press p-2 text-text-3 hover:text-bad disabled:opacity-30"><Trash2 className="size-4" /></button></td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>) : (<>
            <ul className="mt-4 md:hidden border border-border divide-y divide-border">
              {links.map((l) => (
                <li key={l.id} className="px-3 py-3 text-[13px]">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 text-[15px] font-medium">
                      <button type="button" onClick={() => setSel(l.source)} className="press hover:text-clay text-left">{nm(l.source)}</button>
                      <span className="text-text-3"> → </span>
                      <button type="button" onClick={() => setSel(l.target)} className="press hover:text-clay text-left">{nm(l.target)}</button>
                    </span>
                    <span className="tnum flex-none">{usd(l.amount_usd)}</span>
                  </div>
                  <p className="mt-1 text-text-2"><span className="text-foreground">{KIND[l.kind].label}:</span> {l.label}{l.date_label ? <span className="text-text-3"> · {l.date_label}</span> : null}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <Evidence e={l.evidence} /><Ext href={l.source_url} />
                    {owner && <button type="button" disabled={!live} onClick={() => removeLink(l)} aria-label={`Delete connection ${l.label}`} className="press ml-auto p-2 -my-2 text-text-3 hover:text-bad disabled:opacity-30"><Trash2 className="size-4" /></button>}
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-4 border border-border max-md:hidden">
              <table className="w-full text-[13px]">
                <thead className="bg-soft text-left"><tr className="mono-xs text-text-3">
                  <th className={th}>From</th><th className={th}>To</th><th className={th}>Kind</th><th className={th}>What</th>
                  <th className={cn(th, "text-right")} aria-sort={linkSort === "amount" ? "descending" : "none"}><span className="flex justify-end">{sortBtn("Amount", linkSort === "amount", () => setLinkSort(linkSort === "amount" ? "atlas" : "amount"), true)}</span></th>
                  <th className={th}>Evidence</th>{owner && <th className="w-10" />}
                </tr></thead>
                <tbody>
                  {links.map((l) => (
                    <tr key={l.id} className="border-t border-border hover:bg-soft/60 align-top">
                      <td className="px-3 py-2.5"><button type="button" onClick={() => setSel(l.source)} className="press hover:text-clay text-left">{nm(l.source)}</button></td>
                      <td className="px-3 py-2.5"><button type="button" onClick={() => setSel(l.target)} className="press hover:text-clay text-left">{nm(l.target)}</button></td>
                      <td className="px-3 py-2.5 text-text-2 whitespace-nowrap">{KIND[l.kind].label}</td>
                      <td className="px-3 py-2.5">{l.label}{l.date_label ? <span className="text-text-3"> · {l.date_label}</span> : null}</td>
                      <td className="px-3 py-2.5 text-right tnum whitespace-nowrap">{usd(l.amount_usd) || "—"}</td>
                      <td className="px-3 py-2.5"><span className="inline-flex items-center gap-2"><Evidence e={l.evidence} /><Ext href={l.source_url}>{""}</Ext></span></td>
                      {owner && <td className="px-2"><button type="button" disabled={!live} onClick={() => removeLink(l)} aria-label={`Delete connection ${l.label}`} className="press p-2 text-text-3 hover:text-bad disabled:opacity-30"><Trash2 className="size-4" /></button></td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>)}
          </motion.div>
          </AnimatePresence>
        </div>
      </div>
      {sel && <OrgDrawer atlas={atlas} ix={ix} id={sel} onSelect={setSel} onClose={() => setSel(null)} />}
    </div>
    </MotionConfig>
  )
}

function OrgForm({ onDone, onErr, onCancel }: { onDone: (o: Org) => void; onErr: (e: string | null) => void; onCancel: () => void }) {
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    setBusy(true); onErr(null)
    try {
      onDone(await addOrg({ ...f, lat: f.lat ? Number(f.lat) : null, lng: f.lng ? Number(f.lng) : null }))
    } catch (x) { onErr((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="mt-5 border border-border bg-card p-4 grid md:grid-cols-3 gap-3">
      <label className="md:col-span-2 text-[13px]">Name<input name="name" required maxLength={140} className={cn(field, "mt-1")} /></label>
      <label className="text-[13px]">Role<select name="role" required className={cn(field, "mt-1")}>{ROLES.map((r) => <option key={r.k} value={r.k}>{r.label}</option>)}</select></label>
      <label className="text-[13px]">City<input name="city" maxLength={120} className={cn(field, "mt-1")} /></label>
      <label className="text-[13px]">Latitude<input name="lat" inputMode="decimal" placeholder="e.g. 36.98" className={cn(field, "mt-1")} /></label>
      <label className="text-[13px]">Longitude<input name="lng" inputMode="decimal" placeholder="e.g. -76.43" className={cn(field, "mt-1")} /></label>
      <label className="md:col-span-3 text-[13px]">Summary<input name="summary" maxLength={600} className={cn(field, "mt-1")} /></label>
      <label className="md:col-span-2 text-[13px]">Source URL (required)<input name="source" type="url" required placeholder="https://" className={cn(field, "mt-1")} /></label>
      <label className="text-[13px]">Website<input name="website" type="url" placeholder="https://" className={cn(field, "mt-1")} /></label>
      <FormFoot busy={busy} label="Save organization" onCancel={onCancel} />
    </form>
  )
}

function LinkForm({ atlas, onDone, onErr, onCancel }: { atlas: Atlas; onDone: (l: Link) => void; onErr: (e: string | null) => void; onCancel: () => void }) {
  const [busy, setBusy] = useState(false)
  const opts = [...atlas.orgs].sort((a, b) => a.name.localeCompare(b.name))
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    setBusy(true); onErr(null)
    try {
      onDone(await addLink({ ...f, amount_usd: f.amount_usd ? Number(f.amount_usd) * 1e6 : null }))
    } catch (x) { onErr((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="mt-5 border border-border bg-card p-4 grid md:grid-cols-3 gap-3">
      <label className="text-[13px]">From<select name="source" required className={cn(field, "mt-1")}>{opts.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
      <label className="text-[13px]">To<select name="target" required className={cn(field, "mt-1")}>{opts.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
      <label className="text-[13px]">Kind<select name="kind" required className={cn(field, "mt-1")}>{KINDS.map((k) => <option key={k.k} value={k.k}>{k.label}</option>)}</select></label>
      <label className="md:col-span-2 text-[13px]">What it is<input name="label" required maxLength={140} placeholder="e.g. Weld automation pilot" className={cn(field, "mt-1")} /></label>
      <label className="text-[13px]">Amount ($M, optional)<input name="amount_usd" inputMode="decimal" className={cn(field, "mt-1")} /></label>
      <label className="md:col-span-2 text-[13px]">Source URL<input name="source_url" type="url" placeholder="https://" className={cn(field, "mt-1")} /></label>
      <label className="text-[13px]">Evidence<select name="evidence" className={cn(field, "mt-1")}><option value="reported">Reported</option><option value="announced">Announced</option><option value="assessment">Assessment</option></select></label>
      <FormFoot busy={busy} label="Save connection" onCancel={onCancel} />
    </form>
  )
}

export function FormFoot({ busy, label, onCancel, span = "md:col-span-3" }: { busy: boolean; label: string; onCancel: () => void; span?: string }) {
  return (
    <div className={cn(span, "flex flex-wrap items-center gap-3 pt-1")}>
      <button disabled={busy} className="press h-10 px-4 bg-clay text-on-clay hover:bg-clay-strong text-[13px] font-medium disabled:opacity-50">{busy ? "Saving…" : label}</button>
      <button type="button" onClick={onCancel} className="press h-10 px-3 text-[13px] text-text-2 hover:text-foreground">Cancel</button>
      <span className="text-[13px] text-text-3">Anyone can add. Only the owner can delete.</span>
    </div>
  )
}

export function Saved({ msg, onClose }: { msg: string; onClose: () => void }) {
  return (
    <p role="status" className="mt-4 flex items-center gap-2 text-[13px] text-good bg-good-bg px-3 py-2">
      <Check className="size-4 flex-none" aria-hidden /><span className="flex-1">{msg} Thank you.</span>
      <button type="button" onClick={onClose} aria-label="Dismiss" className="press grid place-items-center size-7 -mr-1 hover:text-foreground"><X className="size-4" /></button>
    </p>
  )
}
