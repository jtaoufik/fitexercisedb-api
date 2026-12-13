// Run with: FITEXERCISEDB_API_KEY=fed_live_... node index.mjs
// Keep this on a server. Never ship the key in browser or mobile code.
const BASE = "https://api.fitexercisedb.com";
const KEY = process.env.FITEXERCISEDB_API_KEY;
if (!KEY) {
  console.error("Set FITEXERCISEDB_API_KEY first (7-day trial: https://fitexercisedb.com/en/pricing).");
  process.exit(1);
}

async function api(path, params = {}) {
  const url = new URL(path, BASE);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` } });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const left = res.headers.get("retry-after");
    throw new Error(`${res.status} ${body?.title ?? ""} ${body?.detail ?? ""}${left ? ` (retry after ${left}s)` : ""}`.trim());
  }
  return body;
}

const found = await api("/v1/exercises/search", { q: "squat", pageSize: 3 });
console.log("search:", found.data.map((e) => `${e.id} ${e.name}`));

const one = await api("/v1/exercises/0001", { lang: "fr" });
console.log("exercise (fr):", one.name, "|", one.target, "|", one.equipment);

const kcal = await api("/v1/exercises/0001/calories", { bodyweightKg: 80, minutes: 30 });
console.log("calories:", kcal.kcal, "kcal");

console.log("me:", await api("/v1/me"));
