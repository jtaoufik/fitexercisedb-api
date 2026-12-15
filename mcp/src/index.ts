#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const BASE = process.env.FITEXERCISEDB_API_URL ?? "https://api.fitexercisedb.com";
const LANGS = ["en", "fr", "es", "pt", "zh", "ja", "de", "it", "tr", "ru", "ar", "ko"] as const;
const lang = z.enum(LANGS).optional().describe(`Response locale (${LANGS.join(", ")}). Default en. Missing translations fall back to English.`);

type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };

const ok = (data: unknown): ToolResult => ({
  content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
});
const fail = (message: string, extra?: unknown): ToolResult => ({
  isError: true,
  content: [{ type: "text", text: JSON.stringify({ error: message, ...(extra ? { details: extra } : {}) }, null, 2) }],
});

/** Call the real API. Turns problem+json errors into a message an assistant can act on. */
async function call(
  path: string,
  params: Record<string, string | number | undefined>,
  /** Plan named in a 403 plan-required message. Pro for generate and progressions. */
  plan: { name: string; price: string } = { name: "Pro", price: "$29/month" },
): Promise<ToolResult> {
  const key = process.env.FITEXERCISEDB_API_KEY;
  if (!key) {
    return fail(
      "FITEXERCISEDB_API_KEY is not set. Start the 7-day trial at https://fitexercisedb.com/en/pricing to get a key, then set it in the MCP server environment.",
    );
  }
  const url = new URL(path, BASE);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  let res: Response;
  try {
    res = await fetch(url, { headers: { Authorization: `Bearer ${key}`, Accept: "application/json" } });
  } catch (e) {
    return fail(`Could not reach the FitExerciseDB API: ${(e as Error).message}`);
  }
  const text = await res.text();
  let body: any = null;
  try {
    body = JSON.parse(text);
  } catch {
    /* not JSON */
  }
  if (res.ok) return body === null ? fail("The API returned a non-JSON response.", text.slice(0, 300)) : ok(body);

  const title: string = body?.title ?? res.statusText;
  const detail: string | undefined = body?.detail;
  const type: string = body?.type ?? "";
  if (res.status === 403 && type.endsWith("/plan-required")) {
    return fail(
      `This needs the ${plan.name} plan (${plan.price}) or higher. ${detail ?? ""} Upgrade at https://fitexercisedb.com/en/pricing`.trim(),
      { status: 403, code: "plan-required" },
    );
  }
  if (res.status === 401) return fail("The API key is missing or invalid (401). Check FITEXERCISEDB_API_KEY.", { status: 401 });
  if (res.status === 429 && type.endsWith("/quota-exceeded")) {
    return fail(
      `Daily result limit reached (429). It resets at 00:00 UTC${res.headers.get("retry-after") ? ` (in ${res.headers.get("retry-after")} seconds)` : ""}. Do not retry before then.`,
      { status: 429, code: "quota-exceeded" },
    );
  }
  if (res.status === 429) {
    const retry = res.headers.get("retry-after");
    return fail(`Rate limit reached (429). ${retry ? `Retry after ${retry} seconds.` : "The daily limit resets at 00:00 UTC."}`, {
      status: 429,
      title,
    });
  }
  return fail(`${res.status} ${title}${detail ? `: ${detail}` : ""}`, { status: res.status });
}

const server = new McpServer({ name: "fitexercisedb", version: "0.2.0" });

server.registerTool(
  "search_exercises",
  {
    title: "Search exercises",
    description: "Full-text search across exercise name, target muscle and equipment. Returns a paginated list. Available on every plan.",
    inputSchema: {
      q: z.string().min(1).describe("Search text, for example 'squat' or 'dumbbell shoulder'."),
      lang,
      page: z.number().int().min(1).optional().describe("Page number, default 1."),
      pageSize: z.number().int().min(1).max(100).optional().describe("Results per page. Each item uses one result. Trial maximum 20, paid maximum 100."),
    },
  },
  async ({ q, lang, page, pageSize }) => call("/v1/exercises/search", { q, lang, page, pageSize }),
);

