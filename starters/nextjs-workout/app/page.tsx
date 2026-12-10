import Link from "next/link";
import { ApiProblem, bodyParts, equipment, hasKey, listExercises, type ExercisePage } from "@/lib/fed";
import { Notice } from "@/components/Notice";

type SP = { q?: string; bodyPart?: string; equipment?: string; page?: string };

export default async function Home({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  if (!hasKey()) {
    return <Notice message="No API key yet. Copy .env.example to .env.local, add your FITEXERCISEDB_API_KEY, and restart." />;
  }
  const page = Math.max(1, Number(sp.page) || 1);
  let result: ExercisePage | null = null;
  let parts: string[] = [];
  let gear: string[] = [];
  let error: string | null = null;
  try {
    [result, parts, gear] = await Promise.all([
      listExercises({ q: sp.q, bodyPart: sp.bodyPart, equipment: sp.equipment, page }),
      bodyParts().then((r) => r.data),
      equipment().then((r) => r.data),
    ]);
  } catch (e) {
    error = e instanceof ApiProblem ? `${e.status} ${e.code}: ${e.message}` : "Could not reach the API.";
  }

  const qs = (n: number) => {
    const p = new URLSearchParams();
    if (sp.q) p.set("q", sp.q);
    if (sp.bodyPart) p.set("bodyPart", sp.bodyPart);
    if (sp.equipment) p.set("equipment", sp.equipment);
    p.set("page", String(n));
    return `/?${p}`;
  };
  const pages = result ? Math.max(1, Math.ceil(result.pagination.total / result.pagination.pageSize)) : 1;

  return (
    <>
      <h1>Exercises</h1>
      <form className="filters" action="/">
        <input name="q" placeholder="Search, e.g. squat" defaultValue={sp.q ?? ""} aria-label="Search" />
        <select name="bodyPart" defaultValue={sp.bodyPart ?? ""} aria-label="Body part">
          <option value="">Any body part</option>
          {parts.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <select name="equipment" defaultValue={sp.equipment ?? ""} aria-label="Equipment">
          <option value="">Any equipment</option>
          {gear.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <button type="submit">Filter</button>
      </form>
      {sp.q && <p className="muted">Search ignores the body part and equipment filters.</p>}
      {error && <Notice message={error} />}
      {result && (
        <>
          <ul className="grid">
            {result.data.map((e) => (
              <li key={e.id} className="card">
                <Link href={`/exercise/${e.id}`}>{e.name}</Link>
                <div className="muted">
                  {e.target} · {e.equipment}
                </div>
              </li>
            ))}
          </ul>
          <div className="pager">
            {page > 1 && <Link href={qs(page - 1)}>Previous</Link>}
            <span className="muted">
              Page {page} of {pages}
            </span>
            {page < pages && <Link href={qs(page + 1)}>Next</Link>}
          </div>
        </>
      )}
    </>
  );
}
