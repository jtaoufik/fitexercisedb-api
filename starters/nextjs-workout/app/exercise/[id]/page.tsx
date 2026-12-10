import Link from "next/link";
import { notFound } from "next/navigation";
import { ApiProblem, getExercise, hasKey, type Exercise } from "@/lib/fed";
import { AddToWorkout } from "@/components/AddToWorkout";
import { Notice } from "@/components/Notice";

export default async function ExercisePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{4}$/.test(id)) notFound();
  if (!hasKey()) return <Notice message="No API key yet. Copy .env.example to .env.local and add your FITEXERCISEDB_API_KEY." />;
  let e: Exercise;
  try {
    e = await getExercise(id);
  } catch (err) {
    if (err instanceof ApiProblem && err.status === 404) notFound();
    return <Notice message={err instanceof ApiProblem ? `${err.status} ${err.code}: ${err.message}` : "Could not reach the API."} />;
  }
  return (
    <>
      <p>
        <Link href="/">Back</Link>
      </p>
      <h1>{e.name}</h1>
      <p className="muted">
        {e.bodyPart} · {e.target} · {e.equipment}
        {e.difficulty ? ` · ${e.difficulty}` : ""}
      </p>
      {/* The GIF goes through our own route so the key never reaches the browser. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="gif" src={`/api/gif/${e.id}`} alt={`${e.name} animation`} width={360} height={360} />
      <p>
        <AddToWorkout id={e.id} />
      </p>
      {e.secondaryMuscles && e.secondaryMuscles.length > 0 && <p>Also works: {e.secondaryMuscles.join(", ")}</p>}
      {e.instructions && (
        <ol>
          {e.instructions.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      )}
    </>
  );
}
