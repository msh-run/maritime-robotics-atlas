import { useEffect, useMemo, useState } from "react"
import { MotionConfig, motion } from "motion/react"
import { BlurFade } from "@/components/ui/blur-fade"
import { Count } from "./Count"
import { Chevron, Dot, Open } from "./Analytics"
import { Segmented } from "./Segmented"
import { Ext, LensCard, OrgDrawer, OrgIcon } from "./Shared"
import { KIND, usd, type Atlas, type Index, type Link, type Org, type Perspective, type Problem, type ProblemOrg, type Stance } from "@/lib/atlas"

const GROUPS: { k: Stance[]; label: string; col: string }[] = [
  { k: ["owner", "affected"], label: "Owns or feels it", col: "Owns, feels" },
  { k: ["addressing"], label: "Working on it", col: "Works on" },
  { k: ["funding"], label: "Pays for fixes", col: "Pays" },
]
const EASE = [0.23, 1, 0.32, 1] as const
const COLS = "md:grid-cols-[32px_minmax(0,1fr)_repeat(3,96px)_160px_150px_16px]"
type Sort = "order" | "money" | "cover"
const nm = (o: Org) => o.short || o.name

interface Row { p: Problem; po: ProblemOrg[]; groups: Org[][]; money: Link[]; total: number }

export function Problems({ atlas, ix, persp, focusId, sel, setSel }: {
  atlas: Atlas; ix: Index; persp: Perspective | null; focusId: string | null
  sel: string | null; setSel: (id: string | null) => void
}) {
  const [sort, setSort] = useState<Sort>("order")
  const rows = useMemo<Row[]>(() => atlas.problems.map((p) => {
    const po = atlas.problem_orgs.filter((x) => x.problem_id === p.id && ix.org[x.org_id])
    const addressing = new Set(po.filter((x) => x.stance === "addressing").map((x) => x.org_id))
    const money = ix.links
      .filter((l) => addressing.has(l.target) && ["investment", "funding", "contract"].includes(l.kind))
      .sort((a, b) => (b.amount_usd ?? 0) - (a.amount_usd ?? 0))
    return {
      p, po, money,
      groups: GROUPS.map((g) => po.filter((x) => g.k.includes(x.stance)).map((x) => ix.org[x.org_id])),
      total: money.reduce((s, l) => s + (l.amount_usd ?? 0), 0),
    }
  }), [atlas, ix])

  const ordered = useMemo(() => {
    const rank = (r: Row) => {
      const i = persp ? persp.problems.indexOf(r.p.id) : -1
      return i < 0 ? 99 : i
    }
    const base = (a: Row, b: Row) => rank(a) - rank(b) || a.p.sort - b.p.sort
    return [...rows].sort(
      sort === "money" ? (a, b) => b.total - a.total || base(a, b)
      : sort === "cover" ? (a, b) => a.groups[1].length - b.groups[1].length || a.total - b.total || base(a, b)
      : base,
    )
  }, [rows, persp, sort])

  const [open, setOpen] = useState<string | null>(focusId)
  useEffect(() => {
    if (focusId) {
      setOpen(focusId)
      requestAnimationFrame(() => document.getElementById(`p-${focusId}`)?.scrollIntoView({ block: "start", behavior: "smooth" }))
    }
  }, [focusId])

  // one connection can serve several problems, so the page total counts each connection once
  const links = new Map(rows.flatMap((r) => r.money).map((l) => [l.id, l]))
  const disclosed = [...links.values()].reduce((s, l) => s + (l.amount_usd ?? 0), 0)
  const max = Math.max(1, ...rows.map((r) => r.total))
  const tiles = [
    { v: String(new Set(rows.flatMap((r) => r.groups[1].map((o) => o.id))).size), label: "organizations are working on fixes" },
    { v: usd(disclosed), label: `disclosed to them, across ${links.size} funding and contract connections` },
    { v: String(rows.filter((r) => !r.po.some((x) => x.stance === "owner")).length), label: "problems have no recorded owner", bad: true },
  ]
  const SORTS: { v: Sort; label: string }[] = [
    { v: "order", label: persp ? `${persp.label} priority` : "Atlas order" },
    { v: "money", label: "Most money" },
    { v: "cover", label: "Thinnest cover" },
  ]

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex-1 min-h-0">
        <div className="h-full overflow-y-auto">
          <div className="max-w-[1120px] mx-auto px-4 md:px-6 py-8 md:py-10">
            <div className={persp ? "grid md:grid-cols-[1fr_320px] gap-8 items-start" : ""}>
              <div>
                <p className="mono text-text-3">Maritime Robotics Atlas problems: who owns, works on and pays for each. Open one.</p>
                <h1 className="mt-3 text-[32px] md:text-[40px] leading-[1.05] font-semibold tracking-tight text-balance max-w-[24ch]">
                  {persp
                    ? `What matters most to ${persp.label.toLowerCase()}s`
                    : `${rows.filter((r) => !r.total).length} of the ${rows.length} problems have no disclosed money going into a fix`}
                </h1>
              </div>
              {persp && <LensCard p={persp} />}
            </div>

            <dl className="mt-7 grid sm:grid-cols-3 gap-px bg-border border border-border">
              {tiles.map((t, i) => (
                <BlurFade key={t.label} delay={[0, 0.05, 0.09][i]} duration={0.3} className="bg-card p-4 md:p-5 flex flex-col-reverse justify-end">
                  <dt className="mt-2 text-[14px] leading-snug text-text-2 text-pretty max-w-[30ch]">{t.label}</dt>
                  <dd className={`text-[40px] md:text-[48px] leading-none font-semibold tracking-tight tnum ${t.bad ? "text-bad" : ""}`}><Count v={t.v} /></dd>
                </BlurFade>
              ))}
            </dl>

            <div className="mt-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-border">
              <nav aria-label="Sort problems" className="overflow-x-auto [scrollbar-width:none] -mb-px">
                <Segmented id="psort" label="Sort problems" value={sort} onChange={setSort} options={SORTS} />
              </nav>
              <ul className="pb-2.5 flex flex-wrap gap-x-6 gap-y-1.5 text-[14px] text-text-2" aria-label="Marker key">
                <li className="flex items-center gap-2"><Dot role="robotics" />One organization, colored by role</li>
                <li className="flex items-center gap-2"><i className="inline-block size-[9px] rounded-full border-[1.5px] border-bad" />Nobody recorded</li>
              </ul>
            </div>

            <div aria-hidden className={`hidden md:grid ${COLS} gap-x-4 py-2.5 mono-xs text-text-3 border-b border-border`}>
              <span /><span>Problem</span>{GROUPS.map((g) => <span key={g.col}>{g.col}</span>)}<span>Disclosed money</span><span className="text-right">Headline figure</span>
            </div>
            <ol>
              {ordered.map((r, i) => (
                <ProblemRow key={r.p.id} n={i + 1} r={r} max={max} ix={ix} open={open === r.p.id} toggle={() => setOpen(open === r.p.id ? null : r.p.id)} onOrg={setSel} />
              ))}
            </ol>
          </div>
        </div>
        {sel && <OrgDrawer atlas={atlas} ix={ix} id={sel} onSelect={setSel} onClose={() => setSel(null)} />}
      </div>
    </MotionConfig>
  )
}

