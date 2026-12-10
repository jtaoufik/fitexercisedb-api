// Tiny proxy: the app calls this, this adds the API key. Run: FITEXERCISEDB_API_KEY=... node proxy/server.mjs
import http from "node:http";
import { Readable } from "node:stream";

const KEY = process.env.FITEXERCISEDB_API_KEY;
const UPSTREAM = process.env.FITEXERCISEDB_API_URL ?? "https://api.fitexercisedb.com";
const PORT = Number(process.env.PORT ?? 8787);
if (!KEY) { console.error("Set FITEXERCISEDB_API_KEY"); process.exit(1); }

// Only what the app needs. /v1/me and anything else is not exposed.
const ALLOWED = [/^\/v1\/exercises$/, /^\/v1\/exercises\/search$/, /^\/v1\/exercises\/\d{4}$/, /^\/v1\/exercises\/\d{4}\/gif$/, /^\/v1\/(bodyparts|equipment|targets)$/];

http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  if (req.method !== "GET" || !ALLOWED.some((r) => r.test(url.pathname))) { res.writeHead(404).end("Not found"); return; }
  try {
    const up = await fetch(UPSTREAM + url.pathname + url.search, { headers: { Authorization: `Bearer ${KEY}` } });
    const headers = { "Content-Type": up.headers.get("content-type") ?? "application/json", "Cache-Control": "public, max-age=3600" };
    res.writeHead(up.status, headers);
    up.body ? Readable.fromWeb(up.body).pipe(res) : res.end();
  } catch { res.writeHead(502).end("Upstream unreachable"); }
}).listen(PORT, () => console.log(`Proxy on http://localhost:${PORT}`));
