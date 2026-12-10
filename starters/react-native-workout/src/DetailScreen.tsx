import { useEffect, useState } from "react";
import { ActivityIndicator, Image, ScrollView, Text } from "react-native";
import { getExercise, gifUrl, type Exercise } from "./api";
import { Button } from "./Button";
import { s } from "./theme";

export function DetailScreen({ id, inWorkout, onToggle, onBack }: { id: string; inWorkout: boolean; onToggle: (e: Exercise) => void; onBack: () => void }) {
  const [e, setE] = useState<Exercise | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    getExercise(id).then(setE).catch((x: Error) => setError(x.message));
  }, [id]);

  return (
    <ScrollView style={s.screen}>
      <Button label="Back" ghost onPress={onBack} />
      {error && <Text style={s.error}>{error}</Text>}
      {!e && !error && <ActivityIndicator />}
      {e && (
        <>
          <Text style={s.h1}>{e.name}</Text>
          <Text style={s.muted}>
            {e.bodyPart} · {e.target} · {e.equipment}
          </Text>
          <Image source={{ uri: gifUrl(e.id) }} style={s.gif} accessibilityLabel={`${e.name} animation`} />
          <Button label={inWorkout ? "Remove from workout" : "Add to workout"} ghost={inWorkout} onPress={() => onToggle(e)} />
          {(e.instructions ?? []).map((t, i) => (
            <Text key={i} style={{ marginVertical: 4 }}>
              {i + 1}. {t}
            </Text>
          ))}
        </>
      )}
    </ScrollView>
  );
}
