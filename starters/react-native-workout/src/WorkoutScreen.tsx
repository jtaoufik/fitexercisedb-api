import { useEffect, useRef, useState } from "react";
import { Image, ScrollView, Text, View } from "react-native";
import { gifUrl, type Exercise } from "./api";
import { Button } from "./Button";
import { s } from "./theme";

type Phase = { label: "work" | "rest" | "done"; seconds: number; index: number };
const WORK = 40;
const REST = 20;

export function WorkoutScreen({ items, onRemove, onBack }: { items: Exercise[]; onRemove: (id: string) => void; onBack: () => void }) {
  const [phase, setPhase] = useState<Phase | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setPhase(null);
  };
  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);

  const start = () => {
    const plan: Phase[] = [];
    items.forEach((_, index) => {
      plan.push({ label: "work", seconds: WORK, index });
      if (index < items.length - 1) plan.push({ label: "rest", seconds: REST, index });
    });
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
      }
      const p = plan[at]!;
      setPhase({ ...p, seconds: left });
    }, 1000);
  };

  const current = phase && phase.label !== "done" ? items[phase.index] : undefined;

  if (phase) {
    return (
      <View style={s.screen}>
        <Text style={s.phase}>{phase.label}</Text>
        {phase.label !== "done" && <Text style={s.timer}>{phase.seconds}</Text>}
        {current && (
          <>
            <Text style={[s.h1, { textAlign: "center" }]}>{current.name}</Text>
            <Image source={{ uri: gifUrl(current.id) }} style={s.gif} />
          </>
        )}
        <Button label={phase.label === "done" ? "Back to list" : "Stop"} ghost onPress={stop} />
      </View>
    );
  }

  return (
    <ScrollView style={s.screen}>
      <Button label="Back" ghost onPress={onBack} />
      <Text style={s.h1}>My workout</Text>
      <Text style={s.muted}>
        {WORK}s work, {REST}s rest, in this order.
      </Text>
      {items.length === 0 && <Text style={{ marginVertical: 16 }}>Empty. Add exercises from their detail page.</Text>}
      {items.map((e) => (
        <View key={e.id} style={s.card}>
          <Text style={s.title}>{e.name}</Text>
          <Text style={s.muted}>{e.target}</Text>
          <Button label="Remove" ghost onPress={() => onRemove(e.id)} />
        </View>
      ))}
      <Button label="Start workout" onPress={start} disabled={items.length === 0} />
    </ScrollView>
  );
}
