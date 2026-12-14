// The real KeyStore: the iOS keychain, under one access group every daemon app shares. Each app lists the same group in
// its entitlements (app.json: ios.entitlements["keychain-access-groups"] = ["$(AppIdentifierPrefix)com.codemusic.daemons"]),
// and passes it here with the team's prefix, as iOS wants it: "<TEAMID>.com.codemusic.daemons".
import * as SecureStore from "expo-secure-store";
import type { KeyStore } from "./signin";

export const SHARED_GROUP = "com.codemusic.daemons";
const KEY = "daemons.signin";

export function keychain(accessGroup: string): KeyStore {
  const o: SecureStore.SecureStoreOptions = { accessGroup, keychainService: "daemons", keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK };
  return {
    get: () => SecureStore.getItemAsync(KEY, o),
    set: (v) => SecureStore.setItemAsync(KEY, v, o),
    remove: () => SecureStore.deleteItemAsync(KEY, o),
  };
}
