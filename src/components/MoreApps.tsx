// <MoreApps> (stage 1.3; DAEBOOK plan 7.3): the MORE DAEMONS APPS row. An app on the phone opens by its link; one that is
// not opens its store page; one with neither yet says so.
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { AppIcon } from "./AppIcon";
import { moreAppsLook, suiteApp, type AppId } from "./looks";

async function open(id: AppId, store: string | null) {
  const own = suiteApp(id).scheme;
  if (await Linking.canOpenURL(own).catch(() => false)) return Linking.openURL(own);
  if (store) return Linking.openURL(store);
}

export function MoreApps({ here }: { here: AppId }) {
  const l = moreAppsLook(here);
  return (
    <View>
      <Text style={{ fontWeight: "700", letterSpacing: 1.5, marginBottom: 8 }}>{l.title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {l.apps.map((a) => (
          <Pressable key={a.id} accessibilityRole="button" accessibilityLabel={`${a.name}: ${a.says}`} disabled={a.open === "soon"}
            onPress={() => void open(a.id, a.url)} style={{ width: 92, marginRight: 12, alignItems: "center", opacity: a.open === "soon" ? 0.5 : 1 }}>
            <AppIcon app={a.id} size={60} />
            <Text numberOfLines={2} style={{ marginTop: 6, fontSize: 11, fontWeight: "700", textAlign: "center" }}>{a.name}</Text>
            {a.open === "soon" && <Text style={{ fontSize: 10 }}>soon</Text>}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
