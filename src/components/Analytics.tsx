import { useMemo } from "react"
import { Ext, OrgDrawer } from "./Shared"
import { ROLE, roleColor, type Atlas, type Index, type Org, type Role, type Stance } from "@/lib/atlas"
import { GAP_GROUPS, NEW_ENTRANTS, PROOF, STAGES } from "@/data/analytics"

const nm = (o: Org) => o.short || o.name
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`
const PROOF_KINDS = ["contract", "deployment", "supply"]
const KEY_ROLES: Role[] = ["government", "capital", "shipyard", "autonomy", "robotics", "enabler"]

function Dot({ role, title }: { role: Role; title?: string }) {
  return <i title={title} className="inline-block flex-none size-[9px] rounded-full" style={{ background: roleColor(role) }} />
}

function Section({ n, kicker, title, children, intro }: { n: number; kicker: string; title: string; intro: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-16" aria-labelledby={`va-${n}`}>
      <p className="mono text-text-3">Chart {n} / {kicker}</p>
      <h2 id={`va-${n}`} className="mt-2 text-[24px] md:text-[26px] leading-tight font-semibold tracking-tight text-balance">{title}</h2>
      <p className="mt-2 mb-5 text-text-2 max-w-[70ch] text-pretty">{intro}</p>
      {children}
    </section>
  )
}

function Notes({ children }: { children: React.ReactNode }) {
  return <ul className="mt-5 pl-5 list-disc space-y-1.5 text-[14px] text-text-2 max-w-[80ch]">{children}</ul>
}

function Chips({ orgs, ix, onOrg }: { orgs: Org[]; ix: Index; onOrg: (id: string) => void }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-1.5">
      {orgs.map((o) => (
        <li key={o.id}>
          <button type="button" onClick={() => onOrg(o.id)} title={`${o.name}: ${plural(ix.deg(o.id), "connection")}`}
            className="press inline-flex items-center gap-[7px] px-2.5 py-1.5 border border-border bg-card text-[14px] leading-snug hover:border-text-3">
            <Dot role={o.role} />{nm(o)}<span className="font-mono text-[12px] text-text-3 tnum">{ix.deg(o.id)}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export function Analytics({ atlas, ix, go, sel, setSel }: {
  atlas: Atlas; ix: Index; go: (h: string) => void; sel: string | null; setSel: (id: string | null) => void
}) {
  const byDeg = (a: Org, b: Org) => ix.deg(b.id) - ix.deg(a.id) || nm(a).localeCompare(nm(b))

  /* ---------- chart 1: makers by what they make and how long they have been at it ---------- */
  const industry = useMemo(() => {
    const pick = (roles: Role[], entrant: boolean | null) =>
      atlas.orgs.filter((o) => roles.includes(o.role) && (entrant === null || NEW_ENTRANTS.has(o.id) === entrant)).sort(byDeg)
    return {
      government: pick(["government"], null),
      capital: pick(["capital"], null),
      quads: [
        { tag: "New entrant / makes ships", title: "New shipbuilders", blurb: "Venture-backed builders of uncrewed vessels, and Anduril, which also makes submarine components.", orgs: pick(["shipyard", "autonomy"], true), hot: false },
        { tag: "New entrant / makes the means", title: "New toolmakers", blurb: "Robots, automated factories and new programs that raise what a yard or supplier can produce.", orgs: pick(["robotics", "enabler"], true), hot: true },
        { tag: "Incumbent / makes ships", title: "Established yards", blurb: "Private and public yards that build and maintain the crewed fleet, plus legacy primes moving into uncrewed.", orgs: pick(["shipyard", "autonomy"], false), hot: false },
        { tag: "Incumbent / makes the means", title: "Established suppliers", blurb: "Qualified part makers, older automation firms, trainers and trade bodies.", orgs: pick(["robotics", "enabler"], false), hot: false },
      ],
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atlas, ix])

  /* ---------- chart 2: robotics companies by breadth and proof ---------- */
  const robots = useMemo(() => {
    const rows = atlas.orgs.filter((o) => o.role === "robotics").map((o) => {
      const probs = atlas.problem_orgs.filter((x) => x.org_id === o.id && x.stance === "addressing")
        .map((x) => atlas.problems.find((p) => p.id === x.problem_id)?.title).filter(Boolean) as string[]
      const ties = (ix.byOrg[o.id] ?? []).filter((l) => PROOF_KINDS.includes(l.kind)).length
      return { o, x: probs.length, y: ties, probs: probs.sort() }
    })
    return rows.sort((a, b) => b.y - a.y || b.x - a.x || nm(a.o).localeCompare(nm(b.o)))
  }, [atlas, ix])
  const quadOf = (x: number, y: number) => (y >= 2 ? (x >= 2 ? "Proven platform" : "Proven specialist") : x >= 2 ? "Broad, not yet proven" : "One to watch")

  /* ---------- chart 3: stage of proof ---------- */
  const proof = PROOF.filter((p) => ix.org[p.id])
  const shown = Object.fromEntries(proof.map((p) => [p.id, p.shown]))

  /* ---------- chart 4: the problems as gaps ---------- */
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
        return [{ p, reading: r.reading, owner: who("owner"), affected: who("affected"), addressing: who("addressing"), funding: who("funding") }]
      }),
    })).filter((g) => g.rows.length)
  }, [atlas, ix])

  return (
    <div className="relative flex-1 min-h-0">
      <div className="h-full overflow-y-auto">
        <div className="max-w-[1120px] mx-auto px-4 md:px-6 py-8 md:py-10">
          <h1 className="text-[32px] md:text-[40px] leading-[1.05] font-semibold tracking-tight text-balance max-w-[22ch]">
            Who makes ships, who makes the means, and who has proved it
          </h1>
          <p className="mt-3 text-[18px] max-w-[70ch] text-pretty">
            Four views of the {atlas.orgs.length} organizations and {atlas.problems.length} problems in the atlas. Counts and roles update with the atlas. Groupings, stages and readings are analysis, written on 7 December 2026.
          </p>

          <Section n={1} kicker="The whole industry" title="New money is building ships and tools. The qualified base is still old."
            intro="Across: what the organization makes. Up: incumbent or new entrant. Each name carries its number of atlas connections. Select a name to open it.">
            <ul className="mono text-text-3 flex flex-wrap gap-x-5 gap-y-1.5 mb-4" aria-label="Role colors">
              {KEY_ROLES.map((r) => <li key={r} className="flex items-center gap-2"><Dot role={r} />{ROLE[r].label}</li>)}
            </ul>
            <div className="grid md:grid-cols-2 border border-border">
              <div className="p-4">
                <p className="mono text-text-3">Pays / Navy and government</p>
                <h3 className="mt-1 text-[19px] font-semibold tracking-tight">Buyers and program offices <span className="font-mono text-[13px] font-normal text-text-3">{industry.government.length}</span></h3>
                <Chips orgs={industry.government} ix={ix} onOrg={setSel} />
              </div>
              <div className="p-4 border-t md:border-t-0 md:border-l border-border">
                <p className="mono text-text-3">Pays / Capital</p>
                <h3 className="mt-1 text-[19px] font-semibold tracking-tight">Investors <span className="font-mono text-[13px] font-normal text-text-3">{industry.capital.length}</span></h3>
                <Chips orgs={industry.capital} ix={ix} onOrg={setSel} />
              </div>
            </div>
            <p className="py-2 md:pl-[52px] text-[14px] text-text-3">↓ Contracts, program funding and investment flow down to the makers below.</p>
            <div className="grid md:grid-cols-[34px_1fr]">
              <div aria-hidden className="mono text-text-3 hidden md:flex justify-around items-center border border-r-0 border-border bg-secondary [writing-mode:vertical-rl] rotate-180">
                <span>Incumbent</span><span>New entrant</span>
              </div>
              <div className="grid md:grid-cols-2 border border-border">
                {industry.quads.map((q, i) => (
                  <div key={q.title} className={`p-4 pb-5 ${i > 0 ? "border-t border-border" : ""} ${i === 1 ? "md:border-t-0" : ""} ${i % 2 ? "md:border-l" : ""} ${q.hot ? "bg-clay-bg" : ""}`}>
                    <p className="mono text-text-3">{q.tag}</p>
                    <h3 className="mt-1 text-[19px] font-semibold tracking-tight">{q.title} <span className="font-mono text-[13px] font-normal text-text-3">{q.orgs.length}</span></h3>
                    <p className="mt-1 text-[14px] text-text-2 max-w-[46ch]">{q.blurb}</p>
                    <Chips orgs={q.orgs} ix={ix} onOrg={setSel} />
                  </div>
                ))}
              </div>
              <div aria-hidden className="mono text-text-3 hidden md:flex justify-between md:col-start-2 px-4 py-2 border border-t-0 border-border bg-secondary">
                <span>← Makes ships</span><span>Makes the means of production →</span>
              </div>
            </div>
            <Notes>
              <li>Role and connection counts come from the atlas. Shipyards and uncrewed builders sit on the left; robotics companies and suppliers and enablers sit on the right.</li>
              <li>Incumbent or new entrant is a judgment added for this chart, not an atlas field. The rule is: formed in 2010 or later counts as a new entrant. Formation dates come from general knowledge and were not checked against sources.</li>
              <li>Keel is placed as a new entrant by its 2024 formation, although it was assembled from three older fabricators. L3Harris is an uncrewed builder in the atlas but sits with the incumbents.</li>
              <li>The right-hand column is broad. It includes trainers, trade bodies and a construction manager that do not make tools or parts themselves.</li>
            </Notes>
          </Section>

          <Section n={2} kicker="Robotics companies" title="A few companies are both broad and proven. The rest specialize or are still early."
            intro={`Across: how many of the ${atlas.problems.length} atlas problems the company is recorded as working on. Up: how many contract, deployment and supply ties the atlas records for it. The shaded quadrant is two or more of each.`}>
            <div className="border border-border bg-card px-3 pt-3.5 pb-2.5 overflow-x-auto">
              <Scatter rows={robots} onOrg={setSel} />
            </div>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[760px] text-[14px] border-collapse">
                <thead><tr className="mono-xs text-text-3 text-left">
                  <th scope="col" className="py-2 pr-3 font-normal border-b border-border">Company</th>
                  <th scope="col" className="py-2 pr-5 font-normal border-b border-border text-right">Problems</th>
                  <th scope="col" className="py-2 pr-5 font-normal border-b border-border text-right">Ties</th>
                  <th scope="col" className="py-2 pr-3 font-normal border-b border-border">Quadrant</th>
                  <th scope="col" className="py-2 font-normal border-b border-border">Problems it is working on</th>
                </tr></thead>
                <tbody>
                  {robots.map((r) => (
                    <tr key={r.o.id} className="align-top">
                      <th scope="row" className="py-2 pr-3 text-left font-semibold whitespace-nowrap border-b border-border">
                        <button type="button" onClick={() => setSel(r.o.id)} className="press hover:text-clay">{nm(r.o)}</button>
                      </th>
                      <td className="py-2 pr-5 text-right font-mono tnum border-b border-border">{r.x}</td>
                      <td className="py-2 pr-5 text-right font-mono tnum border-b border-border">{r.y}</td>
                      <td className="py-2 pr-3 whitespace-nowrap border-b border-border">{quadOf(r.x, r.y)}</td>
                      <td className="py-2 text-text-2 border-b border-border">{r.probs.join(", ") || "None listed"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Notes>
              <li>Both counts are small and reflect what the atlas has recorded so far ({atlas.links.length} connections in total). A low position can mean little recorded work, not little work.</li>
              <li>Ties count each contract, deployment or supply connection once, whichever side the company is on. Investment, partnership and program-funding ties are left out, so a company can be well funded and still sit low.</li>
            </Notes>
          </Section>

          <Section n={3} kicker="Stage of proof" title="The largest commitments are running ahead of the public proof."
            intro="For each robotics company: the largest commitment it has signed in maritime production, and the furthest stage of work that public reporting shows. A dashed line is the distance still to prove.">
            <ul className="flex flex-wrap gap-x-6 gap-y-1.5 mb-4 text-[14px] text-text-2" aria-label="Marker key">
              <li className="flex items-center gap-2"><i className="inline-block size-4 rounded-full border-[1.5px] border-foreground" />Signed: the commitment on paper</li>
              <li className="flex items-center gap-2"><Dot role="robotics" />Shown: work reported in public</li>
            </ul>
            <div className="border border-border bg-card px-3 pt-3.5 pb-2.5 overflow-x-auto">
              <Ladder rows={proof.map((p) => ({ ...p, o: ix.org[p.id] }))} onOrg={setSel} />
            </div>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[980px] text-[14px] border-collapse">
                <thead><tr className="mono-xs text-text-3 text-left">
                  {["Company", "Signed", "Shown", "Evidence", "Sources"].map((h) => <th key={h} scope="col" className="py-2 pr-3 font-normal border-b border-border">{h}</th>)}
                </tr></thead>
                <tbody>
                  {proof.map((p) => (
                    <tr key={p.id} className="align-top">
                      <th scope="row" className="py-2 pr-3 text-left font-semibold whitespace-nowrap border-b border-border">
                        <button type="button" onClick={() => setSel(p.id)} className="press hover:text-clay">{nm(ix.org[p.id])}</button>
                      </th>
                      <td className="py-2 pr-3 whitespace-nowrap border-b border-border">{p.signed}. {STAGES[p.signed - 1]}</td>
                      <td className="py-2 pr-3 whitespace-nowrap border-b border-border">{p.shown}. {STAGES[p.shown - 1]}</td>
                      <td className="py-2 pr-3 text-text-2 min-w-[340px] border-b border-border">{p.evidence}</td>
                      <td className="py-2 border-b border-border">
                        <span className="flex flex-col items-start gap-0.5">{p.sources.map((s) => <Ext key={s.url} href={s.url} className="text-[13px] whitespace-nowrap">{s.label}</Ext>)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Notes>
              <li>Stages: 1, no maritime work found. 2, a test, demonstration, memorandum or qualification project. 3, a paid order or installed system at one site. 4, several sites, customers or orders. 5, a multi-year commitment sized for production.</li>
              <li>The stage given to each company is a judgment from public reporting found by web search on 7 December 2026, plus the sources the atlas cites. Search summaries were used; the linked articles were not each read in full.</li>
              <li>Scope is naval and maritime production only. Path, Palantir, Boston Dynamics and Machina Labs have larger records in other industries that are not counted here.</li>
              <li>"Not found" means not found in that search. Small purchase orders and unannounced work are easy to miss. Robotics companies added to the atlas later have no stage until one is assigned.</li>
              <li>Dollar figures are ceilings. The Gecko and Palantir contracts are "up to" amounts, and the HII agreements pay on performance.</li>
            </Notes>
          </Section>

          <Section n={4} kicker="The problems" title="Submarine maintenance, castings and automation acceptance have the thinnest cover."
            intro="Each row is an atlas problem. Each dot is an organization, colored by role as in Chart 1. A red ring marks a cell where the atlas records nobody. The proof bar is the furthest stage shown, from Chart 3, by any robotics company working on the problem.">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1040px] text-[14px] border-collapse">
                <thead><tr className="mono-xs text-text-3 text-left">
                  {["Problem", "Owns it", "Feels it", "Works on it", "Pays", "Robot proof shown", "Reading"].map((h) => <th key={h} scope="col" className="py-2 pr-4 font-normal border-b border-border">{h}</th>)}
                </tr></thead>
                {gaps.map((g) => (
                  <tbody key={g.label}>
                    <tr><th colSpan={7} scope="colgroup" className="pt-6 pb-2 text-left font-normal border-b border-text-3">
                      <span className="mono">{g.label}</span><span className="ml-2.5 text-text-2">{g.blurb}</span>
                    </th></tr>
                    {g.rows.map((r) => {
                      const rb = r.addressing.filter((o) => o.role === "robotics" && shown[o.id])
                      const best = rb.length ? Math.max(...rb.map((o) => shown[o.id])) : 0
                      return (
                        <tr key={r.p.id} className="align-top">
                          <th scope="row" className="py-2.5 pr-4 text-left font-semibold min-w-[170px] border-b border-border">
                            <button type="button" onClick={() => go(`problems/${r.p.id}`)} className="press text-left hover:text-clay">{r.p.title}</button>
                            {(r.p.metric || r.p.metric_label) && <span className="block mt-0.5 font-mono font-normal text-[12px] leading-snug text-text-3">{`${r.p.metric} ${r.p.metric_label}`.trim()}</span>}
                          </th>
                          {[r.owner, r.affected, r.addressing, r.funding].map((l, i) => (
                            <td key={i} className="py-2.5 pr-[18px] min-w-[86px] whitespace-nowrap border-b border-border">
                              {l.length ? (
                                <>
                                  <span role="img" aria-label={l.map(nm).join(", ")} className="inline-flex flex-wrap gap-[3px] max-w-[62px] align-middle mr-[7px]">
                                    {l.map((o) => <Dot key={o.id} role={o.role} title={nm(o)} />)}
                                  </span>
                                  <span className="font-mono text-[12px] text-text-3 tnum">{l.length}</span>
                                </>
                              ) : (
                                <><i className="inline-block size-[9px] rounded-full border-[1.5px] border-bad mr-[7px]" />None</>
                              )}
                            </td>
                          ))}
                          <td className="py-2.5 pr-4 min-w-[136px] border-b border-border">
                            {best ? (
                              <>
                                <span role="img" aria-label={`Stage ${best} of 5`} className="flex gap-0.5 my-[5px]">
                                  {[1, 2, 3, 4, 5].map((s) => <i key={s} className="w-[18px] h-1.5 rounded-[1px]" style={{ background: s <= best ? roleColor("robotics") : "var(--line)" }} />)}
                                </span>
                                <span className="font-mono text-[12px] leading-snug text-text-2">Stage {best} / {rb.filter((o) => shown[o.id] === best).map(nm).join(", ")}</span>
                              </>
                            ) : <span className="text-text-3">No robotics company</span>}
                          </td>
                          <td className="py-2.5 text-text-2 min-w-[260px] border-b border-border">{r.reading}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                ))}
              </table>
            </div>
            <Notes>
              <li>Counts, roles and the figure under each problem come from the atlas. The grouping into capability, capacity and ownership gaps, and each reading, are analysis written on 7 December 2026; a reading can fall behind the counts beside it.</li>
              <li>An empty cell means the atlas records nobody, which is not proof that nobody exists. An empty "Pays" cell often means the buyer pays through a contract instead of a separate fund, as with inspection and supply-chain visibility.</li>
              <li>The proof bar covers robotics companies only. Yards, uncrewed builders and suppliers working on a problem are counted in "Works on it" but have no stage.</li>
              <li>Counts are small. One new atlas entry can close a gap shown here.</li>
            </Notes>
          </Section>
        </div>
      </div>
      {sel && <OrgDrawer atlas={atlas} ix={ix} id={sel} onSelect={setSel} onClose={() => setSel(null)} />}
    </div>
  )
}

const TXT = { ql: { font: "400 12px var(--font-mono)", letterSpacing: "0.1em", textTransform: "uppercase" as const, fill: "var(--text-3)" },
  tk: { font: "400 12px var(--font-mono)", fill: "var(--text-3)" },
  at: { font: "600 14px var(--font-sans)", fill: "var(--foreground)" },
  pn: { font: "600 16px var(--font-sans)", letterSpacing: "-0.01em", fill: "var(--foreground)" },
  ps: { font: "400 12px var(--font-mono)", fill: "var(--text-3)" } }

function Scatter({ rows, onOrg }: { rows: { o: Org; x: number; y: number }[]; onOrg: (id: string) => void }) {
  const mx = Math.max(5, ...rows.map((r) => r.x)), my = Math.max(5, ...rows.map((r) => r.y))
  const X = (v: number) => 110 + (v * 775) / mx
  const Y = (v: number) => 500 - (v * 380) / my
  const cells = new Map<string, typeof rows>()
  for (const r of rows) cells.set(`${r.x},${r.y}`, [...(cells.get(`${r.x},${r.y}`) ?? []), r])
  const sx = X(1.5), sy = Y(1.5)
  return (
    <svg viewBox="0 0 960 620" role="img" aria-label="Scatter plot of robotics companies by problems worked on and by contract, deployment and supply ties. The table below gives the same values." className="block w-full min-w-[680px] h-auto">
      <rect x={sx} y={40} width={940 - sx} height={sy - 40} fill="var(--clay-bg)" />
      {Array.from({ length: mx + 1 }, (_, v) => <line key={`x${v}`} x1={X(v)} y1={40} x2={X(v)} y2={560} stroke="var(--line)" strokeDasharray="2 4" />)}
      {Array.from({ length: my + 1 }, (_, v) => <line key={`y${v}`} x1={70} y1={Y(v)} x2={940} y2={Y(v)} stroke="var(--line)" strokeDasharray="2 4" />)}
      <rect x={70} y={40} width={870} height={520} fill="none" stroke="var(--line)" />
      <line x1={sx} y1={40} x2={sx} y2={560} stroke="var(--foreground)" strokeWidth={1.25} />
      <line x1={70} y1={sy} x2={940} y2={sy} stroke="var(--foreground)" strokeWidth={1.25} />
      <text x={84} y={64} style={TXT.ql}>Proven specialists</text>
      <text x={926} y={64} textAnchor="end" style={TXT.ql}>Proven platforms</text>
      <text x={84} y={546} style={TXT.ql}>Ones to watch</text>
      <text x={926} y={546} textAnchor="end" style={TXT.ql}>Broad, not yet proven</text>
      {Array.from({ length: mx + 1 }, (_, v) => <text key={`tx${v}`} x={X(v)} y={582} textAnchor="middle" style={TXT.tk}>{v}</text>)}
      {Array.from({ length: my + 1 }, (_, v) => <text key={`ty${v}`} x={56} y={Y(v) + 4} textAnchor="end" style={TXT.tk}>{v}</text>)}
      <text x={505} y={610} textAnchor="middle" style={TXT.at}>Atlas problems it is working on →</text>
      <text x={70} y={24} style={TXT.at}>↑ Contract, deployment and supply ties</text>
      {[...cells.values()].map((group) => {
        const { x, y } = group[0]
        const n = group.length
        // labels go left at the right edge and in the column beside the divider, so they never cross a line
        const left = x === mx || x === 1
        const x0 = X(x) - (n - 1) * 9
        const tx = left ? x0 - 14 : x0 + (n - 1) * 18 + 14
        return group.map((r, j) => (
          <g key={r.o.id} role="button" tabIndex={0} aria-label={`${nm(r.o)}: ${plural(x, "problem")}, ${plural(y, "tie")}`} className="cursor-pointer outline-none [&:hover_.pn]:fill-clay [&:focus-visible_.pn]:fill-clay"
            onClick={() => onOrg(r.o.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOrg(r.o.id) } }}>
            <circle cx={x0 + j * 18} cy={Y(y)} r={7} fill={roleColor("robotics")} stroke="var(--card)" strokeWidth={2.5} />
            <text className="pn" x={tx} y={n === 1 ? Y(y) - 1 : Y(y) + 5 + (j - (n - 1) / 2) * 17} textAnchor={left ? "end" : undefined} style={TXT.pn}>{nm(r.o)}</text>
            {n === 1 && <text x={tx} y={Y(y) + 15} textAnchor={left ? "end" : undefined} style={TXT.ps}>{plural(x, "problem")} / {plural(y, "tie")}</text>}
          </g>
        ))
      })}
    </svg>
  )
}

function Ladder({ rows, onOrg }: { rows: { id: string; signed: number; shown: number; o: Org }[]; onOrg: (id: string) => void }) {
  const SX = (s: number) => 250 + (s - 1) * 160
  const RY = (r: number) => 104 + r * 42
  const H = RY(rows.length - 1) + 34
  return (
    <svg viewBox={`0 0 960 ${H}`} role="img" aria-label="For each robotics company, the stage of commitment signed and the stage of work shown, on a five-step scale. The table below gives the same values with sources." className="block w-full min-w-[680px] h-auto">
      <rect x={SX(5) - 80} y={20} width={160} height={H - 28} fill="var(--clay-bg)" />
      {STAGES.map((label, i) => (
        <g key={label}>
          <line x1={SX(i + 1)} y1={74} x2={SX(i + 1)} y2={H - 8} stroke="var(--line)" strokeDasharray="2 4" />
          <text x={SX(i + 1)} y={42} textAnchor="middle" style={TXT.tk}>{i + 1}</text>
          <text x={SX(i + 1)} y={60} textAnchor="middle" style={{ ...TXT.ql, fontSize: 11, letterSpacing: "0.06em" }}>{label}</text>
        </g>
      ))}
      {rows.map((r, i) => (
        <g key={r.id} role="button" tabIndex={0} aria-label={`${nm(r.o)}: signed stage ${r.signed}, shown stage ${r.shown}`} className="cursor-pointer outline-none [&:hover_.pn]:fill-clay [&:focus-visible_.pn]:fill-clay"
          onClick={() => onOrg(r.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOrg(r.id) } }}>
          <line x1={20} y1={RY(i) + 21} x2={940} y2={RY(i) + 21} stroke="var(--line)" />
          <text className="pn" x={20} y={RY(i) + 5} style={TXT.pn}>{nm(r.o)}</text>
          {r.signed !== r.shown && <line x1={SX(r.shown) + 8} y1={RY(i)} x2={SX(r.signed) - 10} y2={RY(i)} stroke="var(--text-3)" strokeWidth={1.5} strokeDasharray="4 4" />}
          <circle cx={SX(r.signed)} cy={RY(i)} r={10} fill="none" stroke="var(--foreground)" strokeWidth={1.5} />
          <circle cx={SX(r.shown)} cy={RY(i)} r={6} fill={roleColor("robotics")} />
        </g>
      ))}
    </svg>
  )
}
