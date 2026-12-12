# FAITH

The product: sign in, find a creator in the list or on a map of islands, read their profile and review their comments. It is plain HTML on Node.js 24, with one SQLite file behind it and a 3D map that is loaded on request. The analysis is the shared `engine.mjs` and its six modules, unchanged.

## Start

```sh
node islands/server.mjs
```

On Windows, `start-faith.cmd` in the main folder does the same and opens the browser. On macOS and Linux use the command above from the main folder.

1. Open http://127.0.0.1:4318.
2. Choose **Create account**. Any email works, because nothing is sent to it. The password needs 12 characters. It cannot be recovered, so keep it in a password manager.
3. You are on **Creators**. Search or filter, open a creator and choose **View analysis**.
4. **Islands** in the menu shows the same people on a 3D map. **View island** in a profile goes straight to that person's island.

The first start creates `faith-data/faith.sqlite` and imports the 20 fictional creators. Later starts never import again, so edits and deletions stay. You stay signed in for seven days or until you sign out.

## Settings

Set these as environment variables, or copy `.env.example` to `.env` and start with `node --env-file=.env islands/server.mjs`. The Windows launcher reads `.env` by itself.

| Variable | Meaning |
| --- | --- |
| `FAITH_DATA_DIR` | The data folder. The default is `faith-data` in this repository. It may not be inside `islands/public`. |
| `HOST`, `PORT` | The address to listen on, `127.0.0.1` and `4318` by default. |
| `FAITH_ORIGIN` | The https address of a deployment. Needed as soon as other devices connect. |
| `FAITH_REGISTRATION` | `on` or `off`. Without it, accounts can be created only on this computer and only without `FAITH_ORIGIN`. |
| `FAITH_TRUST_PROXY` | `on` when your own reverse proxy sets `X-Forwarded-For`. |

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

Run one process with Node.js 24, behind a reverse proxy that provides HTTPS, with a persistent writable volume:

```sh
HOST=0.0.0.0 FAITH_ORIGIN=https://faith.example.com FAITH_DATA_DIR=/srv/faith-data FAITH_TRUST_PROXY=on node islands/server.mjs
```

- Let only the proxy reach the port. It must overwrite or append to `X-Forwarded-For`, otherwise leave `FAITH_TRUST_PROXY` out.
- Registration is closed. Create the accounts on your own computer and move the data folder to the volume, or set `FAITH_REGISTRATION=on` for a moment.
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

Reviews are not stored. They last until you leave the creator, reload or sign out. To change the tables, add an entry at the end of `migrations.mjs`.

## API

All answers are JSON and are never cached. A `POST` needs `Content-Type: application/json`, the header `X-FAITH-Request: 1` and the `Origin` of the app.

| Route | Result |
| --- | --- |
| `POST /api/auth/register` | `{email, password}`. Creates the account and signs in. |
| `POST /api/auth/login` | `{email, password}`. One message for every wrong combination. |
| `GET /api/auth/me` | The signed-in account, or 401. |
| `POST /api/auth/logout` | `{}`. Ends the session on the server. |
| `GET /api/cases` | The directory, for a session only. |
| `POST /api/analyze` | `{id, consent, decisions, excludeGenerated}`, for a session only. |

`/api/feed`, `/api/channel/*` and `/reports/*` are switched off in this release.

## Files

| File | Holds |
| --- | --- |
| `server.mjs` | Routes, headers and settings |
| `auth.mjs` | Passwords, sessions and limits |
| `storage.mjs`, `migrations.mjs`, `seed.mjs` | The database, its tables and the one-time import |
| `backup.mjs` | The portable backup |
| `places.mjs` | Which creator lives in which region |
| `public/app.js` | State, requests, routes and input |
| `public/views.js` | Markup of every page |
| `public/directory.js` | Search, filters and order |
| `public/basics.js`, `public/regions.js` | Helpers and names that the page and the 3D code share |
| `public/style.css` | Type and layout |

# The islands

Nothing on this list is requested until somebody opens the islands. `unfold()` in `app.js` then imports `public/island.js`, which checks for WebGL 2 and loads `map.css`, Three.js and the worlds. The map draws only while it is on screen. Signing out removes it. Without WebGL the page says so, and the list and every analysis work as before.

| Address | Shows |
| --- | --- |
| `#map` | All regions |
| `#map/paper` | One region |
| `#map/paper/vlad` | One island, with links to the profile and the analysis |

The first version of this page also had the feed, photos and the crowd of figures beside the review. Its controller is `islands/public/app.js` in commit 5ee37a2. The figures are still in `scene.js`, as `show()`.

