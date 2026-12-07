import { useEffect, useState } from "react"
import { ArrowRight, ExternalLink, X } from "lucide-react"

/* "New this week": a small corner card listing what the latest weekly refresh published.
   It opens once per week per visitor. Closing it hides it until the next refresh;
   following a link folds it into a pill so the page underneath stays usable. */

type Item = { kind: "new" | "status"; type: "org" | "connection" | "listing" | "doc"; id: string; title: string; org?: string; from?: string | null; to?: string; source_url: string }
type Weekly = { week: string; published_at: string; items: Item[] }

const CLOSED = "atlas-weekly-closed"
const FOLDED = "atlas-weekly-folded"
const FRESH_DAYS = 9
const PREVIEW = 4

const hashOf = (x: Item) =>
  ({
    org: `directory/org=${x.id}`,
    connection: `directory/org=${x.org || ""}`,
    listing: `marketplace/org=${x.org || ""}`,
    doc: `library/q=${encodeURIComponent(x.title)}`,
  })[x.type]
const TYPE = { org: "Organization", connection: "Connection", listing: "Listing", doc: "Document" }
const host = (u: string) => {
  try { return new URL(u).hostname.replace(/^www\./, "") } catch { return "source" }
}
const weekLabel = (w: string) => new Date(`${w}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })

export function WeeklyCard({ go }: { go: (h: string) => void }) {
  const [w, setW] = useState<Weekly | null>(null)
  const [state, setState] = useState<"open" | "folded" | "closed">("closed")
  const [all, setAll] = useState(false)

  useEffect(() => {
    let off = false
    fetch("api/atlas?weekly=1", { headers: { accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: Weekly | null) => {
        if (off || !d?.items?.length) return
        if (Date.now() - new Date(d.published_at).getTime() > FRESH_DAYS * 864e5) return
        if (localStorage.getItem(CLOSED) === d.week) return
        setW(d)
        setState(sessionStorage.getItem(FOLDED) === d.week ? "folded" : "open")
      })
      .catch(() => {})
    return () => void (off = true)
  }, [])

  if (!w || state === "closed") return null
  const added = w.items.filter((x) => x.kind === "new")
  const moved = w.items.filter((x) => x.kind === "status")
  const close = () => (localStorage.setItem(CLOSED, w.week), setState("closed"))
  const fold = () => (sessionStorage.setItem(FOLDED, w.week), setState("folded"))
  const open = (x: Item) => (go(hashOf(x)), fold())

  if (state === "folded")
    return (
      <button type="button" onClick={() => (sessionStorage.removeItem(FOLDED), setState("open"))}
        className="press fixed z-40 bottom-4 right-4 inline-flex items-center gap-2 h-10 px-3 bg-background border border-border text-[13px] shadow-[0_1px_0_rgba(0,0,0,0.04)] hover:border-text-3">
        <span aria-hidden className="inline-block size-1.5 rounded-full bg-clay" />
        New this week <span className="mono-xs text-text-3">{w.items.length}</span>
      </button>
    )

  const shown = all ? added : added.slice(0, PREVIEW)
  const Row = ({ x }: { x: Item }) => (
    <li className="py-2.5 border-t border-border first:border-t-0">
      <button type="button" onClick={() => open(x)} className="group block w-full text-left text-[13px] leading-snug font-medium hover:text-clay">
        {x.title}
        {x.kind === "status" && <span className="block mt-0.5 font-normal text-text-2">{x.from || "Was"} <ArrowRight aria-label="to" className="inline size-3 -mt-px" /> {x.to}</span>}
      </button>
      <div className="mt-1 flex items-center gap-2 text-[12px] text-text-3">
        <span>{TYPE[x.type]}</span>
        <span aria-hidden>·</span>
        <a href={x.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-foreground">
          Source: {host(x.source_url)} <ExternalLink aria-hidden className="size-3" />
        </a>
      </div>
    </li>
  )

  return (
    <aside aria-label="New this week" className="fixed z-40 bottom-4 right-4 left-4 sm:left-auto sm:w-[360px] max-h-[min(70dvh,560px)] flex flex-col bg-background border border-border shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
      <div className="flex items-start justify-between gap-3 px-4 pt-3.5 pb-2.5 border-b border-border">
        <div>
          <div className="mono-xs text-clay">Week of {weekLabel(w.week)}</div>
          <h2 className="mt-0.5 text-[16px] font-semibold">New this week</h2>
        </div>
        <button type="button" onClick={close} aria-label="Close until next week" title="Close until next week" className="press grid place-items-center size-9 -mr-2 -mt-1 text-text-3 hover:text-foreground">
          <X className="size-4" />
        </button>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-3">
        {added.length > 0 && (
          <>
            <div className="mono-xs text-text-3 pt-3 pb-0.5">{added.length} new {added.length === 1 ? "entry" : "entries"}</div>
            <ul>{shown.map((x) => <Row key={`${x.type}:${x.id}`} x={x} />)}</ul>
            {added.length > PREVIEW && (
              <button type="button" onClick={() => setAll(!all)} className="mt-1 text-[12px] text-clay underline underline-offset-2 hover:text-clay-strong">
                {all ? "Show fewer" : `See all ${added.length}`}
              </button>
            )}
          </>
        )}
        {moved.length > 0 && (
          <>
            <div className="mono-xs text-text-3 pt-4 pb-0.5">Status changes</div>
            <ul>{moved.map((x) => <Row key={`s:${x.type}:${x.id}`} x={x} />)}</ul>
          </>
        )}
      </div>
    </aside>
  )
}
