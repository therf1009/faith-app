# FAITH islands

A second frontend for the same engine. Creators are islands on one map. Zoom into an island and its glass opens into the review: performance, crowd or noise, the market, the options and the brief.

```sh
node islands/server.mjs
```

Open http://127.0.0.1:4318. There is nothing to install. The server uses `engine.mjs` and the fictional cases from this repository and changes neither.

| File | Holds |
| --- | --- |
| `public/liquid.js` | Liquid glass: every panel, island and droplet is one distance field |
| `public/worlds.js` | The five worlds and their themes |
| `public/scene.js` | Map, camera flight, bot comments and the crowd |
| `public/views.js` | Markup for each step |
| `public/app.js` | State, requests, routes and input |
| `creators.mjs` | Two more fictional creators for the map |

Each figure in the crowd is one counted response, up to 440. Reduced motion removes the movement, and a browser without WebGL gets a plain version with the same steps.

## Adding a creator

Add the case in `creators.mjs`, then a theme with the same id in `THEMES` in `worlds.js`. A creator without a theme borrows an existing world.

## Disclosure

- All creators, posts and replies are invented.
- Three.js 0.187 (MIT), Archivo and Space Mono (OFL 1.1) and Permanent Marker (Apache 2.0) are bundled with their licences.
- The frontend in this folder was written with Claude Code.
