from .client import DEFAULT_BASE_URL, MAX_RETRIES, FitExerciseDB
from .errors import (
    BadRequestError,
    FitExerciseDBError,
    NetworkError,
    NotFoundError,
    PlanRequiredError,
    QuotaExceededError,
    RateLimitedError,
    UnauthorizedError,
)
from . import types

__version__ = "0.1.0"

__all__ = [
    "FitExerciseDB",
    "DEFAULT_BASE_URL",
    "MAX_RETRIES",
    "FitExerciseDBError",
    "UnauthorizedError",
    "PlanRequiredError",
    "QuotaExceededError",
    "RateLimitedError",
    "NotFoundError",
    "BadRequestError",
    "NetworkError",
    "types",
]
