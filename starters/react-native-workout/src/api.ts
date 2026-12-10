// The app talks only to YOUR proxy (see proxy/server.mjs). No API key lives in the app.
const BASE = process.env.EXPO_PUBLIC_PROXY_URL ?? "http://localhost:8787";

export type Exercise = {
  id: string;
  name: string;
  bodyPart: string;
  target: string;
  equipment: string;
  instructions?: string[] | null;
};
export type ExercisePage = { data: Exercise[]; pagination: { page: number; pageSize: number; total: number } };

async function get<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  const qs = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");
  const res = await fetch(`${BASE}${path}${qs ? `?${qs}` : ""}`);
  if (!res.ok) {
    let msg = `${res.status}`;
    try {
      const p = (await res.json()) as { title?: string; detail?: string };
      msg = `${res.status} ${p.detail ?? p.title ?? ""}`.trim();
    } catch {}
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

export const listExercises = (p: { q?: string; bodyPart?: string; equipment?: string; page?: number }) =>
  p.q
    ? get<ExercisePage>("/v1/exercises/search", { q: p.q, page: p.page, pageSize: 20 })
    : get<ExercisePage>("/v1/exercises", { bodyPart: p.bodyPart, equipment: p.equipment, page: p.page, pageSize: 20 });
export const getExercise = (id: string) => get<Exercise>(`/v1/exercises/${id}`);
export const bodyParts = () => get<{ data: string[] }>("/v1/bodyparts").then((r) => r.data);
export const gifUrl = (id: string) => `${BASE}/v1/exercises/${id}/gif`;