server.registerTool(
  "get_exercise",
  {
    title: "Get one exercise",
    description:
      "One exercise by id (0001 to 1324) with instructions, MET, alternatives and links. Pass bodyweightKg to add calories per minute for that person.",
    inputSchema: {
      id: z.string().regex(/^\d{4}$/, "Four digits, for example 0001").describe("Exercise id, four digits."),
      lang,
      bodyweightKg: z.number().min(30).max(250).optional().describe("Optional bodyweight in kg (30 to 250)."),
    },
  },
  async ({ id, lang, bodyweightKg }) => call(`/v1/exercises/${id}`, { lang, bodyweightKg }),
);

server.registerTool(
  "list_exercises",
  {
    title: "List exercises",
    description:
      "Paginated list of exercises, filtered by bodyPart, target muscle and/or equipment. Filter values are English: use list_taxonomy to see them.",
    inputSchema: {
      bodyPart: z.string().optional().describe("English body part, for example 'waist'."),
      target: z.string().optional().describe("English target muscle, for example 'abs'."),
      equipment: z.string().optional().describe("English equipment, for example 'body weight'."),
      lang,
      page: z.number().int().min(1).optional().describe("Page number, default 1."),
      pageSize: z.number().int().min(1).max(100).optional().describe("Results per page. Each item uses one result. Trial maximum 20, paid maximum 100."),
    },
  },
  async ({ bodyPart, target, equipment, lang, page, pageSize }) =>
    call("/v1/exercises", { bodyPart, target, equipment, lang, page, pageSize }),
);

server.registerTool(
  "list_taxonomy",
  {
    title: "List body parts, equipment or target muscles",
    description: "The valid values for the bodyPart, equipment and target filters.",
    inputSchema: {
      kind: z.enum(["bodyparts", "equipment", "targets"]).describe("Which list to return."),
      lang,
    },
  },
  async ({ kind, lang }) => call(`/v1/${kind}`, { lang }),
);

server.registerTool(
  "calories",
  {
    title: "Estimate calories burned",
    description: "Estimated kcal for an exercise: MET x bodyweight x duration.",
    inputSchema: {
      id: z.string().regex(/^\d{4}$/, "Four digits, for example 0001").describe("Exercise id, four digits."),
      bodyweightKg: z.number().min(30).max(250).describe("Bodyweight in kg (30 to 250)."),
      minutes: z.number().min(1).max(600).describe("Duration in minutes (1 to 600)."),
    },
  },
  async ({ id, bodyweightKg, minutes }) => call(`/v1/exercises/${id}/calories`, { bodyweightKg, minutes }),
);

server.registerTool(
  "generate_workout",
  {
    title: "Generate a workout",
    description:
      "Pro and Scale plans. Builds a complete workout (warm-up, main sets, cool-down) from a goal, session length, level, equipment and joints to spare. Same seed and inputs give the same workout. Rule-based guidance, not medical advice. Other plans get a plan-required error.",
    inputSchema: {
      goal: z.enum(["strength", "hypertrophy", "endurance", "fatloss", "mobility"]).optional().describe("Default hypertrophy."),
      minutes: z.number().int().min(10).max(120).optional().describe("Session length, 10 to 120. Default 45."),
      level: z.enum(["beginner", "intermediate", "advanced"]).optional().describe("Default intermediate."),
      equipment: z.string().optional().describe("Comma-separated equipment the user has, for example 'dumbbell,band'. Body weight is always allowed."),
      focus: z.enum(["full", "upper", "lower", "push", "pull", "core"]).optional().describe("Default full."),
      avoid: z.string().optional().describe("Comma-separated, from: knee, shoulder, lowerBack, jumping, floor."),
      seed: z.number().int().optional().describe("Repeat a workout: same seed and inputs, same result."),
      lang,
    },
  },
  async ({ goal, minutes, level, equipment, focus, avoid, seed, lang }) =>
    call("/v1/workouts/generate", { goal, minutes, level, equipment, focus, avoid, seed, lang }),
);

server.registerTool(
  "progressions",
  {
    title: "Easier and harder variations",
    description:
      "Pro and Scale plans. Up to 3 easier and 3 harder variations of the same movement for an exercise id. Other plans get a plan-required error.",
    inputSchema: {
      id: z.string().regex(/^\d{4}$/, "Four digits, for example 0001").describe("Exercise id, four digits."),
      lang,
    },
  },
  async ({ id, lang }) => call(`/v1/exercises/${id}/progressions`, { lang }),
);

await server.connect(new StdioServerTransport());
