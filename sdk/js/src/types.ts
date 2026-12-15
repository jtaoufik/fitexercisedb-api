export type Lang = "en" | "fr" | "es" | "pt" | "zh" | "ja" | "de" | "it" | "tr" | "ru" | "ar" | "ko";
export type Tier = "free" | "starter" | "pro" | "scale";
export type Level = "beginner" | "intermediate" | "advanced";

export interface LicenseEnvelope {
  /** URL of the API data licence. Present on every JSON object. */
  _license?: string;
}

export interface Region {
  id: string;
  view: "front" | "back";
}

export interface Prescription {
  sets?: string;
  reps?: string;
  restSeconds?: string;
}

export interface Insights {
  muscles?: { primary: Region[]; secondary: Region[] };
  equipmentList?: string[];
  location?: "home" | "gym" | "both";
  laterality?: "unilateral" | "bilateral";
  movementPattern?: string;
  programming?: { kind: "reps" | "time"; [key: string]: unknown };
  derived?: string[];
  [key: string]: unknown;
}

export interface Exercise {
  id: string;
  name: string;
  bodyPart: string;
  target: string;
  equipment: string;
  category?: string | null;
  difficulty?: string | null;
  mechanic?: string | null;
  force?: string | null;
  met?: number | null;
  caloriesPerMinute?: number | null;
  averageCaloriesPerMinute?: number | null;
  averageCaloriesPerHour?: number | null;
  secondaryMuscles?: string[] | null;
  instructions?: string[] | null;
  gifUrls?: Record<string, string>;
  imageUrls?: Record<string, string>;
  overview?: string;
  tips?: string[];
  commonMistakes?: string[];
  keywords?: string[];
  variations?: { name: string; how: string }[];
  insights?: Insights;
  language?: Lang;
}

export interface ExerciseLinks {
  self?: { href: string };
  related?: { href: string };
  calories?: { href: string; templated?: boolean };
  marketplacePreview?: { href: string };
  license?: { href: string };
}

export interface ExerciseAlternative {
  id: string;
  name: string;
  equipment: string;
  difficulty?: string | null;
  location?: "home" | "gym" | "both";
}

export interface ExerciseDetail extends Exercise, LicenseEnvelope {
  alternatives?: ExerciseAlternative[];
  caloriesForBodyweight?: { bodyweightKg: number; perMinute: number; perHour: number };
  _links?: ExerciseLinks;
}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
}

export interface Page<T> extends LicenseEnvelope {
  data: T[];
  pagination: Pagination;
}

export interface List<T> extends LicenseEnvelope {
  data: T[];
}

export type ExerciseList = Page<Exercise>;

export interface CaloriesResult extends LicenseEnvelope {
  exerciseId: string;
  met: number;
  bodyweightKg: number;
  minutes: number;
  kcal: number;
}

export type WorkoutCategory = "push" | "pull" | "legs" | "full_body" | "core" | "hiit" | "cardio" | "recovery";

export interface WorkoutSummary {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  level: Level;
  durationMinutes: number;
  category: WorkoutCategory;
  equipmentNeeded?: string[] | null;
}

export interface WorkoutExercise {
  position: number;
  exerciseId: string;
  name: string;
  bodyPart: string;
  target: string;
  equipment: string;
  sets?: number | null;
  reps?: number | null;
  restSeconds?: number | null;
  notes?: string | null;
}

export interface Workout extends WorkoutSummary, LicenseEnvelope {
  exercises: WorkoutExercise[];
}

export interface ProgramSummary {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  weeks: number;
  level: Level;
  goal: "strength" | "hypertrophy" | "fat_loss" | "endurance" | "mobility";
  daysPerWeek: number;
}

export interface Program extends ProgramSummary, LicenseEnvelope {
  schedule: { week: number; day: number; notes?: string | null; workout: WorkoutSummary }[];
}

export interface Me extends LicenseEnvelope {
  tier: Tier;
  quotaUsed: number;
  /** Requests allowed per UTC day. null means unlimited (Scale). */
  quotaLimit: number | null;
  quotaPeriod: string;
  resetAt: string;
}

export interface Health extends LicenseEnvelope {
  status: string;
}

export type Goal = "strength" | "hypertrophy" | "endurance" | "fatloss" | "mobility";
export type Focus = "full" | "upper" | "lower" | "push" | "pull" | "core";
export type Avoid = "knee" | "shoulder" | "lowerBack" | "jumping" | "floor";

/** Generated workout (Pro and Scale). The exact shape is rule-based, so unknown fields pass through. */
export interface GeneratedWorkout extends LicenseEnvelope {
  format?: "straight-sets" | "circuit";
  estimatedMinutes?: number;
  warmup?: unknown[];
  main?: unknown[];
  cooldown?: unknown[];
  seed?: number;
  [key: string]: unknown;
}

export interface Progressions extends LicenseEnvelope {
  exerciseId: string;
  movementPattern?: string;
  easier: Exercise[];
  harder: Exercise[];
}

export type LoadLevel = "low" | "moderate" | "high";

export interface JointTags extends LicenseEnvelope {
  impact?: boolean | LoadLevel;
  kneeLoad: LoadLevel;
  shoulderLoad: LoadLevel;
  lowerBackLoad: LoadLevel;
  floorWork: boolean;
  apartmentFriendly: boolean;
  [key: string]: unknown;
}

export interface Cue {
  id: string;
  text: string;
  audio: { href: string; format: string };
}

export interface Cues extends LicenseEnvelope {
  language: Lang;
  data: Cue[];
}

export interface BodymapRegions extends LicenseEnvelope {
  data: { front: string[]; back: string[] };
}

export interface BinaryResponse {
  data: ArrayBuffer;
  contentType: string;
  /** X-Watermark header on GIFs: "corner" (Free, Starter, Pro) or "none" (Scale). */
  watermark: string | null;
}

export interface RateLimitInfo {
  limit: number | "unlimited" | null;
  remaining: number | null;
  reset: string | null;
}