/** Shows the first five and keeps the rest one click away. */
function Few<T>({ items, render, className, more }: { items: T[]; render: (x: T) => React.ReactNode; className: string; more: string }) {
  const [all, setAll] = useState(false)
  const rest = items.slice(5)
  return (
    <>
      <ul className={className}>{items.slice(0, 5).map(render)}</ul>
      <Open open={all}><ul className={className}>{rest.map(render)}</ul></Open>
      {rest.length > 0 && (
        <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className={`press mono inline-flex items-center gap-1.5 text-text-2 hover:text-foreground ${more}`}>
          {all ? "Show top 5" : `Show ${rest.length} more`}<Chevron open={all} />
        </button>
      )}
    </>
  )
}

function ProblemRow({ n, r, max, ix, open, toggle, onOrg }: {
  n: number; r: Row; max: number; ix: Index; open: boolean; toggle: () => void; onOrg: (id: string) => void
}) {
  const { p, po, money, total } = r
  return (
    <motion.li layout="position" transition={{ duration: 0.3, ease: EASE }} id={`p-${p.id}`} className="border-b border-border scroll-mt-4">
      <button type="button" onClick={toggle} aria-expanded={open} className={`press group w-full text-left grid grid-cols-4 ${COLS} gap-x-4 gap-y-3 py-4 md:py-5 items-start hover:bg-secondary`}>
        <span className="hidden md:block mono text-text-3 tnum pt-1 pl-1">{String(n).padStart(2, "0")}</span>
        <span className="col-span-4 md:col-span-1 grid grid-cols-[1fr_auto] gap-3 md:block">
          <span>
            <span className="block text-[20px] leading-tight font-semibold tracking-tight group-hover:text-clay">{p.title}</span>
            <span className="block mt-1 text-[14px] text-text-2 text-pretty">{p.short}</span>
          </span>
          <span className="md:hidden text-right max-w-[120px]">
            <span className="block text-[22px] leading-none font-semibold tnum text-clay"><Count v={p.metric} /></span>
            <span className="block mt-1 text-[13px] text-text-3 text-balance">{p.metric_label}</span>
          </span>
        </span>
        {r.groups.map((l, i) => (
          <span key={i} className="text-[14px] md:pt-1.5">
            <span className="md:hidden block mono-xs text-text-3 mb-1">{GROUPS[i].col}</span>
            {l.length ? (
              <span className="flex items-center gap-[7px]" role="img" aria-label={`${GROUPS[i].label}: ${l.map(nm).join(", ")}`}>
                <span className="inline-flex flex-wrap gap-[3px] max-w-[45px]">{l.map((o) => <Dot key={o.id} role={o.role} title={nm(o)} />)}</span>
                <span className="font-mono text-[12px] text-text-3 tnum">{l.length}</span>
              </span>
            ) : (
              <span className="flex items-center gap-[7px] text-bad"><i className="inline-block size-[9px] rounded-full border-[1.5px] border-bad" />None</span>
            )}
          </span>
        ))}
        <span className="text-[14px] md:pt-1.5">
          <span className="md:hidden block mono-xs text-text-3 mb-1">Money</span>
          {total ? (
            <>
              <span className="block font-mono text-[13px] tnum">{usd(total)}</span>
              <span className="mt-1.5 block h-1.5 bg-border" aria-hidden>
                <motion.span initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 0.5, ease: EASE }}
                  className="block h-full min-w-[2px] origin-left bg-clay" style={{ width: `${(total / max) * 100}%` }} />
              </span>
            </>
          ) : <span className="text-bad">{money.length ? "Undisclosed" : "None recorded"}</span>}
        </span>
        <span className="hidden md:block text-right">
          <span className="block text-[28px] leading-none font-semibold tnum text-clay"><Count v={p.metric} /></span>
          <span className="block mt-1 text-[13px] text-text-3 text-balance">{p.metric_label}</span>
        </span>
        <span className="hidden md:block pt-1.5"><Chevron open={open} /></span>
      </button>
      <Open open={open}>
        <div className="pb-6 md:pl-12 space-y-6">
          <p className="text-text-2 max-w-[78ch] text-pretty">{p.summary} <Ext href={p.source_url} className="text-[13px]" /></p>
          <div className="grid md:grid-cols-3 gap-x-8 gap-y-5">
            {GROUPS.map((g) => {
              const items = po.filter((x) => g.k.includes(x.stance))
              return (
                <div key={g.label}>
                  <h3 className="mono-xs text-text-3 mb-2.5 pb-2 border-b border-border flex justify-between">{g.label}<span className="tnum">{items.length}</span></h3>
                  <Few items={items} className="flex flex-wrap gap-1.5 pb-1.5" more="mt-1" render={(x) => {
                    const o = ix.org[x.org_id]
                    return (
                      <li key={x.org_id}>
                        <button type="button" title={x.note ?? undefined} onClick={() => onOrg(o.id)} className="press inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-border bg-card text-[13px] hover:border-clay">
                          <OrgIcon org={o} />{nm(o)}
                        </button>
                      </li>
                    )
                  }} />
                  {!items.length && <span className="text-[13px] text-bad">None recorded</span>}
                </div>
              )
            })}
          </div>
          {money.length > 0 && (
            <div>
              <h3 className="mono-xs text-text-3 pb-2 border-b border-border flex justify-between">Money to those working on it<span className="tnum">{total ? `${usd(total)} disclosed` : "Undisclosed"}</span></h3>
              <Few items={money} className="" more="mt-3" render={(l) => (
                <li key={l.id} className="grid grid-cols-[1fr_auto] gap-3 py-2 border-b border-border text-[13px]">
                  <span className="min-w-0">
                    <button type="button" onClick={() => onOrg(l.source)} className="press font-medium hover:text-clay">{nm(ix.org[l.source])}</button>
                    <span className="text-text-3"> → </span>
                    <button type="button" onClick={() => onOrg(l.target)} className="press font-medium hover:text-clay">{nm(ix.org[l.target])}</button>
                    <span className="text-text-2"> · {KIND[l.kind].label.toLowerCase()}: {l.label}</span>
                  </span>
                  <span className="tnum text-right">{usd(l.amount_usd) || <span className="text-text-3">undisclosed</span>}</span>
                </li>
              )} />
            </div>
          )}
        </div>
      </Open>
    </motion.li>
  )
}
