// <AppIcon> (stage 1.3; DAEBOOK plan 7.3): every app's icon in one frame, its daemon on its type colour. Used in the MORE
// DAEMONS APPS row and to draw each app's icon file at 1024 (the app's own tools render it once; the store wants a PNG).
import { Image, View } from "react-native";
import { spriteOf } from "../cast/sprite";
import { APP_PICTURES } from "../cast/data/apps";
import { iconLook, type AppId } from "./looks";

export function AppIcon({ app, size = 60 }: { app: AppId; size?: number }) {
  const l = iconLook(app, size), src = spriteOf(l.face);
  if (l.picture && APP_PICTURES[l.picture] != null)   // its own picture, frame and all (CALLOW: THE SCHOLAR at the board)
    return <Image accessible accessibilityLabel={l.label} source={APP_PICTURES[l.picture]} style={{ width: l.size, height: l.size, borderRadius: l.corner }} resizeMode="stretch" />;
  return (
    <View accessible accessibilityLabel={l.label} style={{ width: l.size, height: l.size, borderRadius: l.corner, backgroundColor: l.frame, padding: l.frameWidth }}>
      <View style={{ flex: 1, borderRadius: l.corner - l.frameWidth, backgroundColor: l.field, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: l.size * 0.12, backgroundColor: l.band }} />
        {src !== null && <Image source={src} style={{ width: l.spriteSize * 0.84, height: l.spriteSize * 0.84 }} resizeMode="contain" />}
      </View>
    </View>
  );
}
