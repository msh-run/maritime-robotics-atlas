import { CONTACT } from "@/lib/contact"
import { useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { ArrowRight, BookOpen, CircleAlert, Mail, Plus, Search, Store, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { OrgIcon } from "./Shared"
import { ROLE, type Atlas, type Index } from "@/lib/atlas"

type Hit = { key: string; group: string; title: string; meta: string; hash: string; icon: React.ReactNode }

const ADD: { label: string; hash: string }[] = [
  { label: "Add an organization", hash: "directory/add" },
  { label: "Add a connection", hash: "directory/add-link" },
  { label: "Add a listing", hash: "marketplace/add" },
  { label: "Add a document", hash: "library/add" },
]

const has = (s: string, words: string[]) => words.every((w) => s.includes(w))

/** One search box for the whole atlas: organizations, listings, documents and problems, plus the ways to contribute. */
export function FindDialog({ atlas, ix, open, onClose, go, onAi }: {
  atlas: Atlas; ix: Index; open: boolean; onClose: () => void; go: (h: string) => void; onAi: () => void
}) {
  const [q, setQ] = useState("")
  const [at, setAt] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    setQ(""); setAt(0)
    requestAnimationFrame(() => input.current?.focus())
  }, [open])

  const groups = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
    if (!words.length) return [{ name: "Contribute", hits: ADD.map((a) => ({ key: a.hash, group: "Contribute", title: a.label, meta: "Needs a public source link", hash: a.hash, icon: <Plus className="size-4 text-clay" /> })) }]
    const orgs: Hit[] = atlas.orgs
      .filter((o) => has(`${o.name} ${o.short ?? ""} ${o.city ?? ""} ${o.summary ?? ""} ${ROLE[o.role].label}`.toLowerCase(), words))
      // a name match outranks a mention in a summary; then the most connected first
      .sort((a, b) => Number(has(`${b.name} ${b.short ?? ""}`.toLowerCase(), words)) - Number(has(`${a.name} ${a.short ?? ""}`.toLowerCase(), words)) || ix.deg(b.id) - ix.deg(a.id))
      .map((o) => ({ key: `o-${o.id}`, group: "Organizations", title: o.name, meta: [ROLE[o.role].label, o.city].filter(Boolean).join(" · "), hash: `directory/org=${o.id}`, icon: <OrgIcon org={o} /> }))
    const offers: Hit[] = (atlas.offerings ?? [])
      .filter((x) => ix.org[x.org_id] && has(`${x.title} ${x.summary ?? ""} ${x.for_whom ?? ""} ${ix.org[x.org_id].name}`.toLowerCase(), words))
      .map((x) => ({ key: `m-${x.id}`, group: "Marketplace", title: x.title, meta: ix.org[x.org_id].short || ix.org[x.org_id].name, hash: `marketplace/org=${x.org_id}`, icon: <Store className="size-4 text-text-3" /> }))
    const docs: Hit[] = (atlas.publications ?? [])
      .filter((d) => has(`${d.title} ${d.issuer} ${d.tldr ?? ""}`.toLowerCase(), words))
      .map((d) => ({ key: `d-${d.id}`, group: "Library", title: d.title, meta: d.issuer, hash: `library/q=${encodeURIComponent(d.title)}`, icon: <BookOpen className="size-4 text-text-3" /> }))
    const probs: Hit[] = atlas.problems
      .filter((p) => has(`${p.title} ${p.short} ${p.summary}`.toLowerCase(), words))
      .map((p) => ({ key: `p-${p.id}`, group: "Problems", title: p.title, meta: p.short, hash: `problems/${p.id}`, icon: <CircleAlert className="size-4 text-text-3" /> }))
    // five per group keeps the list scannable; the rest is one tap away in its own tab
    return [
      { name: "Organizations", hits: orgs, more: `directory/q=${encodeURIComponent(q.trim())}` },
      { name: "Marketplace", hits: offers },
      { name: "Library", hits: docs, more: `library/q=${encodeURIComponent(q.trim())}` },
      { name: "Problems", hits: probs },
    ].filter((g) => g.hits.length).map((g) => ({ ...g, total: g.hits.length, hits: g.hits.slice(0, 5) }))
  }, [q, atlas, ix])

  const flat = groups.flatMap((g) => g.hits)
  useEffect(() => setAt(0), [q])
  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-i="${at}"]`)?.scrollIntoView({ block: "nearest" })
  }, [at])

  const pick = (h: Hit | undefined) => {
    if (!h) return
    onClose()
    go(h.hash)
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setAt((i) => Math.min(flat.length - 1, i + 1)) }
    else if (e.key === "ArrowUp") { e.preventDefault(); setAt((i) => Math.max(0, i - 1)) }
    else if (e.key === "Enter") { e.preventDefault(); pick(flat[at]) }
    else if (e.key === "Escape") { e.preventDefault(); onClose() }
  }

  let n = -1
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[max(12px,10vh)]" onKeyDown={onKey}>
          <motion.div className="absolute inset-0 bg-black/55" onClick={onClose}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} />
          <motion.div role="dialog" aria-modal="true" aria-label="Search the atlas"
            className="relative w-full max-w-[640px] max-h-[min(640px,80dvh)] flex flex-col bg-popover border border-border shadow-[0_24px_60px_-12px_rgb(0_0_0/0.5)]"
            initial={{ opacity: 0, y: -6, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.99 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}>
            <label className="flex items-center gap-3 px-4 border-b border-border">
              <Search className="size-5 text-text-3 flex-none" aria-hidden />
              <span className="sr-only">Search organizations, listings, documents and problems</span>
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} role="combobox" aria-expanded="true" aria-controls="find-list"
                aria-activedescendant={flat[at] ? `find-${flat[at].key}` : undefined}
                placeholder="Search organizations, listings, documents" autoComplete="off" spellCheck={false}
                className="flex-1 min-w-0 h-14 bg-transparent text-[16px] placeholder:text-text-3 focus:outline-none" />
              <button type="button" onClick={onClose} aria-label="Close search" className="press grid place-items-center size-10 -mr-2 text-text-3 hover:text-foreground">
                <X className="size-5" />
              </button>
            </label>
            <div ref={list} id="find-list" role="listbox" className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2">
              {groups.length === 0 && (
                <div className="px-3 py-8 text-center">
                  <p className="text-text-2">Nothing in the atlas matches “{q.trim()}”.</p>
                  <p className="mt-1 text-[13px] text-text-3">If it belongs here, add it with a public source.</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {ADD.slice(0, 3).map((a) => (
                      <button key={a.hash} type="button" onClick={() => (onClose(), go(a.hash))} className="press inline-flex items-center gap-1.5 h-9 px-3 border border-border text-[13px] hover:border-clay">
                        <Plus className="size-3.5 text-clay" aria-hidden /> {a.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {groups.map((g) => (
                <div key={g.name} role="group" aria-label={g.name} className="mb-1">
                  <div className="flex items-center justify-between px-3 pt-2 pb-1">
                    <span className="mono-xs text-text-3">{g.name}</span>
                    {"total" in g && (g.total as number) > 5 && "more" in g && g.more && (
                      <button type="button" onClick={() => (onClose(), go(g.more as string))} className="press mono-xs text-clay hover:underline inline-flex items-center gap-1">
                        All {g.total as number} <ArrowRight className="size-3" aria-hidden />
                      </button>
                    )}
                  </div>
                  {g.hits.map((h) => {
                    n += 1
                    const i = n
                    return (
                      <button key={h.key} id={`find-${h.key}`} data-i={i} type="button" role="option" aria-selected={i === at}
                        onMouseMove={() => setAt(i)} onClick={() => pick(h)}
                        className={cn("w-full flex items-center gap-3 px-3 py-2.5 text-left", i === at && "bg-clay-bg")}>
                        <span className="grid place-items-center size-5 flex-none">{h.icon}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{h.title}</span>
                          <span className="block truncate text-[13px] text-text-3">{h.meta}</span>
                        </span>
                        {i === at && <ArrowRight className="size-4 text-clay flex-none" aria-hidden />}
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-4 px-4 h-11 border-t border-border text-[13px] text-text-3">
              <span className="max-md:hidden"><kbd className="mono-xs">↑ ↓</kbd> to move</span>
              <span className="max-md:hidden"><kbd className="mono-xs">Enter</kbd> to open</span>
              <span className="max-md:hidden"><kbd className="mono-xs">Esc</kbd> to close</span>
              <button type="button" onClick={onAi} className="press md:ml-auto inline-flex items-center gap-1 h-9 text-clay hover:underline">Ask Claude, ChatGPT or Perplexity instead <ArrowRight className="size-3.5" aria-hidden /></button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

/** The header's single way in for contributors: one button, four kinds of entry. */
export function ContributeMenu({ go, live }: { go: (h: string) => void; live: boolean }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const off = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    document.addEventListener("pointerdown", off)
    document.addEventListener("keydown", esc)
    return () => (document.removeEventListener("pointerdown", off), document.removeEventListener("keydown", esc))
  }, [open])
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu"
        className="press inline-flex items-center gap-1.5 h-9 px-3 bg-clay text-on-clay hover:bg-clay-strong text-[13px] font-medium disabled:opacity-40">
        <Plus className="size-4" aria-hidden /><span className="max-sm:sr-only">Contribute</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="menu" aria-label="Contribute"
            className="absolute right-0 top-full mt-2 z-50 w-[260px] bg-popover border border-border p-1 shadow-[0_16px_40px_-12px_rgb(0_0_0/0.45)] origin-top-right"
            initial={{ opacity: 0, scale: 0.97, y: -4 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }}>
            {ADD.map((a) => (
              <button key={a.hash} role="menuitem" type="button" disabled={!live} onClick={() => (setOpen(false), go(a.hash))}
                className="w-full flex items-center gap-2.5 h-11 px-3 text-left text-[13px] hover:bg-clay-bg focus-visible:bg-clay-bg disabled:opacity-40">
                <Plus className="size-4 text-clay" aria-hidden />{a.label}
              </button>
            ))}
            <p className="px-3 pt-1 pb-2 text-[13px] text-text-3">{live ? "Every entry needs a public source link." : "Adding opens once the live data loads."}</p>
            <div className="my-1 h-px bg-border" role="separator" />
            {[
              { label: "Send feedback", href: CONTACT.feedback },
              { label: "Request a feature", href: CONTACT.feature },
              { label: "Contact Matt", href: CONTACT.hello },
            ].map((a) => (
              <a key={a.label} role="menuitem" href={a.href} onClick={() => setOpen(false)}
                className="w-full flex items-center gap-2.5 h-11 px-3 text-left text-[13px] hover:bg-clay-bg focus-visible:bg-clay-bg">
                <Mail className="size-4 text-text-3" aria-hidden />{a.label}
              </a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
