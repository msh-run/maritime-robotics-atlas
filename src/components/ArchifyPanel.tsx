import { useEffect, useMemo, useRef, useState } from "react"
import { Check, ChevronDown, Copy, Download, ExternalLink, Plus, Search, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { OrgIcon } from "./Shared"
import { ROLE, type Index } from "@/lib/atlas"

/** Same limits as lib/archify.js on the server. */
export const MAX_PICK = 30
const MAX_NODES = 45

/** The orgs the diagram will draw: the picks, plus (optionally) their best-connected direct neighbors. */
export function mapSet(ix: Index, picked: string[], near: boolean) {
  const set = new Set(picked.filter((id) => ix.org[id]))
  let trimmed = 0
  if (near) {
    const cand = new Map<string, number>()
    for (const id of set) for (const l of ix.byOrg[id] ?? []) {
      const n = l.source === id ? l.target : l.source
      if (!set.has(n)) cand.set(n, (cand.get(n) ?? 0) + 1)
    }
    const order = [...cand.keys()].sort((a, b) => cand.get(b)! - cand.get(a)! || ix.deg(b) - ix.deg(a))
    for (const n of order) (set.size >= MAX_NODES ? trimmed++ : set.add(n))
  }
  const links = ix.links.filter((l) => set.has(l.source) && set.has(l.target))
  return { set, links, trimmed }
}

export const archifyUrl = (picked: string[], near: boolean, format?: "json" | "prompt") =>
  `api/archify?ids=${encodeURIComponent(picked.join(","))}${near ? "&near=1" : ""}${format ? `&format=${format}` : ""}`

export function ArchifyPanel({ ix, picked, setPicked, near, setNear, sel }: {
  ix: Index; picked: string[]; setPicked: (ids: string[]) => void
  near: boolean; setNear: (v: boolean) => void; sel: string | null
}) {
  const [q, setQ] = useState("")
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const [copied, setCopied] = useState<"idle" | "ok" | "err">("idle")
  const [mobileOpen, setMobileOpen] = useState(picked.length > 0)
  const box = useRef<HTMLDivElement>(null)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => void (picked.length && setMobileOpen(true)), [picked.length])

  const results = useMemo(() => {
    const s = q.trim().toLowerCase()
    const has = new Set(picked)
    const all = Object.values(ix.org).filter((o) => !has.has(o.id))
    const hits = s
      ? all.filter((o) => o.name.toLowerCase().includes(s) || (o.short ?? "").toLowerCase().includes(s) || ROLE[o.role].label.toLowerCase().includes(s))
      : all.sort((a, b) => ix.deg(b.id) - ix.deg(a.id))
    return hits.slice(0, 8)
  }, [q, ix, picked])
  useEffect(() => setHi(0), [q])
  useEffect(() => {
    const off = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener("pointerdown", off)
    return () => document.removeEventListener("pointerdown", off)
  }, [])

  const add = (id: string) => {
    if (picked.includes(id) || picked.length >= MAX_PICK) return
    setPicked([...picked, id])
    setQ("")
  }
  const full = picked.length >= MAX_PICK
  const { set, links, trimmed } = useMemo(() => mapSet(ix, picked, near), [ix, picked, near])
  const selOrg = sel && ix.org[sel] && !picked.includes(sel) ? ix.org[sel] : null

  const copyPrompt = async () => {
    const url = archifyUrl(picked, near, "prompt")
    const done = (s: "ok" | "err") => {
      setCopied(s)
      clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied("idle"), 1800)
    }
    try {
      // a promised ClipboardItem keeps the click's permission while the prompt loads (Safari needs this)
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        const blob = fetch(url).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
        await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })])
      } else {
        const r = await fetch(url)
        if (!r.ok) throw new Error(String(r.status))
        await navigator.clipboard.writeText(await r.text())
      }
      done("ok")
    } catch {
      done("err")
    }
  }

  return (
    <section aria-labelledby="mapper-title" className="border-t md:border-t-0 border-border pt-3 md:pt-0">
      <button type="button" onClick={() => setMobileOpen(!mobileOpen)} aria-expanded={mobileOpen} aria-controls="mapper-body"
        className="md:hidden press w-full flex items-center justify-between h-10 text-[14px] font-medium">
        <span>Map stakeholders{picked.length ? ` · ${picked.length}` : ""}</span>
        <ChevronDown className={cn("size-4 text-text-3 transition-transform", mobileOpen && "rotate-180")} aria-hidden />
      </button>
      <div id="mapper-body" className={cn("space-y-3", mobileOpen ? "block pt-1" : "hidden", "md:block md:pt-0")}>
        <div className="hidden md:block">
          <h2 id="mapper-title" className="mono-xs text-text-3">Map stakeholders</h2>
          <p className="mt-1 text-[13px] text-text-2 text-pretty">Pick the organizations you care about, then open them as an Archify diagram you can explore, export or share.</p>
        </div>
        <h2 className="sr-only md:hidden">Map stakeholders</h2>

        <div ref={box} className="relative">
          <label htmlFor="mapper-q" className="sr-only">Add an organization</label>
          <div className="flex items-center gap-2 h-10 px-2.5 border border-border bg-background focus-within:border-clay">
            <Search className="size-4 flex-none text-text-3" aria-hidden />
            <input
              id="mapper-q" value={q} disabled={full}
              onChange={(e) => (setQ(e.target.value), setOpen(true))}
              onFocus={() => setOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") (e.preventDefault(), setOpen(true), setHi((h) => Math.min(h + 1, results.length - 1)))
                else if (e.key === "ArrowUp") (e.preventDefault(), setHi((h) => Math.max(h - 1, 0)))
                else if (e.key === "Enter" && results[hi]) (e.preventDefault(), add(results[hi].id))
                else if (e.key === "Escape") setOpen(false)
              }}
              role="combobox" aria-expanded={open && results.length > 0} aria-controls="mapper-list" aria-autocomplete="list"
              aria-activedescendant={open && results[hi] ? `mapper-opt-${results[hi].id}` : undefined}
              placeholder={full ? `Up to ${MAX_PICK} organizations` : "Add an organization"}
              className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-text-3 disabled:cursor-not-allowed"
              autoComplete="off"
            />
          </div>
          {open && results.length > 0 && !full && (
            <ul id="mapper-list" role="listbox" aria-label="Organizations"
              className="absolute z-30 inset-x-0 top-[calc(100%+4px)] max-h-[300px] overflow-y-auto overscroll-contain bg-card border border-border shadow-lg">
              {!q && <li className="px-2.5 pt-2 pb-1 mono-xs text-text-3" role="presentation">Most connected</li>}
              {results.map((o, i) => (
                <li key={o.id} id={`mapper-opt-${o.id}`} role="option" aria-selected={i === hi}
                  onPointerDown={(e) => e.preventDefault()} onClick={() => add(o.id)} onMouseEnter={() => setHi(i)}
                  className={cn("flex items-center gap-2.5 px-2.5 min-h-10 py-1.5 cursor-pointer text-[14px]", i === hi && "bg-clay-bg")}>
                  <OrgIcon org={o} />
                  <span className="min-w-0 flex-1 truncate">{o.name}</span>
                  <span className="mono-xs text-text-3 flex-none">{ROLE[o.role].label}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {selOrg && !full && (
          <button type="button" onClick={() => add(selOrg.id)}
            className="press w-full inline-flex items-center gap-2 h-10 px-2.5 border border-dashed border-border text-[13px] text-text-2 hover:text-foreground hover:border-text-3">
            <Plus className="size-4 flex-none" aria-hidden /><span className="truncate">Add {selOrg.short || selOrg.name}</span>
          </button>
        )}

        {picked.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5" aria-label="Picked organizations">
            {picked.map((id) => {
              const o = ix.org[id]
              if (!o) return null
              return (
                <li key={id} className="inline-flex items-center gap-1.5 h-8 pl-1.5 pr-0.5 border border-border bg-background text-[13px] max-w-full">
                  <OrgIcon org={o} />
                  <span className="truncate">{o.short || o.name}</span>
                  <button type="button" onClick={() => setPicked(picked.filter((x) => x !== id))} aria-label={`Remove ${o.name}`}
                    className="press grid place-items-center size-7 text-text-3 hover:text-foreground"><X className="size-3.5" /></button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-[13px] text-text-3">Nothing picked yet. Search above, or click a circle in the graph and choose Add.</p>
        )}

        <label className="flex items-start gap-2.5 text-[13px] cursor-pointer select-none">
          <input type="checkbox" checked={near} onChange={(e) => setNear(e.target.checked)} className="mt-0.5 size-4 accent-[var(--clay)]" />
          <span>Include their direct connections<span className="block text-text-3">Adds everyone one link away{near && trimmed ? `; ${trimmed} left out to keep it readable` : ""}.</span></span>
        </label>

        {picked.length > 0 && (
          <>
            <div className="mono-xs text-text-3" aria-live="polite">{set.size} {set.size === 1 ? "organization" : "organizations"} · {links.length} {links.length === 1 ? "connection" : "connections"}</div>
            <div className="grid gap-2">
              <a href={archifyUrl(picked, near)} target="_blank" rel="noopener"
                className="press inline-flex items-center justify-center gap-2 h-10 px-3 bg-clay text-on-clay hover:bg-clay-strong text-[14px] font-medium">
                <ExternalLink className="size-4" aria-hidden />Open in Archify
              </a>
              <div className="grid grid-cols-2 gap-2">
                <a href={archifyUrl(picked, near, "json")} download="stakeholder-map.architecture.json"
                  className="press inline-flex items-center justify-center gap-1.5 h-10 px-2 border border-border text-[13px] text-text-2 hover:text-foreground hover:border-text-3">
                  <Download className="size-4" aria-hidden />Archify file
                </a>
                <button type="button" onClick={copyPrompt}
                  className="press inline-flex items-center justify-center gap-1.5 h-10 px-2 border border-border text-[13px] text-text-2 hover:text-foreground hover:border-text-3">
                  {copied === "ok" ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                  <span aria-live="polite">{copied === "ok" ? "Copied" : copied === "err" ? "Copy failed" : "Copy prompt"}</span>
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 text-[13px]">
              <button type="button" onClick={() => setPicked([])} className="press text-text-3 hover:text-foreground">Clear</button>
              <a href="https://github.com/tt-a1i/archify" target="_blank" rel="noopener noreferrer" className="text-text-3 hover:text-foreground">About Archify</a>
            </div>
            <p className="text-[12px] text-text-3 text-pretty">Drawn from sourced atlas connections only. The file and prompt work with Archify in Claude Code, Codex or Cursor: <code className="font-mono">archify render architecture</code>.</p>
          </>
        )}
      </div>
    </section>
  )
}
