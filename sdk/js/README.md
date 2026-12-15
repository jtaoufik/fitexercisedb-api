# fitexercisedb (JavaScript and TypeScript)

Typed client for the [FitExerciseDB](https://fitexercisedb.com) exercise data API. ESM, written in TypeScript, zero runtime dependencies, built on `fetch` (Node 18+, Bun, Deno, edge runtimes).

```bash
git clone https://github.com/jtaoufik/fitexercisedb-api.git
(cd fitexercisedb-api/sdk/js && npm ci && npm run build)
npm install ./fitexercisedb-api/sdk/js
```

You need an API key (7-day Starter trial, card required): https://fitexercisedb.com/en/pricing. To look at the data first, use the keyless demo: https://fitexercisedb.com/en/docs#try-it. Use the client on a server. Never put the key in browser code.

## Use

```ts
import { FitExerciseDB } from "fitexercisedb";

const api = new FitExerciseDB({ apiKey: process.env.FITEXERCISEDB_API_KEY!, lang: "en" });

const { data, pagination } = await api.listExercises({ bodyPart: "waist", pageSize: 10 });
const squat = await api.getExercise("0001", { bodyweightKg: 80 });
const hits = await api.searchExercises("squat", { lang: "fr" });
const kcal = await api.calories("0001", { bodyweightKg: 80, minutes: 20 });
const gif = await api.gif("0001"); // { data: ArrayBuffer, contentType, watermark }
const me = await api.me(); // { tier, quotaUsed, quotaLimit, resetAt }
```

Every `/v1` endpoint has a method:

| Method | Endpoint | Plan |
|---|---|---|
| `listExercises`, `getExercise`, `searchExercises` | `/v1/exercises`, `/{id}`, `/search` | all |
| `relatedExercises`, `alternatives`, `calories`, `gif` | `/v1/exercises/{id}/...` | all |
| `random`, `popular` | `/v1/random`, `/v1/popular` | all |
| `listWorkouts`, `getWorkout`, `listPrograms`, `getProgram` | `/v1/workouts`, `/v1/programs` | all |
| `bodyParts`, `equipment`, `targets` | taxonomies | all |
| `me`, `health` | `/v1/me`, `/health` | all |
| `generateWorkout`, `progressions`, `jointTags` | `/v1/workouts/generate`, `/v1/exercises/{id}/progressions`, `.../joint-tags` | Pro, Scale |
| `cues`, `cueAudio`, `bodymapRegions`, `bodymapSvg`, `exerciseBodymapSvg` | cues and body map | Scale |

```ts
const workout = await api.generateWorkout({
  goal: "strength",
  minutes: 40,
  equipment: ["dumbbell", "band"],
  avoid: ["knee"],
  seed: 42, // same seed and query, same workout
});
```

Filter values (`bodyPart`, `target`, `equipment`) are English, whatever `lang` is. List them with `bodyParts()`, `equipment()`, `targets()`.

## Errors

Every API error is a `FitExerciseDBError` carrying the problem+json `type`, a short `code`, the HTTP `status`, `title`, `detail` and `retryAfter` (seconds, when sent).

```ts
import { PlanRequiredError, QuotaExceededError, RateLimitedError } from "fitexercisedb";

try {
  await api.generateWorkout();
} catch (e) {
  if (e instanceof PlanRequiredError) console.log("Upgrade:", e.detail); // code "plan-required"
  else if (e instanceof QuotaExceededError) console.log("Daily limit used. Resets in", e.retryAfter, "s");
  else if (e instanceof RateLimitedError) console.log("Burst limit, retries exhausted");
  else throw e;
}
```

| `code` | Status | Class |
|---|---|---|
| `unauthorized` | 401 | `UnauthorizedError` |
| `plan-required` | 403 | `PlanRequiredError` |
| `not-found` | 404 | `NotFoundError` |
| `bad-request` | 400 | `BadRequestError` |
| `quota-exceeded` | 429 | `QuotaExceededError` |
| `rate-limited` | 429 | `RateLimitedError` |
| `network` | none | `NetworkError` |
| other | any | `FitExerciseDBError` with `code: "unknown"` or the slug |

## Retries

A burst `429` (`rate-limited`) is retried after the `Retry-After` delay, at most 3 times (`maxRetries`, hard cap 3). A daily `quota-exceeded` is never retried: it will not clear until 00:00 UTC. A `Retry-After` longer than `maxRetryDelayMs` (default 30 s) is thrown instead of waited for.

## Options

```ts
new FitExerciseDB({
  apiKey,
  baseUrl, // default https://api.fitexercisedb.com
  lang, // default language for every call
  maxRetries, // default 3
  maxRetryDelayMs, // default 30000
  fetch, // custom fetch
});
```

Every method takes an optional last argument `{ lang?, signal? }`. After each response, `api.lastRateLimit` holds `limit`, `remaining` and `reset` from the `X-RateLimit-*` headers.

## Data terms

API data may be cached for up to 24 hours, not stored permanently, redistributed or used to train AI models: https://fitexercisedb.com/en/license. The GIF endpoint returns files with a watermark on Starter and Pro; Scale gets clean files. The code of this package is MIT.

## Develop

```bash
npm install
npm test
npm run build
```
