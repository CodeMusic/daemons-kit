# Where everything lives

| Path | What |
|---|---|
| `src/index.ts` | everything, for an app that wants it all |
| `src/cast/` | THE CAST: `index.ts` (the 399, type colours, palettes), `faces.ts` (the eight mood faces), `sprite.ts` (a sprite's image source) |
| `src/cast/data/` | written by `tools/copy_daemons.py`, never by hand: `daemons.json`, `sprites/`, `sprites.ts`, `types.json`, `sayable.ts`, and `apps/` + `apps.ts` (an app icon that is a picture of its own, from DAEMONS `gfx/apps/`) |
| `src/components/` | `looks.ts` (what each draws, and THE SUITE: each app, its face, its link), and the components: `Daemon`, `MoodFace`, `Sheet`/`Board`, `AppIcon`, `MoreApps`, `Empty` |
| `src/signin/` | ONE SIGN-IN: `signin.ts` (kept, found, sign in, hand off, sign out of all), `keychain.ts` (the iOS keychain's shared group) |
| `tools/` | `copy_daemons.py`, the cast's copy tool |
| `test/` | the kit's tests; `__snapshots__/` holds the looks |
| `.github/workflows/` | the tests on every push |
