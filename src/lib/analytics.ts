// Visit counts through Vercel Web Analytics, shared with the greendeck.io project that serves the atlas.
// The atlas moves between sections with #links, which the script does not count on its own,
// so each section is reported as its own page: /maritime-robotics-atlas/directory and so on.

type Va = (event: string, data?: Record<string, unknown>) => void
declare global {
  interface Window { va?: Va; vaq?: unknown[][] }
}

let started = false
function start() {
  if (started) return
  started = true
  // calls made before the script arrives wait in the queue it reads on load
  window.va ??= (...args) => void (window.vaq ??= []).push(args)
  const s = document.createElement("script")
  s.defer = true
  s.src = "/_vercel/insights/script.js"
  s.dataset.disableAutoTrack = "1"
  document.head.appendChild(s)
}

let last = ""
export function trackSection(section: string) {
  // only the public address is counted, so local and preview copies stay out of the numbers
  if (!/(^|\.)greendeck\.io$/.test(window.location.hostname)) return
  const base = window.location.pathname.replace(/\/+$/, "")
  const path = section === "home" ? `${base}/` : `${base}/${section}`
  if (path === last) return
  last = path
  start()
  window.va?.("pageview", { path })
}
