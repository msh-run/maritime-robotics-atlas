import { Count } from "./Count"
import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowRight, Bookmark, BookmarkCheck, Check, Copy, LayoutGrid, List, Plus, Search, SlidersHorizontal, Trash2, X } from "lucide-react"
import { AnimatePresence, MotionConfig, motion } from "motion/react"
import { BlurFade } from "@/components/ui/blur-fade"
import { cn } from "@/lib/utils"
import { Chevron, More, Notes, Open } from "./Analytics"
import { FormFoot, Saved } from "./Directory"
import { Ext } from "./Shared"
import {
  OBJECTIVES, OBJECTIVE, PUB_STATUSES, PUB_TYPES, PUB_TYPE, addPublication, delPublication, pubDate, pubTone,
  type Atlas, type PubType, type Publication,
} from "@/lib/atlas"

const field = "w-full h-10 px-3 bg-background border border-border text-[16px] md:text-[13px] placeholder:text-text-3 focus:outline-none focus:border-clay"
const chip = "press inline-flex items-center gap-2 h-8 px-2.5 border text-[13px] whitespace-nowrap"
const JUR = [
  { k: "US", label: "United States" },
  { k: "CA", label: "Canada" },
  { k: "Intl", label: "International" },
] as const
const LIST_KEY = "atlas-reading"

const enc = (ids: string[]) => btoa(JSON.stringify({ v: 1, ids })).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
const dec = (s: string): string[] => {
  try {
    const j = JSON.parse(atob(s.replace(/-/g, "+").replace(/_/g, "/")))
    return Array.isArray(j?.ids) ? j.ids.filter((x: unknown) => typeof x === "string").slice(0, 200) : []
  } catch {
    return []
  }
}
const year = (d: string) => (/^\d{4}/.test(d) ? Number(d.slice(0, 4)) : null)
const sortKey = (d: string) => (d === "current" ? "0000" : d)

function StatusPill({ s }: { s: string }) {
  const t = pubTone(s)
  return (
    <span className={cn("mono-xs px-1.5 py-0.5 whitespace-nowrap",
      t === "watch" ? "bg-watch-bg text-watch" : t === "info" ? "bg-info-bg text-info" : t === "muted" ? "bg-soft text-text-3" : "bg-good-bg text-good")}>{s}</span>
  )
}

/**
 * Library: authoritative documents bucketed two ways, by what the document is (type)
 * and by what the reader is trying to do (objective). Objectives map back to the atlas perspectives.
 * Pattern inspired by operatic-ai/corl-explorer: task chips, TL;DRs, grid or stack view, and a shareable reading list.
 */
