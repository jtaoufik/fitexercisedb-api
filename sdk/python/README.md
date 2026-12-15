# fitexercisedb (Python)

Python client for the [FitExerciseDB](https://fitexercisedb.com) exercise data API. Synchronous, built on `httpx`, typed (TypedDict responses, `py.typed`), typed errors, retry on burst rate limits.

```bash
python -m pip install "git+https://github.com/jtaoufik/fitexercisedb-api.git#subdirectory=sdk/python"
```

Python 3.9 or newer. You need an API key (7-day Starter trial, card required): https://fitexercisedb.com/en/pricing. To look at the data first, use the keyless demo: https://fitexercisedb.com/en/docs#try-it. Use it on a server only, never in a browser or a mobile app.

## Use

```python
import os
from fitexercisedb import FitExerciseDB

with FitExerciseDB(os.environ["FITEXERCISEDB_API_KEY"], lang="en") as api:
    page = api.list_exercises(body_part="waist", page_size=10)
    for e in page["data"]:
        print(e["id"], e["name"])

    squat = api.get_exercise("0001", bodyweight_kg=80)
    hits = api.search_exercises("squat", lang="fr")
    kcal = api.calories("0001", bodyweight_kg=80, minutes=20)["kcal"]
    gif = api.gif("0001")  # BinaryResponse(data=bytes, content_type, watermark)
    print(api.me())  # tier, quotaUsed, quotaLimit, resetAt
```

| Method | Endpoint | Plan |
|---|---|---|
| `list_exercises`, `get_exercise`, `search_exercises` | `/v1/exercises`, `/{id}`, `/search` | all |
| `related_exercises`, `alternatives`, `calories`, `gif` | `/v1/exercises/{id}/...` | all |
| `random`, `popular` | `/v1/random`, `/v1/popular` | all |
| `list_workouts`, `get_workout`, `list_programs`, `get_program` | `/v1/workouts`, `/v1/programs` | all |
| `body_parts`, `equipment`, `targets` | taxonomies | all |
| `me`, `health` | `/v1/me`, `/health` | all |
| `generate_workout`, `progressions`, `joint_tags` | `/v1/workouts/generate`, `.../progressions`, `.../joint-tags` | Pro, Scale |
| `cues`, `cue_audio`, `bodymap_regions`, `bodymap_svg`, `exercise_bodymap_svg` | cues and body map | Scale |

```python
workout = api.generate_workout(goal="strength", minutes=40, equipment=["dumbbell", "band"], avoid=["knee"], seed=42)
```

Filter values (`body_part`, `target`, `equipment`) are English whatever `lang` is. List them with `body_parts()`, `equipment()`, `targets()`.

## Errors

Every API error is a `FitExerciseDBError` with `status`, `type` (the problem+json type URL), `code` (its last segment), `title`, `detail` and `retry_after`.

```python
from fitexercisedb import PlanRequiredError, QuotaExceededError, RateLimitedError

try:
    api.generate_workout()
except PlanRequiredError as e:       # code "plan-required", 403
    print("Upgrade:", e.detail)
except QuotaExceededError as e:      # code "quota-exceeded", 429
    print("Daily limit used. Resets in", e.retry_after, "seconds")
except RateLimitedError:             # code "rate-limited", retries exhausted
    print("Burst limit")
```

Also `UnauthorizedError` (401), `NotFoundError` (404), `BadRequestError` (400) and `NetworkError` (no response).

## Retries

A burst `429` (`rate-limited`) is retried after `Retry-After`, at most 3 times (`max_retries`, hard cap 3). A daily `quota-exceeded` is never retried: it does not clear before 00:00 UTC. A burst `Retry-After` above `max_retry_delay` (default 30 s) is raised, not waited for.

## Options

`FitExerciseDB(api_key, base_url=..., lang=None, max_retries=3, max_retry_delay=30.0, timeout=15.0)`. After each call, `api.last_rate_limit` holds the `X-RateLimit-*` values.

## Data terms

API data may be cached for up to 24 hours, not stored permanently, redistributed or used to train AI models: https://fitexercisedb.com/en/license. The code of this package is MIT.

## Develop

```bash
uv venv && uv pip install -e ".[dev]"
uv run pytest
```
