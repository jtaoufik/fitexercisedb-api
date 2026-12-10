// Server-only helper. Imported by server components and route handlers, never by a "use client" file,
// so FITEXERCISEDB_API_KEY is never bundled for the browser.
const BASE = process.env.FITEXERCISEDB_API_URL ?? "https://api.fitexercisedb.com";

export type Exercise = {
  id: string;
  name: string;
  bodyPart: string;
  target: string;
  equipment: string;
  difficulty?: string | null;
  secondaryMuscles?: string[] | null;
  instructions?: string[] | null;
  caloriesPerMinute?: number | null;
};
export type ExercisePage = { data: Exercise[]; pagination: { page: number; pageSize: number; total: number } };

export class ApiProblem extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export const hasKey = () => Boolean(process.env.FITEXERCISEDB_API_KEY);

async function raw(path: string, params: Record<string, string | number | undefined> = {}, accept = "application/json") {
  const key = process.env.FITEXERCISEDB_API_KEY;
  if (!key) throw new ApiProblem(401, "no-key", "FITEXERCISEDB_API_KEY is not set. Copy .env.example to .env.local and add your key.");
  const url = new URL(path, BASE);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  // The terms allow caching API data for up to 24 hours. One hour here.
  const res = await fetch(url, { headers: { Authorization: `Bearer ${key}`, Accept: accept }, next: { revalidate: 3600 } });
  if (!res.ok) {
    let p: { type?: string; title?: string; detail?: string } = {};
    try {
      p = await res.json();
    } catch {}
    throw new ApiProblem(res.status, (p.type ?? "").split("/").pop() || "error", p.detail ?? p.title ?? res.statusText);
  }
  return res;
}

const json = async <T>(path: string, params?: Record<string, string | number | undefined>) => (await raw(path, params)).json() as Promise<T>;

export const listExercises = (p: { bodyPart?: string; equipment?: string; target?: string; q?: string; page?: number }) =>
  p.q
    ? json<ExercisePage>("/v1/exercises/search", { q: p.q, page: p.page, pageSize: 24 })
    : json<ExercisePage>("/v1/exercises", { bodyPart: p.bodyPart, equipment: p.equipment, target: p.target, page: p.page, pageSize: 24 });

export const getExercise = (id: string) => json<Exercise>(`/v1/exercises/${id}`);
export const bodyParts = () => json<{ data: string[] }>("/v1/bodyparts");
export const equipment = () => json<{ data: string[] }>("/v1/equipment");
export const gif = async (id: string) => raw(`/v1/exercises/${id}/gif`, {}, "image/gif");