export function Library({ nav, atlas, live, owner, persp, setPersp, sub, onChange }: {
  nav?: number; atlas: Atlas; live: boolean; owner: boolean; persp: string; setPersp: (v: string) => void; sub: string | null
  onChange: (fn: (a: Atlas) => Atlas) => void
}) {
  const docs = atlas.publications ?? []
  const [goals, setGoals] = useState<string[]>(() => (sub?.startsWith("obj=") ? sub.slice(4).split(",").filter((k) => OBJECTIVE[k]) : []))
  const [all, setAll] = useState(false) // false = match any selected objective, true = match all
  const obj = goals.length === 1 ? goals[0] : null
  const toggleGoal = (k: string) => setGoals((g) => (g.includes(k) ? g.filter((x) => x !== k) : [...g, k]))
  const [types, setTypes] = useState<Set<PubType>>(new Set())
  const [jur, setJur] = useState<string | null>(null)
  const [yr, setYr] = useState<number | null>(null)
  const [q, setQ] = useState("")
  const [sort, setSort] = useState<"new" | "old" | "title">("new")
  const [view, setView] = useState<"grid" | "stack">(() => (localStorage.getItem("atlas-lib-view") === "stack" ? "stack" : "grid"))
  const [mine, setMine] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(LIST_KEY) || "[]") } catch { return [] }
  })
  const [onlyList, setOnlyList] = useState(false)
  const [showList, setShowList] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [form, setForm] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const formBox = useRef<HTMLDivElement>(null)
  const shared = useMemo(() => (sub?.startsWith("list=") ? dec(sub.slice(5)) : null), [sub])

  useEffect(() => void localStorage.setItem(LIST_KEY, JSON.stringify(mine)), [mine])
  useEffect(() => void localStorage.setItem("atlas-lib-view", view), [view])

  const p = atlas.perspectives.find((x) => x.id === persp) ?? null
  const objs = p ? OBJECTIVES.filter((o) => o.persp.includes(p.id)) : OBJECTIVES
  useEffect(() => setGoals((g) => g.filter((k) => objs.some((o) => o.k === k))), [persp]) // eslint-disable-line react-hooks/exhaustive-deps
  // keep the selected objectives in the address bar so a filtered view can be linked
  useEffect(() => {
    if (shared) return
    const h = goals.length ? `#library/obj=${goals.join(",")}` : "#library"
    if (window.location.hash !== h) history.replaceState(null, "", h)
  }, [goals, shared])
  // links from search and the Contribute menu: #library/add, /q=<text>
  useEffect(() => {
    if (sub === "add") {
      setForm(true); setErr(null); setOk(null)
      // wait one commit so the form exists before moving focus into it
      setTimeout(() => {
        formBox.current?.scrollIntoView({ block: "center", behavior: "smooth" })
        formBox.current?.querySelector<HTMLElement>("input, select")?.focus({ preventScroll: true })
      }, 50)
    } else if (sub?.startsWith("q=")) (setGoals([]), setTypes(new Set()), setJur(null), setYr(null), setOnlyList(false), setQ(decodeURIComponent(sub.slice(2))))
  }, [sub, nav]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (sub?.startsWith("obj=")) setGoals(sub.slice(4).split(",").filter((k) => OBJECTIVE[k])) }, [sub])

  const problem = useMemo(() => Object.fromEntries(atlas.problems.map((x) => [x.id, x])), [atlas.problems])
  const inLens = useMemo(() => (p ? docs.filter((d) => d.objectives.some((o) => objs.some((x) => x.k === o))) : docs), [docs, p, objs])
  const base = useMemo(() => {
    if (shared) return docs.filter((d) => shared.includes(d.id))
    if (onlyList) return docs.filter((d) => mine.includes(d.id))
    return inLens
  }, [shared, onlyList, docs, mine, inLens])

  const match = (d: Publication, skip?: "type" | "obj" | "year") => {
    if (skip !== "obj" && goals.length && !(all ? goals.every((g) => d.objectives.includes(g)) : goals.some((g) => d.objectives.includes(g)))) return false
    if (skip !== "type" && types.size && !types.has(d.type)) return false
    if (jur && d.jurisdiction !== jur) return false
    if (skip !== "year" && yr && year(d.date) !== yr) return false
    const s = q.trim().toLowerCase()
    if (s && !`${d.title} ${d.issuer} ${d.tldr ?? ""} ${d.why ?? ""}`.toLowerCase().includes(s)) return false
    return true
  }
  const shown = useMemo(() => {
    const out = base.filter((d) => match(d))
    if (sort === "title") return out.sort((a, b) => a.title.localeCompare(b.title))
    return out.sort((a, b) => (sort === "new" ? sortKey(b.date).localeCompare(sortKey(a.date)) : sortKey(a.date).localeCompare(sortKey(b.date))))
  }, [base, goals, all, types, jur, yr, q, sort]) // eslint-disable-line react-hooks/exhaustive-deps

  const years = useMemo(() => {
    const n: Record<number, number> = {}
    for (const d of base) if (match(d, "year")) { const y = year(d.date); if (y && y >= 2019) n[y] = (n[y] ?? 0) + 1 }
    const ys = Object.keys(n).map(Number)
    if (!ys.length) return []
    const out = []
    for (let y = Math.min(...ys); y <= Math.max(...ys); y++) out.push({ y, n: n[y] ?? 0 })
    return out
  }, [base, goals, all, types, jur, q]) // eslint-disable-line react-hooks/exhaustive-deps
  const maxY = Math.max(1, ...years.map((x) => x.n))
  const objCount = (k: string) => base.filter((d) => d.objectives.includes(k) && match(d, "obj")).length
  const objMax = Math.max(1, ...objs.map((o) => objCount(o.k)))
  const listKey = [goals.join(), all, [...types].join(), jur, yr, q, sort, onlyList, view].join("|")

  const toggle = (id: string) => setMine((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]))
  const clear = () => (setGoals([]), setTypes(new Set()), setJur(null), setYr(null), setQ(""))
  const active = !!(goals.length || types.size || jur || yr || q)
  const remove = async (d: Publication) => {
    if (!confirm(`Remove "${d.title}" from the library?`)) return
    try {
      await delPublication(d.id)
      onChange((a) => ({ ...a, publications: a.publications.filter((x) => x.id !== d.id) }))
      setMine((m) => m.filter((x) => x !== d.id))
    } catch (e) { setErr((e as Error).message) }
  }

  const filters = (
    <div className="space-y-6">
      <div>
        <label className="mono-xs text-text-3" htmlFor="lib-persp">I am a</label>
        <select id="lib-persp" value={persp} onChange={(e) => setPersp(e.target.value)} className={cn(field, "mt-1.5")}>
          <option value="all">Any stakeholder</option>
          {atlas.perspectives.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
        </select>
      </div>
      <div>
        <div className="mono-xs text-text-3">Document type</div>
        <div className="mt-1.5 flex flex-col gap-0.5">
          {PUB_TYPES.map((t) => {
            const on = types.has(t.k)
            const n = base.filter((d) => d.type === t.k && match(d, "type")).length
            return (
              <label key={t.k} className="flex items-center gap-2 px-1 py-1 text-[13px] cursor-pointer text-text-2 hover:text-foreground" title={t.blurb}>
                <input type="checkbox" checked={on} className="accent-[var(--clay)] size-4"
                  onChange={() => setTypes((s) => { const n2 = new Set(s); if (on) n2.delete(t.k); else n2.add(t.k); return n2 })} />
                <span className="flex-1">{t.label}</span><span className="mono-xs text-text-3 tnum">{n}</span>
              </label>
            )
          })}
        </div>
      </div>
      <div>
        <div className="mono-xs text-text-3">Jurisdiction</div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {JUR.map((j) => (
            <button key={j.k} type="button" aria-pressed={jur === j.k} onClick={() => setJur(jur === j.k ? null : j.k)}
              className={cn(chip, jur === j.k ? "border-clay text-clay bg-clay-bg" : "border-border text-text-2 hover:text-foreground")}>{j.label}</button>
          ))}
        </div>
      </div>
      {active && <button type="button" onClick={clear} className="press mono-xs text-clay hover:underline">Clear all filters</button>}
    </div>
  )

  return (
    <MotionConfig reducedMotion="user">
    <div className="relative flex-1 min-h-0">
      <div className="h-full overflow-y-auto">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8 md:py-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mono text-text-3">Maritime Robotics Atlas library: documents that set the rules. Pick what you want to do.</p>
              <h1 className="mt-3 text-[32px] md:text-[40px] leading-[1.05] font-semibold tracking-tight text-balance"><Count v={docs.length} /> documents that set the rules</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!live && <span className="mono-xs text-text-3 mr-1">Offline copy: adding is unavailable.</span>}
              <button type="button" onClick={() => setShowList(true)} className="press inline-flex items-center gap-2 h-10 px-3 border border-border text-[13px] hover:border-text-3">
                <BookmarkCheck className="size-4 text-clay" aria-hidden /> Reading list <span className="mono-xs tnum text-text-3">{mine.length}</span>
              </button>
              <button type="button" disabled={!live} onClick={() => (setForm(!form), setErr(null), setOk(null))}
                className="press inline-flex items-center gap-2 h-10 px-4 bg-clay text-on-clay hover:bg-clay-strong text-[13px] font-medium disabled:opacity-40">
                <Plus className="size-4" aria-hidden /> Add a document
              </button>
            </div>
          </div>
          {err && <p role="alert" className="mt-4 text-[13px] text-bad bg-bad-bg px-3 py-2">{err}</p>}
          {ok && <Saved msg={ok} onClose={() => setOk(null)} />}
          <div ref={formBox}>
          {form && live && <PubForm atlas={atlas} onErr={setErr} onCancel={() => setForm(false)} onDone={(d) => (onChange((a) => ({ ...a, publications: [...a.publications, d] })), setForm(false), clear(), setOk(`“${d.title}” is now in the library.`))} />}
          </div>

          {shared && (
            <div className="mt-5 border border-clay bg-clay-bg p-3 flex flex-wrap items-center justify-between gap-3 text-[13px]">
              <span>Viewing a shared reading list with {base.length} {base.length === 1 ? "document" : "documents"}.</span>
              <span className="flex gap-2">
                <button type="button" onClick={() => setMine((m) => [...new Set([...m, ...shared])])} className="press h-8 px-3 bg-clay text-on-clay hover:bg-clay-strong font-medium">Add to my list</button>
                <button type="button" onClick={() => (window.location.hash = "library")} className="press h-8 px-3 border border-border bg-background">Show whole library</button>
              </span>
            </div>
          )}

          {/* stakeholder objectives: the primary way into the library */}
          <section aria-labelledby="lib-goals" className="mt-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="lib-goals" className="mono-xs text-text-3">
                I want to{p ? <span className="normal-case tracking-normal"> · goals for a {p.label.toLowerCase()}</span> : null}
              </h2>
              <div className="flex items-center gap-3">
                {goals.length > 1 && (
                  <div className="flex border border-border mono-xs" role="group" aria-label="How to combine objectives">
                    <button type="button" aria-pressed={!all} onClick={() => setAll(false)} className={cn("press px-2 h-7", !all ? "bg-soft text-foreground" : "text-text-3")}>Any</button>
                    <button type="button" aria-pressed={all} onClick={() => setAll(true)} className={cn("press px-2 h-7 border-l border-border", all ? "bg-soft text-foreground" : "text-text-3")}>All</button>
                  </div>
                )}
                {goals.length > 0 && <button type="button" onClick={() => setGoals([])} className="press mono-xs text-clay hover:underline">Clear objectives</button>}
              </div>
            </div>
            {/* the objective filter doubles as the chart of what the library covers */}
            <BlurFade duration={0.3} className="mt-2">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-border border border-border" role="group" aria-label="Filter by objective">
                {objs.map((o) => {
                  const on = goals.includes(o.k)
                  const n = objCount(o.k)
                  return (
                    <button key={o.k} type="button" aria-pressed={on} onClick={() => toggleGoal(o.k)} title={o.q}
                      className={cn("press p-3 md:p-4 text-left bg-card hover:bg-secondary", on && "bg-clay-solid hover:bg-clay-solid", !on && (goals.length > 0 || !n) && "text-text-3")}>
                      <span className="block text-[13px] leading-tight truncate">{o.label}</span>
                      <span className="mt-2 block text-[28px] leading-none font-semibold tracking-tight tnum">{n}</span>
                      <span className="mt-2.5 block h-1 bg-border" aria-hidden>
                        <span className="block h-full bg-clay transition-[width] duration-300 ease-(--ease-out)" style={{ width: `${(n / objMax) * 100}%` }} />
                      </span>
                    </button>
                  )
                })}
              </div>
            </BlurFade>
          </section>

          <div className="mt-8 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[260px_minmax(0,1fr)] gap-8">
            <aside aria-label="Filters" className="hidden lg:block lg:sticky lg:top-4 self-start">{filters}</aside>
            <div className="min-w-0">
              {/* objective question */}
              {obj ? (
                <div>
                  <div className="mono-xs text-text-3">I want to {OBJECTIVE[obj].label[0].toLowerCase() + OBJECTIVE[obj].label.slice(1)}</div>
                  <p className="text-[18px] font-semibold text-balance">{OBJECTIVE[obj].q}</p>
                </div>
              ) : goals.length > 1 ? (
                <p className="text-[13px] text-text-2">Documents that help {all ? "with all of" : "with any of"}: <span className="text-foreground">{goals.map((g) => OBJECTIVE[g].label).join(", ")}</span>.</p>
              ) : p ? (
                <p className="text-[13px] text-text-2">Showing documents that serve a <span className="text-foreground font-medium">{p.label.toLowerCase()}</span>: {objs.map((o) => o.label[0].toLowerCase() + o.label.slice(1)).join(", ")}.</p>
              ) : null}

              {/* year strip */}
              {years.length > 1 && (
                <div className="mt-4" role="group" aria-label="Documents by year">
                  <div className="flex items-baseline justify-between gap-3 mb-2">
                    <span className="mono-xs text-text-3">Documents by year{yr ? `: ${yr}` : ""}</span>
                    {yr
                      ? <button type="button" onClick={() => setYr(null)} className="press mono-xs text-clay hover:text-foreground">Clear year</button>
                      : <span className="mono-xs text-text-3">Pick a year to filter</span>}
                  </div>
                  <div className="flex items-end gap-1 h-16 sm:h-20">
                    {years.map(({ y, n }) => {
                      const on = yr === y
                      return (
                        <button key={y} type="button" disabled={!n} onClick={() => setYr(on ? null : y)} aria-pressed={on}
                          aria-label={`${y}: ${n} documents`} title={`${y}: ${n}`}
                          className="press group flex-1 min-w-[22px] h-full flex flex-col justify-end items-stretch disabled:cursor-default">
                          <span className={cn("block text-center font-mono text-[11px] leading-none pb-1 tnum", on ? "text-clay" : "text-text-3 group-hover:text-foreground")}>{n || ""}</span>
                          <motion.span initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                            className={cn("block origin-bottom transition-colors", on ? "bg-clay" : yr ? "bg-border" : "bg-clay/55 group-hover:bg-clay")}
                            style={{ height: n ? `${Math.max(8, (n / maxY) * 78)}%` : "2px" }} />
                        </button>
                      )
                    })}
                  </div>
                  <div className="flex gap-1 mt-1">
                    {years.map(({ y }) => <span key={y} className={cn("flex-1 min-w-[22px] text-center mono-xs tnum", yr === y ? "text-clay" : "text-text-3")}>{years.length > 10 ? `\u2019${String(y).slice(2)}` : y}</span>)}
                  </div>
                </div>
              )}

              {/* toolbar */}
              <div className="mt-4 flex flex-wrap items-center gap-2 justify-between">
                <div className="flex items-center gap-2 w-full sm:w-auto sm:flex-1 min-w-0">
                  <label className="relative flex-1 min-w-0 sm:max-w-[360px]">
                    <span className="sr-only">Search the library</span>
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-text-3" aria-hidden />
                    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search documents" className={cn(field, "pl-8")} />
                  </label>
                  <button type="button" onClick={() => setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen}
                    className="press lg:hidden flex-none inline-flex items-center gap-2 h-10 px-3 border border-border text-[13px]">
                    <SlidersHorizontal className="size-4" aria-hidden /> Filters
                    {types.size + (jur ? 1 : 0) + (persp !== "all" ? 1 : 0) > 0 && <span className="mono-xs tnum grid place-items-center min-w-5 h-5 px-1 bg-clay text-on-clay hover:bg-clay-strong">{types.size + (jur ? 1 : 0) + (persp !== "all" ? 1 : 0)}</span>}
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <span className="mono-xs text-text-3 tnum whitespace-nowrap max-[359px]:w-full mr-auto sm:mr-0">{shown.length} shown</span>
                  <label className="sr-only" htmlFor="lib-sort">Sort</label>
                  <select id="lib-sort" value={sort} onChange={(e) => setSort(e.target.value as never)} className={cn(field, "w-auto h-10 sm:h-9")}>
                    <option value="new">Newest first</option>
                    <option value="old">Oldest first</option>
                    <option value="title">Title A–Z</option>
                  </select>
                  {!shared && (
                    <button type="button" aria-pressed={onlyList} onClick={() => setOnlyList(!onlyList)} title="Show only my reading list"
                      className={cn("press grid place-items-center size-10 sm:size-9 border", onlyList ? "border-clay text-clay bg-clay-bg" : "border-border text-text-3 hover:text-foreground")}>
                      <Bookmark className="size-4" /><span className="sr-only">Only my reading list</span>
                    </button>
                  )}
                  <div className="flex border border-border" role="group" aria-label="Layout">
                    <button type="button" aria-pressed={view === "grid"} onClick={() => setView("grid")} className={cn("press grid place-items-center size-10 sm:size-9", view === "grid" ? "bg-soft text-foreground" : "text-text-3")}><LayoutGrid className="size-4" /><span className="sr-only">Grid</span></button>
                    <button type="button" aria-pressed={view === "stack"} onClick={() => setView("stack")} className={cn("press grid place-items-center size-10 sm:size-9 border-l border-border", view === "stack" ? "bg-soft text-foreground" : "text-text-3")}><List className="size-4" /><span className="sr-only">Stack</span></button>
                  </div>
                </div>
              </div>
              <Open open={filtersOpen}><div className="lg:hidden mt-4 border border-border bg-card p-4">{filters}</div></Open>

              {shown.length === 0 ? (
                <p className="mt-10 text-text-2">No documents match. <button type="button" onClick={() => (clear(), setOnlyList(false))} className="press text-clay hover:underline">Clear filters</button></p>
              ) : (
                <DocList key={listKey} items={shown} stack={view === "stack"} render={(d) => (
                  <Doc key={d.id} d={d} stack={view === "stack"} saved={mine.includes(d.id)} onSave={() => toggle(d.id)} goals={goals}
                    problem={problem} onObj={toggleGoal} onRemove={live && owner ? () => remove(d) : undefined} />
                )} />
              )}

              <div className="mt-10 border-t border-border">
                <More label="Method">
                  <Notes>
                    <li>The library holds executive actions, laws, directives, strategies, standards, oversight reports and funding guides for maritime production in North America.</li>
                    <li>Pick what you are trying to do, and each document says why it matters to you.</li>
                    <li>Summaries are plain-language readings of public documents, not legal advice; check each source for exact text and current status.</li>
                    <li>Dollar figures are left out on purpose. Library structure inspired by <Ext href="https://github.com/operatic-ai/corl-explorer">corl-explorer</Ext>.</li>
                  </Notes>
                </More>
              </div>
            </div>
          </div>
        </div>
      </div>
      <AnimatePresence>{showList && <ReadingList docs={docs} ids={mine} setIds={setMine} onClose={() => setShowList(false)} />}</AnimatePresence>
    </div>
    </MotionConfig>
  )
}

