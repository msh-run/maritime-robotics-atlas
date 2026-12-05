// Vercel Routing Middleware: a passcode screen in the atlas look.
// The passcode lives in the SITE_PASSCODE environment variable, never in code.
export const config = { matcher: "/((?!_vercel).*)" }

const COOKIE = "mra_gate"

async function token(pass) {
  const data = new TextEncoder().encode(`maritime-robotics-atlas:${pass}`)
  const hash = await crypto.subtle.digest("SHA-256", data)
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("")
}

function readCookie(req, name) {
  const raw = req.headers.get("cookie") || ""
  for (const part of raw.split(/;\s*/)) {
    const i = part.indexOf("=")
    if (i > 0 && part.slice(0, i) === name) return decodeURIComponent(part.slice(i + 1))
  }
  return null
}

const page = (wrong) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#0c0a08"><title>Maritime Robotics Atlas</title>
<link rel="icon" href="/icon.svg">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;600&family=Roboto+Mono&display=swap" rel="stylesheet">
<style>
:root{--bg:#0c0a08;--fg:#f2eee6;--muted:#968c7f;--lead:#c9c2b6;--line:#2a231a;--input:#3a3229;--blue:#4c9bff;--signal:#ff4000;color-scheme:dark}
*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;grid-template-rows:auto 1fr;background:var(--bg);color:var(--fg);font:16px/1.55 Airport,"Inter Tight","Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased}
.mono{font-family:"Roboto Mono",ui-monospace,monospace;font-size:12px;letter-spacing:.12em;text-transform:uppercase}
header{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px 22px;border-bottom:1px solid var(--line)}
.word{font-weight:600;letter-spacing:-.02em;font-size:18px}header .mono{color:var(--muted)}
main{display:grid;place-items:center;padding:24px}
form{width:min(440px,100%);border:1px solid var(--line);padding:32px}
.eyebrow{color:var(--muted);margin:0 0 18px}
h1{font-weight:600;font-size:40px;line-height:1.02;letter-spacing:-.03em;margin:0 0 12px;text-wrap:balance}
p{margin:0 0 26px;color:var(--lead)}
label{display:block;color:var(--muted);margin-bottom:8px}
input{width:100%;font:16px/1.4 inherit;font-family:inherit;color:var(--fg);background:transparent;border:1px solid var(--input);border-radius:0;padding:12px 14px;caret-color:var(--blue)}
input:focus-visible,button:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
button{margin-top:16px;width:100%;color:var(--bg);background:var(--fg);border:1px solid var(--fg);border-radius:0;padding:14px 16px;cursor:pointer;transition:background-color .16s,color .16s}
@media (hover:hover){button:hover{background:transparent;color:var(--fg)}}
.err{color:var(--signal);font-size:13px;margin:12px 0 0}
</style></head><body>
<header><span class="word">Maritime Robotics Atlas</span><span class="mono">Private</span></header>
<main><form method="post">
<div class="mono eyebrow">Defense Industrial Base · Maritime</div>
<h1>Maritime Robotics Atlas</h1>
<p>A systems view of robotics in North American naval shipbuilding. Enter the passcode to open it.</p>
<label class="mono" for="p">Passcode</label>
<input id="p" name="passcode" type="password" autocomplete="current-password" autofocus required>
${wrong ? '<div class="err" role="alert">That passcode is not right. Try again.</div>' : ""}
<button class="mono" type="submit">Open the atlas</button>
</form></main></body></html>`

const html = (body, status) =>
  new Response(body, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex, nofollow", "cache-control": "no-store" },
  })

export default async function middleware(req) {
  const pass = process.env.SITE_PASSCODE
  if (!pass) return html(page(false).replace("Enter the passcode to open it.", "The passcode is not configured yet."), 503)
  const good = await token(pass)
  if (readCookie(req, COOKIE) === good) return // continue to the site

  if (req.method === "POST") {
    let given = ""
    try {
      const form = await req.formData()
      given = String(form.get("passcode") || "")
    } catch {
      /* empty or malformed body */
    }
    if (given && (await token(given)) === good) {
      const url = new URL(req.url)
      return new Response(null, {
        status: 303,
        headers: {
          location: url.pathname + url.search,
          "set-cookie": `${COOKIE}=${good}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`,
          "x-robots-tag": "noindex, nofollow",
        },
      })
    }
    return html(page(true), 401)
  }
  return html(page(false), 401)
}
