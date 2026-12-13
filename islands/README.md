# FAITH

Sign in, review your accounts and explore creators in the feed, directory and islands. The app uses plain HTML, Node.js 24, a SQLite file and a 3D scene behind the glass. The shared six modules live in `engine.mjs`. See the [Phase 2 contract](../docs/coordination/API-CONTRACT.md) for examples.

## Start

```sh
node islands/server.mjs
```

On Windows, `start-faith.cmd` in the main folder does the same and opens the browser. On macOS and Linux use the command above from the main folder.

1. Open http://127.0.0.1:4318.
2. Choose **Create account**. Any email works, because nothing is sent to it. The password needs 12 characters. It cannot be recovered, so keep it in a password manager.
3. Choose **Explore creators** for the Feed, or **I’m a creator** for My space. An explorer can set up a profile later. Consent for processing is separate from listing an island.
4. In **My space** add each account, format and distribution separately. Add genres and a named example, anonymous counts or an authorised local reply file. **Edit account** changes a handle or genres in place. Confirm that a renamed handle belongs to the same account. For a different account use **Add account**. Preview and save rules separately for each series.
5. Open **Creators** for the examples and **Member islands** for profiles shared by signed-in users. **Islands** retains the original 3D map. Open an example and choose **View analysis**.
6. notOcto is the historical channel. **Open the report** shows its figures. For the fictional-only demo with 38 member profiles, use `node islands/walkthrough.mjs` and http://127.0.0.1:4319/#create. Use invented details and Ctrl+C to stop.

The first start creates `faith-data/faith.sqlite` and imports the 20 fictional creators. Later starts never import again, so edits and deletions stay. You stay signed in for seven days or until you sign out.

The private career description follows the saved primary series. With several accounts it names the primary handle for a measured comparison, even while you inspect another series. Fictional activity cannot supply that statement. A shared card uses only declared profile details, platforms, genres and the chosen island. The [calculation guide](../docs/analytical-validation.md) explains the optional comparison for replies with a source disclosure.

## Settings

Phase 3 adds [creator tools](../docs/creator-tools.md) and a [private studio API](../docs/coordination/PHASE-3.md). The portable backup retains saved topic files as reviewed aggregates, island requests, notifications, opted-in partnerships and their private messages. Keep the backup private. Restore it to a new folder. Opening the upgraded database in Phase 2 is unsupported. The original source folder stays usable if it has its own Phase 2 database.

Set these as environment variables, or copy `.env.example` to `.env` and start with `node --env-file=.env islands/server.mjs`. The Windows launcher reads `.env` by itself.

| Variable | Meaning |
| --- | --- |
| `FAITH_DATA_DIR` | The data folder. The default is `faith-data` in this repository. It may not be inside `islands/public`. |
| `HOST`, `PORT` | The address to listen on, `127.0.0.1` and `4318` by default. |
| `FAITH_ORIGIN` | The https address of a deployment. Needed as soon as other devices connect. |
| `FAITH_REGISTRATION` | `on` or `off`. Without it, accounts can be created only on this computer and only without `FAITH_ORIGIN`. |
| `FAITH_TRUST_PROXY` | `on` when your own reverse proxy sets `X-Forwarded-For`. |
| `FAITH_PROVIDER_FILE` | Optional path to an external dotenv file, parsed only to check local field presence. Login and live reads from providers are disabled. |
| `FAITH_FICTIONAL_ONLY` | Set to `on` with a fresh directory for a fictional walkthrough. This excludes the historical channel and its reports. |

Plain HTTP works on this computer only, so that no password crosses a network in the clear. `HOST=0.0.0.0` without `FAITH_ORIGIN` is refused. To try the app on a phone, put an HTTPS proxy or tunnel in front of it and set `FAITH_ORIGIN`.

## Move to another PC

Make the backup on the first PC. The app may keep running.

```sh
node islands/backup.mjs "D:/faith move"
```

Without a folder it writes to `faith-backups/` with the date in the name. If you use a `.env` file, add `--env-file=.env` after `node`. The command copies the database with SQLite's own backup, removes all sessions, checks the result and takes along local pictures that the data refers to. It refuses a folder that already has something in it.

On the second PC, with the same version of the app:

1. Stop FAITH with Ctrl+C if it is running.
2. Move the backup folder there privately, such as on a USB stick. It holds email addresses and password hashes, so do not send it through a public link.
3. Start with that folder. Nothing there is overwritten.

Windows PowerShell:

```powershell
$env:FAITH_DATA_DIR = "D:\faith move"; node islands/server.mjs
```

macOS and Linux:

```sh
FAITH_DATA_DIR="/media/usb/faith move" node islands/server.mjs
```

