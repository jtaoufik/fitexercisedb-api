from __future__ import annotations

import time
from typing import Any, Callable, Dict, List, Optional, Sequence, Union

import httpx

from . import types as T
from .errors import NetworkError, error_for

DEFAULT_BASE_URL = "https://api.fitexercisedb.com"
MAX_RETRIES = 3

ListOrStr = Union[str, Sequence[str]]


def _csv(v: Any) -> Any:
    if isinstance(v, (list, tuple)):
        return ",".join(str(x) for x in v)
    return v


class FitExerciseDB:
    """Synchronous client. Use it on a server: never ship the key to a browser or an app.

    >>> api = FitExerciseDB(api_key="fed_live_...")
    >>> api.search_exercises("squat")["data"][0]["name"]
    """

    def __init__(
        self,
        api_key: str,
        *,
        base_url: str = DEFAULT_BASE_URL,
        lang: Optional[str] = None,
        max_retries: int = MAX_RETRIES,
        max_retry_delay: float = 30.0,
        timeout: float = 15.0,
        transport: Optional[httpx.BaseTransport] = None,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        if not api_key:
            raise ValueError("api_key is required")
        self._lang = lang
        self._max_retries = max(0, min(max_retries, MAX_RETRIES))
        self._max_retry_delay = max_retry_delay
        self._sleep = sleep
        self.last_rate_limit: Optional[T.RateLimitInfo] = None
        self._http = httpx.Client(
            base_url=base_url.rstrip("/"),
            headers={"Authorization": f"Bearer {api_key}", "User-Agent": "fitexercisedb-python/0.1.0"},
            timeout=timeout,
            transport=transport,
        )

    def close(self) -> None:
        self._http.close()

    def __enter__(self) -> "FitExerciseDB":
        return self

    def __exit__(self, *exc: Any) -> None:
        self.close()

    # ---- core ---------------------------------------------------------

    def _send(self, path: str, params: Dict[str, Any], accept: str, lang: Optional[str]) -> httpx.Response:
        q = {k: _csv(v) for k, v in params.items() if v is not None and v != ""}
        lang = lang or self._lang
        if lang and "lang" not in q:
            q["lang"] = lang
        attempt = 0
        while True:
            try:
                res = self._http.get(path, params=q, headers={"Accept": accept})
            except httpx.HTTPError as e:
                raise NetworkError(f"Could not reach the FitExerciseDB API: {e}") from e
            self._read_rate_limit(res)
            if res.is_success:
                return res
            err = self._to_error(res)
            # Retry only the burst limit. quota-exceeded (daily) never clears before 00:00 UTC.
            if err.code == "rate-limited" and attempt < self._max_retries:
                wait = err.retry_after if err.retry_after is not None else 1.0
                if wait <= self._max_retry_delay:
                    self._sleep(wait)
                    attempt += 1
                    continue
            raise err

    @staticmethod
    def _to_error(res: httpx.Response):
        problem: Optional[Dict[str, Any]] = None
        try:
            body = res.json()
            if isinstance(body, dict):
                problem = body
        except ValueError:
            pass
        retry_after: Optional[float] = None
        raw = res.headers.get("retry-after")
        if raw is not None:
            try:
                retry_after = float(raw)
            except ValueError:
                retry_after = None
        return error_for(res.status_code, problem, res.reason_phrase, retry_after)

    def _read_rate_limit(self, res: httpx.Response) -> None:
        limit = res.headers.get("x-ratelimit-limit")
        if limit is None:
            return
        rem = res.headers.get("x-ratelimit-remaining")
        self.last_rate_limit = T.RateLimitInfo(
            limit=limit, remaining=int(rem) if rem is not None else None, reset=res.headers.get("x-ratelimit-reset")
        )

    def _json(self, path: str, lang: Optional[str] = None, **params: Any) -> Any:
        return self._send(path, params, "application/json", lang).json()

    def _binary(self, path: str, accept: str, lang: Optional[str] = None, **params: Any) -> T.BinaryResponse:
        res = self._send(path, params, accept, lang)
        return T.BinaryResponse(
            data=res.content, content_type=res.headers.get("content-type", accept), watermark=res.headers.get("x-watermark")
        )

    # ---- all plans ----------------------------------------------------

    def health(self) -> Dict[str, Any]:
        return self._json("/health")

    def me(self) -> T.Me:
        """Plan, requests used today, daily limit, reset time."""
        return self._json("/v1/me")

    def list_exercises(
        self,
        *,
        body_part: Optional[str] = None,
        target: Optional[str] = None,
        equipment: Optional[str] = None,
        page: Optional[int] = None,
        page_size: Optional[int] = None,
        lang: Optional[str] = None,
    ) -> T.ExerciseList:
        return self._json(
            "/v1/exercises", lang, bodyPart=body_part, target=target, equipment=equipment, page=page, pageSize=page_size
        )

    def get_exercise(
        self, id: str, *, bodyweight_kg: Optional[float] = None, lang: Optional[str] = None
    ) -> T.ExerciseDetail:
        return self._json(f"/v1/exercises/{id}", lang, bodyweightKg=bodyweight_kg)

    def search_exercises(
        self, q: str, *, page: Optional[int] = None, page_size: Optional[int] = None, lang: Optional[str] = None
    ) -> T.ExerciseList:
        return self._json("/v1/exercises/search", lang, q=q, page=page, pageSize=page_size)

    def related_exercises(self, id: str, *, lang: Optional[str] = None) -> T.ExerciseCollection:
        return self._json(f"/v1/exercises/{id}/related", lang)

    def alternatives(self, id: str, *, lang: Optional[str] = None) -> T.ExerciseCollection:
        return self._json(f"/v1/exercises/{id}/alternatives", lang)

    def calories(self, id: str, *, bodyweight_kg: float, minutes: float, lang: Optional[str] = None) -> T.Calories:
        return self._json(f"/v1/exercises/{id}/calories", lang, bodyweightKg=bodyweight_kg, minutes=minutes)

    def gif(self, id: str) -> T.BinaryResponse:
        """The exercise GIF. Cache up to 24 hours, do not store. Needs the key, so fetch it server side."""
        return self._binary(f"/v1/exercises/{id}/gif", "image/gif")

    def image(self, id: str, *, size: int = 360) -> T.BinaryResponse:
        """Fetch a WebP still. Only 360 px is available during the trial."""
        if size not in (360, 720, 1080):
            raise ValueError("size must be 360, 720 or 1080")
        return self._binary(f"/v1/exercises/{id}/image", "image/webp", size=size)

    def random(self, *, lang: Optional[str] = None) -> T.Exercise:
        return self._json("/v1/random", lang)

    def popular(self, *, lang: Optional[str] = None) -> T.ExerciseCollection:
        return self._json("/v1/popular", lang)

    def list_workouts(
        self,
        *,
        page: Optional[int] = None,
        page_size: Optional[int] = None,
        level: Optional[str] = None,
        category: Optional[str] = None,
        max_duration_minutes: Optional[int] = None,
        equipment: Optional[str] = None,
        lang: Optional[str] = None,
    ) -> T.WorkoutList:
        return self._json(
            "/v1/workouts",
            lang,
            page=page,
            pageSize=page_size,
            level=level,
            category=category,
            maxDurationMinutes=max_duration_minutes,
            equipment=equipment,
        )

    def get_workout(self, id: str, *, lang: Optional[str] = None) -> T.Workout:
        return self._json(f"/v1/workouts/{id}", lang)

    def list_programs(
        self,
        *,
        page: Optional[int] = None,
        page_size: Optional[int] = None,
        level: Optional[str] = None,
        goal: Optional[str] = None,
        lang: Optional[str] = None,
    ) -> T.ProgramList:
        return self._json("/v1/programs", lang, page=page, pageSize=page_size, level=level, goal=goal)

    def get_program(self, id: str, *, lang: Optional[str] = None) -> T.Program:
        return self._json(f"/v1/programs/{id}", lang)

    def body_parts(self, *, lang: Optional[str] = None) -> T.StringList:
        return self._json("/v1/bodyparts", lang)

    def equipment(self, *, lang: Optional[str] = None) -> T.StringList:
        return self._json("/v1/equipment", lang)

    def targets(self, *, lang: Optional[str] = None) -> T.StringList:
        return self._json("/v1/targets", lang)

    # ---- Pro and Scale ------------------------------------------------

    def generate_workout(
        self,
        *,
        goal: Optional[str] = None,
        minutes: Optional[int] = None,
        level: Optional[str] = None,
        equipment: Optional[ListOrStr] = None,
        focus: Optional[str] = None,
        avoid: Optional[ListOrStr] = None,
        seed: Optional[int] = None,
        lang: Optional[str] = None,
    ) -> T.GeneratedWorkout:
        """Pro and Scale. Same seed and query give the same workout.

        goal: strength, hypertrophy, endurance, fatloss, mobility. focus: full, upper, lower, push, pull, core.
        avoid: knee, shoulder, lowerBack, jumping, floor.
        """
        return self._json(
            "/v1/workouts/generate",
            lang,
            goal=goal,
            minutes=minutes,
            level=level,
            equipment=equipment,
            focus=focus,
            avoid=avoid,
            seed=seed,
        )

    def progressions(self, id: str, *, lang: Optional[str] = None) -> T.Progressions:
        """Pro and Scale. Up to 3 easier and 3 harder variations."""
        return self._json(f"/v1/exercises/{id}/progressions", lang)

    def joint_tags(self, id: str) -> T.JointTags:
        """Pro and Scale. Joint-load tags."""
        return self._json(f"/v1/exercises/{id}/joint-tags")

    # ---- Scale only ---------------------------------------------------

    def cues(self, id: str, *, lang: Optional[str] = None) -> T.Cues:
        """Scale. Spoken coaching cues (text plus MP3 link)."""
        return self._json(f"/v1/exercises/{id}/cues", lang)

    def cue_audio(self, cue_id: str, *, lang: Optional[str] = None) -> T.BinaryResponse:
        """Scale. MP3 of one cue."""
        return self._binary(f"/v1/cues/{cue_id}.mp3", "audio/mpeg", lang)

    def bodymap_regions(self) -> Dict[str, Any]:
        """Scale."""
        return self._json("/v1/bodymap/regions")

    def exercise_bodymap_svg(
        self,
        id: str,
        *,
        view: Optional[str] = None,
        width: Optional[int] = None,
        primary_color: Optional[str] = None,
        secondary_color: Optional[str] = None,
        base_color: Optional[str] = None,
    ) -> str:
        """Scale. SVG text with this exercise's muscles highlighted."""
        return self._send(
            f"/v1/exercises/{id}/bodymap.svg",
            dict(view=view, width=width, primaryColor=primary_color, secondaryColor=secondary_color, baseColor=base_color),
            "image/svg+xml",
            None,
        ).text

    def bodymap_svg(
        self,
        *,
        primary: Optional[ListOrStr] = None,
        secondary: Optional[ListOrStr] = None,
        view: Optional[str] = None,
        width: Optional[int] = None,
        primary_color: Optional[str] = None,
        secondary_color: Optional[str] = None,
        base_color: Optional[str] = None,
    ) -> str:
        """Scale. Highlight any regions (ids from bodymap_regions())."""
        return self._send(
            "/v1/bodymap.svg",
            dict(
                primary=primary,
                secondary=secondary,
                view=view,
                width=width,
                primaryColor=primary_color,
                secondaryColor=secondary_color,
                baseColor=base_color,
            ),
            "image/svg+xml",
            None,
        ).text
