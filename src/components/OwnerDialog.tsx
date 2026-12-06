import { useEffect, useState } from "react"
import { X } from "lucide-react"
import { OWNER_KEY, checkOwner } from "@/lib/atlas"

/** Owner sign-in: the key is checked by the server and kept only in this browser. */
export function OwnerDialog({ onClose, onOk }: { onClose: () => void; onOk: () => void }) {
  const [key, setKey] = useState("")
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", k)
    return () => window.removeEventListener("keydown", k)
  }, [onClose])
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setErr(null)
    try {
      if (await checkOwner(key.trim())) { localStorage.setItem(OWNER_KEY, key.trim()); onOk() }
      else setErr("That owner key is not right.")
    } catch { setErr("Could not reach the server.") } finally { setBusy(false) }
  }
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={onClose}>
      <form role="dialog" aria-label="Owner sign-in" onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full max-w-[400px] bg-background border border-border p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="mono-xs text-clay">Owner</div>
            <h2 className="mt-1 text-[22px] font-semibold">Owner sign-in</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="press grid place-items-center size-9 -mr-2 text-text-3 hover:text-foreground"><X className="size-5" /></button>
        </div>
        <p className="mt-2 text-[13px] text-text-2">Visitors can add entries. Only the owner can delete anything. Enter the owner key to show delete controls in this browser.</p>
        <label className="block mt-4 text-[13px]">Owner key
          <input type="password" autoComplete="current-password" autoFocus required value={key} onChange={(e) => setKey(e.target.value)}
            className="mt-1 w-full h-11 px-3 bg-background border border-border text-[16px] focus:outline-none focus:border-clay" />
        </label>
        {err && <p role="alert" className="mt-3 text-[13px] text-bad bg-bad-bg px-3 py-2">{err}</p>}
        <button disabled={busy || !key} className="press mt-4 w-full h-11 bg-clay text-on-clay hover:bg-clay-strong text-[13px] font-medium disabled:opacity-50">{busy ? "Checking…" : "Unlock owner mode"}</button>
      </form>
    </div>
  )
}