4. Sign in with the same email and password. Everybody has to sign in again.

To use it as the default folder, copy it to `faith-data` in the repository, but only if there is no `faith-data` there yet. If there is one, rename it first. Merging two folders is not possible.

Each copy is a snapshot. What changes on one PC does not reach the other. Do not copy `faith.sqlite` by hand while the app runs, and do not keep the folder in a synced or shared drive. Several PCs that need the same live data should open one hosted app.

## Deploy one instance

The app's production entry point is `islands/server.mjs`. `.env.production.example` contains the settings for `https://faith.adv.ro` on port `3004`; copy it to `.env.production` on the host and use Node.js 24:

```sh
node --env-file=.env.production islands/server.mjs
```

`HOST=0.0.0.0` makes the listener reachable from a proxy in another container or host. If the proxy is on the same host, `HOST=127.0.0.1` is narrower and also works. In either case, firewall port `3004` so only the proxy can reach it. Point `FAITH_DATA_DIR` at a writable persistent volume when the default `faith-data/` directory is not persistent.

No reverse-proxy, process-manager or hosting configuration is present in this repository. Configure the existing host to route only `faith.adv.ro` to this process on port `3004`, preserve the request `Host` and browser `Origin`, and terminate HTTPS there. Set DNS for `faith.adv.ro` to the proxy/hosting endpoint and provision a TLS certificate for that hostname. Keep this as a separate hostname rule; do not change another site's virtual host or shared listener. The client uses root-relative `/api/...` requests and asset URLs, so forward paths unchanged and serve it at `/`, not a subpath.

`FAITH_ORIGIN=https://faith.adv.ro` is the app's public origin and the value checked for same-origin API writes. The current app configures no external OAuth callback URLs or separate CORS allowlist; provider configuration only reports local setting presence.

For an existing Nginx reverse proxy, this is a separate virtual host example. Replace the certificate paths with the paths provided by the host; it does not require changing any other site:

```nginx
server {
    listen 80;
    server_name faith.adv.ro;
    return 301 https://faith.adv.ro$request_uri;
}

server {
    listen 443 ssl;
    server_name faith.adv.ro;
    ssl_certificate     /path/to/faith.adv.ro/fullchain.pem;
    ssl_certificate_key /path/to/faith.adv.ro/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3004;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }
}
```

The production example sets `FAITH_REGISTRATION=on`. Anyone who can reach the site can choose **Create account** below **Sign in**. On an existing host, update this setting in the active environment or `.env.production` and restart the app. Updating the example alone leaves the running site unchanged. To close signups, set `FAITH_REGISTRATION=off` and restart. Existing accounts can still sign in.

`FAITH_ORIGIN` enables the HTTPS-only origin check and secure session cookie. Use `FAITH_TRUST_PROXY=on` only when the proxy sets or appends `X-Forwarded-For` as in the example.

- Do not start a second process on the same volume. Sign-in limits are counted in memory.
- A password check takes 128 MB for a moment and two run at once, so leave about 512 MB for the app.

## What is stored

| Table | Holds |
| --- | --- |
| `users` | Email and scrypt hash, with its salt and parameters |
| `sessions` | SHA-256 digest of each session token, with its expiry |
| `creators` | The editable columns, and the roster record as it was imported |
| `creator_datasets` | The full event log of each creator, exactly as in `data/synthetic-creators` |
| `creator_summaries` | Default results for the filters, computed again when a log or the engine changes |
| `creator_islands` | Region, place and theme of an island. Optional: a creator without one stays in the list |
| `schema_migrations`, `seeds` | Which versions were applied and which import is done |
| `workspaces`, `channels` | Explicit consent, profile and owner-scoped account, format, distribution and genres |
| `channel_evidence` | One replaceable snapshot per series with cached calculation. Available only to the owner. |
| `member_cards`, `member_topics`, `follows` | Optional shared card, platform and genre lookup and private follow relationships |
| `forum_posts`, `forum_likes`, `forum_reviews` | Account posts and reactions, kept apart from the scripted examples |
| `forum_receipts` | Per-account retry identifiers for avoiding duplicate posts |

Previews are temporary. Saving rules replaces the previous review for that series. Clearing a report removes its stored input and result. Unlisting removes the card, incoming follows, shared posts and shared reviews. Withdrawal also removes the workspace, series, outgoing follows and private Forum data while retaining the login. Backups are separate private copies. Withdrawal cannot update backups already made. To change tables, append a migration to `migrations.mjs`.

## API

All JSON responses and reports use no-store. Only public assets use revalidation and compressed text. A `POST` needs `Content-Type: application/json`, the header `X-FAITH-Request: 1` and the `Origin` of the app.

