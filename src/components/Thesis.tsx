import { Count } from "./Count"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { ArrowDown, ArrowRight, ArrowUp, ChevronDown, ChevronUp, CornerLeftUp, Maximize2, Minimize2 } from "lucide-react"
import { AnimatePresence, MotionConfig, motion } from "motion/react"
import { cn } from "@/lib/utils"

/* A vendor-neutral thesis for any robotics company entering North American maritime production.
   One idea per slide, big type, simple visuals. Arrow keys, Page Up/Down and Space move between slides. */

const SRC = {
  gao: "https://www.gao.gov/assets/gao-26-109068.pdf",
  mib: "https://www.secnav.navy.mil/rda/sib/Documents/2025%20Year%20in%20Review%20Report.pdf",
  ffg: "https://www.navalnews.com/naval-news/2025/11/constellation-class-frigate-program-cancelled-u-s-navy-looking-for-faster-procurement-of-alternatives/",
  hypr: "https://www.hii.com/news/hii-signs-performance-based-production-agreements-with-path-robotics-and-graymatter-robotics",
  mesa: "https://www.navy.mil/Press-Office/News-Stories/display-news/Article/4661966/us-navy-gecko-robotics-test-emat-technology-aboard-uss-mesa-verde",
  portalpha: "https://www.militarytimes.com/industry/techwatch/2026/07/17/saronic-picks-brownsville-texas-for-3-billion-port-alpha-shipyard/",
  arsenal2: "https://breakingdefense.com/2026/10/anduril-establishes-new-shipyard-to-manufacture-components-for-virginia-class-subs/",
  hadrian: "https://www.navy.mil/Press-Office/Press-Releases/display-pressreleases/Article/4439992/advanced-shipbuilding-factory-of-the-future-opens-in-alabama/",
  shipos: "https://www.navy.mil/Press-Office/Press-Releases/display-pressreleases/Article/4355823/navy-invests-448-million-in-ai-and-autonomy-to-accelerate-shipbuilding/",
  mantech: "https://www.onr.navy.mil/media/document/navy-mantech-sbaa-opportunity-guide",
  siop: "https://www.navfac.navy.mil/PEO-Infrastructure-and-Expeditionary/PMO-555-SIOP/",
  saronic: "https://insidedefense.com/insider/saronic-raises-175b-expand-production-latest-financing-round",
}

function Src({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer noopener" className="mono-xs text-text-3 underline decoration-clay underline-offset-4 hover:text-foreground">
      {children}
    </a>
  )
}

const EASE = [0.23, 1, 0.32, 1] as const

/** Fades a piece of a slide up once, the first time it scrolls into view. `i` staggers siblings in reading order. */
function Rise({ i = 0, tag = "div", className, children }: { i?: number; tag?: "div" | "li"; className?: string; children: ReactNode }) {
  const M = tag === "li" ? motion.li : motion.div
  return (
    <M className={className} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.42, delay: 0.08 + i * 0.06, ease: EASE }}>
      {children}
    </M>
  )
}

function Slide({ n, eyebrow, title, children, className }: { n: number; eyebrow: string; title?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <section
      data-slide={n}
      aria-label={`Slide ${n}: ${eyebrow}`}
      className={cn(
        "relative flex min-h-full snap-start flex-col border-b px-5 pt-10 pb-20 min-[861px]:px-14 min-[861px]:pt-12 min-[861px]:pb-24",
        "[.presenting_&]:h-screen [.presenting_&]:min-h-0",
        className,
      )}
    >
      {/* slides speak through their headings; only the cover keeps its label */}
      {n === 1 && <div className="mono mb-6 flex items-center gap-3 text-text-3 min-[861px]:mb-8">
        <span className="text-clay">{String(n).padStart(2, "0")}</span>
        <span className="h-px w-8 bg-border" />
        <span>{eyebrow}</span>
      </div>}
      {title && (
        <motion.h2 className="max-w-[22ch] text-[clamp(34px,4.6vw,68px)] leading-[1.02] text-balance" initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.42, ease: EASE }}>{title}</motion.h2>
      )}
      {children && <div className="mt-8 flex min-h-0 flex-1 flex-col min-[861px]:mt-12">{children}</div>}
    </section>
  )
}

