import { NumberTicker } from "@/components/ui/number-ticker"

/** Counts up the first number in a figure like "$648M" or "3+ yrs" once, keeping the rest of the text exactly. */
export function Count({ v, className }: { v: string | number; className?: string }) {
  const s = String(v)
  const m = s.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/)
  if (!m) return <span className={className}>{s}</span>
  const [, pre, num, post] = m
  const dp = num.includes(".") ? num.split(".")[1].length : 0
  return (
    <span className={className} aria-label={s}>
      <span aria-hidden>{pre}<NumberTicker value={Number(num.replace(/,/g, ""))} decimalPlaces={dp} />{post}</span>
    </span>
  )
}
