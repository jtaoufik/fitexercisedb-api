import { ApiProblem, getExercise } from "@/lib/fed";

// Small JSON for the workout page: name and muscles only. The key stays here.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{4}$/.test(id)) return Response.json({ error: "Bad id" }, { status: 400 });
  try {
    const e = await getExercise(id);
    return Response.json({ id: e.id, name: e.name, target: e.target, equipment: e.equipment }, { headers: { "Cache-Control": "private, max-age=3600" } });
  } catch (err) {
    const status = err instanceof ApiProblem ? err.status : 502;
    return Response.json({ error: "Unavailable" }, { status });
  }
}