/** A hairline box, the basic unit of every diagram. */
function Box({ children, className, tone }: { children: ReactNode; className?: string; tone?: "clay" | "solid" }) {
  return (
    <div
      className={cn(
        "border p-4 min-[861px]:p-5",
        tone === "clay" && "border-clay bg-clay-bg",
        tone === "solid" && "border-foreground bg-foreground text-background",
        className,
      )}
    >
      {children}
    </div>
  )
}

const Arrow = ({ className }: { className?: string }) => (
  <div className={cn("grid place-items-center text-text-3", className)} aria-hidden>
    <ArrowRight className="size-5 max-[860px]:rotate-90" />
  </div>
)


/* ---------- slides ---------- */

function Cover() {
  return (
    <Slide n={1} eyebrow="Thesis · Robotics in maritime production" className="justify-between">
      <div className="flex flex-1 flex-col justify-center">
        <h2 className="max-w-[16ch] text-[clamp(44px,7.4vw,112px)] leading-[0.98]">
          Every deployment gets easier.
          <span className="block text-clay">Every deployment proves value.</span>
        </h2>
      </div>
      <div className="mt-10 grid gap-4 border-t pt-5 min-[861px]:grid-cols-3">
        <div className="mono text-text-3">Matt Meeks</div>
        <p className="text-text-2">How a robotics company enters and scales in North American maritime production, and how it knows it is working.</p>
        <div className="mono text-text-3 min-[861px]:text-right">Dec 2026</div>
      </div>
    </Slide>
  )
}

function Gap() {
  const stats = [
    { v: "1 of 2", l: "Virginia-class boats a year against the goal", s: "The lead Columbia boat is also at least 18 months late", href: SRC.gao, src: "GAO-26-109068" },
    { v: "$648M", l: "Across 169 Maritime Industrial Base projects", s: "Including 70 supplier contracts worth $210M", href: SRC.mib, src: "Navy MIB 2025 Year in Review" },
    { v: "3+ yrs", l: "Lead frigate slip before the program was cut to two ships", s: "Workforce and design maturity drove the delay", href: SRC.ffg, src: "Naval News, Nov 2025" },
  ]
  return (
    <Slide n={2} eyebrow="The gap" title="The money is flowing. The ships are still late.">
      <div className="mt-auto grid gap-px border bg-border min-[861px]:grid-cols-3">
        {stats.map((x, i) => (
          <Rise i={i} key={x.v} className="flex flex-col gap-3 bg-background p-5 min-[861px]:p-7">
            <div className="text-[clamp(48px,6vw,88px)] leading-none font-semibold tracking-[-0.04em] tnum"><Count v={x.v} /></div>
            <div className="text-xl leading-snug">{x.l}</div>
            <div className="text-text-2">{x.s}</div>
            <div className="mt-auto pt-3">
              <Src href={x.href}>{x.src}</Src>
            </div>
          </Rise>
        ))}
      </div>
    </Slide>
  )
}

