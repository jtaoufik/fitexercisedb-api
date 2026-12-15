<div align="center">

<img src="./assets/banner.png" alt="FitExerciseDB, exercise database API" width="100%" />

# <img src="./assets/logo.svg" alt="" width="40" height="40" align="center" /> FitExerciseDB: exercise API for fitness and workout apps

**An exercise database API with 1,324 exercises in 12 languages, calorie estimates, workouts, programs and exercise GIFs. Clients for JavaScript and Python, an MCP server for Claude and Cursor, and two starter apps.**

[![Start the 7-day trial](https://img.shields.io/badge/Start%207--day%20trial-b8f01c?style=for-the-badge&labelColor=0d0d0d&color=b8f01c)](https://fitexercisedb.com/en/pricing)
[![Docs](https://img.shields.io/badge/Docs-0d0d0d?style=for-the-badge)](https://fitexercisedb.com/en/docs)
[![Try without a key](https://img.shields.io/badge/Try%20without%20a%20key-0d0d0d?style=for-the-badge)](https://fitexercisedb.com/en/docs#try-it)

[![OpenAPI 3.0](https://img.shields.io/badge/OpenAPI-3.0-6ba539)](https://fitexercisedb.com/openapi.json)
[![Languages: 12](https://img.shields.io/badge/languages-12-b8f01c?labelColor=0d0d0d)](#languages)
[![License: MIT (code)](https://img.shields.io/github/license/jtaoufik/fitexercisedb-api?label=code%20license)](./LICENSE)
[![Data: FitExerciseDB Terms](https://img.shields.io/badge/API%20data-FitExerciseDB%20Terms-0d0d0d)](https://fitexercisedb.com/en/license)
[![CI](https://github.com/jtaoufik/fitexercisedb-api/actions/workflows/ci.yml/badge.svg)](https://github.com/jtaoufik/fitexercisedb-api/actions/workflows/ci.yml)

[Website](https://fitexercisedb.com) | [Docs](https://fitexercisedb.com/en/docs) | [Pricing](https://fitexercisedb.com/en/pricing) | [GIF marketplace](https://fitexercisedb.com/en/marketplace) | [OpenAPI](https://fitexercisedb.com/openapi.json) | [llms.txt](https://fitexercisedb.com/llms.txt)

<img src="./assets/demo.gif" alt="curl against the keyless demo: one exercise in French, then in Japanese" width="720" />

</div>

FitExerciseDB is a REST exercise API (an exercise database API) for apps that need clean workout and fitness data: target muscles, equipment, step-by-step instructions, MET values and calorie estimates, curated workouts and multi-week programs, plus exercise GIFs. Use it as a workout API, as a fitness API for a tracker or coaching app, or as an exercise GIF API through the [marketplace](https://fitexercisedb.com/en/marketplace). The FitExerciseDB API has stable IDs, typed errors and the same JSON in 12 languages.

This repository holds the SDKs, the MCP server, starters, examples and the OpenAPI snapshot. The exercise data and the GIFs are not in it (see [License](#license)). Plans start at $9/month with a 7-day trial: [pricing](https://fitexercisedb.com/en/pricing).

## Contents

[Quick start](#quick-start) | [What you get](#what-you-get) | [Example response](#example-response) | [Endpoints](#endpoints) | [Languages](#languages) | [Plans](#plans-and-daily-limits) | [Try it without a key](#try-it-without-a-key) | [SDKs](#sdks) | [Starters](#starters) | [MCP](#mcp) | [GIFs](#gifs) | [Migrating](#migrating-from-another-exercise-api) | [Errors](#errors) | [FAQ](#faq) | [Contributing](#contributing) | [License](#license)

## Quick start

Look at the data now, no account and no key ([30 requests per visitor per day](#try-it-without-a-key)):

```bash
curl "https://api.fitexercisedb.com/try/exercises/0001"
```

For your app, [start the 7-day Starter trial](https://fitexercisedb.com/en/pricing) (card required, cancel any time), keep the key in an environment variable and send it as a bearer token. Keys look like `fed_live_...`.

```bash
export FITEXERCISEDB_API_KEY="fed_live_..."

curl -H "Authorization: Bearer $FITEXERCISEDB_API_KEY" \
  "https://api.fitexercisedb.com/v1/exercises/search?q=squat&lang=en"
```

JavaScript (Node 18+), from your server, never from browser code:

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

For Claude Desktop and Cursor, [build the MCP server](#mcp) first. Use the absolute path to the built file in your private client config.

```json
{ "mcpServers": { "fitexercisedb": {
  "command": "node", "args": ["/absolute/path/to/fitexercisedb-api/mcp/dist/index.js"],
  "env": { "FITEXERCISEDB_API_KEY": "fed_live_..." } } } }
```

Prefer typed clients? See the [SDKs](#sdks). More runnable code: [examples/](./examples).

## What you get

| | |
|---|---|
| Catalog | 1,324 exercises, stable 4-digit string IDs (`0001`), never reused or renumbered |
| Exercise fields | name, body part, target muscle, secondary muscles, equipment, difficulty, category, mechanic, force, step-by-step instructions, MET, calories per minute |
| Insights | movement pattern, laterality, home or gym, sets, reps and rest for strength, hypertrophy and endurance |
| Languages | 12, with `?lang=` or `Accept-Language`: en fr es pt zh ja de it tr ru ar ko |
| Calories | MET-based, server side: `GET /v1/exercises/{id}/calories?bodyweightKg=80&minutes=30` |
| Related and swaps | related exercises, and alternatives with the same target muscle and different equipment |
| Workouts and programs | curated workouts and multi-week programs; a workout generator on Pro and Scale |
| Variations | up to 3 easier and 3 harder progressions per exercise (Pro, Scale) |
| Joint-load tags | impact, knee, shoulder, lower back, floor work (Pro, Scale) |
| Body map | SVG with the worked muscles highlighted (Scale) |
| Coaching cues | spoken cues as text and MP3, in 6 languages (Scale) |
| GIFs | one animation per exercise from the API (small corner mark on Starter and Pro, clean on Scale), or buy the files on the marketplace |
| Developer experience | bearer-token auth, `application/problem+json` errors, `X-RateLimit-*` headers, `_links` on every detail response, OpenAPI 3.0, `llms.txt` |

## Example response

`GET /v1/exercises/0001?bodyweightKg=70`, shortened. The full shape is in the [OpenAPI spec](https://fitexercisedb.com/openapi.json).

```json
{
  "id": "0001",
  "name": "3/4 Sit-up",
  "bodyPart": "Waist",
  "target": "Abs",
  "equipment": "Body Weight",
  "category": "strength",
  "difficulty": "beginner",
  "mechanic": "isolation",
  "force": "push",
  "met": 3.5,
  "caloriesPerMinute": 4.3,
  "secondaryMuscles": ["Hip Flexors", "Lower Back"],
  "instructions": [
    "Recline on a mat with knees bent and heels planted, then cross your arms over your chest or rest your fingertips by your temples.",
    "Tuck your chin slightly and curl your head, then shoulders, off the floor as you exhale."
  ],
  "insights": {
    "equipmentList": ["body weight"],
    "location": "both",
    "laterality": "bilateral",
    "movementPattern": "core",
    "programming": { "kind": "reps", "strength": { "sets": "3-4", "reps": "6-8", "restSeconds": "90-120" } }
  },
  "language": "en",
  "alternatives": [{ "id": "0407", "name": "Dumbbell Side Bend", "equipment": "Dumbbell", "difficulty": "beginner", "location": "both" }],
  "caloriesForBodyweight": { "bodyweightKg": 70, "perMinute": 4.08, "perHour": 245 },
  "_links": { "self": { "href": "/v1/exercises/0001" }, "gif": { "href": "/v1/exercises/0001/gif" } }
}
```

## Endpoints

Base URL: `https://api.fitexercisedb.com`. Every `/v1` endpoint needs `Authorization: Bearer <key>`. [openapi.json](./openapi.json) is a snapshot copy; the [live spec](https://fitexercisedb.com/openapi.json) is the reference.

All plans:

| Endpoint | What it returns |
|---|---|
| `GET /v1/exercises` | Paginated list. Filters: `bodyPart`, `target`, `equipment`, `page`, `pageSize` (max 100). See the spec for the other filters |
| `GET /v1/exercises/{id}` | One exercise with alternatives and links. Optional `bodyweightKg` (30 to 250) adds calories per minute for that person |
| `GET /v1/exercises/search?q=` | Full-text search |
| `GET /v1/suggest?q=` | Autocomplete, up to 10 names |
| `GET /v1/exercises/{id}/related`, `/alternatives` | 5 related exercises; up to 10 swaps with other equipment |
| `GET /v1/exercises/{id}/calories?bodyweightKg=&minutes=` | Estimated kcal (MET x bodyweight x duration) |
| `GET /v1/exercises/{id}/gif` | The exercise GIF (see [GIFs](#gifs)) |
| `GET /v1/random`, `GET /v1/popular` | One random exercise; top 50 by usage |
| `GET /v1/workouts`, `/v1/workouts/{id}` | Curated workouts |
| `GET /v1/programs`, `/v1/programs/{id}` | Multi-week programs |
| `GET /v1/bodyparts`, `/v1/equipment`, `/v1/targets`, `/v1/muscles`, `/v1/exercisetypes` | Taxonomies |
| `GET /v1/me` | Your plan, requests used today, daily limit, reset time |
| `GET /health` | Liveness, no key needed |

Pro and Scale (other plans get `403 plan-required`): `GET /v1/workouts/generate` (warm-up, main sets, cool-down from `goal`, `minutes`, `level`, `equipment`, `focus`, `avoid`, `seed`), `GET /v1/exercises/{id}/progressions`, `GET /v1/exercises/{id}/joint-tags`.

Scale only: `GET /v1/bodymap/regions`, `/v1/bodymap.svg`, `/v1/exercises/{id}/bodymap.svg`, and `GET /v1/exercises/{id}/cues` with `GET /v1/cues/{file}`.

## Languages

`?lang=` takes `en`, `fr`, `es`, `pt`, `zh`, `ja`, `de`, `it`, `tr`, `ru`, `ar` or `ko`. Without it the API reads `Accept-Language` and falls back to English. Names, body parts, equipment, target muscles and instructions come back in the chosen language. Spoken cues (Scale) exist in en, fr, es, pt, zh and ja and fall back to English. The filters `bodyPart`, `target` and `equipment` match the English values, whatever `lang` is.

```bash
curl -H "Authorization: Bearer $FITEXERCISEDB_API_KEY" \
  "https://api.fitexercisedb.com/v1/exercises/0001?lang=ja"
```

## Plans and daily limits

USD. There is no free plan: every new account starts with a 7-day Starter trial (card required, cancel any time). The daily limit resets at 00:00 UTC; the burst limit is per second.

The trial allows 100 results a day, 20 per page and 50 media downloads a day at 360 px. A list of 20 consumes 20 results. Minute limits are 30 in trial, 60 on Starter, 300 on Pro and 1,200 on Scale. See the [API overview](https://fitexercisedb.com/en/exercise-api).

All 1,324 exercises have names, step-by-step instructions and overviews in all 12 languages. Workout and program titles, descriptions and schedules use the same language preference.

| Plan | Price | Results per day | Burst | Adds |
|---|---|---|---|---|
| Starter | $9/month | 500 | 10 | All core endpoints, 12 languages |
| Pro | $29/month | 2,000 | 50 | Workout generator, progressions, joint tags |
| Scale | $99/month | Unlimited | 200 | Body map, spoken cues, clean GIFs |

Annual billing is 20% cheaper. Every response carries `X-RateLimit-*` headers and `/v1/me` shows today's usage. Details: [pricing](https://fitexercisedb.com/en/pricing).

## Try it without a key

`https://api.fitexercisedb.com/try/...` needs no key and no account: an exercise list (10 per page at most), search, one exercise and the taxonomies, with the same JSON as `/v1`. It allows 30 requests per visitor per day. There is also a live panel on the [docs page](https://fitexercisedb.com/en/docs#try-it). Use it to look at the data shape; use a key for your app.

## SDKs

Typed clients with the same methods for every `/v1` endpoint, a `lang` option, typed errors that carry the problem+json `type` (`plan-required`, `quota-exceeded`, `rate-limited` and so on), and automatic retry of a burst `429` using `Retry-After` (at most 3 times). A daily `quota-exceeded` is never retried.

| Package | Folder | Install |
|---|---|---|
| JavaScript and TypeScript (ESM, no dependencies, `fetch`) | [sdk/js](./sdk/js) | [build and install locally](./sdk/js/README.md) |
| Python 3.9+ (`httpx`, typed) | [sdk/python](./sdk/python) | `pip install ./sdk/python` |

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

Both clients are for servers. Never put your key in browser or app code.

## Starters

Small apps you can copy. Both list exercises with filters, show a detail screen with the GIF, and run a timed workout. The key stays on a server in both.

| Starter | Stack | Run |
|---|---|---|
| [starters/nextjs-workout](./starters/nextjs-workout) | Next.js App Router, key in server routes | Copy `.env.example`, add your key, `npm install && npm run dev` |
| [starters/react-native-workout](./starters/react-native-workout) | Expo, with a 22-line Node proxy that holds the key | `node proxy/server.mjs`, then `npx expo start` |

## MCP

[mcp/](./mcp) is a Model Context Protocol server (stdio) for Claude Desktop, Cursor and other MCP clients. Tools: `search_exercises`, `get_exercise`, `list_exercises`, `list_taxonomy`, `calories`, plus `generate_workout` and `progressions` (Pro and Scale). It needs your `FITEXERCISEDB_API_KEY`; list and search tools consume one result per item returned. A `403 plan-required` comes back as a plain message naming the Pro plan and the upgrade link.

Build from source with `cd mcp && npm ci && npm run build` in the cloned repository. See [local MCP setup](./mcp/README.md) for the stdio configuration.

## GIFs

- `GET /v1/exercises/{id}/image?size=360` returns a WebP still. Use `api.image("0549", 360)` in JS or `api.image("0549", size=360)` in Python. Paid plans can request 720 and 1080 where available.
- `GET /v1/exercises/{id}/gif` returns the animated GIF. On Starter and Pro it has a small fitexercisedb.com mark in the corners; Scale gets the clean file. Each call counts against your daily limit. You may cache it for up to 24 hours, not store it.
- To own the files and host them yourself, buy them on the [marketplace](https://fitexercisedb.com/en/marketplace): single GIFs ($0.99 each), packs, a 500-GIF Starter Pack, and the full library in 360 px or Full HD. It is a one-time purchase per app or website. Current prices are on the [marketplace](https://fitexercisedb.com/en/marketplace) page.

## Migrating from another exercise API

Most exercise APIs return the same core facts, so a move is mostly a field rename and an ID lookup. Rough map:

| You probably have | FitExerciseDB |
|---|---|
| exercise id | `id`, a 4-digit string such as `"0001"`. IDs differ between providers: match by name with `/v1/exercises/search?q=` and store the new ID |
| name | `name` (translated when you pass `lang`) |
| body part | `bodyPart`, filter with `?bodyPart=` (English values, list them at `/v1/bodyparts`) |
| target muscle | `target` |
| secondary muscles | `secondaryMuscles`, an array |
| equipment | `equipment` (list at `/v1/equipment`) |
| instructions | `instructions`, an array of steps |
| GIF URL | `gifUrls` and `GET /v1/exercises/{id}/gif`, which needs your key, so serve it from your server or buy the files |
| calories | `met`, `caloriesPerMinute`, and `/calories?bodyweightKg=&minutes=` |

Steps: (1) call the keyless `/try/` endpoints to compare names and coverage, (2) write a small mapper from the table, (3) cache responses for up to 24 hours as the [terms](https://fitexercisedb.com/en/license) allow, (4) switch your base URL and key. The catalog has 1,324 exercises, so check that the movements you need are there before you commit.

## Errors

Errors use `application/problem+json`. A missing or bad key returns 401:

```json
{"type":"https://fitexercisedb.com/errors/unauthorized","title":"Missing API key","status":401,"_license":"https://fitexercisedb.com/en/legal/terms#api-data"}
```

Other statuses: 400 bad query, 403 `plan-required`, 404 not found, 429 over the limit. Two kinds of 429, told apart by `type`: `rate-limited` is the per-second burst limit, so wait `Retry-After` seconds and retry; `quota-exceeded` is the daily limit, which resets at 00:00 UTC, so do not retry before then.

## FAQ

**Is there a free plan?** No. Every new account gets a 7-day Starter trial (card required, cancel any time). To look at the data first, use the [keyless demo](#try-it-without-a-key).

**How many exercises are there, and in which languages?** 1,324, in 12 languages: en, fr, es, pt, zh, ja, de, it, tr, ru, ar, ko. If you need a much larger catalog, compare coverage with the `/try/` endpoints first.

**Can I store the data in my own database?** No. API responses may be cached for up to 24 hours. Permanent storage, offline bundles, resale and AI training are not allowed. Offline use is available on request under a separate licence: support@fitexercisedb.com.

**Can I call the API from a mobile app or a browser?** Not with your key in the app: it would leak. Call it from a server, as both [starters](#starters) do.

**Where do I get the GIF files?** From the [marketplace](https://fitexercisedb.com/en/marketplace), one time per app or website. The API also serves a GIF per exercise, marked on Starter and Pro.

**Can an AI assistant use it?** Yes, through the [MCP server](#mcp), the [OpenAPI spec](https://fitexercisedb.com/openapi.json), [llms.txt](https://fitexercisedb.com/llms.txt) and a ready-made [prompt](https://fitexercisedb.com/ai-prompt.txt).

## Contributing

Bug reports and fixes for the SDKs, MCP server, starters and examples are welcome: see [CONTRIBUTING.md](./CONTRIBUTING.md). Security issues: [SECURITY.md](./SECURITY.md).

## License

| What | License |
|---|---|
| Code in this repository: SDKs, MCP server, starters, examples | [MIT](./LICENSE). Use it, copy it, ship it |
| Exercise data served by the API (exercises, translations, workouts, programs, cues) | Proprietary. Covered by the FitExerciseDB Terms and [license](https://fitexercisedb.com/en/license), not by MIT |
| GIFs | Proprietary. Covered by the FitExerciseDB Terms and the purchase license |

The MIT licence of this repository does not give you rights to the data or the GIFs. You get access to the data with a plan, under the terms below.

Summary of https://fitexercisedb.com/en/license:

- API data: cache for up to 24 hours. Do not store it permanently, build your own copy of the catalog or ship it for offline use. Delete cached data within 7 days after your plan ends. No reselling, redistributing raw data or training AI models on it.
- Purchased GIFs: one payment, one app or website per purchase, host the files yourself, no attribution, no resale, no raw-file downloads for your users.

Read the page itself for the full wording.