| File | Holds |
| --- | --- |
| `public/island.js` | The door: checks for WebGL and loads the rest |
| `public/map.js` | The map on the page: labels, pointer, wheel, pinch, keys and the drawing loop |
| `public/water.js` | The sea: one surface that each island bends to its own character, with reflections |
| `public/worlds.js` | The regions and the themes of all 21 worlds |
| `public/worlds-*.js` | The worlds themselves, one file per region |
| `public/parts.js` | Cups, leaves, spools and other parts that several worlds share |
| `public/craft.js` | The workshop: paper, card models, screens and photo frames |
| `public/cast.js` | Each island's small cast: its audience, noise, works and doors, drawn as paths |
| `public/art/` | Museum cutouts, listed in `CREDITS.md` |
| `public/liquid.js` | Liquid glass: every panel and bubble is one distance field |
| `public/scene.js` | Home wall, flood, camera flight and the crowd |
| `public/map-views.js`, `public/map.css` | Markup and styles of the map |
| `public/forum.js`, `public/forum.css` | The feed: posts, figures, reviews and search |
| `public/forum-data.js` | Asks the server for the feed and describes its shape |
| `public/inks.js` | Four inks per creator, for the posts |
| `public/mosaic.js` | Composes the grid of figures in each post |
| `public/stamps.js` | Photographs each island once, for the small pictures beside names |
| `public/lens.js` | Liquid glass for the menu, which posts slide under |
| `creators.mjs` | Loads the creators from `data/synthetic-creators`, for the feed and the tests |
| `real.mjs` | Loads the real channel from `data/youtube` |
| `public/channel.js`, `public/channel.css` | The five steps of the real channel, with their charts |
| `public/worlds-center.js` | The island in the middle |
| `feed.mjs` | Makes the feed from the same event logs |

Each figure in the crowd is one response. In a large audience it stands for several.

## The feed

Switched off in this release. Its code is kept, but no page asks for it.

`#forum` shows each creator's work as a post in their island's colours. In place of a photo, a post has a grid of its author's figures. The grid changes with the figures it is sent: three to six of nine kinds, in any mix, most important first. A name or a small island opens that creator's island. Press `/` to search people and posts.

Feed and islands share one source. `feed.mjs` runs the engine on each event log and takes the figures, dates, requests and most repeated fan comments from it. The words of the posts, the likes and the reviews between creators are written by hand. Each island links to its post, and each post links to its island.

The page gets the feed through `loadFeed()` in `public/forum-data.js`. To connect a recommendation service, replace the body of that one function. The comment at the top of the file describes the data it returns. Likes, reviews and new posts last until the page is reloaded.

## The real channel

Switched off in this release. It is not in the database, the list or the analysis.

notOcto is a real channel, shown with its owner’s permission. Keep that permission in writing. The figures come from the public snapshot of 12 December 2026 in `data/youtube/notOcto`, described in the README there. `real.mjs` reads that folder and serves it at `/api/channel/notocto`. It is never sent through the engine cases or the feed, and the page marks it as real data.

Its steps are Channel, Shorts, Comments, Change and Next test. The snapshot has no recent uploads, so there is no monthly trend and the page says so. Nothing is estimated. Next test opens with what he can improve, read from `genre-trends.json`. Commenter names and messages are not in the data.

The island uses no game logos, characters or pictures.

## Moving over the map

The map has three depths: all regions, one region, one island. One turn of the wheel, a pinch, the + and − keys or a click moves one step, and dragging moves to the neighbour. Escape goes back out.

Region names live in `public/regions.js` and their places in `public/worlds.js`. The sea has room for 21 islands and five regions. A region with `home` holds one island, and the map goes straight to it. `MAX` and `zone` in `public/water.js` set these limits.

## Profile photos

Photos are switched off in this release. The directory and the map show initials. Twenty creators are fictional, so do not use a real person's photo without their agreement.

## Adding a creator to the source files

This reaches new data folders only. An existing one keeps what it has.

Add the profile to `data/synthetic-creators/creators.json` and its event log to `datasets/`. A region in `places.mjs` is optional. For the map and the feed it also needs a post in `feed.mjs`, a world in the file of its region, figures in `CAST` and inks in `inks.js`.

## Disclosure

- Every creator, post and reply in the app is invented. The island of the real channel is switched off, see The real channel. The creators and their event logs are described in `data/synthetic-creators/README.md`.
- The pictures are CC0 works from the Cleveland Museum of Art, listed in `public/art/CREDITS.md`.
- Three.js 0.187 (MIT), Archivo and Space Mono (OFL 1.1) and Permanent Marker (Apache 2.0) are bundled with their licences.
- The frontend in this folder was written with Claude Code.
