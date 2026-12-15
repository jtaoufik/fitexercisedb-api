"""Response shapes as TypedDicts. Fields the API may omit are optional (total=False)."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Dict, List, Optional, TypedDict

Lang = str  # en, fr, es, pt, zh, ja, de, it, tr, ru, ar, ko


class Exercise(TypedDict, total=False):
    id: str
    name: str
    bodyPart: str
    target: str
    equipment: str
    category: Optional[str]
    difficulty: Optional[str]
    mechanic: Optional[str]
    force: Optional[str]
    met: Optional[float]
    caloriesPerMinute: Optional[float]
    averageCaloriesPerMinute: Optional[float]
    averageCaloriesPerHour: Optional[float]
    secondaryMuscles: Optional[List[str]]
    instructions: Optional[List[str]]
    gifUrls: Dict[str, str]
    imageUrls: Dict[str, str]
    overview: str
    tips: List[str]
    commonMistakes: List[str]
    keywords: List[str]
    variations: List[Dict[str, str]]
    insights: Dict[str, Any]
    language: str


class ExerciseDetail(Exercise, total=False):
    alternatives: List[Dict[str, Any]]
    caloriesForBodyweight: Dict[str, float]
    _links: Dict[str, Any]
    _license: str


class Pagination(TypedDict):
    page: int
    pageSize: int
    total: int


class ExerciseList(TypedDict, total=False):
    data: List[Exercise]
    pagination: Pagination
    _license: str


class ExerciseCollection(TypedDict, total=False):
    data: List[Exercise]
    _license: str


class StringList(TypedDict, total=False):
    data: List[str]
    _license: str


class Calories(TypedDict, total=False):
    exerciseId: str
    met: float
    bodyweightKg: float
    minutes: float
    kcal: float
    _license: str


class WorkoutSummary(TypedDict, total=False):
    id: str
    name: str
    slug: str
    description: Optional[str]
    level: str
    durationMinutes: int
    category: str
    equipmentNeeded: Optional[List[str]]


class WorkoutExercise(TypedDict, total=False):
    position: int
    exerciseId: str
    name: str
    bodyPart: str
    target: str
    equipment: str
    sets: Optional[int]
    reps: Optional[int]
    restSeconds: Optional[int]
    notes: Optional[str]


class Workout(WorkoutSummary, total=False):
    exercises: List[WorkoutExercise]
    _license: str


class WorkoutList(TypedDict, total=False):
    data: List[WorkoutSummary]
    pagination: Pagination


class ProgramSummary(TypedDict, total=False):
    id: str
    name: str
    slug: str
    description: Optional[str]
    weeks: int
    level: str
    goal: str
    daysPerWeek: int


class Program(ProgramSummary, total=False):
    schedule: List[Dict[str, Any]]
    _license: str


class ProgramList(TypedDict, total=False):
    data: List[ProgramSummary]
    pagination: Pagination


class Me(TypedDict, total=False):
    tier: str  # free, starter, pro, scale
    quotaUsed: int
    quotaLimit: Optional[int]  # None means unlimited (Scale)
    quotaPeriod: str
    resetAt: str
    _license: str


class GeneratedWorkout(TypedDict, total=False):
    format: str  # straight-sets or circuit
    estimatedMinutes: int
    warmup: List[Any]
    main: List[Any]
    cooldown: List[Any]
    seed: int
    _license: str


class Progressions(TypedDict, total=False):
    exerciseId: str
    movementPattern: str
    easier: List[Exercise]
    harder: List[Exercise]
    _license: str


class JointTags(TypedDict, total=False):
    impact: Any
    kneeLoad: str  # low, moderate, high
    shoulderLoad: str
    lowerBackLoad: str
    floorWork: bool
    apartmentFriendly: bool
    _license: str


class Cues(TypedDict, total=False):
    language: str
    data: List[Dict[str, Any]]
    _license: str


@dataclass
class BinaryResponse:
    data: bytes
    content_type: str
    #: X-Watermark on GIFs: "corner" (Free, Starter, Pro) or "none" (Scale).
    watermark: Optional[str] = None


@dataclass
class RateLimitInfo:
    limit: Optional[str]  # a number as text, or "unlimited"
    remaining: Optional[int]
    reset: Optional[str]
