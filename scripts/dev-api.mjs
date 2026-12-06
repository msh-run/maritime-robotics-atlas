// Local stand-in for Vercel Functions: serves api/atlas.js on :3001 (Vite proxies /api here in dev).
// Needs DATABASE_URL in the environment (api/archify.js falls back to the bundled seed without it).
import http from "node:http"
import * as crm from "../api/atlas.js"
import * as archify from "../api/archify.js"

http
  .createServer(async (req, res) => {
    const chunks = []
    for await (const c of req) chunks.push(c)
    const body = chunks.length ? Buffer.concat(chunks) : undefined
    const request = new Request(`http://${req.headers.host}${req.url}`, {
      method: req.method,
      headers: req.headers,
      body: req.method === "GET" || req.method === "HEAD" ? undefined : body,
    })
    const fn = (req.url.startsWith("/api/archify") ? archify : crm)[req.method]
    const out = fn ? await fn(request) : new Response("Method not allowed", { status: 405 })
    res.writeHead(out.status, Object.fromEntries(out.headers))
    res.end(Buffer.from(await out.arrayBuffer()))
  })
  .listen(3001, "127.0.0.1", () => console.log("api on :3001"))
