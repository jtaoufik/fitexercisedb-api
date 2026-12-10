import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { bodyParts, listExercises, type Exercise } from "./api";
import { Button } from "./Button";
import { s } from "./theme";

export function ListScreen({ onOpen, onWorkout, count }: { onOpen: (id: string) => void; onWorkout: () => void; count: number }) {
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [part, setPart] = useState<string | undefined>();
  const [parts, setParts] = useState<string[]>([]);
  const [items, setItems] = useState<Exercise[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    bodyParts().then(setParts).catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    listExercises({ q: query || undefined, bodyPart: part, page })
      .then((r) => {
        if (!live) return;
        setItems((prev) => (page === 1 ? r.data : [...prev, ...r.data]));
        setTotal(r.pagination.total);
      })
      .catch((e: Error) => live && setError(e.message))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [query, part, page]);

  const apply = (nextQuery: string, nextPart: string | undefined) => {
    setItems([]);
    setPage(1);
    setQuery(nextQuery);
    setPart(nextPart);
  };

  return (
    <View style={s.screen}>
      <Text style={s.h1}>Exercises</Text>
      <TextInput style={s.input} placeholder="Search, e.g. squat" value={q} onChangeText={setQ} onSubmitEditing={() => apply(q.trim(), part)} returnKeyType="search" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: 8 }}>
        {["All", ...parts].map((p) => {
          const on = (p === "All" && !part) || p === part;
          return (
            <Pressable key={p} style={[s.chip, on && s.chipOn]} onPress={() => apply(query, p === "All" ? undefined : p)}>
              <Text style={on ? s.btnText : s.title}>{p}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {error && <Text style={s.error}>{error}. Is the proxy running?</Text>}
      <FlatList
        data={items}
        keyExtractor={(e) => e.id}
        renderItem={({ item }) => (
          <Pressable style={s.card} onPress={() => onOpen(item.id)}>
            <Text style={s.title}>{item.name}</Text>
            <Text style={s.muted}>
              {item.target} · {item.equipment}
            </Text>
          </Pressable>
        )}
        onEndReached={() => !loading && items.length < total && setPage((p) => p + 1)}
        ListFooterComponent={loading ? <ActivityIndicator /> : undefined}
      />
      <Button label={`My workout (${count})`} onPress={onWorkout} />
    </View>
  );
}
