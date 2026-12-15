import { describe, expect, it, vi } from "vitest";
import {
  FitExerciseDB,
  NotFoundError,
  PlanRequiredError,
  QuotaExceededError,
  RateLimitedError,
  UnauthorizedError,
  NetworkError,
  FitExerciseDBError,
} from "../src/index.js";

const TEST_KEY = "test-key-not-real";
const E = "https://fitexercisedb.com/errors/";

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" }, ...init });
const problem = (slug: string, status: number, headers: Record<string, string> = {}, extra: object = {}) =>
  new Response(JSON.stringify({ type: E + slug, title: slug, status, ...extra }), {
    status,
    headers: { "content-type": "application/problem+json", ...headers },
  });

function make(responses: Response[] | ((url: string) => Response), opts: object = {}) {
  const queue = Array.isArray(responses) ? [...responses] : null;
  const fetchMock = vi.fn(async (url: string | URL | Request, _init?: RequestInit) => {
    const u = String(url);
    return queue ? (queue.shift() ?? json({})) : (responses as (u: string) => Response)(u);
  });
  const sleep = vi.fn(async (_ms: number) => {});
  const client = new FitExerciseDB({ apiKey: TEST_KEY, fetch: fetchMock as unknown as typeof fetch, sleep, ...opts });
  return { client, fetchMock, sleep };
}
const urlOf = (m: ReturnType<typeof make>["fetchMock"], i = 0) => new URL(String(m.mock.calls[i]![0]));

describe("requests", () => {
  it("sends the bearer key and query params", async () => {
    const { client, fetchMock } = make([json({ data: [], pagination: { page: 1, pageSize: 10, total: 0 } })]);
    await client.listExercises({ bodyPart: "waist", pageSize: 10 });
    const u = urlOf(fetchMock);
    expect(u.pathname).toBe("/v1/exercises");
    expect(u.searchParams.get("bodyPart")).toBe("waist");
    expect(u.searchParams.get("pageSize")).toBe("10");
    const init = fetchMock.mock.calls[0]![1]!;
    expect((init.headers as Record<string, string>).Authorization).toBe(`Bearer ${TEST_KEY}`);
  });

  it("applies the default lang and lets a call override it", async () => {
    const { client, fetchMock } = make([json({}), json({})], { lang: "fr" });
    await client.getExercise("0001");
    await client.getExercise("0001", { lang: "ja" });
    expect(urlOf(fetchMock, 0).searchParams.get("lang")).toBe("fr");
    expect(urlOf(fetchMock, 1).searchParams.get("lang")).toBe("ja");
  });

  it("joins arrays as comma lists for generateWorkout", async () => {
    const { client, fetchMock } = make([json({})]);
    await client.generateWorkout({ goal: "strength", equipment: ["dumbbell", "band"], avoid: ["knee", "floor"], seed: 7 });
    const u = urlOf(fetchMock);
    expect(u.pathname).toBe("/v1/workouts/generate");
    expect(u.searchParams.get("equipment")).toBe("dumbbell,band");
    expect(u.searchParams.get("avoid")).toBe("knee,floor");
    expect(u.searchParams.get("seed")).toBe("7");
  });

  it("covers every v1 path", async () => {
    const seen: string[] = [];
    const { client } = make((u) => {
      seen.push(new URL(u).pathname);
      return json({});
    });
    await client.health();
    await client.me();
    await client.listExercises();
    await client.getExercise("0001");
    await client.searchExercises("squat");
    await client.relatedExercises("0001");
    await client.alternatives("0001");
    await client.calories("0001", { bodyweightKg: 70, minutes: 10 });
    await client.random();
    await client.popular();
    await client.listWorkouts();
    await client.getWorkout("w1");
    await client.listPrograms();
    await client.getProgram("p1");
    await client.bodyParts();
    await client.equipment();
    await client.targets();
    await client.generateWorkout();
    await client.progressions("0001");
    await client.jointTags("0001");
    await client.cues("0001");
    await client.bodymapRegions();
    expect(seen).toEqual([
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
    ]);
  });

  it("returns binary and text bodies", async () => {
    const gif = new Response(new Uint8Array([71, 73, 70]), { headers: { "content-type": "image/gif", "x-watermark": "corner" } });
    const svg = new Response("<svg/>", { headers: { "content-type": "image/svg+xml" } });
    const mp3 = new Response(new Uint8Array([1, 2]), { headers: { "content-type": "audio/mpeg" } });
    const { client, fetchMock } = make([gif, svg, mp3]);
    const g = await client.gif("0001");
    expect(g.watermark).toBe("corner");
    expect(new Uint8Array(g.data)).toEqual(new Uint8Array([71, 73, 70]));
    expect(await client.exerciseBodymapSvg("0001", { view: "front" })).toBe("<svg/>");
    expect((await client.cueAudio("abc")).contentType).toBe("audio/mpeg");
    expect(urlOf(fetchMock, 2).pathname).toBe("/v1/cues/abc.mp3");
  });

  it("records rate-limit headers", async () => {
    const { client } = make([json({}, { headers: { "x-ratelimit-limit": "100", "x-ratelimit-remaining": "99", "x-ratelimit-reset": "2026-12-11T00:00:00.000Z" } })]);
    await client.me();
    expect(client.lastRateLimit).toEqual({ limit: 100, remaining: 99, reset: "2026-12-11T00:00:00.000Z" });
  });
});

