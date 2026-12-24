// <Daemon> (stage 1.3): a daemon as every app draws it. The look is daemonLook()'s; this only lays it out.
import { Image, Text, View } from "react-native";
import { spriteOf } from "../cast/sprite";
import type { Mood, Scheme } from "../cast";
import { MoodFace } from "./MoodFace";
import { daemonLook } from "./looks";

export function Daemon(p: { id: number; size?: number; mood?: Mood | null; feeling?: string | null; named?: boolean; scheme?: Scheme }) {
  const l = daemonLook(p.id, p);
  const src = spriteOf(p.id);
  if (!l || src === null) return null;
  return (
    <View accessible accessibilityLabel={l.spoken} style={{ alignItems: "center" }}>
      <View style={{ width: l.size, height: l.size, borderRadius: l.size / 2, backgroundColor: l.disc, borderColor: l.ring, borderWidth: l.ringWidth, alignItems: "center", justifyContent: "center" }}>
        <Image source={src} style={{ width: l.size * 0.86, height: l.size * 0.86 }} resizeMode="contain" />
        {l.face && (
          <View style={{ position: "absolute", right: -l.face.size / 6, bottom: -l.face.size / 6 }}>
            <MoodFace mood={l.face.mood} size={l.face.size} />
          </View>
        )}
      </View>
      {l.name_ && <Text style={{ marginTop: 4, fontWeight: "700", letterSpacing: 1, color: l.name_.colour }}>{l.name_.text}</Text>}
    </View>
  );
}