function Loop() {
  const s = [
    { k: "Capital", d: "Venture and corporate money funds robotics and new builders", tone: undefined },
    { k: "Robotics & new builders", d: "Welding, inspection, automation, uncrewed vessels", tone: undefined },
    { k: "Suppliers & shipyards", d: "Where the work is done and the delay shows up", tone: undefined },
    { k: "Navy programs", d: "Buy ships, fund the industrial base, accept the data", tone: "clay" as const },
  ]
  return (
    <Slide n={3} eyebrow="The system" title="Four groups, one loop. Proof from the yard is what restarts it.">
      <div className="flex flex-1 flex-col justify-center">
        <div className="grid items-stretch gap-2 min-[861px]:grid-cols-[1fr_32px_1fr_32px_1fr_32px_1fr]">
          {s.map((f, i) => (
            <div key={f.k} className="contents">
              {i > 0 && <Arrow />}
              <Rise i={i} className="grid">
                <Box tone={f.tone} className="flex flex-col gap-2">
                  <div className="mono text-text-3">{String(i + 1).padStart(2, "0")}</div>
                  <div className="text-xl font-semibold tracking-[-0.02em]">{f.k}</div>
                  <div className="text-text-2">{f.d}</div>
                </Box>
              </Rise>
            </div>
          ))}
        </div>
        {/* the return path that makes the row a loop: from the Navy back to capital */}
        <Rise i={4}>
          <div className="relative mx-[calc((100%-96px)/8)] mt-2 h-9 border-x border-b border-clay max-[860px]:hidden" aria-hidden>
            <ArrowUp className="absolute top-0 left-0 size-4 -translate-x-1/2 -translate-y-1/2 text-clay" />
            <span className="mono-xs absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 bg-background px-3 whitespace-nowrap text-clay">Proof from the yard restarts the loop</span>
          </div>
          <div className="mono-xs mt-3 flex items-center gap-2 text-clay min-[861px]:hidden"><CornerLeftUp className="size-4" aria-hidden />Proof from the yard restarts the loop</div>
        </Rise>
      </div>
      <p className="mt-8 max-w-[65ch] text-[13px] text-text-3">
        Program money (MIB, ManTech, ShipOS) and outcome contracts flow back to whoever can show results. The System Map and Network tabs trace each link.
      </p>
    </Slide>
  )
}

