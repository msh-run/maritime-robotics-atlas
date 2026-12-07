import { ArrowRight, Bot, Mail, Moon, Sun } from "lucide-react"
import { MotionConfig, motion } from "motion/react"
import type { ReactNode } from "react"
import { CONTACT, REPO } from "@/lib/contact"
import { Count } from "./Count"
import type { Atlas } from "@/lib/atlas"

/* The front door for people arriving from a shared link: who it's for, how to use it, how to add to it,
   then one way in. Shared links that name a section (#library, #directory/org=…) skip this page. */


const ADD = [
  { label: "Organization", hash: "directory/add" },
  { label: "Connection", hash: "directory/add-link" },
  { label: "Listing", hash: "marketplace/add" },
  { label: "Document", hash: "library/add" },
]

function Mark() {
  return (
    <svg viewBox="0 0 64 64" className="size-6" aria-hidden>
      <circle cx="20" cy="22" r="6" fill="currentColor" />
      <circle cx="44" cy="20" r="6" fill="var(--clay)" />
      <circle cx="32" cy="44" r="6" fill="currentColor" />
      <path d="M20 22L44 20L32 44Z" fill="none" stroke="var(--clay)" strokeWidth="3" />
    </svg>
  )
}

function ViewAtlas({ go, className = "" }: { go: (h: string) => void; className?: string }) {
  return (
    <button type="button" onClick={() => go("map")}
      className={`press group inline-flex items-center justify-center gap-2 h-12 px-6 bg-clay text-on-clay hover:bg-clay-strong text-[15px] font-medium ${className}`}>
      View Atlas
      <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" aria-hidden />
    </button>
  )
}

const EASE = [0.23, 1, 0.32, 1] as const

/** Hero pieces arrive in reading order on load. */
function Enter({ i, className, children }: { i: number; className?: string; children: ReactNode }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: i * 0.07, ease: EASE }}>
      {children}
    </motion.div>
  )
}

/** Lower sections fade up once, the first time they scroll into view. */
function Rise({ i = 0, tag = "div", className, children }: { i?: number; tag?: "div" | "li"; className?: string; children: ReactNode }) {
  const M = tag === "li" ? motion.li : motion.div
  return (
    <M className={className} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.42, delay: i * 0.05, ease: EASE }}>
      {children}
    </M>
  )
}

function Head({ n, title }: { n: string; title: string }) {
  return (
    <h2 className="flex items-baseline gap-3 border-t border-foreground pt-4 text-xl font-semibold tracking-[-0.02em]">
      <span className="mono-xs text-clay">{n}</span>
      {title}
    </h2>
  )
}

