// ONE SIGN-IN (the apps plan, stage 1.4): a person signs in once, in any daemon app, with the site's own account. What is
// kept goes in the iOS keychain under one access group that every app of the developer shares, so a second app finds it
// and asks "Sign in as @name?" before using it; yes trades the first app's token for one of its own (the site's
// POST /api/apps/handoff), since a token opens only its own app's part of the site (eudaimonia src/apps.ts). Signing out
// signs out of every app. A DAEBOOK visitor's handle and avatar travel the same way. Nothing here knows the keychain: it is
// handed a KeyStore (keychain.ts gives the real one), and a fetch, so the tests run without a phone.

/** the site's names for the apps that sign in (eudaimonia src/apps.ts APPS) */
export const SITE_APPS = ["daebook", "callow", "comms", "praxis"] as const;
export type SiteApp = (typeof SITE_APPS)[number];

export type Visitor = { handle: string; avatar: number | null; token: string };
export type Kept = {
  /** the site's address, as the person typed it or the app knows it */
  site: string;
  name: string;
  avatar: number | null;
  /** each app's own token; only the site keeps its hash */
  tokens: Partial<Record<SiteApp, string>>;
  visitor?: Visitor;
};
/** what was signed in as, for the question "Sign in as @name?" */
export type Found = { name: string; avatar: number | null; site: string; from: SiteApp[] };

/** one value in the keychain, shared by every app */
export type KeyStore = { get(): Promise<string | null>; set(value: string): Promise<void>; remove(): Promise<void> };
export type Fetch = (url: string, init: { method: string; headers: Record<string, string>; body?: string }) => Promise<{ status: number; json(): Promise<unknown> }>;

export class SignInRefused extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

const trimSite = (site: string) => site.trim().replace(/\/+$/, "");

export class OneSignIn {
  constructor(private readonly store: KeyStore, private readonly fetch: Fetch, readonly app: SiteApp) {}

  /** what the keychain holds, or null (and a value no app could have written is let go, not trusted) */
  async kept(): Promise<Kept | null> {
    const raw = await this.store.get();
    if (!raw) return null;
    try {
      const k = JSON.parse(raw) as Kept;
      if (typeof k?.site !== "string" || typeof k.name !== "string" || typeof k.tokens !== "object" || !k.tokens) throw new Error();
      return k;
    } catch {
      await this.store.remove();
      return null;
    }
  }

  /** this app's own token, when this app is signed in */
  async token(): Promise<string | null> {
    return (await this.kept())?.tokens[this.app] ?? null;
  }

  /** another app is signed in and this one is not: ask "Sign in as @name?" before useFound() */
  async found(): Promise<Found | null> {
    const k = await this.kept();
    if (!k || k.tokens[this.app]) return null;
    const from = SITE_APPS.filter((a) => k.tokens[a]);
    return from.length ? { name: k.name, avatar: k.avatar, site: k.site, from } : null;
  }

  private async call(site: string, path: string, body: unknown, token?: string) {
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const r = await this.fetch(trimSite(site) + path, { method: "POST", headers, body: JSON.stringify(body) });
    const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
    return { status: r.status, body: j };
  }

  /** signs in with the site's own name and password; keeps the token for this app, beside any other app's */
  async signIn(site: string, name: string, password: string): Promise<Kept> {
    const r = await this.call(site, "/api/apps/signin", { name, password, app: this.app });
    if (r.status !== 200 || typeof r.body.token !== "string") throw new SignInRefused(String(r.body.error ?? "That did not sign in."), r.status);
    const a = (r.body.account ?? {}) as { name?: string; avatar?: number | null };
    const was = await this.kept();
    // another person signing in here: the last person's tokens are not theirs to keep
    const same = was && was.name === a.name && trimSite(was.site) === trimSite(site);
    const k: Kept = { site: trimSite(site), name: String(a.name ?? name), avatar: a.avatar ?? null, tokens: { ...(same ? was.tokens : {}), [this.app]: r.body.token }, visitor: was?.visitor };
    if (was && !same) await this.signOutTokens(was);
    await this.store.set(JSON.stringify(k));
    return k;
  }

  /** the person said yes to "Sign in as @name?": trade another app's token for this app's own. A token the site no longer
   *  knows is let go and the next is tried. Null when none worked (sign in again). */
  async useFound(): Promise<Kept | null> {
    const k = await this.kept();
    if (!k) return null;
    if (k.tokens[this.app]) return k;
    for (const from of SITE_APPS) {
      const t = k.tokens[from];
      if (!t) continue;
      const r = await this.call(k.site, "/api/apps/handoff", { app: this.app }, t);
      if (r.status === 200 && typeof r.body.token === "string") {
        k.tokens[this.app] = r.body.token;
        await this.store.set(JSON.stringify(k));
        return k;
      }
      if (r.status === 401) delete k.tokens[from];
      else throw new SignInRefused(String(r.body.error ?? "That did not sign in."), r.status);
    }
    if (Object.keys(k.tokens).length || k.visitor) await this.store.set(JSON.stringify(k));
    else await this.store.remove();
    return null;
  }

  private async signOutTokens(k: Kept) {
    for (const a of SITE_APPS) {
      const t = k.tokens[a];
      if (t) await this.call(k.site, "/api/apps/signout", {}, t).catch(() => null);   // offline: the token runs out on its own
    }
  }

  /** signs out of every app: each token ended at the site, and the keychain emptied. A visitor's profile stays theirs. */
  async signOutAll(): Promise<void> {
    const k = await this.kept();
    if (!k) return;
    await this.signOutTokens(k);
    if (k.visitor) await this.store.set(JSON.stringify({ site: k.site, name: "", avatar: null, tokens: {}, visitor: k.visitor } satisfies Kept));
    else await this.store.remove();
  }

  /** DELETE MY ACCOUNT (App Review 5.1.1(v); the user, 2026-12-15): a member's own account, with the password again. The site
   *  deletes it and ends every app's token (daemons-eudaimonia POST /api/apps/delete-account); then the keychain lets them
   *  go. A visitor's profile stays theirs. The site never deletes the lead's account from an app. */
  async deleteAccount(password: string): Promise<void> {
    const k = await this.kept(), token = k?.tokens[this.app];
    if (!k || !token) throw new SignInRefused("Sign in first.", 401);
    const r = await this.call(k.site, "/api/apps/delete-account", { password }, token);
    if (r.status !== 200) throw new SignInRefused(String(r.body.error ?? `The site answered ${r.status}.`), r.status);
    if (k.visitor) await this.store.set(JSON.stringify({ site: k.site, name: "", avatar: null, tokens: {}, visitor: k.visitor } satisfies Kept));
    else await this.store.remove();
  }

  /** PRIVACY (App Review 5.1.1(i)): the site's own page, what it keeps and who to write to; null before a site is known */
  async privacyUrl(): Promise<string | null> {
    const k = await this.kept();
    return k ? `${trimSite(k.site)}/privacy` : null;
  }

  /** DAEBOOK's visitor (no account): kept beside the sign-in, so every app shows the same handle and avatar */
  async keepVisitor(site: string, v: Visitor): Promise<void> {
    const k = (await this.kept()) ?? { site: trimSite(site), name: "", avatar: null, tokens: {} };
    await this.store.set(JSON.stringify({ ...k, visitor: v }));
  }
  async visitor(): Promise<Visitor | null> {
    return (await this.kept())?.visitor ?? null;
  }
}
