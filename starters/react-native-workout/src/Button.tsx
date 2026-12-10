import { Pressable, Text } from "react-native";
import { s } from "./theme";

export function Button({ label, onPress, ghost, disabled }: { label: string; onPress: () => void; ghost?: boolean; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[s.btn, ghost && s.btnGhost, disabled && { opacity: 0.5 }]}>
      <Text style={ghost ? s.btnGhostText : s.btnText}>{label}</Text>
    </Pressable>
  );
}
