"""Typed errors. Every API error carries the problem+json ``type``."""
from __future__ import annotations

from typing import Any, Dict, Optional

_KNOWN = {
    "unauthorized",
    "plan-required",
    "quota-exceeded",
    "rate-limited",
    "not-found",
    "bad-request",
    "scrape-detected",
    "maintenance",
}


def code_from_type(type_url: str) -> str:
    slug = type_url.rstrip("/").rsplit("/", 1)[-1]
    return slug if slug in _KNOWN else "unknown"


class FitExerciseDBError(Exception):
    """Base class. ``code`` is the last segment of ``type`` (for example ``plan-required``)."""

    def __init__(
        self,
        title: str,
        *,
        status: int = 0,
        type: str = "about:blank",
        detail: Optional[str] = None,
        retry_after: Optional[float] = None,
        problem: Optional[Dict[str, Any]] = None,
        code: Optional[str] = None,
    ) -> None:
        super().__init__(f"{title}: {detail}" if detail else title)
        self.title = title
        self.status = status
        self.type = type
        self.detail = detail
        self.retry_after = retry_after
        self.problem = problem
        self.code = code or code_from_type(type)


class UnauthorizedError(FitExerciseDBError):
    """401: missing or invalid key."""


class PlanRequiredError(FitExerciseDBError):
    """403 plan-required: the endpoint needs Pro or Scale. Not retried."""


class QuotaExceededError(FitExerciseDBError):
    """429 quota-exceeded: daily limit used up. Never retried. ``retry_after`` is seconds until 00:00 UTC."""


class RateLimitedError(FitExerciseDBError):
    """429 rate-limited: burst limit. The client retries these (max 3) before raising."""


class NotFoundError(FitExerciseDBError):
    pass


class BadRequestError(FitExerciseDBError):
    pass


class NetworkError(FitExerciseDBError):
    """No HTTP response (DNS, TLS, timeout)."""

    def __init__(self, message: str) -> None:
        super().__init__(message, code="network")


_BY_CODE = {
    "plan-required": PlanRequiredError,
    "quota-exceeded": QuotaExceededError,
    "rate-limited": RateLimitedError,
    "not-found": NotFoundError,
    "bad-request": BadRequestError,
    "unauthorized": UnauthorizedError,
}


def error_for(
    status: int,
    problem: Optional[Dict[str, Any]],
    reason: str,
    retry_after: Optional[float],
) -> FitExerciseDBError:
    p = problem or {}
    type_url = p.get("type") or "about:blank"
    code = code_from_type(type_url)
    cls = _BY_CODE.get(code)
    if cls is None:
        cls = UnauthorizedError if status == 401 else NotFoundError if status == 404 else FitExerciseDBError
    return cls(
        p.get("title") or reason or f"HTTP {status}",
        status=status,
        type=type_url,
        detail=p.get("detail"),
        retry_after=retry_after,
        problem=problem,
        code=code,
    )
