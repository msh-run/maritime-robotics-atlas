import { useEffect, useMemo, useState } from "react"
import { AnimatePresence, MotionConfig, motion } from "motion/react"
import { ChevronDown } from "lucide-react"
import { BlurFade } from "@/components/ui/blur-fade"
import { NumberTicker } from "@/components/ui/number-ticker"
import { Segmented } from "./Segmented"
import { Ext, OrgDrawer } from "./Shared"
import { ROLE, roleColor, type Atlas, type Index, type Org, type Role, type Stance } from "@/lib/atlas"
import { GAP_GROUPS, NEW_ENTRANTS, PROOF, STAGES } from "@/data/analytics"

const nm = (o: Org) => o.short || o.name
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`
const PROOF_KINDS = ["contract", "deployment", "supply"]
const KEY_ROLES: Role[] = ["government", "capital", "shipyard", "autonomy", "robotics", "enabler"]
const EASE = [0.23, 1, 0.32, 1] as const
type View = "industry" | "robotics" | "proof" | "gaps"
const VIEWS: { v: View; label: string }[] = [
  { v: "industry", label: "Industry" },
  { v: "robotics", label: "Robotics" },
  { v: "proof", label: "Proof" },
  { v: "gaps", label: "Gaps" },
]
const STANCE_LABEL: [Stance, string][] = [["owner", "Owns it"], ["affected", "Feels it"], ["addressing", "Works on it"], ["funding", "Pays"]]

function useCompact() {
  const q = "(max-width: 639px)"
  const [c, setC] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const on = () => setC(m.matches)
    m.addEventListener("change", on)
    return () => m.removeEventListener("change", on)
  }, [])
  return c
}

export function Dot({ role, title }: { role: Role; title?: string }) {
  return <i title={title} className="inline-block flex-none size-[9px] rounded-full" style={{ background: roleColor(role) }} />
}

/** Height-open region shared by rows and disclosures. */
export function Open({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.26, ease: EASE }} className="overflow-hidden">
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Chevron({ open }: { open: boolean }) {
  return <ChevronDown aria-hidden className={`flex-none size-4 text-text-3 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
}

/** Reference detail kept one click away: method notes and full lists. */
export function More({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-border">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="press mono w-full flex items-center justify-between gap-3 py-3 text-left text-text-2 hover:text-foreground">
        {label}<Chevron open={open} />
      </button>
      <Open open={open}><div className="pb-5">{children}</div></Open>
    </div>
  )
}

export function Notes({ children }: { children: React.ReactNode }) {
  return <ul className="pl-5 list-disc space-y-1.5 text-[14px] text-text-2 max-w-[80ch]">{children}</ul>
}

function Heading({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 mb-5">
      <h2 className="text-[22px] md:text-[26px] leading-tight font-semibold tracking-tight text-balance max-w-[40ch]">{children}</h2>
      {aside}
    </div>
  )
}

function Chip({ o, ix, onOrg }: { o: Org; ix: Index; onOrg: (id: string) => void }) {
  return (
    <li>
      <button type="button" onClick={() => onOrg(o.id)} title={`${o.name}: ${plural(ix.deg(o.id), "connection")}`}
        className="press inline-flex items-center gap-[7px] px-2.5 py-1.5 border border-border bg-background text-[14px] leading-snug hover:border-text-3">
        <Dot role={o.role} />{nm(o)}<span className="font-mono text-[12px] text-text-3 tnum">{ix.deg(o.id)}</span>
      </button>
    </li>
  )
}

