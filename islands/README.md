# FAITH islands

A second frontend for the same engine. Home is a wall of posts. The sea floods it and fourteen card islands unfold, one per creator, grouped in three regions. Step onto an island for the review: performance, crowd or noise, the market, the options and the brief.

```sh
node islands/server.mjs
```

Open http://127.0.0.1:4318. There is nothing to install. The server runs the shared `engine.mjs` and its six modules without changing them. See the calculation, inside any island, lists every step they took.

| File | Holds |
| --- | --- |
| `public/water.js` | The sea: one surface that each island bends to its own character, with reflections |
| `public/worlds.js` | The fourteen worlds, their themes and the regions |
| `public/craft.js` | The workshop: paper, card models, screens and photo frames |
| `public/cast.js` | Each island's small cast: its audience, noise, works and doors, drawn as paths |
| `public/art/` | Museum cutouts, listed in `CREDITS.md` |
| `public/liquid.js` | Liquid glass: every panel and bubble is one distance field |
| `public/scene.js` | Home wall, flood, camera flight and the crowd |
| `public/views.js` | Markup for each step |
| `public/app.js` | State, requests, routes and input |
| `creators.mjs` | Fourteen invented creators. Mara has the same figures as the shared scenario |

Each figure in the crowd is one counted response, up to 440. Reduced motion removes the movement, and a browser without WebGL gets a plain version with the same steps.

## Finding a creator

The map has three depths: all regions, one region, one island. One turn of the wheel, a pinch, the + and − keys or a click moves one step, and dragging moves to the neighbour. Every depth has its own address, such as `#map/build/radu`, so Back works too.

`#list` is the plain way in: one scrolling list with search and a filter per region.

Regions live in `REGIONS` in `public/worlds.js`. A creator joins one through `region` in `creators.mjs` and takes the next free place. The current three are placeholders for real categories.

## Profile photos

Open an island and choose Add a photo. It appears on the name tag and on the island, cut in that island's style, and stays in that browser.

To ship a photo with the project, save a square picture as `public/faces/<id>.jpg` (or `.png`, `.webp`) and restart the server. The ids are in `creators.mjs`. Use pictures you have the right to use. The creators are fictional, so do not use a real person's photo without their agreement.

## Adding a creator

Add the case in `creators.mjs` with its `region`, then a theme with the same id in `THEMES` in `worlds.js` and its figures in `CAST` in `cast.js`. A creator without a theme borrows an existing world.

## Disclosure

- All creators, posts and replies are invented.
- The pictures are CC0 works from the Cleveland Museum of Art, listed in `public/art/CREDITS.md`.
- Three.js 0.187 (MIT), Archivo and Space Mono (OFL 1.1) and Permanent Marker (Apache 2.0) are bundled with their licences.
- The frontend in this folder was written with Claude Code.