export function Landing({ atlas, go, live, dark, setDark, onAi, onPersp }: {
  atlas: Atlas
  go: (h: string) => void
  live: boolean
  dark: boolean
  setDark: (d: boolean) => void
  onAi: () => void
  onPersp: (id: string) => void
}) {
  const figures = [
    { v: atlas.orgs.length, l: "organizations", to: "directory" },
    { v: atlas.links.length, l: "connections", to: "network" },
    { v: atlas.problems.length, l: "problems", to: "problems" },
    { v: atlas.perspectives.length, l: "perspectives", to: "map" },
    { v: atlas.offerings.length, l: "listings", to: "marketplace" },
    { v: atlas.publications.length, l: "documents", to: "library" },
  ]

  return (
    <MotionConfig reducedMotion="user">
    <div className="h-dvh overflow-y-auto bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-2 px-3 sm:gap-3 sm:px-4 md:px-8">
          <span className="flex flex-none items-center gap-2.5">
            <Mark />
            <span className="font-semibold tracking-[-0.02em] text-[16px] leading-none whitespace-nowrap">
              <span className="max-[359px]:hidden">Maritime </span><span className="max-[400px]:hidden">Robotics </span><span className="text-clay">Atlas</span>
            </span>
          </span>
          <div className="ml-auto flex items-center gap-0.5 sm:gap-2">
            <button type="button" onClick={() => go("thesis")}
              className="press h-9 px-2 text-[13px] text-text-2 hover:text-foreground underline decoration-border underline-offset-4 hover:decoration-clay whitespace-nowrap">
              <span className="max-[520px]:hidden">Read the thesis</span><span className="min-[521px]:hidden">Thesis</span>
            </button>
            <button type="button" onClick={() => setDark(!dark)} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              className="press grid place-items-center size-9 sm:size-10 text-text-2 hover:text-foreground">
              {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
            </button>
            <button type="button" onClick={() => go("map")}
              className="press inline-flex flex-none items-center gap-1.5 h-9 px-2.5 sm:px-3 border border-border hover:border-clay text-[13px] font-medium whitespace-nowrap">
              View Atlas <ArrowRight className="size-3.5 max-[359px]:hidden" aria-hidden />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] px-4 md:px-8">
        {/* Screen one: what it is and the way in */}
        <section className="flex flex-col justify-center py-10 md:min-h-[calc(100dvh-3.5rem)] md:py-16">
          <Enter i={0}><p className="mono-xs text-text-3">Free · Sourced · Updated weekly · MIT</p></Enter>
          <Enter i={1}>
            <h1 className="mt-5 max-w-[18ch] text-[clamp(40px,6.4vw,92px)] font-semibold leading-[0.98] tracking-[-0.045em]">
              A systems view of robotics in North American <span className="text-clay">shipbuilding.</span>
            </h1>
          </Enter>
          <Enter i={2}>
            <p className="mt-6 max-w-[60ch] text-[17px] leading-relaxed text-text-2 md:text-[19px]">
              Who builds, buys, funds and automates the maritime industrial base, how they connect, and which production
              problems robots are being asked to solve. Pick the seat you sit in and see the system from there.
            </p>
          </Enter>
          <Enter i={3} className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 md:mt-9">
            <ViewAtlas go={go} />
            <button type="button" onClick={onAi} className="press inline-flex items-center gap-2 h-12 text-[15px] text-text-2 hover:text-foreground">
              <Bot className="size-4 text-clay" aria-hidden />
              <span className="underline decoration-border underline-offset-4 hover:decoration-clay">Ask it from Claude, ChatGPT or Perplexity</span>
            </button>
          </Enter>
          {/* what is inside; each figure opens the section that holds it */}
          <Enter i={4}>
            <ul aria-label="What is in the atlas" className="mt-10 grid grid-cols-3 gap-px border border-border bg-border md:mt-14 lg:grid-cols-6">
              {figures.map((f) => (
                <li key={f.l} className="bg-background">
                  <button type="button" onClick={() => go(f.to)} aria-label={`${f.v} ${f.l}. Open`}
                    className="press group flex h-full w-full flex-col px-3 py-3 text-left hover:bg-clay-bg md:px-4 md:py-4">
                    <span className="text-[24px] md:text-[34px] font-semibold leading-none tracking-[-0.03em] tnum"><Count v={f.v} /></span>
                    <span className="mt-1.5 flex items-center justify-between gap-1 text-[12px] leading-tight text-text-3 group-hover:text-foreground md:mt-2 md:text-[13px]">
                      {f.l}
                      <ArrowRight className="size-3.5 flex-none text-clay opacity-0 transition-[opacity,transform] duration-200 ease-out group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-visible:opacity-100 max-md:hidden" aria-hidden />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Enter>
        </section>

        {/* Screen two: pick a seat. The six questions are the fastest way into the atlas. */}
        <section aria-label="Who it's for" className="pt-4 pb-12 md:py-20">
          <Rise>
            <Head n="01" title="Who it's for" />
            <p className="mt-3 max-w-[60ch] text-text-2">Anyone entering or working in maritime production. Choose a seat to open the map from that view.</p>
          </Rise>
          <ul className="mt-6 grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {atlas.perspectives.map((p, i) => (
              <Rise tag="li" i={i} key={p.id} className="bg-background">
                <button type="button" onClick={() => onPersp(p.id)} className="press group flex h-full w-full items-start gap-3 p-4 text-left hover:bg-clay-bg md:p-5">
                  <span className="flex-1">
                    <span className="block text-[17px] font-semibold tracking-[-0.02em] group-hover:text-clay">{p.label}</span>
                    <span className="mt-1.5 block text-[14px] leading-snug text-text-2">{p.question}</span>
                  </span>
                  <ArrowRight className="mt-1 size-4 flex-none text-text-3 transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:text-clay" aria-hidden />
                </button>
              </Rise>
            ))}
          </ul>
        </section>

        {/* Screen three: how to use it, how to add to it */}
        <section aria-label="About the atlas" className="grid gap-10 pb-12 md:grid-cols-2 md:gap-16 md:pb-20">
          <Rise>
            <Head n="02" title="How to use it" />
            <ol className="mt-2">
              {[
                ["Pick a perspective.", "The map, network and problems re-rank around what that seat cares about."],
                ["Follow a connection.", "Each line is a contract, grant, partnership or investment, with the source behind it."],
                ["Open a problem.", "See who is working on it, who is paying for it, and where the gaps are."],
                ["Or just ask.", "Connect it to your AI tool and ask questions in plain language. It is read-only and needs no sign-in."],
              ].map(([t, d], i) => (
                <li key={t} className="grid grid-cols-[28px_minmax(0,1fr)] gap-3 border-b border-border py-3.5">
                  <span className="mono-xs pt-1 text-clay tnum">{String(i + 1).padStart(2, "0")}</span>
                  <span><span className="font-medium">{t}</span> <span className="text-text-2">{d}</span></span>
                </li>
              ))}
            </ol>
            <button type="button" onClick={onAi} className="press mt-5 inline-flex items-center gap-1.5 text-[14px] font-medium text-clay hover:text-clay-strong">
              Connect your AI tool <ArrowRight className="size-3.5" aria-hidden />
            </button>
          </Rise>

          <Rise i={1}>
            <Head n="03" title="How to contribute" />
            <p className="mt-3 text-text-2">
              Know a yard, program, robot or report that belongs here? Add it. Every entry needs a public source link.
              Anyone can add; only the owner can delete.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              {ADD.map((a) => (
                <button key={a.hash} type="button" disabled={!live} onClick={() => go(a.hash)}
                  className="press flex h-11 items-center justify-between gap-2 border border-border px-3 text-[14px] hover:border-clay disabled:opacity-40">
                  <span><span className="text-text-3">Add </span>{a.label.toLowerCase()}</span>
                  <span className="text-clay" aria-hidden>+</span>
                </button>
              ))}
            </div>
            <p className="mt-4 text-[13px] text-text-3">
              {live ? "Entries go straight into the shared database." : "Adding opens once the live data loads."} Prefer code? The data and
              site are on <a href={REPO} target="_blank" rel="noreferrer noopener" className="underline underline-offset-4 hover:text-foreground">GitHub</a>.
            </p>
          </Rise>
        </section>

        <section className="flex flex-col gap-5 border-t border-border py-12 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-[44ch] text-xl font-semibold leading-snug tracking-[-0.02em]">
            Start with the system map, or read the thesis first.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <button type="button" onClick={() => go("thesis")} className="press h-12 text-[15px] text-text-2 underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-clay">
              Read the thesis
            </button>
            <button type="button" onClick={() => go("analytics")} className="press inline-flex items-center justify-center h-12 px-6 border border-border hover:border-clay text-[15px] font-medium">
              Visual Analytics
            </button>
            <ViewAtlas go={go} />
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-soft/40">
        <div className="mx-auto grid max-w-[1240px] gap-8 px-4 py-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-10 md:px-8">
          <div>
            <h2 className="text-xl font-semibold tracking-[-0.02em]">Help shape the atlas.</h2>
            <p className="mt-2 max-w-[46ch] text-text-2">
              Spot something wrong, want it to do more, or working on robotics in maritime production? I read every message.
            </p>
          </div>
          <ul className="grid gap-px border border-border bg-border sm:grid-cols-3">
            {[
              { label: "Send feedback", d: "What works, what doesn't", href: CONTACT.feedback },
              { label: "Request a feature", d: "What it should do next", href: CONTACT.feature },
              { label: "Contact Matt", d: CONTACT.email, href: CONTACT.hello },
            ].map((a) => (
              <li key={a.label} className="bg-background">
                <a href={a.href} className="press group flex h-full flex-col gap-1 p-4 hover:bg-clay-bg">
                  <span className="flex items-center gap-2 whitespace-nowrap font-medium group-hover:text-clay"><Mail className="size-4 text-clay" aria-hidden />{a.label}</span>
                  <span className="text-[13px] text-text-3 break-words">{a.d}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-5 gap-y-2 border-t border-border px-4 py-5 text-[13px] text-text-3 md:px-8">
          <span>Built by <a href={CONTACT.greendeck} className="underline underline-offset-4 hover:text-foreground">GreenDeck</a></span>
          <a href={CONTACT.issues} target="_blank" rel="noreferrer noopener" className="underline underline-offset-4 hover:text-foreground">Prefer GitHub? Open an issue</a>
          <a href={CONTACT.linkedin} target="_blank" rel="noreferrer noopener" className="underline underline-offset-4 hover:text-foreground">LinkedIn</a>
          <span className="sm:ml-auto">Code and data under the MIT license</span>
        </div>
      </footer>
    </div>
    </MotionConfig>
  )
}