describe("errors", () => {
  it("maps plan-required with the problem type", async () => {
    const { client, fetchMock } = make([problem("plan-required", 403, {}, { detail: "Pro plan required" })]);
    const err = await client.generateWorkout().catch((e) => e);
    expect(err).toBeInstanceOf(PlanRequiredError);
    expect(err).toBeInstanceOf(FitExerciseDBError);
    expect(err.code).toBe("plan-required");
    expect(err.type).toBe(E + "plan-required");
    expect(err.status).toBe(403);
    expect(err.detail).toBe("Pro plan required");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("maps 401 and 404", async () => {
    const { client } = make([problem("unauthorized", 401), problem("not-found", 404)]);
    expect(await client.me().catch((e) => e)).toBeInstanceOf(UnauthorizedError);
    expect(await client.getExercise("9999").catch((e) => e)).toBeInstanceOf(NotFoundError);
  });

  it("wraps network failures", async () => {
    const f = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    const client = new FitExerciseDB({ apiKey: TEST_KEY, fetch: f as unknown as typeof fetch });
    const err = await client.me().catch((e) => e);
    expect(err).toBeInstanceOf(NetworkError);
    expect(err.code).toBe("network");
  });

  it("copes with a non-JSON error body", async () => {
    const { client } = make([new Response("bad gateway", { status: 502, statusText: "Bad Gateway" })]);
    const err = await client.me().catch((e) => e);
    expect(err).toBeInstanceOf(FitExerciseDBError);
    expect(err.status).toBe(502);
    expect(err.code).toBe("unknown");
  });
});

describe("retry", () => {
  it("retries a burst 429 using Retry-After, then succeeds", async () => {
    const { client, fetchMock, sleep } = make([problem("rate-limited", 429, { "retry-after": "2" }), json({ tier: "free" })]);
    expect(await client.me()).toEqual({ tier: "free" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(2000);
  });

  it("gives up after 3 retries (4 calls)", async () => {
    const burst = () => problem("rate-limited", 429, { "retry-after": "1" });
    const { client, fetchMock, sleep } = make([burst(), burst(), burst(), burst(), burst()]);
    const err = await client.me().catch((e) => e);
    expect(err).toBeInstanceOf(RateLimitedError);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(sleep).toHaveBeenCalledTimes(3);
  });

  it("never retries quota-exceeded", async () => {
    const { client, fetchMock, sleep } = make([problem("quota-exceeded", 429, { "retry-after": "3600" })]);
    const err = await client.me().catch((e) => e);
    expect(err).toBeInstanceOf(QuotaExceededError);
    expect(err.retryAfter).toBe(3600);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });

  it("does not wait for an absurd burst Retry-After", async () => {
    const { client, fetchMock } = make([problem("rate-limited", 429, { "retry-after": "999" })]);
    expect(await client.me().catch((e) => e)).toBeInstanceOf(RateLimitedError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("maxRetries: 0 disables retry", async () => {
    const { client, fetchMock } = make([problem("rate-limited", 429, { "retry-after": "1" })], { maxRetries: 0 });
    await client.me().catch(() => {});
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

it("fetches a WebP image at the requested size", async () => {
  const {client, fetchMock} = make([new Response("webp", {headers: {"content-type": "image/webp"}})]);
  const result = await client.image("0549", 720);
  expect(urlOf(fetchMock).pathname).toBe("/v1/exercises/0549/image");
  expect(urlOf(fetchMock).searchParams.get("size")).toBe("720");
  expect(result.contentType).toBe("image/webp");
});
