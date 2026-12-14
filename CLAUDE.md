# daemons-kit: working agreement

What every daemon app shares: the cast, the components, the icon frame and the one sign-in. The design is DAEMONS
`docs/superpowers/specs/2026-12-14-daemon-apps-suite-design.md`; the plan is `docs/superpowers/plans/2026-12-14-daemon-apps-suite.md`,
stage 1. Sessions are rooted in DAEMONS: its `CLAUDE.md` binds here too.

- **Public.** Nothing personal, no key, no secret of the game's, nothing of Nintendo's.
- **`src/cast/data/` is written by `tools/copy_daemons.py`; never edit it.** Run `python3 tools/copy_daemons.py --write`
  where daemons-companion and DAEMONS are checked out (`--source`, `--daemons`). A daemon's number never comes to mean
  another daemon: the tool refuses.
- **A look before a component.** What a component draws is worked out in `src/components/looks.ts`, without React, and
  held in snapshots; the `.tsx` only lays it out. Change a look and read the snapshot's diff.
- **No native code** beyond what Expo gives (`expo-secure-store` for the keychain). React, React Native and
  expo-secure-store are the apps' own: peer dependencies here.
- **The site is the only door.** The sign-in talks to the site's `/api/apps/*` (eudaimonia `src/apps.ts`) and nothing else.
- **[LAYOUT.md](LAYOUT.md) is the map.** Keep it true in the same commit as any folder change.
- `npm test` and `npm run typecheck` clean before a commit. Released by tag (`vX.Y.Z` on `main`, pushed); each app moves
  its pin itself, as the apps pin `@daemons/praxis`.
- Tickets are the companion's `C-` ids (app lane), held in Redmine; commit messages cite them.
- DAEMONS is said **DAY-mons**: every line handed to a voice goes through `sayable()`. Every word on a screen is DRAFT.