/** The first ten documents, with the rest one click away. Remounts when the filters change, so it always starts short. */
function DocList({ items, stack, render }: { items: Publication[]; stack: boolean; render: (d: Publication) => React.ReactNode }) {
  const [all, setAll] = useState(false)
  const rest = items.slice(10)
  const box = stack ? "flex flex-col" : "grid gap-3 grid-cols-[minmax(0,1fr)] md:grid-cols-2"
  return (
    <>
      <div className={cn("mt-5", box, stack && "border-t border-border")}>{items.slice(0, 10).map(render)}</div>
      <Open open={all}><div className={cn(box, !stack && "pt-3")}>{rest.map(render)}</div></Open>
      {rest.length > 0 && (
        <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="press mono mt-4 inline-flex items-center gap-1.5 text-text-2 hover:text-foreground">
          {all ? "Show first 10" : `Show ${rest.length} more`}<Chevron open={all} />
        </button>
      )}
    </>
  )
}

function Doc({ d, stack, saved, onSave, goals, problem, onObj, onRemove }: {
  d: Publication; stack: boolean; saved: boolean; onSave: () => void; goals: string[]
  problem: Record<string, Atlas["problems"][number]>; onObj: (k: string) => void; onRemove?: () => void
}) {
  return (
    <article className={cn("flex flex-col", stack ? "py-5 border-b border-border" : "border border-border bg-card p-4 hover:border-text-3 transition-colors")}>
      <div className="flex items-center gap-2">
        <span className="mono-xs text-clay truncate">{PUB_TYPE[d.type]?.label ?? d.type}</span>
        <span className="ml-auto flex-none flex items-center gap-1">
          <StatusPill s={d.status} />
          {onRemove && (
            <button type="button" onClick={onRemove} aria-label={`Remove ${d.title}`} title="Remove this document" className="press grid place-items-center size-10 sm:size-8 text-text-3 hover:text-bad"><Trash2 className="size-3.5" /></button>
          )}
          <button type="button" onClick={onSave} aria-pressed={saved} aria-label={saved ? "Remove from reading list" : "Save to reading list"} title={saved ? "Saved" : "Save to reading list"}
            className={cn("press grid place-items-center size-10 sm:size-8 -mr-2 sm:mr-0", saved ? "text-clay" : "text-text-3 hover:text-foreground")}>
            {saved ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
          </button>
        </span>
      </div>
      <h3 className="mt-1.5 text-[16px] leading-snug font-semibold text-balance">
        <a href={d.url} target="_blank" rel="noopener noreferrer" className="hover:text-clay">{d.title}</a>
      </h3>
      <div className="mt-0.5 text-[13px] text-text-3">
        {d.issuer} · {d.jurisdiction === "Intl" ? "International" : d.jurisdiction === "CA" ? "Canada" : "U.S."} · {pubDate(d.date)}
        {d.added_on_site && <span className="ml-2 mono-xs px-1.5 py-0.5 bg-clay-bg text-clay">Added by a visitor</span>}
      </div>
      <div className={cn(stack && "md:grid md:grid-cols-[1fr_1fr] md:gap-6")}>
        {d.tldr && <p className="mt-2.5 text-[13px] text-text-2 text-pretty"><span className="mono-xs text-text-3 mr-1.5">TL;DR</span>{d.tldr}</p>}
        {d.why && <p className="mt-2.5 text-[13px] text-pretty bg-clay-bg px-2.5 py-2"><span className="mono-xs text-text-3 block">Why it matters</span>{d.why}</p>}
      </div>
      <div className="mt-auto pt-3 flex flex-wrap items-center gap-1.5">
        {d.objectives.map((o) => OBJECTIVE[o] && (
          <button key={o} type="button" onClick={() => onObj(o)} className={cn("press mono-xs px-2 py-1.5 sm:px-1.5 sm:py-0.5 border", goals.includes(o) ? "border-clay text-clay" : "border-border text-text-2 hover:text-foreground")}>
            {OBJECTIVE[o].label}
          </button>
        ))}
        {d.problems.slice(0, 3).map((x) => problem[x] && (
          <a key={x} href={`#problems/${x}`} className="mono-xs px-2 py-1.5 sm:px-1.5 sm:py-0.5 bg-soft text-text-2 hover:text-foreground max-w-full truncate" title={`Problem: ${problem[x].title}`}>⚑ {problem[x].title}</a>
        ))}
        <a href={d.url} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-1 min-h-10 sm:min-h-0 pl-2 text-[13px] text-clay hover:underline">Read <ArrowRight className="size-3.5" aria-hidden /></a>
      </div>
    </article>
  )
}

function ReadingList({ docs, ids, setIds, onClose }: { docs: Publication[]; ids: string[]; setIds: (fn: (m: string[]) => string[]) => void; onClose: () => void }) {
  const [copied, setCopied] = useState(false)
  const items = ids.map((id) => docs.find((d) => d.id === id)).filter(Boolean) as Publication[]
  const link = `${location.origin}${location.pathname}#library/list=${enc(items.map((d) => d.id))}`
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", k)
    return () => window.removeEventListener("keydown", k)
  }, [onClose])
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1600) } catch { /* clipboard blocked */ }
  }
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="absolute inset-0 z-30 flex justify-end bg-black/30" onClick={onClose}>
      <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
        role="dialog" aria-label="Reading list" onClick={(e) => e.stopPropagation()} className="h-full w-full max-w-[420px] bg-background border-l border-border flex flex-col">
        <div className="flex items-center justify-between px-5 h-14 border-b border-border">
          <h2 className="font-semibold">Reading list <span className="text-text-3 font-normal tnum">{items.length}</span></h2>
          <button type="button" onClick={onClose} aria-label="Close reading list" className="press grid place-items-center size-9 text-text-3 hover:text-foreground"><X className="size-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          {!items.length ? (
            <p className="text-[13px] text-text-2">Save documents with the bookmark icon. Your list stays in this browser, and you can share it as a link.</p>
          ) : (
            <ol className="space-y-3">
              {items.map((d, i) => (
                <li key={d.id} className="flex gap-3 items-start">
                  <span className="mono-xs text-text-3 tnum w-5 pt-0.5">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-[13px] font-medium hover:text-clay">{d.title}</a>
                    <div className="mono-xs text-text-3">{PUB_TYPE[d.type]?.label} · <span className="whitespace-nowrap">{pubDate(d.date)}</span></div>
                  </div>
                  <button type="button" onClick={() => setIds((m) => m.filter((x) => x !== d.id))} aria-label={`Remove ${d.title}`} className="press grid place-items-center size-8 text-text-3 hover:text-bad"><X className="size-4" /></button>
                </li>
              ))}
            </ol>
          )}
        </div>
        {items.length > 0 && (
          <div className="border-t border-border p-5 space-y-2">
            <button type="button" onClick={copy} className="press w-full inline-flex items-center justify-center gap-2 h-10 bg-clay text-on-clay hover:bg-clay-strong text-[13px] font-medium">
              {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />} {copied ? "Link copied" : "Copy share link"}
            </button>
            <p className="text-[12px] text-text-3">Anyone with this link can open it to see your list.</p>
            <button type="button" onClick={() => confirm("Clear your reading list?") && setIds(() => [])} className="press w-full h-9 text-[13px] text-text-2 hover:text-bad">Clear list</button>
          </div>
        )}
      </motion.aside>
    </motion.div>
  )
}

