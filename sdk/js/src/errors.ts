/** Machine-readable error codes, taken from the last segment of the problem+json `type` URL. */
export type ErrorCode =
  | "unauthorized"
  | "plan-required"
  | "quota-exceeded"
  | "rate-limited"
  | "not-found"
  | "bad-request"
  | "scrape-detected"
  | "maintenance"
  | "network"
  | "unknown";

const KNOWN: ReadonlySet<string> = new Set([
  "unauthorized",
  "plan-required",
  "quota-exceeded",
  "rate-limited",
  "not-found",
  "bad-request",
  "scrape-detected",
  "maintenance",
]);

export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  [key: string]: unknown;
}

export interface ApiErrorInit {
  status: number;
  /** Full problem+json type URL, for example https://fitexercisedb.com/errors/plan-required */
  type: string;
  title: string;
  detail?: string;
  /** Seconds from the Retry-After header, when present. */
  retryAfter?: number;
  problem?: ProblemDetails;
}

/** Base class for every error the API returns. */
export class FitExerciseDBError extends Error {
  readonly status: number;
  readonly type: string;
  readonly code: ErrorCode;
  readonly title: string;
  readonly detail?: string;
  readonly retryAfter?: number;
  readonly problem?: ProblemDetails;

  constructor(init: ApiErrorInit, code?: ErrorCode) {
    super(init.detail ? `${init.title}: ${init.detail}` : init.title);
    this.name = new.target.name;
    this.status = init.status;
    this.type = init.type;
    this.code = code ?? codeFromType(init.type);
    this.title = init.title;
    this.detail = init.detail;
    this.retryAfter = init.retryAfter;
    this.problem = init.problem;
  }
}

/** 401: missing or invalid key. */
export class UnauthorizedError extends FitExerciseDBError {}
/** 403 plan-required: the endpoint needs a higher plan (Pro or Scale). Do not retry. */
export class PlanRequiredError extends FitExerciseDBError {}
/** 429 quota-exceeded: the daily limit is used up. Never retried. `retryAfter` is the seconds until 00:00 UTC. */
export class QuotaExceededError extends FitExerciseDBError {}
/** 429 rate-limited: burst limit. The client retries these (max 3) before throwing. */
export class RateLimitedError extends FitExerciseDBError {}
export class NotFoundError extends FitExerciseDBError {}
export class BadRequestError extends FitExerciseDBError {}
/** The request never produced an HTTP response (DNS, TLS, timeout, abort). */
export class NetworkError extends FitExerciseDBError {
  readonly cause?: unknown;
  constructor(message: string, cause?: unknown) {
    super({ status: 0, type: "about:blank", title: message }, "network");
    this.cause = cause;
  }
}

export function codeFromType(type: string): ErrorCode {
  const slug = type.split("/").pop() ?? "";
  return KNOWN.has(slug) ? (slug as ErrorCode) : "unknown";
}

export function errorFor(init: ApiErrorInit): FitExerciseDBError {
  const code = codeFromType(init.type);
  switch (code) {
    case "plan-required":
      return new PlanRequiredError(init, code);
    case "quota-exceeded":
      return new QuotaExceededError(init, code);
    case "rate-limited":
      return new RateLimitedError(init, code);
    case "not-found":
      return new NotFoundError(init, code);
    case "bad-request":
      return new BadRequestError(init, code);
    case "unauthorized":
      return new UnauthorizedError(init, code);
    default:
      // A 401 or 404 with an unfamiliar type still maps to its class by status.
      if (init.status === 401) return new UnauthorizedError(init, code);
      if (init.status === 404) return new NotFoundError(init, code);
      return new FitExerciseDBError(init, code);
  }
}