| Route | Result |
| --- | --- |
| `POST /api/auth/register` | `{email, password, role?}`. Creates the account and signs in. |
| `GET` or `POST /api/workspace` | Read or change your private series, evidence and listing. |
| `POST /api/workspace/review` | Preview different rules on an owned example, fictional log or locally counted file. |
| `GET /api/members` and `POST /api/members/follow` | Find consenting members in bounded pages and manage private follows. |
| `GET` or `POST /api/forum` | List or change private and shared posts and reactions, including the viewer's response to a scripted example. |
| `POST /api/auth/login` | `{email, password}`. One message for every wrong combination. |
| `GET /api/auth/me` | The signed-in account, or 401. |
| `POST /api/auth/logout` | `{}`. Ends the session on the server. |
| `GET /api/cases` | The directory and the real channel, for a session only. |
| `GET /api/feed` | The posts, suggestions and plans, for a session only. |
| `GET /api/channel/notocto` | The report of the real channel, for a session only. |
| `GET /reports/*.pdf` | Its two printed reports, for a session only. |
| `POST /api/analyze` | `{id, consent, decisions, excludeGenerated}`, for a session only. |

## Pages

| Address | Shows |
| --- | --- |
| `#me` | Own profile, personal island, consent, accounts and private analysis |
| `#members`, `#members/<id>` | Paged opt-in discovery and a member's rotatable island |
| `#feed`, `#feed/<post>` | The feed, or one post in it |
| `#list` | Every creator, with search, filters and order |
| `#map`, `#map/paper`, `#map/paper/vlad` | All regions, one region, one island |
| `#vlad` | A profile |
| `#vlad/performance` and the four steps after it | The analysis. The real channel has five steps of its own |
| `#intro` | The wall of posts and what FAITH does |

On a phone the menu moves to the bottom of the screen.

## Files

| File | Holds |
| --- | --- |
| `server.mjs` | Routes, headers and settings |
| `auth.mjs` | Passwords, sessions and limits |
| `storage.mjs`, `migrations.mjs`, `seed.mjs` | The database, its tables and the one-time import |
| `backup.mjs` | The portable backup |
| `places.mjs` | Which creator lives in which region |
| `creators.mjs` | Loads the creators from `data/synthetic-creators`, for the feed and the tests |
| `feed.mjs` | Makes the feed from the same event logs |
| `forum.mjs` | Saved Forum actions and audience rules |
| `workspace.mjs`, `analysis.mjs` | Private account series, evidence and review |
| `design.mjs`, `members.mjs` | Career text, local style choices and opt-in listings |
| `public/workspace.js`, `public/local-activity.js` | Personal accounts and browser-only reduction of reply files |
| `public/members.js`, `public/member-*.js` | Paged directory, generated meshes, software renderer and controls |
| `real.mjs` | Loads the real channel from `data/youtube` |
| `public/app.js` | State, requests, routes and input |
| `public/views.js` | The menu, sign-in, the list, profiles and the analysis |
| `public/directory.js` | Search, filters and order |
| `public/forum.js`, `public/forum.css` | The feed: posts, figures, reviews and search |
| `public/forum-data.js` | Asks the server for the feed and describes its shape |
| `public/mosaic.js`, `public/inks.js` | The grid of figures in each post, and four inks per creator |
| `public/channel.js`, `public/channel.css` | The five steps of the real channel, with their charts |
| `public/basics.js`, `public/regions.js`, `public/looks.js` | Helpers, region names and colours that the page and the 3D code share |
| `public/stamps/`, `public/wall.webp` | Still pictures of the islands and of the wall |
| `public/style.css` | Type, layout, and the glass as it looks without 3D |
| `public/lens.js` | The glass of the menu, which bends the page that slides under it |

# The islands

Every signed-in page is glass over a 3D scene: the wall of posts behind the feed and the list, the map, and the island beside a profile or an analysis. Nothing on this list is requested before signing in. `unfold()` in `app.js` then imports `public/island.js`, which checks for WebGL 2 and loads `map.css`, Three.js and the worlds. The page can be used at once and stands on a picture of the wall until the scene is ready. Signing out removes the scene. Give an element `data-glass` and `map.js` draws glass behind it. `data-theme` and `data-ink` take the cut and the colour of an island, `data-lazy` is for long lists. Without WebGL the wall and the islands are pictures, the glass is a plain tint, and only the map is missing. Reduced motion removes the movement.

