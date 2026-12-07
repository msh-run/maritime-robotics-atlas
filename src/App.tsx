import { MotionConfig } from "motion/react"
import { BlurFade } from "@/components/ui/blur-fade"
import { useCallback, useEffect, useMemo, useState } from "react"
import { OwnerDialog } from "@/components/OwnerDialog"
import { Bot, Lock, LockOpen, Moon, Search, Sun } from "lucide-react"
import { AiDialog } from "@/components/AiDialog"
import { ContributeMenu, FindDialog } from "@/components/Find"
import { Segmented } from "@/components/Segmented"
import { PerspectiveBar } from "@/components/Shared"
import { MapPage } from "@/components/MapPage"
import { Network } from "@/components/Network"
import { Problems } from "@/components/Problems"
import { Directory } from "@/components/Directory"
import { Marketplace } from "@/components/Marketplace"
import { Library } from "@/components/Library"
import { Thesis } from "@/components/Thesis"
import { Analytics } from "@/components/Analytics"
import { Landing } from "@/components/Landing"
import { WeeklyCard } from "@/components/WeeklyCard"
import { trackSection } from "@/lib/analytics"
import { OWNER_KEY, SEED, checkOwner, index, lens, loadAtlas, ownerKey, type Atlas } from "@/lib/atlas"

type Tab = "home" | "thesis" | "map" | "network" | "problems" | "analytics" | "directory" | "marketplace" | "library"
// the thesis is a page without a nav entry: it is reached from the home page
const TABS: { v: Tab; label: string }[] = [
  { v: "map", label: "System map" },
  { v: "network", label: "Network" },
  { v: "problems", label: "Problems" },
  { v: "directory", label: "Directory" },
  { v: "marketplace", label: "Marketplace" },
  { v: "library", label: "Library" },
  { v: "analytics", label: "Visual Analytics" },
]

