---
title: Exercise API for fitness and workout apps
description: FitExerciseDB is an exercise database API with 1,324 exercises in 12 languages, calories, workouts, programs and exercise GIFs. JavaScript and Python SDKs, an MCP server and starters.
---

# FitExerciseDB: exercise database API

An exercise API and workout API for fitness apps: **1,324 exercises in 12 languages**, calorie estimates, curated workouts and programs, exercise GIFs. Also usable as a fitness API for trackers and coaching apps.

[Start the 7-day trial](https://fitexercisedb.com/en/pricing) | [Docs](https://fitexercisedb.com/en/docs) | [Try without a key](https://fitexercisedb.com/en/docs#try-it) | [OpenAPI](https://fitexercisedb.com/openapi.json)

## Ten-second start

```bash
# no key, no account (30 requests per visitor per day)
curl "https://api.fitexercisedb.com/try/exercises/0001"

# with a key from the 7-day Starter trial
curl -H "Authorization: Bearer $FITEXERCISEDB_API_KEY" \
  "https://api.fitexercisedb.com/v1/exercises/search?q=squat&lang=fr"
```

```bash
git clone https://github.com/jtaoufik/fitexercisedb-api.git
(cd fitexercisedb-api/sdk/js && npm ci && npm run build)
npm install ./fitexercisedb-api/sdk/js      # JavaScript and TypeScript
python -m pip install "git+https://github.com/jtaoufik/fitexercisedb-api.git#subdirectory=sdk/python"      # Python 3.9+
(cd fitexercisedb-api/mcp && npm ci && npm run build)
node fitexercisedb-api/mcp/dist/index.js  # requires FITEXERCISEDB_API_KEY
```

Source builds use the folders in the [repository](https://github.com/jtaoufik/fitexercisedb-api).

## What is in it

- Exercise fields: body part, target and secondary muscles, equipment, difficulty, instructions, MET, calories per minute.
- 12 languages with `?lang=`: en, fr, es, pt, zh, ja, de, it, tr, ru, ar, ko.
- Workouts, multi-week programs, alternatives, related exercises, search and autocomplete.
- Pro: workout generator, progressions, joint-load tags. Scale: body map, spoken cues, clean GIFs, unlimited requests.
- Exercise GIFs from the API, or as files from the [marketplace](https://fitexercisedb.com/en/marketplace).

## Plans

There is no free plan. Every new account starts with a 7-day Starter trial (card required, cancel any time).

The trial allows 100 results a day, 20 per page and 50 media downloads a day at 360 px. A list of 20 consumes 20 results. Minute limits are 30 in trial, 60 on Starter, 300 on Pro and 1,200 on Scale. See the [API overview](https://fitexercisedb.com/en/exercise-api).

All 1,324 exercises have names, step-by-step instructions and overviews in all 12 languages. Workout and program titles, descriptions and schedules use the same language preference.

| Plan | Price | Results per day |
|---|---|---|
| Starter | $9/month | 500 |
| Pro | $29/month | 2,000 |
| Scale | $99/month | Unlimited |

[Full pricing](https://fitexercisedb.com/en/pricing)

## Code and licence

- [JavaScript SDK](https://github.com/jtaoufik/fitexercisedb-api/tree/main/sdk/js), [Python SDK](https://github.com/jtaoufik/fitexercisedb-api/tree/main/sdk/python), [MCP server](https://github.com/jtaoufik/fitexercisedb-api/tree/main/mcp), [Next.js and Expo starters](https://github.com/jtaoufik/fitexercisedb-api/tree/main/starters).
- The code is MIT. The exercise data and GIFs are proprietary and covered by the [FitExerciseDB terms](https://fitexercisedb.com/en/license).
