import { useEffect, useRef } from "react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"

interface Props<T extends string> {
  id: string
  value: T
  options: { v: T; label: string }[]
  onChange: (v: T) => void
  className?: string
  itemClassName?: string
  label: string
}

/** Gecko tabs: mono uppercase labels on a hairline, with a sliding green bar under the active option. */
export function Segmented<T extends string>({ id, value, options, onChange, className, itemClassName, label }: Props<T>) {
  const box = useRef<HTMLDivElement>(null)
  // keep the active tab visible when the row scrolls sideways on small screens
  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>('[aria-selected="true"]')
    const row = el?.closest("nav")
    if (!el || !row || row.scrollWidth <= row.clientWidth) return
    // center the active tab so its neighbors on both sides stay readable
    row.scrollTo({ left: Math.max(0, el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2), behavior: "smooth" })
  }, [value])
  return (
    <div ref={box} role="tablist" aria-label={label} className={cn("inline-flex gap-1 border-b border-border", className)}>
      {options.map((o) => {
        const on = o.v === value
        return (
          <button
            key={o.v}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(o.v)}
            className={cn(
              "press mono relative px-3 py-2.5 whitespace-nowrap text-text-3 select-none",
              "hover:text-foreground aria-selected:text-foreground",
              itemClassName,
            )}
          >
            {on && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-x-0 -bottom-px h-[2px] bg-clay"
                transition={{ type: "spring", duration: 0.28, bounce: 0 }}
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        )
      })}
    </div>
  )
}
