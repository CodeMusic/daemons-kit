# daemons-kit

What every DAEMONS app shares, so the suite reads as one family: DAEBOOK, CALLOW SCHOOL, COMMS, PRAXIS, the companion
and the Tiiny app. DAEMONS is said *DAY-mons*. Every word here is a DRAFT.

- **The cast**: all 399 daemons (name, types, entry, words, sprite, a light and a dark palette), each type's colour, the
  eight mood faces and `sayable()`. Copied from the game's sources by `tools/copy_daemons.py`; never edited by hand.
- **Components**: `<Daemon>` (the sprite on its type colour, a ring of its second type, its mood face, its name),
  `<Sheet>` (the house's paper) and `<Board>` (CALLOW SCHOOL's chalk, five lines), `<AppIcon>` (one frame for every app,
  its daemon on its type colour), `<MoreApps>` (the MORE DAEMONS APPS row), `<Empty>` (a daemon doing something, never
  stock art).
- **One sign-in**: sign in once, in any app, with the house site's account. The kept sign-in lives in the iOS keychain
  under one access group every app shares; a second app asks *"Sign in as @name?"* and trades the first app's token for
  its own (each token opens only its own app's part of the site). Signing out signs out of every app.

## Using it

Pin it by tag in the app's `package.json`:

```json
"@daemons/kit": "github:CodeMusic/daemons-kit#v0.1.0"
```

```tsx
import { Daemon, MoreApps } from "@daemons/kit/components";
import { OneSignIn, keychain } from "@daemons/kit/signin";

const signin = new OneSignIn(keychain("TEAMID.com.codemusic.daemons"), fetch, "callow");
```

From v0.2.0 the sign-in also holds what App Review asks of every app: `signin.deleteAccount(password)` (a member's own
account, with the password again, App Review 5.1.1(v)) and `signin.privacyUrl()` (the site's `/privacy`, 5.1.1(i)).

Each app lists the shared group in its entitlements (`app.json`):

```json
"ios": { "entitlements": { "keychain-access-groups": ["$(AppIdentifierPrefix)com.codemusic.daemons"] } }
```

## Working on it

```sh
npm ci
npm test            # the cast, the looks (snapshots), the sign-in, the copy tool's check
npm run typecheck
python3 tools/copy_daemons.py --check --source ../daemons-companion --daemons ../DAEMONS
```

Public: nothing personal, no key, nothing of Nintendo's.
