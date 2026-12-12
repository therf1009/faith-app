# FAITH islands

A second frontend for the same engine. Home is a wall of posts. The sea floods it and twenty card islands unfold, one per creator, grouped in four regions. Step onto an island for the review: performance, crowd or noise, the market, the options and the brief.

```sh
node islands/server.mjs
```

Open http://127.0.0.1:4318. There is nothing to install. The server runs the shared `engine.mjs` and its six modules without changing them. See the calculation, inside any island, lists every step they took.

| File | Holds |
| --- | --- |
| `public/water.js` | The sea: one surface that each island bends to its own character, with reflections |
| `public/worlds.js` | The regions and the themes of all twenty worlds |
| `public/worlds-*.js` | The worlds themselves, one file per region |
| `public/parts.js` | Cups, leaves, spools and other parts that several worlds share |
| `public/craft.js` | The workshop: paper, card models, screens and photo frames |
| `public/cast.js` | Each island's small cast: its audience, noise, works and doors, drawn as paths |
| `public/art/` | Museum cutouts, listed in `CREDITS.md` |
| `public/liquid.js` | Liquid glass: every panel and bubble is one distance field |
| `public/scene.js` | Home wall, flood, camera flight and the crowd |
| `public/views.js` | Markup for each step |
| `public/forum.js`, `public/forum.css` | The feed: posts, figures, reviews and search |
| `public/forum-data.js` | Asks the server for the feed and describes its shape |
| `public/inks.js` | Four inks per creator, for the posts |
| `public/mosaic.js` | Composes the grid of figures in each post |
| `public/stamps.js` | Photographs each island once, for the small pictures beside names |
| `public/lens.js` | Liquid glass for the menu, which posts slide under |
| `public/app.js` | State, requests, routes and input |
| `creators.mjs` | Loads the twenty synthetic creators from `data/synthetic-creators` |
| `feed.mjs` | Makes the feed from the same event logs |

Each figure in the crowd is one response. In a large audience it stands for several, and the page says how many. Reduced motion removes the movement, and a browser without WebGL gets a plain version with the same steps.

## The feed

`#forum` shows each creator's work as a post in their island's colours. In place of a photo, a post has a grid of its author's figures. The grid changes with the figures it is sent: three to six of nine kinds, in any mix, most important first. A name or a small island opens that creator's island. Press `/` to search people and posts.

Feed and islands share one source. `feed.mjs` runs the engine on each event log and takes the figures, dates, requests and most repeated fan comments from it. The words of the posts, the likes and the reviews between creators are written by hand. Each island links to its post, and each post links to its island.

The page gets the feed through `loadFeed()` in `public/forum-data.js`. To connect a recommendation service, replace the body of that one function. The comment at the top of the file describes the data it returns. Likes, reviews and new posts last until the page is reloaded.

## Finding a creator

The map has three depths: all regions, one region, one island. One turn of the wheel, a pinch, the + and − keys or a click moves one step, and dragging moves to the neighbour. Every depth has its own address, such as `#map/open/felix`, so Back works too.

`#list` is the plain way in: one scrolling list with search and a filter per region.

Regions live in `REGIONS` in `public/worlds.js`. A creator joins one through `PLACES` in `creators.mjs` and takes the next free place. The sea has room for twenty islands and four regions. `MAX` and `zone` in `public/water.js` set these limits.

## Profile photos

Open an island and choose Add a photo. It appears on the name tag and on the island, cut in that island's style, and stays in that browser.

To ship a photo with the project, save a square picture as `public/faces/<id>.jpg` (or `.png`, `.webp`) and restart the server. The ids are in `creators.mjs`. Use pictures you have the right to use. The creators are fictional, so do not use a real person's photo without their agreement.

## Adding a creator

Add the profile to `data/synthetic-creators/creators.json` and its event log to `datasets/`. Give it a region in `creators.mjs`, a post in `feed.mjs`, a world in the file of its region, figures in `CAST` and inks in `inks.js`. A creator without a theme borrows an existing world.

## Disclosure

- All creators, posts and replies are invented. The creators and their event logs are described in `data/synthetic-creators/README.md`.
- The pictures are CC0 works from the Cleveland Museum of Art, listed in `public/art/CREDITS.md`.
- Three.js 0.187 (MIT), Archivo and Space Mono (OFL 1.1) and Permanent Marker (Apache 2.0) are bundled with their licences.
- The frontend in this folder was written with Claude Code.
