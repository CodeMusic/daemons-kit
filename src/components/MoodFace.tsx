// One of the eight mood faces, as a disc with eyes and a mouth. React Native has no SVG of its own and the kit adds no
// native code, so the face is drawn with Views: the disc in the mood's colour, two dots, and the mood's word beneath for
// a screen reader. An app that has react-native-svg may draw FACES' paths instead; the colours and words are the same.
import { Text, View } from "react-native";
import { FACES, INK, type Mood } from "../cast/faces";

const MOUTH: Record<Mood, { w: number; h: number; top: number; curve: "smile" | "frown" | "flat" | "open" }> = {
  glad: { w: 10, h: 5, top: 13, curve: "smile" }, love: { w: 10, h: 5, top: 13, curve: "smile" }, proud: { w: 10, h: 3, top: 14, curve: "smile" },
  wow: { w: 4, h: 5, top: 13, curve: "open" }, ha: { w: 10, h: 6, top: 13, curve: "open" }, sad: { w: 10, h: 4, top: 15, curve: "frown" },
  mad: { w: 10, h: 3, top: 15, curve: "frown" }, yikes: { w: 8, h: 0, top: 16, curve: "flat" },
};

export function MoodFace({ mood, size = 22 }: { mood: Mood; size?: number }) {
  const f = FACES[mood], u = size / 24, m = MOUTH[mood];
  const line = Math.max(1, 1.6 * u);
  return (
    <View accessible accessibilityLabel={f.label} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: f.colour }}>
      {[9, 15].map((x) => (
        <View key={x} style={{ position: "absolute", left: (x - 1.4) * u, top: 8.1 * u, width: 2.8 * u, height: 2.8 * u, borderRadius: 1.4 * u, backgroundColor: INK }} />
      ))}
      <View style={{
        position: "absolute", left: (12 - m.w / 2) * u, top: m.top * u, width: m.w * u, height: Math.max(line, m.h * u),
        backgroundColor: m.curve === "open" ? INK : "transparent",
        borderColor: INK, borderBottomWidth: m.curve === "smile" || m.curve === "flat" ? line : 0, borderTopWidth: m.curve === "frown" ? line : 0,
        borderRadius: m.curve === "flat" ? 0 : (m.w * u) / 2,
      }} />
      <Text style={{ position: "absolute", width: 1, height: 1, opacity: 0 }}>{f.label}</Text>
    </View>
  );
}
