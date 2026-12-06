import { useMemo, useState } from "react"
import { Plus, Search, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { Segmented } from "./Segmented"
import { Evidence, Ext, OrgDrawer, OrgIcon, Swatch } from "./Shared"
import { KINDS, KIND, ROLES, ROLE, addLink, addOrg, delLink, delOrg, usd, type Atlas, type Index, type Link, type Org, type Role } from "@/lib/atlas"

const field = "w-full h-10 px-3 bg-background border border-border text-[16px] md:text-[13px] placeholder:text-text-3 focus:outline-none focus:border-clay"

export function Directory({ atlas, ix, live, owner, sel, setSel, onChange }: {
  atlas: Atlas; ix: Index; live: boolean; owner: boolean; sel: string | null; setSel: (id: string | null) => void
  onChange: (fn: (a: Atlas) => Atlas) => void
}) {
  const [tab, setTab] = useState<"orgs" | "links">("orgs")
  const [role, setRole] = useState<Role | "all">("all")
  const [q, setQ] = useState("")
  const [form, setForm] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const orgs = useMemo(() => {
    const s = q.trim().toLowerCase()
    return atlas.orgs
      .filter((o) => role === "all" || o.role === role)
      .filter((o) => !s || `${o.name} ${o.short ?? ""} ${o.city ?? ""} ${o.summary ?? ""}`.toLowerCase().includes(s))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [atlas.orgs, role, q])
  const links = useMemo(() => {
    const s = q.trim().toLowerCase()
    return ix.links.filter((l) => {
      if (role !== "all" && ix.org[l.source].role !== role && ix.org[l.target].role !== role) return false
      return !s || `${ix.org[l.source].name} ${ix.org[l.target].name} ${l.label} ${l.detail ?? ""}`.toLowerCase().includes(s)
    })
  }, [ix, role, q])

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

  return (
    <div className="relative flex-1 min-h-0">
      <div className="h-full overflow-y-auto">
        <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="mono-xs text-clay">Directory</div>
              <h1 className="mt-2 text-[32px] leading-tight font-semibold tracking-tight">{atlas.orgs.length} organizations, {ix.links.length} connections</h1>
              <p className="mt-1 text-text-2 text-[13px]">Every entry carries a public source. {live ? (owner ? "Owner mode: you can delete entries." : "Anyone with the passcode can add entries; only the owner can delete.") : "Offline copy: editing is unavailable."}</p>
            </div>
            <button type="button" disabled={!live} onClick={() => (setForm(!form), setErr(null))} className="press inline-flex items-center gap-2 h-10 px-4 bg-clay text-white text-[13px] font-medium disabled:opacity-40">
              <Plus className="size-4" aria-hidden /> {tab === "orgs" ? "Add organization" : "Add connection"}
            </button>
          </div>
          {err && <p role="alert" className="mt-4 text-[13px] text-bad bg-bad-bg px-3 py-2">{err}</p>}
          {form && live && (tab === "orgs"
            ? <OrgForm onDone={(o) => (onChange((a) => ({ ...a, orgs: [...a.orgs, o] })), setForm(false))} onErr={setErr} />
            : <LinkForm atlas={atlas} onDone={(l) => (onChange((a) => ({ ...a, links: [...a.links, l] })), setForm(false))} onErr={setErr} />)}

          <div className="mt-6 flex flex-wrap items-center gap-4 justify-between">
            <Segmented id="dirtab" label="Table" value={tab} onChange={(v) => (setTab(v), setForm(false))} options={[{ v: "orgs", label: "Organizations" }, { v: "links", label: "Connections" }]} />
            <div className="flex flex-wrap gap-2 w-full md:w-auto">
              <select value={role} onChange={(e) => setRole(e.target.value as Role | "all")} aria-label="Filter by role" className={cn(field, "md:w-[200px]")}>
                <option value="all">All roles</option>
                {ROLES.map((r) => <option key={r.k} value={r.k}>{r.plural}</option>)}
              </select>
              <label className="relative flex-1 md:w-[260px]">
                <span className="sr-only">Search</span>
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-text-3" aria-hidden />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className={cn(field, "pl-8")} />
              </label>
            </div>
          </div>

          {tab === "orgs" ? (
            <div className="mt-4 overflow-x-auto border border-border">
              <table className="w-full text-[13px] min-w-[720px]">
                <thead className="bg-soft text-left"><tr className="mono-xs text-text-3">
                  <th className="px-3 py-2.5 font-normal">Organization</th><th className="px-3 py-2.5 font-normal">Role</th><th className="px-3 py-2.5 font-normal">Location</th><th className="px-3 py-2.5 font-normal text-right">Links</th><th className="px-3 py-2.5 font-normal">Source</th>{owner && <th className="w-10" />}
                </tr></thead>
                <tbody>
                  {orgs.map((o) => (
                    <tr key={o.id} className="border-t border-border hover:bg-soft/60">
                      <td className="px-3 py-2.5"><button type="button" onClick={() => setSel(o.id)} className="press font-medium hover:text-clay text-left inline-flex items-center gap-2"><OrgIcon org={o} />{o.name}</button>{o.added_on_site && <span className="ml-2 mono-xs text-info">added</span>}</td>
                      <td className="px-3 py-2.5"><span className="inline-flex items-center gap-2"><Swatch role={o.role} />{ROLE[o.role].label}</span></td>
                      <td className="px-3 py-2.5 text-text-2">{o.city ?? "—"}</td>
                      <td className="px-3 py-2.5 text-right tnum">{ix.deg(o.id)}</td>
                      <td className="px-3 py-2.5"><Ext href={o.sources[0]} /></td>
                      {owner && <td className="px-2"><button type="button" disabled={!live} onClick={() => removeOrg(o)} aria-label={`Delete ${o.name}`} className="press p-2 text-text-3 hover:text-bad disabled:opacity-30"><Trash2 className="size-4" /></button></td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto border border-border">
              <table className="w-full text-[13px] min-w-[860px]">
                <thead className="bg-soft text-left"><tr className="mono-xs text-text-3">
                  <th className="px-3 py-2.5 font-normal">From</th><th className="px-3 py-2.5 font-normal">To</th><th className="px-3 py-2.5 font-normal">Kind</th><th className="px-3 py-2.5 font-normal">What</th><th className="px-3 py-2.5 font-normal text-right">Amount</th><th className="px-3 py-2.5 font-normal">Evidence</th>{owner && <th className="w-10" />}
                </tr></thead>
                <tbody>
                  {links.map((l) => (
                    <tr key={l.id} className="border-t border-border hover:bg-soft/60 align-top">
                      <td className="px-3 py-2.5"><button type="button" onClick={() => setSel(l.source)} className="press hover:text-clay text-left">{ix.org[l.source].short || ix.org[l.source].name}</button></td>
                      <td className="px-3 py-2.5"><button type="button" onClick={() => setSel(l.target)} className="press hover:text-clay text-left">{ix.org[l.target].short || ix.org[l.target].name}</button></td>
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
          )}
        </div>
      </div>
      {sel && <OrgDrawer atlas={atlas} ix={ix} id={sel} onSelect={setSel} onClose={() => setSel(null)} />}
    </div>
  )
}

function OrgForm({ onDone, onErr }: { onDone: (o: Org) => void; onErr: (e: string | null) => void }) {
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
      <div className="md:col-span-3"><button disabled={busy} className="press h-10 px-4 bg-clay text-white text-[13px] font-medium disabled:opacity-50">{busy ? "Saving…" : "Save organization"}</button></div>
    </form>
  )
}

function LinkForm({ atlas, onDone, onErr }: { atlas: Atlas; onDone: (l: Link) => void; onErr: (e: string | null) => void }) {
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
      <div className="md:col-span-3"><button disabled={busy} className="press h-10 px-4 bg-clay text-white text-[13px] font-medium disabled:opacity-50">{busy ? "Saving…" : "Save connection"}</button></div>
    </form>
  )
}
