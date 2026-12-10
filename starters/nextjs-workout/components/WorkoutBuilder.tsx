"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

type Item = { id: string; name: string; target: string };
type Phase = { label: "work" | "rest" | "done"; seconds: number; index: number };

const KEY = "workout-ids";

export function WorkoutBuilder() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [work, setWork] = useState(40);
  const [rest, setRest] = useState(20);
  const [rounds, setRounds] = useState(1);
  const [phase, setPhase] = useState<Phase | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let ids: string[] = [];
    try {
      ids = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    } catch {}
    Promise.all(ids.map((id) => fetch(`/api/exercise/${id}`).then((r) => (r.ok ? (r.json() as Promise<Item>) : null))))
      .then((rows) => setItems(rows.filter((r): r is Item => r !== null)))
      .finally(() => setLoading(false));
  }, []);

  const persist = (next: Item[]) => {
    setItems(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next.map((i) => i.id)));
    } catch {}
  };
  const move = (i: number, d: number) => {
    const n = [...items];
    const j = i + d;
    if (j < 0 || j >= n.length) return;
    [n[i], n[j]] = [n[j]!, n[i]!];
    persist(n);
  };

  // The plan: work, rest, work, rest... for every exercise, repeated for each round. No rest after the last set.
  const steps = useCallback(() => {
    const out: Phase[] = [];
    for (let r = 0; r < rounds; r++)
      items.forEach((_, idx) => {
        out.push({ label: "work", seconds: work, index: idx });
        if (!(r === rounds - 1 && idx === items.length - 1)) out.push({ label: "rest", seconds: rest, index: idx });
      });
    return out;
  }, [items, work, rest, rounds]);

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setPhase(null);
  };
  useEffect(() => stop, []);

  const start = () => {
    const plan = steps();
    if (!plan.length) return;
    let at = 0;
    let left = plan[0]!.seconds;
    setPhase({ ...plan[0]! });
    timer.current = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        at += 1;
        if (at >= plan.length) {
          if (timer.current) clearInterval(timer.current);
          timer.current = null;
          setPhase({ label: "done", seconds: 0, index: items.length - 1 });
          return;
        }
        left = plan[at]!.seconds;
        setPhase({ ...plan[at]!, seconds: left });
      } else {
        setPhase((p) => (p ? { ...p, seconds: left } : p));
      }
    }, 1000);
  };

  if (loading) return <p className="muted">Loading...</p>;
  if (!items.length)
    return (
      <p>
        Your workout is empty. <Link href="/">Pick some exercises</Link>.
      </p>
    );

  const current = phase && phase.label !== "done" ? items[phase.index] : null;
  const total = steps().reduce((s, p) => s + p.seconds, 0);

  return (
    <>
      <div className="row">
        <label>
          Work (s) <input type="number" min={5} max={300} value={work} onChange={(e) => setWork(Number(e.target.value) || 5)} style={{ width: 80 }} />
        </label>
        <label>
          Rest (s) <input type="number" min={0} max={300} value={rest} onChange={(e) => setRest(Number(e.target.value) || 0)} style={{ width: 80 }} />
        </label>
        <label>
          Rounds <input type="number" min={1} max={10} value={rounds} onChange={(e) => setRounds(Math.max(1, Number(e.target.value) || 1))} style={{ width: 70 }} />
        </label>
      </div>
      <p className="muted">
        {items.length} exercises, about {Math.ceil(total / 60)} min.
      </p>

      {!phase && (
        <>
          <ol>
            {items.map((it, i) => (
              <li key={it.id} className="row">
                <Link href={`/exercise/${it.id}`}>{it.name}</Link>
                <span className="muted">{it.target}</span>
                <button className="ghost" onClick={() => move(i, -1)} aria-label="Move up">
                  Up
                </button>
                <button className="ghost" onClick={() => move(i, 1)} aria-label="Move down">
                  Down
                </button>
                <button className="ghost" onClick={() => persist(items.filter((x) => x.id !== it.id))}>
                  Remove
                </button>
              </li>
            ))}
          </ol>
          <button onClick={start}>Start workout</button>
        </>
      )}

      {phase && (
        <div>
          <div className="phase">{phase.label === "done" ? "Done" : phase.label}</div>
          {phase.label !== "done" && <div className="timer">{phase.seconds}</div>}
          {current && (
            <>
              <h2 style={{ textAlign: "center" }}>{current.name}</h2>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="gif" style={{ margin: "0 auto" }} src={`/api/gif/${current.id}`} alt={`${current.name} animation`} width={360} height={360} />
            </>
          )}
          <p style={{ textAlign: "center" }}>
            <button className="ghost" onClick={stop}>
              {phase.label === "done" ? "Back to list" : "Stop"}
            </button>
          </p>
        </div>
      )}
    </>
  );
}