| File | Holds |
| --- | --- |
| `public/island.js` | The door: checks for WebGL and loads the rest |
| `public/map.js` | The 3D on the page: glass behind the panels, labels, pointer, wheel, pinch, keys and the drawing loop |
| `public/map-views.js`, `public/map.css` | Markup and styles of the map |
| `public/water.js` | The sea: one surface that each island bends to its own character, with reflections |
| `public/worlds.js` | The regions and the themes of all 21 worlds |
| `public/worlds-*.js` | The worlds themselves, one file per region. `worlds-center.js` is the real channel |
| `public/parts.js` | Cups, leaves, spools and other parts that several worlds share |
| `public/craft.js` | The workshop: paper, card models, screens and photo frames |
| `public/cast.js`, `public/drawings.js` | Each island's small cast: its audience, noise, works and doors, drawn as paths |
| `public/art/` | Museum cutouts, listed in `CREDITS.md` |
| `public/liquid.js` | Liquid glass: every panel and bubble is one distance field |
| `public/scene.js` | The wall, the flood, the camera flight and the crowd |
| `public/stamps.js` | The tool that makes the still pictures. No page loads it |

Each figure in the crowd is one response. In a large audience it stands for several, and the page says how many.

## The feed

The feed shows each creator's work as a post in their island's colours. In place of a photo, a post has a grid of its author's figures. The grid changes with the figures it is sent: three to six of nine kinds, in any mix, most important first. A name or a small island opens that creator's profile, and **Analysis** opens the review. Press `/` or Ctrl+K to search people and posts.

Feed and islands share one source. `feed.mjs` runs the engine on each event log and takes the figures, dates, requests and most repeated fan comments from it. The words of the posts, the likes and the reviews between creators are written by hand. A creator who was deleted from the database does not appear in the feed.

The page gets the examples through `loadFeed()` in `public/forum-data.js`. The separate `/api/forum` service saves member posts, likes and reviews to SQLite. New posts are private unless a listed author chooses to share them. Reactions to examples stay private. These actions have no effect on a score. See [Forum continuity](../docs/coordination/API-CONTRACT.md#forum-continuity--9).

## The real channel

notOcto is a real channel, shown with its owner’s permission. Keep that permission in writing. The figures come from the public snapshot of 12 December 2026 in `data/youtube/notOcto`, described in the README there. `real.mjs` reads that folder and serves it at `/api/channel/notocto`. It is not in the database, never sent through the engine cases or the posts, and the page marks it as real data.

Its steps are Channel, Shorts, Comments, Change and Next test. The snapshot has no recent uploads, so there is no monthly trend and the page says so. Nothing is estimated. Next test opens with what he can improve, read from `genre-trends.json`. Commenter names and messages are not in the data.

The island uses no game logos, characters or pictures.

## Moving over the map

The map has three depths: all regions, one region, one island. One turn of the wheel, a pinch, the + and − keys or a click moves one step, and dragging moves to the neighbour. Escape goes back out.

Region names live in `public/regions.js` and their places in `public/worlds.js`. The sea has room for 21 islands and five regions. A region with `home` holds one island, and the map goes straight to it. `MAX` and `zone` in `public/water.js` set these limits.

## Photos

Open a profile and choose **Add a photo**. It appears on the profile, on the map and on the island, cut in that island's style, and stays in that browser.

To ship a photo with the project, save a square picture as `public/faces/<id>.jpg` (or `.png`, `.webp`) and restart the server. Use pictures you have the right to use. Twenty creators are fictional, so do not use a real person's photo without their agreement.

## Adding a hand-built example

Ordinary members use **My space** and need no source changes. The following instructions apply to a new editorial example in the original directory.

This reaches new data folders only. An existing one keeps what it has.

Add the profile to `data/synthetic-creators/creators.json` and its event log to `datasets/`. A region in `places.mjs` is optional. For the map and the feed it also needs a post in `feed.mjs`, a world in the file of its region, figures in `CAST`, colours in `looks.js`, inks in `inks.js` and a picture in `public/stamps/`. The top of `public/stamps.js` says how to make that picture.

## Disclosure

- One original island shows a historical channel. The other 20 original cases and their event logs are fictional and described in `data/synthetic-creators/README.md`. Member profiles and their posts are user input. The separate temporary walkthrough seeds invented accounts.
- The pictures are CC0 works from the Cleveland Museum of Art, listed in `public/art/CREDITS.md`.
- Three.js 0.187 (MIT), Archivo and Space Mono (OFL 1.1) and Permanent Marker (Apache 2.0) are bundled with their licences.
- Anthropic Claude Code led visual design and the original Islands frontend. OpenAI ChatGPT / Codex led the server and analytical work and implemented the fallback Phase 2 workspace and member islands. Claude reviewed those screens and built the saved Forum and local review controls. See the [contribution record](../docs/coordination/STATUS.md#hackstage-contribution-record).