function ThesisSlide() {
  const flow = [
    { k: "Deploy", d: "The robot inside the production workflow, not a demo cell" },
    { k: "Measure", d: "Accepted components, cycle time, first-pass yield" },
    { k: "Prove", d: "Baseline to result, signed off by the customer" },
    { k: "Report", d: "A return the program office can show Congress" },
  ]
  return (
    <Slide n={4} eyebrow="The thesis" title={<>Don't just sell robots. Produce the evidence the buyer says it lacks.</>}>
      <div className="grid flex-1 content-center items-stretch gap-2 min-[861px]:grid-cols-[1fr_32px_1fr_32px_1fr_32px_1fr]">
        {flow.map((f, i) => (
          <div key={f.k} className="contents">
            {i > 0 && <Arrow />}
            <Rise i={i} className="grid">
              <Box tone={i === flow.length - 1 ? "clay" : undefined} className="flex flex-col gap-2">
                <div className="mono text-text-3">{String(i + 1).padStart(2, "0")}</div>
                <div className="text-xl font-semibold tracking-[-0.02em]">{f.k}</div>
                <div className="text-text-2">{f.d}</div>
              </Box>
            </Rise>
          </div>
        ))}
      </div>
      <p className="mt-8 max-w-[65ch] text-[13px] text-text-3">The same loop works for welding, inspection, machining or software. The product changes; the evidence doesn't.</p>
    </Slide>
  )
}

function Convictions() {
  const c = [
    { k: "A", t: "Sell outcomes, not hours", q: "HII's agreements with Path and GrayMatter are performance-based: paid on production delivered.", who: "HII, Apr 2026", href: SRC.hypr },
    { k: "B", t: "The technical authority must accept the data", q: "The Navy compared robotic EMAT readings against legacy UT aboard USS Mesa Verde before accepting them.", who: "U.S. Navy", href: SRC.mesa },
    { k: "C", t: "New yards are the easiest beachhead", q: "Greenfield yards like Saronic's Port Alpha and Anduril's Arsenal-2 design robots in from day one.", who: "Military Times · Breaking Defense", href: SRC.portalpha },
    { k: "D", t: "Follow appropriated money", q: "Navy-funded factories like Hadrian's Factory 4 and Arsenal-2 show where industrial-base dollars land.", who: "U.S. Navy", href: SRC.hadrian },
  ]
  return (
    <Slide n={5} eyebrow="Four convictions" title="What the evidence says about how robotics wins here.">
      <div className="mt-auto grid gap-px border bg-border min-[861px]:grid-cols-2">
        {c.map((x, i) => (
          <Rise i={i} key={x.k} className="grid grid-cols-[48px_minmax(0,1fr)] gap-4 bg-background p-5 min-[861px]:p-7">
            <div className="grid size-12 place-items-center border border-clay text-xl font-semibold text-clay">{x.k}</div>
            <div className="grid content-start gap-2">
              <div className="text-xl font-semibold tracking-[-0.02em]">{x.t}</div>
              <p className="text-text-2">{x.q}</p>
              <Src href={x.href}>{x.who}</Src>
            </div>
          </Rise>
        ))}
      </div>
    </Slide>
  )
}

/* numbered cards: a column each on wide screens, a compact numbered row each on phones */
const ROW = "grid grid-cols-[32px_minmax(0,1fr)] gap-x-2 bg-background p-4 min-[861px]:flex min-[861px]:flex-col min-[861px]:gap-3 min-[861px]:p-5"
const ROW_BODY = "flex flex-col items-start gap-1.5 min-[861px]:contents"

function EntryPoints() {
  const e = [
    { k: "Funded program", d: "MIB, ManTech or ShipOS pays for the pilot; the yard hosts it.", fit: "Fastest money, slowest paperwork", href: SRC.mantech },
    { k: "Prime outcome deal", d: "A performance-based agreement with a prime, like HII's HYPR.", fit: "Biggest scale, hardest to win", href: SRC.hypr },
    { k: "New-entrant yard", d: "Greenfield builders of uncrewed or modular ships.", fit: "Fewest legacy methods to displace", href: SRC.arsenal2 },
    { k: "Supplier tier", d: "Castings, modules and machining shops feeding the primes.", fit: "Where delay starts; many small buyers", href: SRC.mib },
    { k: "Public-yard sustainment", d: "The four public yards and SIOP modernization.", fit: "Steady demand, government buyer", href: SRC.siop },
  ]
  return (
    <Slide n={6} eyebrow="Five entry points" title="Pick the door that matches the product and the cash runway.">
      <div className="mt-auto grid gap-px border bg-border min-[861px]:grid-cols-5">
        {e.map((x, i) => (
          <Rise i={i} key={x.k} className={cn(ROW, "min-[861px]:min-h-[260px]", i === 2 && "bg-clay-solid")}>
            <div className="mono pt-1 text-text-3 min-[861px]:pt-0">{String(i + 1).padStart(2, "0")}</div>
            <div className={ROW_BODY}>
              <div className="text-xl font-semibold tracking-[-0.02em]">{x.k}</div>
              <div className="text-text-2">{x.d}</div>
              <div className="mono-xs text-clay min-[861px]:mt-auto">{x.fit}</div>
              <Src href={x.href}>Source</Src>
            </div>
          </Rise>
        ))}
      </div>
    </Slide>
  )
}

const VENDOR = [
  { k: "ttv", label: "Time to first production value", better: "down" },
  { k: "eng", label: "Engineering hours per deployment", better: "down" },
  { k: "prof", label: "Days to operator proficiency", better: "down" },
  { k: "int", label: "Interventions per shift", better: "down" },
  { k: "reuse", label: "Reuse of prior deployment work (%)", better: "up" },
  { k: "cost", label: "Cost to deploy", better: "down" },
]
const CUSTOMER = [
  { k: "acc", label: "Accepted components", better: "up" },
  { k: "cyc", label: "Cycle time", better: "down" },
  { k: "sched", label: "Schedule adherence", better: "up" },
  { k: "fpy", label: "First-pass yield", better: "up" },
  { k: "rec", label: "Quality-record completeness", better: "up" },
  { k: "lab", label: "Labor hours per component", better: "down" },
]

function Tracks() {
  const col = (title: string, sub: string, list: typeof VENDOR, tone?: "clay") => (
    <Box tone={tone} className="flex flex-col gap-4 p-5 min-[861px]:p-7">
      <div>
        <div className="text-[clamp(26px,2.6vw,36px)] leading-tight font-semibold tracking-[-0.03em]">{title}</div>
        <div className="mono mt-1 text-text-3">{sub}</div>
      </div>
      <ul className="grid gap-2.5">
        {list.map((m) => (
          <li key={m.k} className="flex items-center gap-3 border-t pt-2.5">
            {m.better === "down" ? <ArrowDown className="size-4 shrink-0 text-clay" aria-label="lower is better" /> : <ArrowUp className="size-4 shrink-0 text-clay" aria-label="higher is better" />}
            <span>{m.label}</span>
          </li>
        ))}
      </ul>
    </Box>
  )
  return (
    <Slide n={7} eyebrow="Two scorecards" title="One for the vendor, one for the customer. Both move every quarter.">
      <div className="mt-auto grid gap-4 min-[861px]:grid-cols-2">
        <Rise className="grid">{col("Gets easier", "Vendor · cost and effort per deployment", VENDOR)}</Rise>
        <Rise i={1} className="grid">{col("Measurable value", "Customer · output and quality", CUSTOMER, "clay")}</Rise>
      </div>
    </Slide>
  )
}

function Compounding() {
  const d = [100, 78, 62, 48, 36]
  return (
    <Slide n={8} eyebrow="The compounding curve" title="Time to first production value should fall with every account.">
      <div className="flex flex-1 flex-col justify-end">
        <div className="grid h-[min(46vh,380px)] grid-cols-5 items-end gap-3 border-b min-[861px]:gap-6" role="img" aria-label="Illustrative bars falling from the first deployment to the fifth">
          {d.map((v, i) => (
            <div key={i} className="flex h-full flex-col justify-end gap-2">
              <motion.div className={cn("w-full origin-bottom", i === d.length - 1 ? "bg-clay" : "bg-foreground/85")} style={{ height: `${v}%` }}
                initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5, delay: 0.1 + i * 0.09, ease: EASE }} />
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-5 gap-3 min-[861px]:gap-6">
          {d.map((_, i) => (
            <div key={i} className="mono-xs text-text-3 max-[860px]:text-center"><span className="max-[860px]:hidden">Deployment </span>{i + 1}</div>
          ))}
        </div>
        <div className="mono-xs mt-1 text-center text-text-3 min-[861px]:hidden">Deployment number</div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <p className="mono text-watch">Illustrative shape, not measured data</p>
          <p className="text-text-2">Reuse is the lever: fixtures, programs, acceptance packs, training.</p>
        </div>
      </div>
    </Slide>
  )
}

const STAGES = [
  { k: "Align", d: "Agree the constraint, the sponsor and the metric" },
  { k: "Baseline", d: "Measure today before changing anything" },
  { k: "Prove", d: "Run on real parts and show the delta" },
  { k: "Qualify", d: "The technical authority accepts the method and data" },
  { k: "Repeat", d: "Second line, second shift, second site" },
  { k: "Expand", d: "New workflows, new yards, program funding" },
]

function Journey() {
  return (
    <Slide n={9} eyebrow="The buyer's journey" title="Six stages. Each has a gate the customer signs off.">
      <ol className="mt-auto grid gap-px border bg-border min-[861px]:grid-cols-6">
        {STAGES.map((s, i) => (
          <Rise tag="li" i={i} key={s.k} className={cn(ROW, "min-[861px]:min-h-[260px]", i === 3 && "bg-clay-solid")}>
            <div className="mono pt-1 text-text-3 min-[861px]:pt-0">{String(i + 1).padStart(2, "0")}</div>
            <div className={ROW_BODY}>
              <div className="h-[3px] w-full max-[860px]:order-last max-[860px]:mt-1.5" style={{ background: `color-mix(in srgb, var(--clay) ${25 + i * 15}%, var(--line))` }} />
              <div className="text-xl font-semibold tracking-[-0.02em]">{s.k}</div>
              <div className="text-text-2">{s.d}</div>
            </div>
          </Rise>
        ))}
      </ol>
      <p className="mt-6 max-w-[65ch] text-[13px] text-text-3">Qualify is the long pole in naval production: welding, NDT and quality records all need sign-off.</p>
    </Slide>
  )
}

function FirstDeployment() {
  const steps = [
    { k: "Scope", w: "Before day 1", d: "One workflow, one constraint. Name the sponsor, the owner and the technical authority." },
    { k: "Baseline", w: "Weeks 1–2", d: "Measure today's cycle time, first-pass yield and accepted components before the robot touches anything." },
    { k: "Run in parallel", w: "Weeks 3–6", d: "Robot alongside the legacy method on the same parts, so the data can be compared." },
    { k: "Qualify", w: "Weeks 6–10", d: "One acceptance pack to the technical authority: method, data, comparison." },
    { k: "Read out", w: "Week 12", d: "Baseline against result, signed by the customer sponsor. Then write down what transfers." },
  ]
  const rules = ["No scaling before the baseline", "No custom work that could be reusable", "No result the customer hasn't signed"]
  return (
    <Slide n={10} eyebrow="A first deployment" title="Start narrow. Measure first. Let the customer sign the result.">
      <div className="mt-auto grid gap-6">
        <ol className="grid gap-px border bg-border min-[861px]:grid-cols-5">
          {steps.map((x, i) => (
            <Rise tag="li" i={i} key={x.k} className={cn("relative flex flex-col gap-1.5 bg-background p-4 min-[861px]:min-h-[220px] min-[861px]:gap-3 min-[861px]:p-5", i === steps.length - 1 && "bg-clay-solid")}>
              <span className="mono text-text-3">{x.w}</span>
              <div className="text-xl font-semibold tracking-[-0.02em]">{x.k}</div>
              <div className="text-text-2">{x.d}</div>
            </Rise>
          ))}
        </ol>
        <div className="grid gap-3 min-[861px]:grid-cols-[auto_repeat(3,minmax(0,1fr))] min-[861px]:items-center min-[861px]:gap-6">
          <div className="mono text-clay">Three rules</div>
          {rules.map((r) => (
            <div key={r} className="border-t pt-3 text-text-2 min-[861px]:border-t-0 min-[861px]:border-l min-[861px]:pt-0 min-[861px]:pl-4">{r}</div>
          ))}
        </div>
        <p className="text-[13px] text-text-3">Week counts are a starting plan to adjust per account.</p>
      </div>
    </Slide>
  )
}

function FirstNinety() {
  const p = [
    { d: "Days 1–30", k: "Map the system", e: ["Pick a perspective and a target yard", "Trace the money and the contract path", "Name the sponsor and acceptance authority"] },
    { d: "Days 31–60", k: "Prove one thing", e: ["Capture the baseline", "Run in parallel on real parts", "First readout to the sponsor"] },
    { d: "Days 61–90", k: "Make it repeatable", e: ["Write down what transferred", "Line up the second site or program", "Package the evidence for funders"] },
  ]
  return (
    <Slide n={11} eyebrow="The first 90 days" title="Map, prove one thing, then make it repeatable.">
      <div className="flex flex-1 flex-col justify-end">
        <div className="mb-4 grid grid-cols-3 gap-px" aria-hidden>
          <div className="h-[3px] bg-foreground" />
          <div className="h-[3px] bg-info" />
          <div className="h-[3px] bg-clay" />
        </div>
        <div className="grid gap-4 min-[861px]:grid-cols-3">
          {p.map((x, i) => (
            <Rise i={i} key={x.k} className="flex flex-col gap-3">
              <div className="mono text-text-3">{x.d}</div>
              <div className="text-[clamp(26px,2.6vw,36px)] leading-tight font-semibold tracking-[-0.03em]">{x.k}</div>
              <ul className="grid gap-2.5">
                {x.e.map((e) => <li key={e} className="border-t pt-2.5 text-text-2">{e}</li>)}
              </ul>
            </Rise>
          ))}
        </div>
      </div>
    </Slide>
  )
}

function Close({ go }: { go: (h: string) => void }) {
  const q = [
    "Which perspective buys first: the prime, the new-entrant yard, the supplier, or the program office?",
    "Who is the technical authority that accepts robot data in place of the legacy method?",
    "Is the first deployment paid by the yard, by a prime outcome deal, or by Navy industrial-base money?",
  ]
  return (
    <Slide n={12} eyebrow="Open questions" className="justify-between">
      <div className="flex flex-1 flex-col justify-center">
        <h2 className="max-w-[18ch] text-[clamp(40px,6vw,92px)] leading-[0.98]">
          Where does the <span className="text-clay">first proof</span> come from?
        </h2>
        <ol className="mt-10 grid max-w-[880px] gap-px border bg-border">
          {q.map((x, i) => (
            <Rise tag="li" i={i} key={x} className="grid grid-cols-[40px_minmax(0,1fr)] gap-3 bg-background p-4 min-[861px]:p-5">
              <span className="mono text-clay">{String(i + 1).padStart(2, "0")}</span>
              <span className="text-xl leading-snug">{x}</span>
            </Rise>
          ))}
        </ol>
      </div>
      <div className="mt-10 flex flex-wrap gap-3 border-t pt-5">
        <button type="button" onClick={() => go("map")} className="press mono inline-flex items-center gap-2 border border-foreground bg-foreground px-4 py-3 text-background hover:bg-transparent hover:text-foreground">
          Open the system map <ArrowRight className="size-4" />
        </button>
        <button type="button" onClick={() => go("problems")} className="press mono inline-flex items-center gap-2 border border-foreground/70 px-4 py-3 hover:bg-foreground hover:text-background">
          Open the problems <ArrowRight className="size-4" />
        </button>
      </div>
    </Slide>
  )
}

/* ---------- deck shell ---------- */

const SLIDES = ["Cover", "The gap", "The system", "The thesis", "Four convictions", "Five entry points", "Two scorecards", "The compounding curve", "The buyer's journey", "A first deployment", "The first 90 days", "Open questions"]
const COUNT = SLIDES.length

export function Thesis({ go, sub, nav }: { go: (h: string) => void; sub?: string | null; nav?: number }) {
  const deck = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(1)
  const [presenting, setPresenting] = useState(false)
  const [menu, setMenu] = useState(false)
  const menuBox = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!menu) return
    const out = (e: PointerEvent) => { if (!menuBox.current?.contains(e.target as Node)) setMenu(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false) }
    document.addEventListener("pointerdown", out)
    document.addEventListener("keydown", esc)
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc) }
  }, [menu])
  // a link to one slide: #thesis/5
  useEffect(() => {
    const n = Number(sub)
    if (Number.isInteger(n) && n >= 1 && n <= COUNT) deck.current?.querySelector<HTMLElement>(`[data-slide="${n}"]`)?.scrollIntoView({ block: "start" })
  }, [sub, nav])
  const canFull = typeof document !== "undefined" && !!document.documentElement.requestFullscreen

  useEffect(() => {
    const el = deck.current
    if (!el) return
    // the current slide is the last one whose top has passed the upper third of the view
    const on = () => {
      const line = el.scrollTop + el.clientHeight / 3
      let n = 1
      el.querySelectorAll<HTMLElement>("[data-slide]").forEach((s) => {
        if (s.offsetTop <= line) n = Number(s.dataset.slide)
      })
      setAt(n)
    }
    on()
    el.addEventListener("scroll", on, { passive: true })
    return () => el.removeEventListener("scroll", on)
  }, [])

  useEffect(() => {
    const on = () => setPresenting(document.fullscreenElement === deck.current)
    document.addEventListener("fullscreenchange", on)
    return () => document.removeEventListener("fullscreenchange", on)
  }, [])

  const to = (n: number) => {
    setMenu(false)
    const k = Math.max(1, Math.min(COUNT, n))
    deck.current?.querySelector<HTMLElement>(`[data-slide="${k}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  const onKey = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("a,button")) {
      if (e.key === " ") return
    }
    if (["ArrowDown", "ArrowRight", "PageDown", " "].includes(e.key)) (e.preventDefault(), to(at + 1))
    else if (["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key)) (e.preventDefault(), to(at - 1))
    else if (e.key === "Home") (e.preventDefault(), to(1))
    else if (e.key === "End") (e.preventDefault(), to(COUNT))
  }

  const present = async () => {
    if (document.fullscreenElement) await document.exitFullscreen()
    else {
      await deck.current?.requestFullscreen().catch(() => {})
      deck.current?.focus()
    }
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="relative h-full">
      <div
        ref={deck}
        tabIndex={0}
        onKeyDown={onKey}
        aria-label="Thesis presentation. Use the arrow keys to move between slides."
        className={cn("h-full snap-y snap-proximity overflow-y-auto bg-background outline-none min-[861px]:snap-mandatory", presenting && "presenting")}
      >
        <Cover />
        <Gap />
        <Loop />
        <ThesisSlide />
        <Convictions />
        <EntryPoints />
        <Tracks />
        <Compounding />
        <Journey />
        <FirstDeployment />
        <FirstNinety />
        <Close go={go} />

        {/* controls ride inside the deck so they stay visible full screen */}
        <div className="pointer-events-none sticky bottom-0 z-10 flex justify-end p-3 pb-[calc(12px+env(safe-area-inset-bottom))] min-[861px]:p-5">
          <div ref={menuBox} className="pointer-events-auto relative flex items-center border bg-background">
            {/* how far through the deck */}
            <span className="absolute inset-x-0 -top-px h-[2px] origin-left bg-clay transition-transform duration-300 ease-(--ease-out)" style={{ transform: `scaleX(${at / COUNT})` }} aria-hidden />
            <AnimatePresence>
              {menu && (
                <motion.ol aria-label="Slides" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16, ease: EASE }}
                  className="absolute right-0 bottom-full mb-2 max-h-[min(70vh,520px)] w-[260px] overflow-y-auto overscroll-contain border bg-background shadow-lg">
                  {SLIDES.map((t, i) => (
                    <li key={t}>
                      <button type="button" onClick={() => to(i + 1)} aria-current={at === i + 1 ? "true" : undefined}
                        className={cn("press flex min-h-10 w-full items-center gap-3 px-3 text-left text-[14px] hover:bg-secondary", at === i + 1 ? "bg-clay-solid" : "text-text-2")}>
                        <span className={cn("mono-xs tnum", at === i + 1 ? "text-clay" : "text-text-3")}>{String(i + 1).padStart(2, "0")}</span>{t}
                      </button>
                    </li>
                  ))}
                </motion.ol>
              )}
            </AnimatePresence>
            <button type="button" onClick={() => to(at - 1)} disabled={at === 1} aria-label="Previous slide" className="press grid size-10 place-items-center text-text-2 hover:text-foreground disabled:opacity-30">
              <ChevronUp className="size-4" />
            </button>
            <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-haspopup="true" aria-label={`Slide ${at} of ${COUNT}: ${SLIDES[at - 1]}. Open the slide list`}
              className="press mono inline-flex h-10 items-center gap-2 border-x px-3 tnum hover:bg-secondary">
              <span aria-live="polite">{String(at).padStart(2, "0")} / {COUNT}</span>
              <span className="max-w-[18ch] truncate text-text-3 max-[860px]:hidden">{SLIDES[at - 1]}</span>
            </button>
            <button type="button" onClick={() => to(at + 1)} disabled={at === COUNT} aria-label="Next slide" className="press grid size-10 place-items-center text-text-2 hover:text-foreground disabled:opacity-30">
              <ChevronDown className="size-4" />
            </button>
            {canFull && (
              <button type="button" onClick={present} className="press mono inline-flex h-10 items-center gap-2 border-l px-3 text-text-2 hover:bg-foreground hover:text-background max-[860px]:hidden">
                {presenting ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
                {presenting ? "Exit" : "Present"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
    </MotionConfig>
  )
}
