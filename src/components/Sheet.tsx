// <Sheet> (stage 1.3): the house's paper, or CALLOW SCHOOL's chalk board. A board shows at most five lines of chalk.
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import type { Scheme } from "../cast";
import { boardLines, sheetLook, type SheetKind } from "./looks";

export function Sheet(p: { kind?: SheetKind; scheme?: Scheme; children?: ReactNode }) {
  const l = sheetLook(p.kind ?? "paper", p.scheme);
  return (
    <View style={{ backgroundColor: l.bg, borderColor: l.edge, borderWidth: l.kind === "board" ? 6 : 1, borderRadius: l.radius, padding: l.padding }}>
      {p.children}
    </View>
  );
}

/** the board: the topic in five short lines of chalk */
export function Board(p: { lines: readonly string[] }) {
  const l = sheetLook("board");
  return (
    <Sheet kind="board">
      {boardLines(p.lines).map((line, i) => (
        <Text key={i} style={{ color: l.ink, fontSize: 20, lineHeight: 30, fontStyle: "italic", borderBottomColor: l.rule, borderBottomWidth: 1 }}>{line}</Text>
      ))}
    </Sheet>
  );
}
