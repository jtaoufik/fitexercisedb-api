import { NetworkError, errorFor, type ProblemDetails } from "./errors.js";
import type * as T from "./types.js";

export const DEFAULT_BASE_URL = "https://api.fitexercisedb.com";
export const MAX_RETRIES = 3;

export interface ClientOptions {
  /** Your key, fed_live_... Keep it on the server. */
  apiKey: string;
  /** Default https://api.fitexercisedb.com */
  baseUrl?: string;
  /** Default language for every call. A per-call `lang` wins. */
  lang?: T.Lang;
  /** Max retries on a burst 429 (rate-limited). Default 3, hard cap 3. Quota errors are never retried. */
  maxRetries?: number;
  /** A burst Retry-After longer than this is thrown instead of waited for. Default 30000. */
  maxRetryDelayMs?: number;
  /** Custom fetch (tests, proxies, edge runtimes). Default globalThis.fetch. */
  fetch?: typeof fetch;
  /** Custom sleep, mostly for tests. */
  sleep?: (ms: number) => Promise<void>;
}

export interface RequestOptions {
  lang?: T.Lang;
  signal?: AbortSignal;
}

type Query = Record<string, string | number | boolean | string[] | undefined>;

const csv = (v: string | string[] | undefined) => (Array.isArray(v) ? v.join(",") : v);
const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export class FitExerciseDB {
  /** Rate-limit headers of the latest response, when the API sent them. */
  lastRateLimit?: T.RateLimitInfo;

  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly lang?: T.Lang;
  private readonly maxRetries: number;
  private readonly maxRetryDelayMs: number;
  private readonly fetchImpl: typeof fetch;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(opts: ClientOptions) {
    if (!opts.apiKey) throw new TypeError("apiKey is required");
    this.apiKey = opts.apiKey;
    this.baseUrl = (opts.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.lang = opts.lang;
    this.maxRetries = Math.max(0, Math.min(opts.maxRetries ?? MAX_RETRIES, MAX_RETRIES));
    this.maxRetryDelayMs = opts.maxRetryDelayMs ?? 30_000;
    const f = opts.fetch ?? globalThis.fetch;
    if (!f) throw new Error("No fetch available. Use Node 18+ or pass options.fetch.");
    this.fetchImpl = (...a) => f(...a);
    this.sleep = opts.sleep ?? defaultSleep;
  }

  // ---- core ----------------------------------------------------------

  private url(path: string, query: Query, o?: RequestOptions): string {
    const u = new URL(this.baseUrl + path);
    const lang = o?.lang ?? this.lang;
    const all: Query = { ...query, lang: query.lang ?? lang };
    for (const [k, v] of Object.entries(all)) {
      const s = Array.isArray(v) ? csv(v) : v;
      if (s !== undefined && s !== "") u.searchParams.set(k, String(s));
    }
    return u.toString();
  }

  private async send(path: string, query: Query, accept: string, o?: RequestOptions): Promise<Response> {
    const url = this.url(path, query, o);
    for (let attempt = 0; ; attempt++) {
      let res: Response;
      try {
        res = await this.fetchImpl(url, {
          method: "GET",
          headers: { Authorization: `Bearer ${this.apiKey}`, Accept: accept },
          signal: o?.signal,
        });
      } catch (e) {
        throw new NetworkError(`Could not reach the FitExerciseDB API: ${(e as Error).message}`, e);
      }
      this.readRateLimit(res);
      if (res.ok) return res;

      const err = await this.toError(res);
      // Retry only the burst limit. quota-exceeded (daily) is final until 00:00 UTC.
      if (err.code === "rate-limited" && attempt < this.maxRetries) {
        const wait = (err.retryAfter ?? 1) * 1000;
        if (wait <= this.maxRetryDelayMs) {
          await this.sleep(wait);
          continue;
        }
      }
      throw err;
    }
  }

  private async toError(res: Response) {
    const text = await res.text().catch(() => "");
    let problem: ProblemDetails | undefined;
    try {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === "object") problem = parsed as ProblemDetails;
    } catch {
      /* not JSON */
    }
    const ra = Number(res.headers.get("retry-after"));
    return errorFor({
      status: res.status,
      type: problem?.type ?? "about:blank",
      title: problem?.title ?? res.statusText ?? `HTTP ${res.status}`,
      detail: problem?.detail,
      retryAfter: Number.isFinite(ra) && res.headers.get("retry-after") !== null ? ra : undefined,
      problem,
    });
  }

  private readRateLimit(res: Response) {
    const limit = res.headers.get("x-ratelimit-limit");
    if (limit === null) return;
    const rem = res.headers.get("x-ratelimit-remaining");
    this.lastRateLimit = {
      limit: limit === "unlimited" ? "unlimited" : Number(limit),
      remaining: rem === null ? null : Number(rem),
      reset: res.headers.get("x-ratelimit-reset"),
    };
  }

  private async json<R>(path: string, query: Query = {}, o?: RequestOptions): Promise<R> {
    const res = await this.send(path, query, "application/json", o);
    return (await res.json()) as R;
  }

  private async text(path: string, query: Query, accept: string, o?: RequestOptions): Promise<string> {
    return (await this.send(path, query, accept, o)).text();
  }

  private async binary(path: string, query: Query, accept: string, o?: RequestOptions): Promise<T.BinaryResponse> {
    const res = await this.send(path, query, accept, o);
    return {
      data: await res.arrayBuffer(),
      contentType: res.headers.get("content-type") ?? accept,
      watermark: res.headers.get("x-watermark"),
    };
  }

  // ---- all plans -----------------------------------------------------

  /** GET /health (no key needed, but the client sends it anyway). */
  health(o?: RequestOptions) {
    return this.json<T.Health>("/health", {}, o);
  }

  /** GET /v1/me: plan, requests used today, daily limit, reset time. */
  me(o?: RequestOptions) {
    return this.json<T.Me>("/v1/me", {}, o);
  }

  /** GET /v1/exercises */
  listExercises(
    params: { bodyPart?: string; target?: string; equipment?: string; page?: number; pageSize?: number; lang?: T.Lang } = {},
    o?: RequestOptions,
  ) {
    return this.json<T.ExerciseList>("/v1/exercises", params, o);
  }

  /** GET /v1/exercises/{id} (id is 4 digits, "0001" to "1324"). */
  getExercise(id: string, params: { bodyweightKg?: number; lang?: T.Lang } = {}, o?: RequestOptions) {
    return this.json<T.ExerciseDetail>(`/v1/exercises/${encodeURIComponent(id)}`, params, o);
  }

  /** GET /v1/exercises/search?q= */
  searchExercises(q: string, params: { page?: number; pageSize?: number; lang?: T.Lang } = {}, o?: RequestOptions) {
    return this.json<T.ExerciseList>("/v1/exercises/search", { q, ...params }, o);
  }

  /** GET /v1/exercises/{id}/related */
  relatedExercises(id: string, params: { lang?: T.Lang } = {}, o?: RequestOptions) {
    return this.json<T.List<T.Exercise>>(`/v1/exercises/${encodeURIComponent(id)}/related`, params, o);
  }

  /** GET /v1/exercises/{id}/alternatives */
  alternatives(id: string, params: { lang?: T.Lang } = {}, o?: RequestOptions) {
    return this.json<T.List<T.Exercise>>(`/v1/exercises/${encodeURIComponent(id)}/alternatives`, params, o);
  }

  /** GET /v1/exercises/{id}/calories */
  calories(id: string, params: { bodyweightKg: number; minutes: number; lang?: T.Lang }, o?: RequestOptions) {
    return this.json<T.CaloriesResult>(`/v1/exercises/${encodeURIComponent(id)}/calories`, params, o);
  }

  /** GET /v1/exercises/{id}/gif. Cache for up to 24 hours, do not store. Needs the key, so fetch it server side. */
  gif(id: string, o?: RequestOptions) {
    return this.binary(`/v1/exercises/${encodeURIComponent(id)}/gif`, {}, "image/gif", o);
  }

  /** WebP still. The trial supports only size 360. */
  image(id: string, size: 360 | 720 | 1080 = 360, o?: RequestOptions) {
    return this.binary(`/v1/exercises/${encodeURIComponent(id)}/image`, { size }, "image/webp", o);
  }

  /** GET /v1/random */
  random(params: { lang?: T.Lang } = {}, o?: RequestOptions) {
    return this.json<T.Exercise & T.LicenseEnvelope>("/v1/random", params, o);
  }

  /** GET /v1/popular: top 50 by usage. */
  popular(params: { lang?: T.Lang } = {}, o?: RequestOptions) {
    return this.json<T.List<T.Exercise>>("/v1/popular", params, o);
  }

  /** GET /v1/workouts */
  listWorkouts(
    params: {
      page?: number;
      pageSize?: number;
      level?: T.Level;
      category?: T.WorkoutCategory;
      maxDurationMinutes?: number;
      equipment?: string;
      lang?: T.Lang;
    } = {},
    o?: RequestOptions,
  ) {
    return this.json<T.Page<T.WorkoutSummary>>("/v1/workouts", params, o);
  }

  /** GET /v1/workouts/{id} */
  getWorkout(id: string, params: { lang?: T.Lang } = {}, o?: RequestOptions) {
    return this.json<T.Workout>(`/v1/workouts/${encodeURIComponent(id)}`, params, o);
  }

  /** GET /v1/programs */
  listPrograms(
    params: { page?: number; pageSize?: number; level?: T.Level; goal?: T.ProgramSummary["goal"]; lang?: T.Lang } = {},
    o?: RequestOptions,
  ) {
    return this.json<T.Page<T.ProgramSummary>>("/v1/programs", params, o);
  }

  /** GET /v1/programs/{id} */
  getProgram(id: string, params: { lang?: T.Lang } = {}, o?: RequestOptions) {
    return this.json<T.Program>(`/v1/programs/${encodeURIComponent(id)}`, params, o);
  }

  /** GET /v1/bodyparts */
  bodyParts(params: { lang?: T.Lang } = {}, o?: RequestOptions) {
    return this.json<T.List<string>>("/v1/bodyparts", params, o);
  }

  /** GET /v1/equipment */
  equipment(params: { lang?: T.Lang } = {}, o?: RequestOptions) {
    return this.json<T.List<string>>("/v1/equipment", params, o);
  }

  /** GET /v1/targets */
  targets(params: { lang?: T.Lang } = {}, o?: RequestOptions) {
    return this.json<T.List<string>>("/v1/targets", params, o);
  }

  // ---- Pro and Scale -------------------------------------------------

  /** GET /v1/workouts/generate (Pro and Scale). Same seed and query give the same workout. */
  generateWorkout(
    params: {
      goal?: T.Goal;
      minutes?: number;
      level?: T.Level;
      equipment?: string | string[];
      focus?: T.Focus;
      avoid?: T.Avoid | T.Avoid[];
      seed?: number;
      lang?: T.Lang;
    } = {},
    o?: RequestOptions,
  ) {
    return this.json<T.GeneratedWorkout>("/v1/workouts/generate", params, o);
  }

  /** GET /v1/exercises/{id}/progressions (Pro and Scale). */
  progressions(id: string, params: { lang?: T.Lang } = {}, o?: RequestOptions) {
    return this.json<T.Progressions>(`/v1/exercises/${encodeURIComponent(id)}/progressions`, params, o);
  }

  /** GET /v1/exercises/{id}/joint-tags (Pro and Scale). */
  jointTags(id: string, o?: RequestOptions) {
    return this.json<T.JointTags>(`/v1/exercises/${encodeURIComponent(id)}/joint-tags`, {}, o);
  }

  // ---- Scale only ----------------------------------------------------

  /** GET /v1/exercises/{id}/cues (Scale): 4 spoken coaching cues, text plus MP3 link. */
  cues(id: string, params: { lang?: T.Lang } = {}, o?: RequestOptions) {
    return this.json<T.Cues>(`/v1/exercises/${encodeURIComponent(id)}/cues`, params, o);
  }

  /** GET /v1/cues/{cueId}.mp3 (Scale). */
  cueAudio(cueId: string, params: { lang?: T.Lang } = {}, o?: RequestOptions) {
    return this.binary(`/v1/cues/${encodeURIComponent(cueId)}.mp3`, params, "audio/mpeg", o);
  }

  /** GET /v1/bodymap/regions (Scale). */
  bodymapRegions(o?: RequestOptions) {
    return this.json<T.BodymapRegions>("/v1/bodymap/regions", {}, o);
  }

  /** GET /v1/exercises/{id}/bodymap.svg (Scale). Returns the SVG text. */
  exerciseBodymapSvg(
    id: string,
    params: { view?: "front" | "back" | "both"; width?: number; primaryColor?: string; secondaryColor?: string; baseColor?: string } = {},
    o?: RequestOptions,
  ) {
    return this.text(`/v1/exercises/${encodeURIComponent(id)}/bodymap.svg`, params, "image/svg+xml", o);
  }

  /** GET /v1/bodymap.svg (Scale): highlight any regions you choose. Region ids come from bodymapRegions(). */
  bodymapSvg(
    params: {
      primary?: string | string[];
      secondary?: string | string[];
      view?: "front" | "back" | "both";
      width?: number;
      primaryColor?: string;
      secondaryColor?: string;
      baseColor?: string;
    } = {},
    o?: RequestOptions,
  ) {
    return this.text("/v1/bodymap.svg", params, "image/svg+xml", o);
  }
}
