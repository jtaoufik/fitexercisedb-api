import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { SafeAreaView } from "react-native";
import type { Exercise } from "./src/api";
import { DetailScreen } from "./src/DetailScreen";
import { ListScreen } from "./src/ListScreen";
import { WorkoutScreen } from "./src/WorkoutScreen";

type Route = { name: "list" } | { name: "detail"; id: string } | { name: "workout" };

export default function App() {
  const [route, setRoute] = useState<Route>({ name: "list" });
  // Kept in memory only. Nothing from the API is written to the device.
  const [workout, setWorkout] = useState<Exercise[]>([]);
  const toggle = (e: Exercise) => setWorkout((w) => (w.some((x) => x.id === e.id) ? w.filter((x) => x.id !== e.id) : [...w, e]));

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <StatusBar style="auto" />
      {route.name === "list" && <ListScreen count={workout.length} onOpen={(id) => setRoute({ name: "detail", id })} onWorkout={() => setRoute({ name: "workout" })} />}
      {route.name === "detail" && <DetailScreen id={route.id} inWorkout={workout.some((x) => x.id === route.id)} onToggle={toggle} onBack={() => setRoute({ name: "list" })} />}
      {route.name === "workout" && <WorkoutScreen items={workout} onRemove={(id) => setWorkout((w) => w.filter((x) => x.id !== id))} onBack={() => setRoute({ name: "list" })} />}
    </SafeAreaView>
  );
}
