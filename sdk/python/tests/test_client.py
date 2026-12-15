import json
from typing import Callable, List

import httpx
import pytest

from fitexercisedb import (
    FitExerciseDB,
    FitExerciseDBError,
    NetworkError,
    NotFoundError,
    PlanRequiredError,
    QuotaExceededError,
    RateLimitedError,
    UnauthorizedError,
)

TEST_KEY = "test-key-not-real"
E = "https://fitexercisedb.com/errors/"


def problem(slug: str, status: int, headers=None, **extra) -> httpx.Response:
    body = {"type": E + slug, "title": slug, "status": status, **extra}
    h = {"content-type": "application/problem+json", **(headers or {})}
    return httpx.Response(status, json=body, headers=h)


def make(responses, **kw):
    """responses: a list consumed in order, or a callable(request) -> Response."""
    requests: List[httpx.Request] = []
    queue = list(responses) if not callable(responses) else None

    def handler(req: httpx.Request) -> httpx.Response:
        requests.append(req)
        if queue is not None:
            return queue.pop(0) if queue else httpx.Response(200, json={})
        return responses(req)

    sleeps: List[float] = []
    client = FitExerciseDB(TEST_KEY, transport=httpx.MockTransport(handler), sleep=sleeps.append, **kw)
    return client, requests, sleeps


def test_sends_bearer_key_and_query():
    c, reqs, _ = make([httpx.Response(200, json={"data": []})])
    c.list_exercises(body_part="waist", page_size=10)
    r = reqs[0]
    assert r.url.path == "/v1/exercises"
    assert r.url.params["bodyPart"] == "waist"
    assert r.url.params["pageSize"] == "10"
    assert r.headers["authorization"] == f"Bearer {TEST_KEY}"


def test_default_lang_and_override():
    c, reqs, _ = make([], lang="fr")
    c.get_exercise("0001")
    c.get_exercise("0001", lang="ja")
    assert reqs[0].url.params["lang"] == "fr"
    assert reqs[1].url.params["lang"] == "ja"


def test_generate_workout_joins_lists():
    c, reqs, _ = make([])
    c.generate_workout(goal="strength", equipment=["dumbbell", "band"], avoid=["knee", "floor"], seed=7)
    p = reqs[0].url.params
    assert reqs[0].url.path == "/v1/workouts/generate"
    assert p["equipment"] == "dumbbell,band"
    assert p["avoid"] == "knee,floor"
    assert p["seed"] == "7"


def test_covers_every_v1_path():
    c, reqs, _ = make([])
    c.health()
    c.me()
    c.list_exercises()
    c.get_exercise("0001")
    c.search_exercises("squat")
    c.related_exercises("0001")
    c.alternatives("0001")
    c.calories("0001", bodyweight_kg=70, minutes=10)
    c.random()
    c.popular()
    c.list_workouts()
    c.get_workout("w1")
    c.list_programs()
    c.get_program("p1")
    c.body_parts()
    c.equipment()
    c.targets()
    c.generate_workout()
    c.progressions("0001")
    c.joint_tags("0001")
    c.cues("0001")
    c.bodymap_regions()
    assert [r.url.path for r in reqs] == [
        "/health",
        "/v1/me",
        "/v1/exercises",
        "/v1/exercises/0001",
        "/v1/exercises/search",
        "/v1/exercises/0001/related",
        "/v1/exercises/0001/alternatives",
        "/v1/exercises/0001/calories",
        "/v1/random",
        "/v1/popular",
        "/v1/workouts",
        "/v1/workouts/w1",
        "/v1/programs",
        "/v1/programs/p1",
        "/v1/bodyparts",
        "/v1/equipment",
        "/v1/targets",
        "/v1/workouts/generate",
        "/v1/exercises/0001/progressions",
        "/v1/exercises/0001/joint-tags",
        "/v1/exercises/0001/cues",
        "/v1/bodymap/regions",
    ]


