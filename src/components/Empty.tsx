// <Empty> (stage 1.3): an empty list shows the app's daemon doing something, on the house's paper (or the board).
import { Text } from "react-native";
import { Daemon } from "./Daemon";
import { Sheet } from "./Sheet";
import { emptyLook, sheetLook, type AppId } from "./looks";

export function Empty({ here, place, words }: { here: AppId; place: string; words: string }) {
  const l = emptyLook(here, place, words), ink = sheetLook(l.sheet).ink;
  return (
    <Sheet kind={l.sheet}>
      <Daemon id={l.face} size={96} named={false} />
      <Text style={{ color: ink, textAlign: "center", marginTop: 8, fontStyle: "italic" }}>{l.doing}</Text>
      <Text style={{ color: ink, textAlign: "center", marginTop: 4 }}>{l.words}</Text>
    </Sheet>
  );
}
