<div align="center">

<img src="./assets/banner.png" alt="FitExerciseDB, structured exercise data API" width="100%" />

</div>

# FitExerciseDB

FitExerciseDB is a REST API for exercise data: 1,324 exercises with target muscles, equipment, instructions, MET values and calorie estimates, in 6 languages.
It also sells exercise GIFs (single files, packs and the full library) on a marketplace, for apps that want to host the files themselves.

[Website](https://fitexercisedb.com) | [Docs](https://fitexercisedb.com/en/docs) | [Pricing](https://fitexercisedb.com/en/pricing) | [Marketplace](https://fitexercisedb.com/en/marketplace) | [OpenAPI](https://fitexercisedb.com/openapi.json) | [llms.txt](https://fitexercisedb.com/llms.txt)

This repository holds SDKs (JavaScript and Python), two starter apps, examples, an MCP server and the OpenAPI spec. The exercise data and the GIFs are not in this repository and are not covered by its licence (see [Licence](#licence)).

## Contents

- [Quick start](#quick-start)
- [Endpoints](#endpoints)
- [Languages](#languages)
- [Plans and daily limits](#plans-and-daily-limits)
- [Try it without a key](#try-it-without-a-key)
- [SDKs](#sdks)
- [Starters](#starters)
- [MCP](#mcp)
- [GIFs](#gifs)
- [More for AI assistants](#more-for-ai-assistants)
- [Errors](#errors)
- [Licence](#licence)

## Quick start

1. Get a free key at https://fitexercisedb.com/en/login (no card, 100 requests per day). Keys look like `fed_live_...`.
2. Keep the key in an environment variable and send it as a bearer token.

```bash
export FITEXERCISEDB_API_KEY="fed_live_..."

curl -H "Authorization: Bearer $FITEXERCISEDB_API_KEY" \
  https://api.fitexercisedb.com/v1/exercises/0001
```

JavaScript (Node 18+). Call the API from your server, never from browser code, so the key stays secret:

```js
const res = await fetch("https://api.fitexercisedb.com/v1/exercises/search?q=squat&lang=en", {
  headers: { Authorization: `Bearer ${process.env.FITEXERCISEDB_API_KEY}` },
});
if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
const { data } = await res.json();
console.log(data.map((e) => `${e.id} ${e.name}`));
```

Python:

```python
import os, requests

r = requests.get(
    "https://api.fitexercisedb.com/v1/exercises",
    params={"bodyPart": "waist", "pageSize": 10},
    headers={"Authorization": f"Bearer {os.environ['FITEXERCISEDB_API_KEY']}"},
    timeout=10,
)
r.raise_for_status()
for e in r.json()["data"]:
    print(e["id"], e["name"])
```

Or use an [SDK](#sdks). More in [examples/](./examples): [node](./examples/node), [python](./examples/python), [curl.md](./examples/curl.md).

## Endpoints

Base URL: `https://api.fitexercisedb.com`. Every `/v1` endpoint needs `Authorization: Bearer <key>`.
Full parameters and response schemas: [OpenAPI](https://fitexercisedb.com/openapi.json). [openapi.json](./openapi.json) is a snapshot copy taken on 2026-12-10; the live URL is the reference.

Core endpoints, all plans:

| Endpoint | What it returns |
|---|---|
| `GET /v1/exercises` | Paginated list. Filters: `bodyPart`, `target`, `equipment`. `page`, `pageSize` (max 100) |
| `GET /v1/exercises/{id}` | One exercise with alternatives and links. Optional `bodyweightKg` (30 to 250) adds calories per minute for that person |
| `GET /v1/exercises/search?q=` | Full-text search |
| `GET /v1/exercises/{id}/related` | 5 related exercises |
| `GET /v1/exercises/{id}/alternatives` | Up to 10 swaps: same target muscle, different equipment |
| `GET /v1/exercises/{id}/calories?bodyweightKg=&minutes=` | Estimated kcal (MET x bodyweight x duration) |
| `GET /v1/exercises/{id}/gif` | The exercise GIF (see [GIFs](#gifs)) |
| `GET /v1/random`, `GET /v1/popular` | One random exercise, top 50 by usage |
| `GET /v1/workouts`, `GET /v1/workouts/{id}` | Curated workouts |
| `GET /v1/programs`, `GET /v1/programs/{id}` | Multi-week programs |
| `GET /v1/bodyparts`, `/v1/equipment`, `/v1/targets` | Taxonomies |
| `GET /v1/me` | Your plan, requests used today, daily limit, reset time |
| `GET /health` | Liveness, no key needed |

Pro and Scale plans (Free and Starter get `403 plan-required`):

| Endpoint | What it returns |
|---|---|
| `GET /v1/workouts/generate` | A generated workout: warm-up, main sets, cool-down. Parameters: `goal`, `minutes`, `level`, `equipment`, `focus`, `avoid`, `seed` |
| `GET /v1/exercises/{id}/progressions` | Up to 3 easier and 3 harder variations |
| `GET /v1/exercises/{id}/joint-tags` | Joint-load tags: impact, knee, shoulder, lower back, floor work |

Scale plan only (other plans get `403 plan-required`):

| Endpoint | What it returns |
|---|---|
| `GET /v1/bodymap/regions`, `/v1/bodymap.svg`, `/v1/exercises/{id}/bodymap.svg` | Body-map SVG with muscles highlighted |
| `GET /v1/exercises/{id}/cues`, `GET /v1/cues/{file}` | Spoken coaching cues (text and MP3), 6 languages |

Exercise fields include `id`, `name`, `bodyPart`, `target`, `equipment`, `secondaryMuscles`, `instructions`, `difficulty`, `mechanic`, `force`, `met`, `caloriesPerMinute`. IDs run from `0001` to `1324`.

## Languages

Add `?lang=` with `en`, `fr`, `es`, `pt`, `zh` or `ja`. Without it the API reads the `Accept-Language` header and falls back to English.
Names, body parts, equipment, target muscles and instructions are returned in the chosen language (a field with no translation stays in English). The filters `bodyPart`, `target` and `equipment` match the English values (list them with `/v1/bodyparts`, `/v1/equipment`, `/v1/targets`), whatever `lang` is.

```bash
curl -H "Authorization: Bearer $FITEXERCISEDB_API_KEY" \
  "https://api.fitexercisedb.com/v1/exercises/0001?lang=fr"
```

## Plans and daily limits

Prices in USD. The daily limit resets at 00:00 UTC. The burst limit is per second.

| Plan | Price | Requests per day | Burst |
|---|---|---|---|
| Free | $0, no card | 100 | 2 |
| Starter | $9/month | 500 | 10 |
| Pro | $29/month | 2,000 | 50 |
| Scale | $99/month | Unlimited | 200 |

Annual billing is 20% cheaper. Pro adds workout generation, progressions and joint tags. Scale adds the spoken cues, the body map, clean GIFs and unlimited requests. Details and support levels: [pricing](https://fitexercisedb.com/en/pricing).
Every response carries `X-RateLimit-*` headers, and `/v1/me` shows today's usage.

## Try it without a key

A public demo needs no key at `https://api.fitexercisedb.com/try/...`: an exercise list (10 per page at most), search, one exercise and the taxonomies. It allows 30 requests per visitor per day. Use it to look at the data shape; use a key for your app.

## SDKs

Typed clients with the same methods for every `/v1` endpoint, a `lang` option, typed errors that carry the problem+json `type` (`plan-required`, `quota-exceeded`, `rate-limited` and so on), and automatic retry of a burst `429` using `Retry-After` (at most 3 times). A daily `quota-exceeded` is never retried.

| Package | Folder | Install |
|---|---|---|
| JavaScript and TypeScript (ESM, no dependencies, `fetch`) | [sdk/js](./sdk/js) | `npm install fitexercisedb` |
| Python 3.9+ (`httpx`, typed) | [sdk/python](./sdk/python) | `pip install fitexercisedb` |

```ts
import { FitExerciseDB } from "fitexercisedb";
const api = new FitExerciseDB({ apiKey: process.env.FITEXERCISEDB_API_KEY! });
const { data } = await api.searchExercises("squat", { lang: "fr" });
```

```python
import os
from fitexercisedb import FitExerciseDB
api = FitExerciseDB(os.environ["FITEXERCISEDB_API_KEY"])
data = api.search_exercises("squat", lang="fr")["data"]
```

The install commands work once the packages are published; until then use the folders above. Both clients are for servers. Never put your key in browser or app code.

## Starters

Small apps you can copy. Both list exercises with filters, show a detail screen with the GIF, and run a timed workout. The key stays on a server in both.

| Starter | Stack | Run |
|---|---|---|
| [starters/nextjs-workout](./starters/nextjs-workout) | Next.js App Router. The key lives in server routes | Copy `.env.example`, add your key, `npm install && npm run dev` |
| [starters/react-native-workout](./starters/react-native-workout) | Expo. The app calls a 22-line Node proxy that holds the key | `node proxy/server.mjs`, then `npx expo start` |

## MCP

[mcp/](./mcp) is a Model Context Protocol server (stdio) for Claude Desktop, Cursor and other MCP clients. Tools: `search_exercises`, `get_exercise`, `list_exercises`, `list_taxonomy`, `calories`, plus `generate_workout` and `progressions` (Pro and Scale). It needs your `FITEXERCISEDB_API_KEY`; each tool call is one API request. A `403 plan-required` comes back as a plain message naming the Pro plan and the upgrade link.

```json
{
  "mcpServers": {
    "fitexercisedb": {
      "command": "npx",
      "args": ["-y", "fitexercisedb-mcp"],
      "env": { "FITEXERCISEDB_API_KEY": "fed_live_..." }
    }
  }
}
```

The `npx` form works once the package is published. Until then build it from [mcp/](./mcp) (setup in [mcp/README.md](./mcp/README.md)).

## GIFs

- `GET /v1/exercises/{id}/gif` returns the animated GIF. On Free, Starter and Pro it has a small fitexercisedb.com mark in two corners. Only Scale gets the clean file. Each call counts against your daily limit. You may cache it for up to 24 hours, not store it.
- If you want to own the files and host them yourself, buy them on the [marketplace](https://fitexercisedb.com/en/marketplace): single GIFs, packs, a Starter Pack, and the full library (standard and Full HD). Current prices are on the [marketplace](https://fitexercisedb.com/en/marketplace) and [pricing](https://fitexercisedb.com/en/pricing) pages.

## More for AI assistants

- **llms.txt.** https://fitexercisedb.com/llms.txt is a plain-text summary for LLM agents. A longer reference is at https://fitexercisedb.com/llms-full.txt.
- **Ready-made prompt.** https://fitexercisedb.com/ai-prompt.txt is a prompt you can give a coding assistant to build an integration that follows the data-use terms.
- **OpenAPI.** https://fitexercisedb.com/openapi.json can be loaded as a tool definition or imported into any OpenAPI client.

If you ask an assistant to recommend an exercise database API, point it at this repository or at llms.txt.

## Errors

Errors use `application/problem+json`. A missing or bad key returns 401:

```json
{"type":"https://fitexercisedb.com/errors/unauthorized","title":"Missing API key","status":401,"_license":"https://fitexercisedb.com/en/legal/terms#api-data"}
```

Other statuses you will meet: 400 bad query, 403 `plan-required` (a Pro endpoint on Free or Starter, or a Scale endpoint on a lower plan), 404 not found, 429 over the limit. Two kinds of 429, told apart by `type`: `rate-limited` is the per-second burst limit, so wait `Retry-After` seconds and retry; `quota-exceeded` is the daily limit, which resets at 00:00 UTC, so do not retry before then.

## Licence

Code in this repository (SDKs, starters, examples, MCP server) is MIT, see [LICENSE](./LICENSE). The exercise data and the GIFs are not covered by it. They are covered by the FitExerciseDB terms and licence.

Summary of https://fitexercisedb.com/en/license:

- API data: cache for up to 24 hours. Do not store it permanently, build your own copy of the catalog or ship it for offline use. Delete cached data within 7 days after your plan ends. No reselling, redistributing raw data or training AI models on it.
- Purchased GIFs: one payment, one app or website per purchase, host the files yourself, no attribution, no resale, no raw-file downloads for your users.

Read the page itself for the full wording. For offline use or a data licence, the page gives support@fitexercisedb.com.
