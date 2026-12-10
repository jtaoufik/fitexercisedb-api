"use client";
import { useEffect, useState } from "react";

const KEY = "workout-ids";
const read = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
};

// Only exercise ids are kept in the browser. Names and GIFs are fetched again through the server routes.
export function AddToWorkout({ id }: { id: string }) {
  const [inList, setInList] = useState(false);
  useEffect(() => setInList(read().includes(id)), [id]);
  const toggle = () => {
    const ids = read();
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
    setInList(next.includes(id));
  };
  return (
    <button onClick={toggle} className={inList ? "ghost" : undefined}>
      {inList ? "Remove from workout" : "Add to workout"}
    </button>
  );
}