function PubForm({ atlas, onDone, onErr, onCancel }: { atlas: Atlas; onDone: (d: Publication) => void; onErr: (e: string | null) => void; onCancel: () => void }) {
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const f = Object.fromEntries(fd) as Record<string, string>
    if (/\$/.test(`${f.title}${f.tldr}${f.why}`)) return onErr("Please leave out prices and dollar figures.")
    setBusy(true); onErr(null)
    try {
      onDone(await addPublication({ ...f, type_of: f.type_of, objectives: fd.getAll("objectives"), problems: fd.getAll("problems") }))
    } catch (x) { onErr((x as Error).message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="mt-5 border border-border bg-card p-4 grid md:grid-cols-4 gap-3" aria-label="Add a document">
      <p className="md:col-span-4 text-[13px] text-text-2">Add an official or authoritative document: an order, law, directive, plan, standard, oversight report or funding guide. A link to the document or its official page is required. No prices or dollar figures. Only the site owner can remove documents.</p>
      <label className="md:col-span-4 text-[13px]">Title<input name="title" required maxLength={300} className={cn(field, "mt-1")} /></label>
      <label className="md:col-span-2 text-[13px]">Issuer<input name="issuer" required maxLength={160} placeholder="e.g. Naval Sea Systems Command" className={cn(field, "mt-1")} /></label>
      <label className="text-[13px]">Type<select name="type_of" required className={cn(field, "mt-1")}>{PUB_TYPES.map((t) => <option key={t.k} value={t.k}>{t.label}</option>)}</select></label>
      <label className="text-[13px]">Date<input name="date" required pattern="\d{4}(-\d{2}(-\d{2})?)?" placeholder="YYYY-MM-DD" className={cn(field, "mt-1")} /></label>
      <label className="text-[13px]">Jurisdiction<select name="jurisdiction" className={cn(field, "mt-1")}>{JUR.map((j) => <option key={j.k} value={j.k}>{j.label}</option>)}</select></label>
      <label className="text-[13px]">Status<select name="status" defaultValue="Published" className={cn(field, "mt-1")}>{PUB_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
      <label className="md:col-span-2 text-[13px]">Link (required)<input name="url" type="url" required placeholder="https://" className={cn(field, "mt-1")} /></label>
      <fieldset className="md:col-span-4 text-[13px]">
        <legend>Helps someone who wants to</legend>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1.5">
          {OBJECTIVES.map((o) => <label key={o.k} className="inline-flex items-center gap-1.5 text-text-2"><input type="checkbox" name="objectives" value={o.k} className="accent-[var(--clay)] size-4" />{o.label}</label>)}
        </div>
      </fieldset>
      <fieldset className="md:col-span-4 text-[13px]">
        <legend>Related problems (optional)</legend>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1.5">
          {atlas.problems.map((p) => <label key={p.id} className="inline-flex items-center gap-1.5 text-text-2"><input type="checkbox" name="problems" value={p.id} className="accent-[var(--clay)] size-4" />{p.title}</label>)}
        </div>
      </fieldset>
      <label className="md:col-span-4 text-[13px]">TL;DR<textarea name="tldr" maxLength={800} rows={2} placeholder="What the document does, in one or two sentences" className={cn(field, "mt-1 h-auto py-2")} /></label>
      <label className="md:col-span-4 text-[13px]">Why it matters<input name="why" maxLength={400} placeholder="What it means for someone working in this space" className={cn(field, "mt-1")} /></label>
      <FormFoot busy={busy} label="Save document" onCancel={onCancel} span="md:col-span-4" />
    </form>
  )
}
