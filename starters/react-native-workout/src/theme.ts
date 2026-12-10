import { StyleSheet } from "react-native";

export const c = { bg: "#fafaf8", fg: "#1b1b1b", muted: "#666", card: "#fff", line: "#e4e4df", accent: "#e4572e" };

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg, padding: 16 },
  h1: { fontSize: 24, fontWeight: "700", color: c.fg, marginBottom: 8 },
  muted: { color: c.muted, fontSize: 14 },
  card: { backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 8 },
  title: { fontSize: 16, fontWeight: "600", color: c.fg },
  input: { borderWidth: 1, borderColor: c.line, borderRadius: 8, padding: 10, backgroundColor: c.card, color: c.fg, marginBottom: 8 },
  btn: { backgroundColor: c.accent, borderRadius: 8, paddingVertical: 12, paddingHorizontal: 16, alignItems: "center", marginVertical: 4 },
  btnGhost: { backgroundColor: "transparent", borderWidth: 1, borderColor: c.line },
  btnText: { color: "#fff", fontWeight: "600" },
  btnGhostText: { color: c.fg, fontWeight: "600" },
  chip: { borderWidth: 1, borderColor: c.line, borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12, marginRight: 6, backgroundColor: c.card },
  chipOn: { backgroundColor: c.accent, borderColor: c.accent },
  gif: { width: 280, height: 280, alignSelf: "center", backgroundColor: "#fff", borderRadius: 12, marginVertical: 12 },
  timer: { fontSize: 72, fontWeight: "700", textAlign: "center", color: c.fg },
  phase: { textAlign: "center", textTransform: "uppercase", letterSpacing: 2, color: c.muted },
  error: { color: c.accent, marginVertical: 8 },
});