let navSeq = 0
function readHash(): { tab: Tab; sub: string | null; n: number } {
  const [t, sub] = window.location.hash.replace(/^#\/?/, "").split("/")
  // the bare address (or #home) is the landing page; any named section opens straight into the atlas
  const tab = t === "thesis" || TABS.some((x) => x.v === t) ? (t as Tab) : t && t !== "home" ? "map" : "home"
  // n changes on every visit, so following the same link again still opens its target
  return { tab, sub: sub ? decodeURIComponent(sub) : null, n: ++navSeq }
}

export default function App() {
  const [route, setRoute] = useState(readHash)
  const [atlas, setAtlas] = useState<Atlas>(SEED)
  const [live, setLive] = useState(false)
  const [dark, setDark] = useState(() => sessionStorage.getItem("atlas-theme") !== "light")
  const [persp, setPersp] = useState(() => sessionStorage.getItem("atlas-persp") || "all")
  const [sel, setSel] = useState<string | null>(null)
  const [mapKey, setMapKey] = useState(0)
  const [owner, setOwner] = useState(false)
  const [ownerOpen, setOwnerOpen] = useState(false)
  useEffect(() => {
    if (ownerKey()) checkOwner(ownerKey()).then((ok) => (ok ? setOwner(true) : localStorage.removeItem(OWNER_KEY))).catch(() => {})
  }, [])

  useEffect(() => {
    loadAtlas().then(({ data, live }) => {
      setAtlas(data)
      setLive(live)
      setMapKey((k) => k + 1)
    })
  }, [])
  useEffect(() => {
    const on = () => {
      setRoute((prev) => {
        const next = readHash()
        if (next.tab !== prev.tab) setSel(null)
        return next
      })
    }
    window.addEventListener("hashchange", on)
    return () => window.removeEventListener("hashchange", on)
  }, [])
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark)
    sessionStorage.setItem("atlas-theme", dark ? "dark" : "light")
  }, [dark])
  useEffect(() => void sessionStorage.setItem("atlas-persp", persp), [persp])

  // the same link twice still opens its target (e.g. "Add a listing" after closing that form)
  const go = useCallback((h: string) => {
    if (window.location.hash === `#${h}`) history.replaceState(null, "", `#${h.split("/")[0]}`)
    window.location.hash = h
  }, [])
  const [find, setFind] = useState(false)
  const [ai, setAi] = useState(false)
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      const typing = t.closest("input, textarea, select, [contenteditable]")
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) { e.preventDefault(); setFind(true) }
    }
    window.addEventListener("keydown", on)
    return () => window.removeEventListener("keydown", on)
  }, [])
  const ix = useMemo(() => index(atlas), [atlas])
  const p = atlas.perspectives.find((x) => x.id === persp) ?? null
  const focus = useMemo(() => lens(ix, p), [ix, p])
  const change = useCallback((fn: (a: Atlas) => Atlas) => {
    setAtlas(fn)
    setMapKey((k) => k + 1)
  }, [])

  const { tab, sub, n: nav } = route
  // #map/persp=buyer opens a lens directly, so a perspective can be shared as a link
  useEffect(() => {
    const id = sub?.startsWith("persp=") ? sub.slice(6) : null
    if (id && atlas.perspectives.some((x) => x.id === id)) setPersp(id)
  }, [sub, nav, atlas])
  useEffect(() => trackSection(tab), [tab])
  const withLens = tab === "map" || tab === "network" || tab === "problems"

  return (
    <MotionConfig reducedMotion="user">
    {tab === "home" ? (
      <Landing atlas={atlas} go={go} live={live} dark={dark} setDark={setDark} onAi={() => setAi(true)} onPersp={(id) => go(`map/persp=${id}`)} />
    ) : (
    <div className="h-dvh flex flex-col bg-background text-foreground">
      <header className="flex-none border-b border-border bg-background">
        <div className="flex items-center gap-2 sm:gap-4 md:gap-8 xl:gap-5 2xl:gap-8 px-3 sm:px-4 md:px-6 h-14">
          <a href="#home" className="flex items-center gap-2.5 flex-none" aria-label="Maritime Robotics Atlas, home">
            <svg viewBox="0 0 64 64" className="size-6" aria-hidden>
              <circle cx="20" cy="22" r="6" fill="currentColor" />
              <circle cx="44" cy="20" r="6" fill="var(--clay)" />
              <circle cx="32" cy="44" r="6" fill="currentColor" />
              <path d="M20 22L44 20L32 44Z" fill="none" stroke="var(--clay)" strokeWidth="3" />
            </svg>
            <span className="font-semibold tracking-[-0.02em] text-[16px] leading-none whitespace-nowrap">
              {/* the narrowest phones drop the middle word so every header control stays on screen */}
              Maritime <span className="max-[400px]:hidden">Robotics </span><span className="text-clay">Atlas</span>
            </span>
          </a>
          <nav aria-label="Sections" className="hidden min-[1280px]:block flex-1 min-w-0 overflow-x-auto self-end">
            <Segmented id="nav" label="Sections" value={tab} onChange={(v) => go(v)} options={TABS} className="border-b-0" />
          </nav>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <button type="button" onClick={() => setFind(true)} aria-label="Search the atlas" aria-keyshortcuts="/ Control+K Meta+K"
              className="press inline-flex items-center gap-2 h-9 px-2.5 min-[1440px]:pr-2 border border-border text-text-3 hover:text-foreground hover:border-text-3 text-[13px]">
              <Search className="size-4" aria-hidden />
              <span className="hidden min-[1440px]:inline">Search</span>
              <kbd className="hidden min-[1440px]:grid place-items-center mono-xs h-5 min-w-5 px-1 border border-border text-text-3">/</kbd>
            </button>
            <button type="button" onClick={() => setAi(true)} aria-label="Use the atlas with Claude, ChatGPT or Perplexity" title="Use with AI"
              className="press inline-flex items-center gap-2 h-9 px-2.5 border border-border text-text-3 hover:text-foreground hover:border-text-3 text-[13px]">
              <Bot className="size-4" aria-hidden />
              <span className="hidden min-[1720px]:inline">Use with AI</span>
            </button>
            <ContributeMenu go={go} live={live} />
            <span className="hidden min-[1500px]:inline mono-xs text-text-3 ml-1" title={live ? "Reading the shared database" : "Showing the bundled copy"}>
              <span aria-hidden className={live ? "inline-block size-1.5 rounded-full bg-good align-middle mr-1" : "inline-block size-1.5 rounded-full bg-watch align-middle mr-1"} /> {live ? "Live data" : "Offline copy"}
            </span>
            <button type="button" onClick={() => (owner ? (localStorage.removeItem(OWNER_KEY), setOwner(false)) : setOwnerOpen(true))}
              aria-label={owner ? "Leave owner mode" : "Owner sign-in"} title={owner ? "Owner mode is on. Click to leave." : "Owner sign-in"}
              className={owner ? "press inline-flex items-center gap-1.5 h-10 px-2 text-clay" : "press grid place-items-center size-9 sm:size-10 text-text-3 hover:text-foreground"}>
              {owner ? <><LockOpen className="size-4" /><span className="mono-xs hidden sm:inline">Owner</span></> : <Lock className="size-4" />}
            </button>
            <button type="button" onClick={() => setDark(!dark)} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} className="press grid place-items-center size-9 sm:size-10 text-text-2 hover:text-foreground">
              {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
            </button>
          </div>
        </div>
        <nav aria-label="Sections" className="min-[1280px]:hidden overflow-x-auto px-2 md:px-4 [scrollbar-width:none] fade-x">
          <Segmented id="navm" label="Sections" value={tab} onChange={(v) => go(v)} options={TABS} className="border-b-0" />
        </nav>
      </header>
      {withLens && <PerspectiveBar atlas={atlas} value={persp} onChange={setPersp} />}
      <main className="flex-1 min-h-0 flex flex-col">
        <BlurFade key={tab} duration={0.24} offset={4} blur="4px" direction="up" className="flex-1 min-h-0 flex flex-col">
        {tab === "thesis" && <Thesis go={go} sub={sub} nav={nav} />}
        {tab === "map" && <MapPage key={mapKey} atlas={atlas} ix={ix} dark={dark} persp={p} focus={focus} sel={sel} setSel={setSel} />}
        {tab === "network" && <Network atlas={atlas} ix={ix} persp={p} focus={focus} sel={sel} setSel={setSel} sub={sub} nav={nav} />}
        {tab === "problems" && <Problems atlas={atlas} ix={ix} persp={p} focusId={sub} sel={sel} setSel={setSel} />}
        {tab === "analytics" && <Analytics atlas={atlas} ix={ix} go={go} sub={sub} sel={sel} setSel={setSel} />}
        {tab === "directory" && <Directory nav={nav} sub={sub} atlas={atlas} ix={ix} live={live} owner={owner} sel={sel} setSel={setSel} onChange={change} />}
        {tab === "marketplace" && <Marketplace nav={nav} sub={sub} atlas={atlas} ix={ix} live={live} owner={owner} sel={sel} setSel={setSel} onChange={change} />}
        {tab === "library" && <Library nav={nav} atlas={atlas} live={live} owner={owner} persp={persp} setPersp={setPersp} sub={sub} onChange={change} />}
        </BlurFade>
      </main>
      <FindDialog atlas={atlas} ix={ix} open={find} onClose={() => setFind(false)} go={go} onAi={() => (setFind(false), setAi(true))} />
      {ownerOpen && <OwnerDialog onClose={() => setOwnerOpen(false)} onOk={() => (setOwner(true), setOwnerOpen(false))} />}
    </div>
    )}
    <WeeklyCard go={go} />
    {ai && <AiDialog onClose={() => setAi(false)} />}
    </MotionConfig>
  )
}
