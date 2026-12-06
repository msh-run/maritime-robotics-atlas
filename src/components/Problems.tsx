import { useEffect, useMemo, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Count } from "./Count"
import { cn } from "@/lib/utils"
import { Ext, LensCard, OrgDrawer, OrgIcon } from "./Shared"
import { KIND, usd, type Atlas, type Index, type Perspective, type Problem, type Stance } from "@/lib/atlas"

const GROUPS: { k: Stance[]; label: string }[] = [
  { k: ["owner", "affected"], label: "Owns or feels it" },
  { k: ["addressing"], label: "Working on it" },
  { k: ["funding"], label: "Pays for fixes" },
]

export function Problems({ atlas, ix, persp, focusId, sel, setSel }: {
  atlas: Atlas; ix: Index; persp: Perspective | null; focusId: string | null
  sel: string | null; setSel: (id: string | null) => void
}) {
  const ordered = useMemo(() => {
    const ps = [...atlas.problems].sort((a, b) => a.sort - b.sort)
    if (!persp) return ps
    const rank = (p: Problem) => {
      const i = persp.problems.indexOf(p.id)
      return i < 0 ? 99 : i
    }
    return ps.sort((a, b) => rank(a) - rank(b))
  }, [atlas.problems, persp])
  const [open, setOpen] = useState<string | null>(focusId)
  useEffect(() => {
    if (focusId) {
      setOpen(focusId)
      requestAnimationFrame(() => document.getElementById(`p-${focusId}`)?.scrollIntoView({ block: "start", behavior: "smooth" }))
    }
  }, [focusId])

  return (
    <div className="relative flex-1 min-h-0">
      <div className="h-full overflow-y-auto">
        <div className="max-w-[1100px] mx-auto px-4 md:px-6 py-8 md:py-10">
          <div className="grid md:grid-cols-[1fr_320px] gap-8 items-start">
            <div>
              <h1 className="text-[32px] md:text-[40px] leading-[1.05] font-semibold tracking-tight text-balance">
                {persp ? `What matters most to ${persp.label.toLowerCase()}s` : `${atlas.problems.length} problems the system is trying to solve`}
              </h1>
              <p className="mt-3 text-text-2 max-w-[60ch] text-pretty">
                Each problem lists who owns it, who feels it, who is working on it and who pays for fixes. Open one to see where the money flows. {persp ? "Order follows the selected perspective." : "Pick a perspective above to reorder by priority."}
              </p>
            </div>
            {persp && <LensCard p={persp} />}
          </div>
          <ol className="mt-8 border-t border-border">
            {ordered.map((p, i) => (
              <ProblemRow key={p.id} n={i + 1} p={p} atlas={atlas} ix={ix} open={open === p.id} toggle={() => setOpen(open === p.id ? null : p.id)} onOrg={setSel} />
            ))}
          </ol>
        </div>
      </div>
      {sel && <OrgDrawer atlas={atlas} ix={ix} id={sel} onSelect={setSel} onClose={() => setSel(null)} />}
    </div>
  )
}

function ProblemRow({ n, p, atlas, ix, open, toggle, onOrg }: {
  n: number; p: Problem; atlas: Atlas; ix: Index; open: boolean; toggle: () => void; onOrg: (id: string) => void
}) {
  const po = atlas.problem_orgs.filter((x) => x.problem_id === p.id && ix.org[x.org_id])
  const addressing = new Set(po.filter((x) => x.stance === "addressing").map((x) => x.org_id))
  const money = ix.links
    .filter((l) => addressing.has(l.target) && ["investment", "funding", "contract"].includes(l.kind))
    .sort((a, b) => (b.amount_usd ?? 0) - (a.amount_usd ?? 0))
  const total = money.reduce((s, l) => s + (l.amount_usd ?? 0), 0)
  return (
    <li id={`p-${p.id}`} className="border-b border-border scroll-mt-4">
      <button type="button" onClick={toggle} aria-expanded={open} className="press w-full text-left grid grid-cols-[32px_1fr_auto] md:grid-cols-[48px_1fr_180px] gap-3 md:gap-6 py-5 items-start group">
        <span className="mono text-text-3 tnum pt-1">{String(n).padStart(2, "0")}</span>
        <span>
          <span className="block text-[22px] leading-tight font-semibold group-hover:text-clay">{p.title}</span>
          <span className="block mt-1 text-text-2 text-pretty">{p.short}</span>
        </span>
        <span className="text-right">
          <span className="block text-[22px] md:text-[32px] leading-none font-semibold tnum text-clay"><Count v={p.metric} /></span>
          <span className="block mt-1 text-[13px] text-text-3 text-balance">{p.metric_label}</span>
        </span>
      </button>
      <AnimatePresence initial={false}>
      {open && (
        <motion.div key="body" className="overflow-hidden"
          initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
          transition={{ height: { duration: 0.26, ease: [0.23, 1, 0.32, 1] }, opacity: { duration: 0.18 } }}>
        <div className="pb-6 md:pl-[72px] space-y-5">
          <p className="text-text-2 max-w-[70ch] text-pretty">{p.summary} <Ext href={p.source_url} className="text-[13px]" /></p>
          <div className="grid md:grid-cols-3 gap-4">
            {GROUPS.map((g) => {
              const items = po.filter((x) => g.k.includes(x.stance))
              return (
                <div key={g.label} className="border border-border bg-card p-3">
                  <div className="mono-xs text-text-3 mb-2">{g.label} · {items.length}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((x) => {
                      const o = ix.org[x.org_id]
                      return (
                        <button key={x.org_id} type="button" title={x.note ?? undefined} onClick={() => onOrg(o.id)} className={cn("press inline-flex items-center gap-1.5 px-2 py-1 border border-border text-[13px] hover:border-clay")}>
                          <OrgIcon org={o} />{o.short || o.name}
                        </button>
                      )
                    })}
                    {!items.length && <span className="text-[13px] text-text-3">None recorded</span>}
                  </div>
                </div>
              )
            })}
          </div>
          {money.length > 0 && (
            <div>
              <div className="mono-xs text-text-3 mb-2">Money into the fix{total ? ` · ${usd(total)} disclosed` : ""}</div>
              <ul className="border-t border-border">
                {money.slice(0, 8).map((l) => (
                  <li key={l.id} className="grid grid-cols-[1fr_auto] gap-3 py-2 border-b border-border text-[13px]">
                    <span className="min-w-0">
                      <button type="button" onClick={() => onOrg(l.source)} className="press font-medium hover:text-clay">{ix.org[l.source].short || ix.org[l.source].name}</button>
                      <span className="text-text-3"> → </span>
                      <button type="button" onClick={() => onOrg(l.target)} className="press font-medium hover:text-clay">{ix.org[l.target].short || ix.org[l.target].name}</button>
                      <span className="text-text-2"> · {KIND[l.kind].label.toLowerCase()}: {l.label}</span>
                    </span>
                    <span className="tnum text-right">{usd(l.amount_usd) || <span className="text-text-3">undisclosed</span>}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        </motion.div>
      )}
      </AnimatePresence>
    </li>
  )
}