def test_binary_and_text():
    c, reqs, _ = make(
        [
            httpx.Response(200, content=b"GIF", headers={"content-type": "image/gif", "x-watermark": "corner"}),
            httpx.Response(200, text="<svg/>", headers={"content-type": "image/svg+xml"}),
            httpx.Response(200, content=b"\x01", headers={"content-type": "audio/mpeg"}),
        ]
    )
    g = c.gif("0001")
    assert g.data == b"GIF" and g.watermark == "corner"
    assert c.exercise_bodymap_svg("0001", view="front") == "<svg/>"
    assert c.cue_audio("abc").content_type == "audio/mpeg"
    assert reqs[2].url.path == "/v1/cues/abc.mp3"


def test_rate_limit_headers_recorded():
    c, _, _ = make(
        [httpx.Response(200, json={}, headers={"x-ratelimit-limit": "500", "x-ratelimit-remaining": "499", "x-ratelimit-reset": "r"})]
    )
    c.me()
    assert c.last_rate_limit.limit == "500" and c.last_rate_limit.remaining == 499


def test_plan_required_carries_type():
    c, reqs, _ = make([problem("plan-required", 403, detail="Pro plan required")])
    with pytest.raises(PlanRequiredError) as ei:
        c.generate_workout()
    e = ei.value
    assert isinstance(e, FitExerciseDBError)
    assert e.code == "plan-required" and e.type == E + "plan-required" and e.status == 403
    assert e.detail == "Pro plan required"
    assert len(reqs) == 1


def test_401_and_404():
    c, _, _ = make([problem("unauthorized", 401), problem("not-found", 404)])
    with pytest.raises(UnauthorizedError):
        c.me()
    with pytest.raises(NotFoundError):
        c.get_exercise("9999")


def test_network_error():
    def boom(req):
        raise httpx.ConnectError("down")

    c, _, _ = make(boom)
    with pytest.raises(NetworkError) as ei:
        c.me()
    assert ei.value.code == "network"


def test_non_json_error_body():
    c, _, _ = make([httpx.Response(502, text="bad gateway")])
    with pytest.raises(FitExerciseDBError) as ei:
        c.me()
    assert ei.value.status == 502 and ei.value.code == "unknown"


def test_burst_429_retried_with_retry_after():
    c, reqs, sleeps = make([problem("rate-limited", 429, {"retry-after": "2"}), httpx.Response(200, json={"tier": "free"})])
    assert c.me() == {"tier": "free"}
    assert len(reqs) == 2 and sleeps == [2.0]


def test_gives_up_after_three_retries():
    c, reqs, sleeps = make([problem("rate-limited", 429, {"retry-after": "1"}) for _ in range(5)])
    with pytest.raises(RateLimitedError):
        c.me()
    assert len(reqs) == 4 and len(sleeps) == 3


def test_quota_exceeded_never_retried():
    c, reqs, sleeps = make([problem("quota-exceeded", 429, {"retry-after": "3600"})])
    with pytest.raises(QuotaExceededError) as ei:
        c.me()
    assert ei.value.retry_after == 3600.0
    assert len(reqs) == 1 and sleeps == []


def test_absurd_burst_retry_after_not_waited():
    c, reqs, _ = make([problem("rate-limited", 429, {"retry-after": "999"})])
    with pytest.raises(RateLimitedError):
        c.me()
    assert len(reqs) == 1


def test_max_retries_zero():
    c, reqs, _ = make([problem("rate-limited", 429, {"retry-after": "1"})], max_retries=0)
    with pytest.raises(RateLimitedError):
        c.me()
    assert len(reqs) == 1


def test_webp_default_size_and_validation():
    client, requests, _ = make([httpx.Response(200, content=b"img", headers={"content-type": "image/webp"})])
    assert client.image("0549").data == b"img"
    assert requests[0].url.path == "/v1/exercises/0549/image"
    assert requests[0].url.params["size"] == "360"
    with pytest.raises(ValueError):
        client.image("0549", size=500)
    assert len(requests) == 1