/** One cell of the industry chart: a count, the five best-connected names, and the rest one click away. */
function Group({ title, orgs, ix, onOrg, hot, className = "" }: { title: string; orgs: Org[]; ix: Index; onOrg: (id: string) => void; hot?: boolean; className?: string }) {
  const [all, setAll] = useState(false)
  const rest = orgs.slice(5)
  return (
    <div className={`p-4 md:p-5 ${hot ? "bg-clay-bg" : "bg-card"} ${className}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[18px] font-semibold tracking-tight">{title}</h3>
        <span className="text-[28px] leading-none font-semibold tnum">{orgs.length}</span>
      </div>
      <ul className="mt-3 flex flex-wrap gap-1.5">{orgs.slice(0, 5).map((o) => <Chip key={o.id} o={o} ix={ix} onOrg={onOrg} />)}</ul>
      <Open open={all}><ul className="pt-1.5 flex flex-wrap gap-1.5">{rest.map((o) => <Chip key={o.id} o={o} ix={ix} onOrg={onOrg} />)}</ul></Open>
      {rest.length > 0 && (
        <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="press mono mt-3 inline-flex items-center gap-1.5 text-text-2 hover:text-foreground">
          {all ? "Show top 5" : `Show ${rest.length} more`}<Chevron open={all} />
        </button>
      )}
    </div>
  )
}

function Track({ signed, shown, delay }: { signed: number; shown: number; delay: number }) {
  const pct = (s: number) => `${(s - 1) * 25}%`
  return (
    <span className="relative block h-6 mx-3" aria-hidden>
      <span className="absolute inset-x-0 top-1/2 h-px bg-border" />
      {[1, 2, 3, 4, 5].map((s) => <span key={s} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-px h-2 bg-text-3/50" style={{ left: pct(s) }} />)}
      {signed !== shown && (
        <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.4, delay, ease: EASE }}
          className="absolute top-1/2 -mt-px border-t-[1.5px] border-dashed border-text-3 origin-left" style={{ left: pct(shown), width: `${(signed - shown) * 25}%` }} />
      )}
      <span className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-foreground bg-card" style={{ left: pct(signed) }} />
      <span className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: pct(shown), background: roleColor("robotics") }} />
    </span>
  )
}

export function Analytics({ atlas, ix, go, sub, sel, setSel }: {
  atlas: Atlas; ix: Index; go: (h: string) => void; sub: string | null; sel: string | null; setSel: (id: string | null) => void
}) {
  const compact = useCompact()
  const view: View = VIEWS.some((x) => x.v === sub) ? (sub as View) : "industry"
  const vi = VIEWS.findIndex((x) => x.v === view)
  const [dir, setDir] = useState(1)
  const [row, setRow] = useState<string | null>(null)
  const toggle = (id: string) => setRow(row === id ? null : id)

  const byDeg = (a: Org, b: Org) => ix.deg(b.id) - ix.deg(a.id) || nm(a).localeCompare(nm(b))

  /* ---------- industry: makers by what they make and how long they have been at it ---------- */
  const industry = useMemo(() => {
    const pick = (roles: Role[], entrant: boolean | null) =>
      atlas.orgs.filter((o) => roles.includes(o.role) && (entrant === null || NEW_ENTRANTS.has(o.id) === entrant)).sort(byDeg)
    return {
      government: pick(["government"], null),
      capital: pick(["capital"], null),
      quads: [
        { title: "New shipbuilders", orgs: pick(["shipyard", "autonomy"], true), hot: false },
        { title: "New toolmakers", orgs: pick(["robotics", "enabler"], true), hot: true },
        { title: "Established yards", orgs: pick(["shipyard", "autonomy"], false), hot: false },
        { title: "Established suppliers", orgs: pick(["robotics", "enabler"], false), hot: false },
      ],
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atlas, ix])

  /* ---------- robotics: companies by breadth and proof ---------- */
  const robots = useMemo(() => {
    const rows = atlas.orgs.filter((o) => o.role === "robotics").map((o) => {
      const probs = atlas.problem_orgs.filter((x) => x.org_id === o.id && x.stance === "addressing")
        .map((x) => atlas.problems.find((p) => p.id === x.problem_id)?.title).filter(Boolean) as string[]
      const ties = (ix.byOrg[o.id] ?? []).filter((l) => PROOF_KINDS.includes(l.kind)).length
      return { o, x: probs.length, y: ties, probs: probs.sort() }
    })
    return rows.sort((a, b) => b.y - a.y || b.x - a.x || nm(a.o).localeCompare(nm(b.o)))
  }, [atlas, ix])

  /* ---------- proof: commitment signed against work shown ---------- */
  const proof = PROOF.filter((p) => ix.org[p.id])
  const shown = Object.fromEntries(proof.map((p) => [p.id, p.shown]))

  /* ---------- gaps: the problems by who is recorded against them ---------- */
  const gaps = useMemo(() => {
    const known = new Set(GAP_GROUPS.flatMap((g) => g.rows.map((r) => r.id)))
    const rest = atlas.problems.filter((p) => !known.has(p.id)).map((p) => ({ id: p.id, reading: "Added to the atlas after this analysis was written." }))
    const groups = rest.length ? [...GAP_GROUPS, { label: "Not yet grouped", blurb: "Problems added since the readings were written.", rows: rest }] : GAP_GROUPS
    return groups.map((g) => ({
      ...g,
      rows: g.rows.flatMap((r) => {
        const p = atlas.problems.find((x) => x.id === r.id)
        if (!p) return []
        const who = (s: Stance) => atlas.problem_orgs.filter((x) => x.problem_id === p.id && x.stance === s && ix.org[x.org_id]).map((x) => ix.org[x.org_id])
        return [{ p, reading: r.reading, cells: STANCE_LABEL.map(([s]) => who(s)) }]
      }),
    })).filter((g) => g.rows.length)
  }, [atlas, ix])

  const cells = gaps.flatMap((g) => g.rows.flatMap((r) => r.cells))
  const tiles = [
    { n: atlas.orgs.length, label: "organizations mapped" },
    { n: proof.filter((p) => p.signed === 5).length, label: "robotics companies hold production-scale commitments" },
    { n: proof.filter((p) => p.shown === 5).length, label: "have shown production-scale work in public" },
    { n: cells.filter((c) => !c.length).length, label: `of ${cells.length} problem roles have nobody recorded`, bad: true },
  ]

  const names = (l: Org[]) => l.map((o, i) => (
    <span key={o.id}>{i > 0 && ", "}<button type="button" onClick={() => setSel(o.id)} className="press glink hover:text-clay">{nm(o)}</button></span>
  ))

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex-1 min-h-0">
        <div className="h-full overflow-y-auto">
          <div className="max-w-[1120px] mx-auto px-4 md:px-6 py-8 md:py-10">
            <p className="mono text-text-3">Analysis of the Maritime Robotics Atlas for shipbuilding planners. 7 December 2026. Pick a view.</p>
            <h1 className="mt-3 text-[32px] md:text-[40px] leading-[1.05] font-semibold tracking-tight text-balance max-w-[24ch]">
              The largest robotics commitments are running ahead of public proof
            </h1>

            <dl className="mt-7 grid grid-cols-2 md:grid-cols-4 gap-px bg-border border border-border">
              {tiles.map((t, i) => (
                <BlurFade key={t.label} delay={[0, 0.05, 0.09, 0.12][i]} duration={0.3} className="bg-card p-4 md:p-5 flex flex-col-reverse justify-end">
                  <dt className="mt-2 text-[14px] leading-snug text-text-2 text-pretty">{t.label}</dt>
                  <dd className={`text-[40px] md:text-[48px] leading-none font-semibold tracking-tight tnum ${t.bad ? "text-bad" : ""}`}>
                    <span className="sr-only">{t.n}</span>
                    <span aria-hidden>{t.n === 0 ? "0" : <NumberTicker value={t.n} className={`tracking-tight ${t.bad ? "text-bad dark:text-bad" : "text-foreground dark:text-foreground"}`} />}</span>
                  </dd>
                </BlurFade>
              ))}
            </dl>

            <nav aria-label="Views" className="mt-8 overflow-x-auto [scrollbar-width:none]">
              <Segmented id="va" label="Views" value={view} onChange={(v) => { setRow(null); setDir(VIEWS.findIndex((x) => x.v === v) >= vi ? 1 : -1); go(`analytics/${v}`) }} options={VIEWS} className="w-full" />
            </nav>

            <AnimatePresence mode="wait" initial={false} custom={dir}>
              <motion.section key={view} custom={dir} aria-label={VIEWS[vi].label}
                variants={{ enter: (d: number) => ({ opacity: 0, x: 10 * d }), on: { opacity: 1, x: 0 }, exit: (d: number) => ({ opacity: 0, x: -10 * d }) }}
                initial="enter" animate="on" exit="exit" transition={{ duration: 0.18, ease: EASE }} className="pt-7">

                {view === "industry" && (
                  <>
                    <Heading aside={
                      <ul className="mono text-text-3 flex flex-wrap gap-x-5 gap-y-1.5" aria-label="Role colors">
                        {KEY_ROLES.map((r) => <li key={r} className="flex items-center gap-2"><Dot role={r} />{ROLE[r].label}</li>)}
                      </ul>
                    }>New money is building ships and tools. The qualified base is still old.</Heading>
                    <div className="grid md:grid-cols-2 gap-px bg-border border border-border">
                      <Group title="Buyers and program offices" orgs={industry.government} ix={ix} onOrg={setSel} />
                      <Group title="Investors" orgs={industry.capital} ix={ix} onOrg={setSel} />
                    </div>
                    <p className="mono text-text-3 py-2.5 md:pl-[35px]">↓ Contracts, funding and investment flow down</p>
                    <div className="grid md:grid-cols-[34px_1fr]">
                      <div aria-hidden className="mono text-text-3 hidden md:flex justify-around items-center border border-r-0 border-border bg-secondary [writing-mode:vertical-rl] rotate-180">
                        <span>Incumbent</span><span>New entrant</span>
                      </div>
                      <div className="grid md:grid-cols-2 gap-px bg-border border border-border">
                        {industry.quads.map((q) => <Group key={q.title} title={q.title} orgs={q.orgs} ix={ix} onOrg={setSel} hot={q.hot} className={q.hot ? "!bg-clay-solid" : ""} />)}
                      </div>
                      <div aria-hidden className="mono text-text-3 hidden md:flex justify-between md:col-start-2 px-4 py-2 border border-t-0 border-border bg-secondary">
                        <span>← Makes ships</span><span>Makes the means of production →</span>
                      </div>
                    </div>
                    <div className="mt-6 border-t border-border">
                      <More label="What each group holds">
                        <Notes>
                          <li><b className="text-foreground">New shipbuilders.</b> Venture-backed builders of uncrewed vessels, and Anduril, which also makes submarine components.</li>
                          <li><b className="text-foreground">New toolmakers.</b> Robots, automated factories and new programs that raise what a yard or supplier can produce.</li>
                          <li><b className="text-foreground">Established yards.</b> Private and public yards that build and maintain the crewed fleet, plus legacy primes moving into uncrewed.</li>
                          <li><b className="text-foreground">Established suppliers.</b> Qualified part makers, older automation firms, trainers and trade bodies.</li>
                        </Notes>
                      </More>
                      <More label="Method">
                        <Notes>
                          <li>Role and connection counts come from the atlas. Each name carries its number of atlas connections. Shipyards and uncrewed builders sit on the left; robotics companies and suppliers and enablers sit on the right.</li>
                          <li>Incumbent or new entrant is a judgment added for this chart, not an atlas field. The rule is: formed in 2010 or later counts as a new entrant. Formation dates come from general knowledge and were not checked against sources.</li>
                          <li>Keel is placed as a new entrant by its 2024 formation, although it was assembled from three older fabricators. L3Harris is an uncrewed builder in the atlas but sits with the incumbents.</li>
                          <li>The right-hand column is broad. It includes trainers, trade bodies and a construction manager that do not make tools or parts themselves.</li>
                        </Notes>
                      </More>
                    </div>
                  </>
                )}

                {view === "robotics" && (
                  <>
                    <Heading>A few companies are both broad and proven. The rest specialize or are still early.</Heading>
                    <div className="border border-border bg-card p-2 md:p-4">
                      <Scatter rows={robots} total={atlas.problems.length} compact={compact} onOrg={setSel} />
                    </div>
                    <div className="mt-6 border-t border-border">
                      <More label={`All ${robots.length} companies`}>
                        <ul>
                          {robots.map((r) => (
                            <li key={r.o.id} className="grid grid-cols-[1fr_auto] md:grid-cols-[170px_190px_190px_1fr] gap-x-4 gap-y-0.5 py-2 border-t border-border first:border-t-0 text-[14px]">
                              <button type="button" onClick={() => setSel(r.o.id)} className="press text-left font-semibold hover:text-clay">{nm(r.o)}</button>
                              <span className="font-mono text-[12px] text-text-2 tnum md:pt-0.5 text-right md:text-left">{plural(r.x, "problem")} / {plural(r.y, "tie")}</span>
                              <span className="col-span-2 md:col-span-1">{quadOf(r.x, r.y)}</span>
                              <span className="col-span-2 md:col-span-1 text-text-2">{r.probs.join(", ") || "None listed"}</span>
                            </li>
                          ))}
                        </ul>
                      </More>
                      <More label="Method">
                        <Notes>
                          <li>Across: how many of the {atlas.problems.length} atlas problems the company is recorded as working on. Up: how many contract, deployment and supply ties the atlas records for it. The shaded quadrant is two or more of each.</li>
                          <li>Both counts are small and reflect what the atlas has recorded so far ({atlas.links.length} connections in total). A low position can mean little recorded work, not little work.</li>
                          <li>Ties count each contract, deployment or supply connection once, whichever side the company is on. Investment, partnership and program-funding ties are left out, so a company can be well funded and still sit low.</li>
                        </Notes>
                      </More>
                    </div>
                  </>
                )}

                {view === "proof" && (
                  <>
                    <Heading aside={
                      <ul className="flex flex-wrap gap-x-6 gap-y-1.5 text-[14px] text-text-2" aria-label="Marker key">
                        <li className="flex items-center gap-2"><i className="inline-block size-4 rounded-full border-[1.5px] border-foreground" />Signed on paper</li>
                        <li className="flex items-center gap-2"><Dot role="robotics" />Shown in public</li>
                      </ul>
                    }>The largest commitments are running ahead of the public proof.</Heading>
                    <div className="border border-border bg-card">
                      <div aria-hidden className="grid grid-cols-1 md:grid-cols-[190px_1fr_16px] gap-x-5 px-4 md:px-5 pt-4 pb-2 border-b border-border">
                        <span className="hidden md:block" />
                        <span className="relative block h-9 mx-3">
                          {STAGES.map((label, i) => (
                            <span key={label} className={`absolute top-0 flex flex-col gap-1 ${i === 0 ? "items-start -ml-1" : i === 4 ? "items-end -mr-1 text-clay" : "items-center -translate-x-1/2"}`}
                              style={i === 4 ? { right: 0 } : { left: `${i * 25}%` }}>
                              <span className="font-mono text-[12px] text-text-3 tnum">{i + 1}</span>
                              <span className="mono-xs text-text-3 whitespace-nowrap hidden lg:block">{label}</span>
                            </span>
                          ))}
                        </span>
                      </div>
                      <ul>
                        {proof.map((p, i) => {
                          const o = ix.org[p.id], open = row === p.id
                          return (
                            <li key={p.id} className="border-b border-border last:border-b-0">
                              <button type="button" aria-expanded={open} onClick={() => toggle(p.id)}
                                aria-label={`${nm(o)}: signed stage ${p.signed}, ${STAGES[p.signed - 1]}; shown stage ${p.shown}, ${STAGES[p.shown - 1]}`}
                                className="press group w-full grid grid-cols-[1fr_16px] md:grid-cols-[190px_1fr_16px] items-center gap-x-5 gap-y-2 px-4 md:px-5 py-3 text-left hover:bg-secondary">
                                <span className="flex items-baseline justify-between gap-3 md:block">
                                  <span className="block text-[16px] font-semibold tracking-tight group-hover:text-clay">{nm(o)}</span>
                                  <span className="block font-mono text-[12px] text-text-3 tnum">Signed {p.signed} / Shown {p.shown}</span>
                                </span>
                                <span className="md:order-none order-last col-span-2 md:col-span-1"><Track signed={p.signed} shown={p.shown} delay={0.1 + i * 0.03} /></span>
                                <Chevron open={open} />
                              </button>
                              <Open open={open}>
                                <div className="px-4 md:px-5 pb-4 md:pl-[230px] text-[14px]">
                                  <p className="font-mono text-[12px] text-text-2">Signed: {p.signed}. {STAGES[p.signed - 1]} / Shown: {p.shown}. {STAGES[p.shown - 1]}</p>
                                  <p className="mt-2 text-text-2 max-w-[78ch] text-pretty">{p.evidence}</p>
                                  <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5">
                                    {p.sources.map((s) => <Ext key={s.url} href={s.url} className="text-[13px]">{s.label}</Ext>)}
                                    <button type="button" onClick={() => setSel(p.id)} className="press mono text-clay hover:text-clay-strong">Open profile</button>
                                  </p>
                                </div>
                              </Open>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                    <div className="mt-6 border-t border-border">
                      <More label="Method">
                        <Notes>
                          <li>For each robotics company: the largest commitment it has signed in maritime production, and the furthest stage of work that public reporting shows. A dashed line is the distance still to prove.</li>
                          <li>Stages: 1, no maritime work found. 2, a test, demonstration, memorandum or qualification project. 3, a paid order or installed system at one site. 4, several sites, customers or orders. 5, a multi-year commitment sized for production.</li>
                          <li>The stage given to each company is a judgment from public reporting found by web search on 7 December 2026, plus the sources the atlas cites. Search summaries were used; the linked articles were not each read in full.</li>
                          <li>Scope is naval and maritime production only. Path, Palantir, Boston Dynamics and Machina Labs have larger records in other industries that are not counted here. Dollar figures are ceilings. The Gecko and Palantir contracts are "up to" amounts, and the HII agreements pay on performance.</li>
                          <li>"Not found" means not found in that search. Small purchase orders and unannounced work are easy to miss. Robotics companies added to the atlas later have no stage until one is assigned.</li>
                        </Notes>
                      </More>
                    </div>
                  </>
                )}

                {view === "gaps" && (
                  <>
                    <Heading aside={
                      <ul className="flex flex-wrap gap-x-6 gap-y-1.5 text-[14px] text-text-2" aria-label="Marker key">
                        <li className="flex items-center gap-2"><Dot role="robotics" />One organization, colored by role</li>
                        <li className="flex items-center gap-2"><i className="inline-block size-[9px] rounded-full border-[1.5px] border-bad" />Nobody recorded</li>
                      </ul>
                    }>Submarine maintenance, castings and automation acceptance have the thinnest cover.</Heading>
                    <div className="border border-border bg-card">
                      <div aria-hidden className={`hidden md:grid ${GAP_COLS} gap-x-4 px-5 py-2.5 mono-xs text-text-3 border-b border-border`}>
                        <span>Problem</span>{STANCE_LABEL.map(([, l]) => <span key={l}>{l}</span>)}<span>Robot proof shown</span>
                      </div>
                      {gaps.map((g) => (
                        <div key={g.label}>
                          <h3 className="px-4 md:px-5 pt-5 pb-2 border-b border-text-3/60 text-[14px]">
                            <span className="mono text-foreground">{g.label}</span><span className="ml-2.5 text-text-2">{g.blurb}</span>
                          </h3>
                          <ul>
                            {g.rows.map((r) => {
                              const open = row === r.p.id
                              const rb = r.cells[2].filter((o) => o.role === "robotics" && shown[o.id])
                              const best = rb.length ? Math.max(...rb.map((o) => shown[o.id])) : 0
                              return (
                                <li key={r.p.id} className="border-b border-border">
                                  <button type="button" aria-expanded={open} onClick={() => toggle(r.p.id)}
                                    className={`press group w-full grid grid-cols-4 ${GAP_COLS} gap-x-4 gap-y-2.5 px-4 md:px-5 py-3 text-left hover:bg-secondary`}>
                                    <span className="col-span-4 md:col-span-1 flex items-start justify-between gap-3">
                                      <span>
                                        <span className="block font-semibold leading-snug group-hover:text-clay">{r.p.title}</span>
                                        {(r.p.metric || r.p.metric_label) && <span className="block mt-0.5 font-mono text-[12px] leading-snug text-text-3">{`${r.p.metric} ${r.p.metric_label}`.trim()}</span>}
                                      </span>
                                      <span className="md:hidden pt-1"><Chevron open={open} /></span>
                                    </span>
                                    {r.cells.map((l, i) => (
                                      <span key={i} className="text-[14px]">
                                        <span className="md:hidden block mono-xs text-text-3 mb-1">{STANCE_LABEL[i][1].replace(" it", "")}</span>
                                        {l.length ? (
                                          <span className="flex items-center gap-[7px]" role="img" aria-label={`${STANCE_LABEL[i][1]}: ${l.map(nm).join(", ")}`}>
                                            <span className="inline-flex flex-wrap gap-[3px] max-w-[45px]">{l.map((o) => <Dot key={o.id} role={o.role} title={nm(o)} />)}</span>
                                            <span className="font-mono text-[12px] text-text-3 tnum">{l.length}</span>
                                          </span>
                                        ) : (
                                          <span className="flex items-center gap-[7px] text-bad"><i className="inline-block size-[9px] rounded-full border-[1.5px] border-bad" />None</span>
                                        )}
                                      </span>
                                    ))}
                                    <span className="col-span-4 md:col-span-1 flex md:block items-center gap-3">
                                      {best ? (
                                        <>
                                          <span role="img" aria-label={`Stage ${best} of 5`} className="flex gap-0.5 md:my-[5px]">
                                            {[1, 2, 3, 4, 5].map((s) => <i key={s} className="w-[18px] h-1.5 rounded-[1px]" style={{ background: s <= best ? roleColor("robotics") : "var(--line)" }} />)}
                                          </span>
                                          <span className="block font-mono text-[12px] leading-snug text-text-2">Stage {best} / {rb.filter((o) => shown[o.id] === best).map(nm).join(", ")}</span>
                                        </>
                                      ) : <span className="text-[14px] text-text-3">No robotics company</span>}
                                    </span>
                                    <span className="hidden md:block pt-0.5"><Chevron open={open} /></span>
                                  </button>
                                  <Open open={open}>
                                    <div className="px-4 md:px-5 pb-4 text-[14px]">
                                      <p className="text-text-2 max-w-[78ch] text-pretty">{r.reading}</p>
                                      <dl className="mt-3 grid md:grid-cols-2 gap-x-8 gap-y-1.5 max-w-[900px]">
                                        {r.cells.map((l, i) => (
                                          <div key={i} className="flex gap-3">
                                            <dt className="mono-xs text-text-3 w-[92px] flex-none pt-[3px]">{STANCE_LABEL[i][1]}</dt>
                                            <dd className={l.length ? "" : "text-bad"}>{l.length ? names(l) : "Nobody recorded"}</dd>
                                          </div>
                                        ))}
                                      </dl>
                                      <button type="button" onClick={() => go(`problems/${r.p.id}`)} className="press mono mt-3 text-clay hover:text-clay-strong">Open problem</button>
                                    </div>
                                  </Open>
                                </li>
                              )
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                    <div className="mt-6 border-t border-border">
                      <More label="Method">
                        <Notes>
                          <li>Each row is an atlas problem. Each dot is an organization, colored by role as in the Industry view. The proof bar is the furthest stage shown, from the Proof view, by any robotics company working on the problem.</li>
                          <li>Counts, roles and the figure under each problem come from the atlas. The grouping into capability, capacity and ownership gaps, and each reading, are analysis written on 7 December 2026; a reading can fall behind the counts beside it.</li>
                          <li>An empty cell means the atlas records nobody, which is not proof that nobody exists. An empty "Pays" cell often means the buyer pays through a contract instead of a separate fund, as with inspection and supply-chain visibility.</li>
                          <li>The proof bar covers robotics companies only. Yards, uncrewed builders and suppliers working on a problem are counted in "Works on it" but have no stage.</li>
                          <li>Counts are small. One new atlas entry can close a gap shown here.</li>
                        </Notes>
                      </More>
                    </div>
                  </>
                )}
              </motion.section>
            </AnimatePresence>
          </div>
        </div>
        {sel && <OrgDrawer atlas={atlas} ix={ix} id={sel} onSelect={setSel} onClose={() => setSel(null)} />}
      </div>
    </MotionConfig>
  )
}

const GAP_COLS = "md:grid-cols-[minmax(0,1fr)_repeat(4,92px)_190px_16px]"
const quadOf = (x: number, y: number) => (y >= 2 ? (x >= 2 ? "Proven platform" : "Proven specialist") : x >= 2 ? "Broad, not yet proven" : "One to watch")

const TXT = { ql: { font: "400 12px var(--font-mono)", letterSpacing: "0.1em", textTransform: "uppercase" as const, fill: "var(--text-3)" },
  tk: { font: "400 12px var(--font-mono)", fill: "var(--text-3)" },
  at: { font: "600 14px var(--font-sans)", fill: "var(--foreground)" },
  pn: { font: "600 16px var(--font-sans)", letterSpacing: "-0.01em", fill: "var(--foreground)" },
  ps: { font: "400 12px var(--font-mono)", fill: "var(--text-3)" } }

type Pt = { o: Org; x: number; y: number; probs: string[] }

function Scatter({ rows, total, compact, onOrg }: { rows: Pt[]; total: number; compact: boolean; onOrg: (id: string) => void }) {
  const [tip, setTip] = useState<string | null>(null)
  const mx = Math.max(5, ...rows.map((r) => r.x)), my = Math.max(5, ...rows.map((r) => r.y))
  // a phone gets a taller, narrower plot with dots only; names move to the tooltip and the list below
  const W = compact ? 400 : 960, H = compact ? 470 : 620
  const L = compact ? 46 : 70, R = W - (compact ? 14 : 20), T = 40, B = H - 60
  const X = (v: number) => L + (compact ? 30 : 40) + (v * (R - L - (compact ? 60 : 95))) / mx
  const Y = (v: number) => B - 60 - (v * (B - T - 140)) / my
  const cells = new Map<string, Pt[]>()
  for (const r of rows) cells.set(`${r.x},${r.y}`, [...(cells.get(`${r.x},${r.y}`) ?? []), r])
  const sx = X(1.5), sy = Y(1.5), gap = compact ? 20 : 18, rad = compact ? 8 : 7
  const pos: Record<string, { cx: number; cy: number }> = {}
  for (const g of cells.values()) g.forEach((r, j) => { pos[r.o.id] = { cx: X(r.x) - ((g.length - 1) * gap) / 2 + j * gap, cy: Y(r.y) } })
  const on = rows.find((r) => r.o.id === tip)
  const ql = compact ? { ...TXT.ql, fontSize: 10, letterSpacing: "0.06em" } : TXT.ql
  return (
    <div className="relative" onPointerLeave={(e) => { if (e.pointerType === "mouse") setTip(null) }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Scatter plot of robotics companies by problems worked on and by contract, deployment and supply ties. The list below gives the same values." className="block w-full h-auto">
        <rect x={sx} y={T} width={R - sx} height={sy - T} fill="var(--clay-bg)" />
        {Array.from({ length: mx + 1 }, (_, v) => <line key={`x${v}`} x1={X(v)} y1={T} x2={X(v)} y2={B} stroke="var(--line)" strokeDasharray="2 4" />)}
        {Array.from({ length: my + 1 }, (_, v) => <line key={`y${v}`} x1={L} y1={Y(v)} x2={R} y2={Y(v)} stroke="var(--line)" strokeDasharray="2 4" />)}
        <rect x={L} y={T} width={R - L} height={B - T} fill="none" stroke="var(--line)" />
        <line x1={sx} y1={T} x2={sx} y2={B} stroke="var(--foreground)" strokeWidth={1.25} />
        <line x1={L} y1={sy} x2={R} y2={sy} stroke="var(--foreground)" strokeWidth={1.25} />
        <text x={L + (compact ? 8 : 14)} y={T + (compact ? 18 : 24)} style={ql}>Proven specialists</text>
        <text x={R - (compact ? 8 : 14)} y={T + (compact ? 18 : 24)} textAnchor="end" style={ql}>Proven platforms</text>
        <text x={L + (compact ? 8 : 14)} y={B - (compact ? 10 : 14)} style={ql}>Ones to watch</text>
        <text x={R - (compact ? 8 : 14)} y={B - (compact ? 10 : 14)} textAnchor="end" style={ql}>Broad, not yet proven</text>
        {Array.from({ length: mx + 1 }, (_, v) => <text key={`tx${v}`} x={X(v)} y={B + 22} textAnchor="middle" style={TXT.tk}>{v}</text>)}
        {Array.from({ length: my + 1 }, (_, v) => <text key={`ty${v}`} x={L - 12} y={Y(v) + 4} textAnchor="end" style={TXT.tk}>{v}</text>)}
        <text x={(L + R) / 2} y={H - 10} textAnchor="middle" style={TXT.at}>Atlas problems it is working on, of {total} →</text>
        <text x={compact ? 8 : L} y={24} style={TXT.at}>↑ Contract, deployment and supply ties</text>
        {[...cells.values()].map((group) => {
          const { x, y } = group[0]
          const n = group.length
          // labels go left at the right edge and in the column beside the divider, so they never cross a line
          const left = x === mx || x === 1
          const x0 = pos[group[0].o.id].cx
          const tx = left ? x0 - 14 : x0 + (n - 1) * gap + 14
          return group.map((r, j) => {
            const hot = tip === r.o.id
            return (
              <g key={r.o.id} role="button" tabIndex={0} aria-label={`${nm(r.o)}: ${plural(x, "problem")}, ${plural(y, "tie")}`} className="cursor-pointer outline-none [&:focus-visible_circle]:stroke-clay"
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setTip(r.o.id) }} onFocus={() => setTip(r.o.id)} onBlur={() => setTip(null)}
                onClick={() => (hot ? onOrg(r.o.id) : setTip(r.o.id))}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOrg(r.o.id) } }}>
                <circle cx={pos[r.o.id].cx} cy={Y(y)} r={18} fill="transparent" />
                <circle cx={pos[r.o.id].cx} cy={Y(y)} r={hot ? rad + 2 : rad} fill={roleColor("robotics")} stroke={hot ? "var(--foreground)" : "var(--card)"} strokeWidth={hot ? 1.5 : 2.5} style={{ transition: "r 150ms var(--ease-out)" }} />
                {!compact && <text x={tx} y={n === 1 ? Y(y) - 1 : Y(y) + 5 + (j - (n - 1) / 2) * 17} textAnchor={left ? "end" : undefined} style={{ ...TXT.pn, fill: hot ? "var(--clay)" : "var(--foreground)" }}>{nm(r.o)}</text>}
                {!compact && n === 1 && <text x={tx} y={Y(y) + 15} textAnchor={left ? "end" : undefined} style={TXT.ps}>{plural(x, "problem")} / {plural(y, "tie")}</text>}
              </g>
            )
          })
        })}
      </svg>
      {/* one tooltip that fades in once and then follows the pointer from dot to dot without re-animating */}
      <div role="status" className="pointer-events-none absolute z-10 w-[220px] border border-text-3 bg-background p-3 text-[13px] leading-snug shadow-[0_6px_20px_-8px_rgb(0_0_0/0.45)]"
        style={{ ...(on ? tipPos(pos[on.o.id], W, H, on.y / my > 0.5) : { left: 0, top: 0 }), opacity: on ? 1 : 0, transition: "opacity 125ms var(--ease-out)" }}>
        {on && (
          <>
            <p className="text-[15px] font-semibold tracking-tight">{nm(on.o)}</p>
            <p className="mt-0.5 font-mono text-[12px] text-text-2 tnum">{plural(on.x, "problem")} / {plural(on.y, "tie")}</p>
            <p className="mt-1.5 mono-xs text-text-3">{quadOf(on.x, on.y)}</p>
            <p className="mt-1.5 text-text-2">{on.probs.join(", ") || "No problems listed"}</p>
          </>
        )}
      </div>
    </div>
  )
}

function tipPos(p: { cx: number; cy: number }, W: number, H: number, below: boolean): React.CSSProperties {
  const right = p.cx < W / 2
  return {
    ...(right ? { left: `calc(${(p.cx / W) * 100}% + 16px)` } : { right: `calc(${(1 - p.cx / W) * 100}% + 16px)` }),
    ...(below ? { top: `calc(${(p.cy / H) * 100}% + 12px)` } : { bottom: `calc(${(1 - p.cy / H) * 100}% + 12px)` }),
  }
}
