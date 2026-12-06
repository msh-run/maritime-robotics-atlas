import { useEffect, useRef, useState } from "react"
import { motion } from "motion/react"
import { ArrowRight, Check, Copy, X } from "lucide-react"

export const MCP_URL = "https://www.greendeck.io/maritime-robotics-atlas/mcp"

const TOOLS: { name: string; steps: string[]; note?: string; cli?: string }[] = [
  { name: "Claude", steps: ["Customize → Connectors → Add custom connector", "Name it Maritime Robotics Atlas and paste the address", "Leave authentication off and save"], cli: `claude mcp add --transport http maritime-atlas ${MCP_URL}` },
  { name: "ChatGPT", steps: ["Plugins → + → Add custom MCP server", "Paste the address, choose no authentication", "Turn it on in a chat or deep research"], note: "Business, Enterprise and Edu get full use; Pro gets search and fetch." },
  { name: "Perplexity", steps: ["Plugins → Add custom → Add MCP connector", "Paste the address", "Authentication None, transport Streamable HTTP"] },
]

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false)
  const t = useRef<number | undefined>(undefined)
  useEffect(() => () => clearTimeout(t.current), [])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const r = document.createRange()
      const el = document.getElementById("ai-url")
      if (el) (r.selectNodeContents(el), getSelection()?.removeAllRanges(), getSelection()?.addRange(r))
      return
    }
    setDone(true)
    clearTimeout(t.current)
    t.current = window.setTimeout(() => setDone(false), 1600)
  }
  return (
    <button type="button" onClick={copy} aria-label={label}
      className="press flex-none inline-flex items-center gap-1.5 h-10 px-3 bg-clay text-on-clay hover:bg-clay-strong text-[13px] font-medium">
      {done ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      <span aria-live="polite">{done ? "Copied" : "Copy"}</span>
    </button>
  )
}

/** How to query the atlas from Claude, ChatGPT or Perplexity: the connector address and three setup paths. */
export function AiDialog({ onClose }: { onClose: () => void }) {
  const [tool, setTool] = useState(0)
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", k)
    return () => window.removeEventListener("keydown", k)
  }, [onClose])
  const t = TOOLS[tool]
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-3 sm:p-4" onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" aria-labelledby="ai-title" onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.97, y: 6 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
        className="w-full max-w-[520px] max-h-[calc(100dvh-24px)] overflow-y-auto overscroll-contain bg-background border border-border p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id="ai-title" className="text-[22px] font-semibold leading-tight text-balance">Ask the atlas from your AI tool</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="press grid place-items-center size-9 -mr-2 -mt-1 text-text-3 hover:text-foreground"><X className="size-5" /></button>
        </div>
        <p className="mt-2 text-[14px] text-text-2 max-w-[60ch]">Add the atlas as a connector and your assistant can search it, trace how organizations connect, and cite the sources. Read-only, no sign-in.</p>

        <div className="mt-4 text-[13px] text-text-3">Connector address</div>
        <div className="mt-1 flex items-stretch gap-2">
          <code id="ai-url" className="min-w-0 flex-1 flex items-center px-3 py-2 min-h-10 border border-border bg-card font-mono text-[12.5px] break-all select-all">{MCP_URL}</code>
          <CopyButton text={MCP_URL} label="Copy the connector address" />
        </div>

        <div role="tablist" aria-label="AI tool" className="mt-5 grid grid-cols-3 border border-border">
          {TOOLS.map((x, i) => (
            <button key={x.name} type="button" role="tab" aria-selected={i === tool} aria-controls="ai-steps" onClick={() => setTool(i)}
              className={i === tool ? "h-10 text-[13px] font-medium bg-clay-bg text-foreground" : "h-10 text-[13px] text-text-3 hover:text-foreground"}>
              {x.name}
            </button>
          ))}
        </div>
        <div id="ai-steps" role="tabpanel" className="mt-3">
          <ol className="space-y-2">
            {t.steps.map((s, i) => (
              <li key={s} className="flex gap-3 text-[14px]">
                <span className="flex-none grid place-items-center size-6 border border-border font-mono text-[12px] text-text-3">{i + 1}</span>
                <span className="pt-0.5">{s}</span>
              </li>
            ))}
          </ol>
          {t.note && <p className="mt-3 text-[13px] text-text-3">{t.note}</p>}
          {t.cli && (
            <p className="mt-3 text-[13px] text-text-3">Claude Code: <code className="font-mono text-[12px] text-text-2 break-all">{t.cli}</code></p>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-border text-[13px] text-text-2">
          <p>No connector? Paste any page link into a chat instead. Every organization, problem and document has a plain page, like <a className="text-clay hover:underline" href="org/saronic">org/saronic</a>.</p>
          <a href="developers" className="mt-3 inline-flex items-center gap-1 text-clay hover:underline">Full guide, API and downloads <ArrowRight className="size-3.5" aria-hidden /></a>
        </div>
      </motion.div>
    </div>
  )
}
