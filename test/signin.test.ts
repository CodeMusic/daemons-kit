import { beforeEach, describe, expect, test } from "vitest";
import { OneSignIn, SignInRefused, type Fetch, type KeyStore } from "../src/signin/signin";

// one keychain value, shared by every app, and a stand-in for the site's /api/apps/*
let kept: string | null;
const store: KeyStore = { get: async () => kept, set: async (v) => { kept = v; }, remove: async () => { kept = null; } };
let live: Map<string, { name: string; app: string }>, calls: string[], n: number;
const site: Fetch = async (url, init) => {
  const path = url.replace("https://site.example", ""), body = init.body ? JSON.parse(init.body) : {};
  const bearer = init.headers.authorization?.replace("Bearer ", "");
  calls.push(`${path} ${body.app ?? ""}`.trim());
  const answer = (status: number, j: unknown) => ({ status, json: async () => j });
  if (path === "/api/apps/signin") {
    if (body.password !== "right horse battery") return answer(401, { error: "That name and password do not match." });
    const t = `eua_${++n}`;
    live.set(t, { name: body.name, app: body.app });
    return answer(200, { token: t, app: body.app, account: { name: body.name, avatar: 7 } });
  }
  if (path === "/api/apps/handoff") {
    const was = bearer && live.get(bearer);
    if (!was) return answer(401, { error: "Sign in from an app." });
    const t = `eua_${++n}`;
    live.set(t, { name: was.name, app: body.app });
    return answer(200, { token: t, app: body.app });
  }
  if (path === "/api/apps/delete-account") {
    const was = bearer && live.get(bearer);
    if (!was) return answer(401, { error: "Sign in from an app." });
    if (body.password !== "right horse battery") return answer(401, { error: "That password doesn't match." });
    for (const [t, v] of live) if (v.name === was.name) live.delete(t);
    return answer(200, { ok: true });
  }
  if (path === "/api/apps/signout") { if (bearer) live.delete(bearer); return answer(200, { ok: true }); }
  return answer(404, {});
};

beforeEach(() => { kept = null; live = new Map(); calls = []; n = 0; });

describe("one sign-in", () => {
  test("signing in keeps this app's token; a wrong password keeps nothing", async () => {
    const daebook = new OneSignIn(store, site, "daebook");
    await expect(daebook.signIn("https://site.example", "rowan", "wrong")).rejects.toBeInstanceOf(SignInRefused);
    expect(kept).toBeNull();
    const k = await daebook.signIn("https://site.example/", "rowan", "right horse battery");
    expect(k).toMatchObject({ site: "https://site.example", name: "rowan", avatar: 7 });
    expect(await daebook.token()).toBe("eua_1");
  });

  test("a second app finds the sign-in, asks, and on yes has a token of its own", async () => {
    await new OneSignIn(store, site, "daebook").signIn("https://site.example", "rowan", "right horse battery");
    const callow = new OneSignIn(store, site, "callow");
    expect(await callow.token()).toBeNull();
    expect(await callow.found()).toEqual({ name: "rowan", avatar: 7, site: "https://site.example", from: ["daebook"] });
    const k = await callow.useFound();
    expect(k?.tokens.callow).toBe("eua_2");
    expect(k?.tokens.daebook).toBe("eua_1");
    expect(live.get("eua_2")).toEqual({ name: "rowan", app: "callow" });
    expect(await callow.found()).toBeNull();
  });

  test("a token the site no longer knows is let go, and the next is tried", async () => {
    await new OneSignIn(store, site, "daebook").signIn("https://site.example", "rowan", "right horse battery");
    await new OneSignIn(store, site, "comms").useFound();
    live.delete("eua_1");
    const k = await new OneSignIn(store, site, "callow").useFound();
    expect(k?.tokens).toEqual({ comms: "eua_2", callow: "eua_3" });
  });

  test("none alive: nothing kept, sign in again", async () => {
    await new OneSignIn(store, site, "daebook").signIn("https://site.example", "rowan", "right horse battery");
    live.clear();
    expect(await new OneSignIn(store, site, "callow").useFound()).toBeNull();
    expect(kept).toBeNull();
  });

  test("signing out signs out of every app; a visitor's profile stays", async () => {
    const daebook = new OneSignIn(store, site, "daebook");
    await daebook.keepVisitor("https://site.example", { handle: "quiet-fern", avatar: 12, token: "v_1" });
    await daebook.signIn("https://site.example", "rowan", "right horse battery");
    await new OneSignIn(store, site, "callow").useFound();
    await new OneSignIn(store, site, "comms").signOutAll();
    expect(live.size).toBe(0);
    expect(await daebook.token()).toBeNull();
    expect(await new OneSignIn(store, site, "callow").found()).toBeNull();
    expect(await daebook.visitor()).toEqual({ handle: "quiet-fern", avatar: 12, token: "v_1" });
  });

  test("another person signing in ends the last person's tokens", async () => {
    await new OneSignIn(store, site, "daebook").signIn("https://site.example", "rowan", "right horse battery");
    const k = await new OneSignIn(store, site, "callow").signIn("https://site.example", "ash", "right horse battery");
    expect(k.tokens).toEqual({ callow: "eua_2" });
    expect(live.has("eua_1")).toBe(false);
  });

  test("something in the keychain no app wrote is let go", async () => {
    kept = "not json";
    expect(await new OneSignIn(store, site, "daebook").kept()).toBeNull();
    expect(kept).toBeNull();
  });

  test("DELETE MY ACCOUNT asks the password again, then the site and the keychain let every token go; a visitor stays", async () => {
    const comms = new OneSignIn(store, site, "comms");
    await expect(comms.deleteAccount("x")).rejects.toMatchObject({ status: 401 });
    await comms.keepVisitor("https://site.example", { handle: "quiet-fern", avatar: null, token: "v1" });
    await comms.signIn("https://site.example", "rowan", "right horse battery");
    await new OneSignIn(store, site, "callow").useFound();
    expect(await comms.privacyUrl()).toBe("https://site.example/privacy");
    await expect(comms.deleteAccount("wrong")).rejects.toMatchObject({ message: "That password doesn't match." });
    expect(JSON.parse(kept!).tokens.comms).toBeDefined();
    await comms.deleteAccount("right horse battery");
    expect(live.size).toBe(0);
    expect(JSON.parse(kept!)).toMatchObject({ name: "", tokens: {}, visitor: { handle: "quiet-fern" } });
    expect(calls.at(-1)).toBe("/api/apps/delete-account");
  });
});
