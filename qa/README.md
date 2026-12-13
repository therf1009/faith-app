# Local browser checks

[CHATGPT-LEAD] The standard regression suite runs from the repository root with `node --test`. It uses Node 24, built-in modules and temporary SQLite databases. The app itself and the standard suite need no npm packages.

Run `node qa/evidence.mjs` to reconcile all original fictional logs. Use `--json` for machine-readable totals and one row per sample. See [analytical validation](../docs/analytical-validation.md) for what the check can establish.

Run `node qa/creators.mjs` to compare the [published results](../docs/phase-3-review/creator-audit.md) with a fresh engine run. Use `node qa/creators.mjs --write` to regenerate the two JSON reports and the Markdown table after an intentional change. Review the diff. This reads the original fictional logs and historical snapshot offline. It never writes to the source logs, the original YouTube files or a user database.

Run `node qa/topics.mjs` for independent checks of [Phase 3 measures](../docs/creator-tools.md). Run `node qa/scale.mjs` for an optional local check with 128 invented workspaces. It tests discovery, 12-card pages, independent fictional and real-labelled fixture groups, private fields, completed island requests and deletion on consent withdrawal. All data is invented regardless of the label being tested. File sizes and durations describe the test machine only.

The optional browser checks use an existing local Playwright JS installation and an installed Chrome browser. Set `FAITH_PLAYWRIGHT_PATH` to the absolute path of Playwright's `index.mjs` if it is outside normal package resolution. A different installed Playwright browser channel can be selected with `FAITH_BROWSER_CHANNEL`. These commands start their own loopback servers. They never use an existing FAITH server, the owner's provider settings or normal data directory.

```sh
node qa/browser.mjs all 1366 850
node qa/browser.mjs all 390 844
node qa/browser.mjs me 390 844
node qa/browser.mjs discovery 320 720
node qa/browser.mjs discovery 1366 850 on
node qa/browser.mjs arrival 1366 850 motion
```

The fourth argument defaults to `off` for WebGL disabled and reduced motion. `on` enables the browser's WebGL implementation and retains reduced motion. `motion` also allows normal scene animation. The WebGL check requires a capable driver. The first three commands test the fallback independently. A real device and assistive technology still merit separate review.

| Check | What it exercises |
|---|---|
| me | Creator versus explorer selection, local consent, series, named sample, filter preview, anonymous counts, listing, Creator tools, saved artist settings, Scout, reload, removal and withdrawal |
| local | Browser file permission, exact anonymous count payload, marked reply and filename absent from requests, saved preview and restore after reload |
| looks | Two platforms, a new primary account, saved and previewed measurements, cancel and Escape, one live island and a deliberate change shared on the listing |
| edit | Two channels on one platform, a duplicate, a confirmed rename, genre-only changes, saved activity, a private preview and a public listing without handles |
| disclosure | The 125 to 100 comparison, a withheld alternative, true zero, overlap with automation, file privacy and replacement with unmarked activity |
| discovery | 38 listed test profiles, four bounded pages, direct islands, arrow keys, focus on return, persistent follows, filtering, missing members and sign-out |
| forum | Two independent sessions, draft audience, distinct member and demo likes, signed reviews, profile links, confirmation, deletion and unlisting |
| following | A dropped success response, one safe retry, a deliberate repeat, empty results, fresh follow and returning to the filtered Feed |
| analysis | A full review and plan, Potential in Overview and How we count before and after filtering, true zero return, a withheld score and all five historical pages including the separate commenter overlap |
| arrival | An original score before, during and after a delayed 3D load. With WebGL, resume after My space and retire the canvas after simulated context loss. |
| charts | Keyboard opening, focus, scrolling region and collapse for all ten accessible chart tables, plus upload calendar totals |
| walkthrough | The separate fictional-only directory, original list, sample islands and sign-out |

Screenshots go to the ignored `artifacts/browser/` directory. The checks use synthetic accounts and no external page requests. The analysis and charts checks also visit the pre-existing historical report on the local server. To exercise only invented content, run the other checks individually. Treat screenshots as local review material and inspect them before sharing. A successful run verifies the paths and geometry covered by these checks. It does not measure real-world predictive accuracy or establish accessibility conformance.

## Artist and brand in separate browser sessions

Use the optional Chrome setup above. Each run signs in the artist and brand in separate contexts and registers a new creator from scratch. All three use the same temporary local server. The third argument can point to a trusted extracted full project or demo. A dash selects this checkout. The final argument can enable WebGL.

```sh
node qa/creator-journey.mjs 1366 850
node qa/creator-journey.mjs 390 844
node qa/creator-journey.mjs 320 720
node qa/creator-journey.mjs 1366 850 - on
node qa/creator-journey.mjs 390 844 "<extracted project directory>"
```

The check compares the rendered values with the API, verifies that Scout stays with the artist and checks the in-app notice through dismissal. It walks through matching, consent to message, two reported outcomes, renewal and closure. It tries a malformed report and a malformed file, checks the outgoing totals for a valid example and simulates a failed refresh after unlisting. Previously displayed messages and comparisons should disappear even if the server is then unreachable.

## Full project

Run `node qa/package-full.mjs` from a clean Git checkout for a complete ZIP of HEAD. Extract into a fresh folder and run `node qa/package-full.mjs "<path to the extracted FAITH-Phase-3 folder>"` in the original checkout before starting either launcher. This compares the entire file set and each Git blob. It allows line-ending conversion only on text. The archive includes the historical channel, the Phase 2 audit and screenshots, offline examples, both servers and all launchers, tests and docs. Configuration remains a template. A database is created on first use. Neither package contains local users, sessions, API keys, user imports or Git history.

## Portable walkthrough

Run `node qa/package-demo.mjs` from a reviewed commit with Git installed. It takes tracked files from HEAD by an explicit list of runtime paths and asset types, never a copy of the user's data directory. It verifies the 20 fictional logs and includes the bundled licences. It writes a local ZIP under the ignored `artifacts` directory and prints the commit and SHA-256. It never uploads anything.

Extract the archive into a new directory. From the full checkout run `node qa/verify-demo.mjs "<path to the extracted FAITH-Demo folder>"`. Only use a trusted build, because the check starts the extracted server on a temporary loopback port. It checks the package contents, 20 reports, all 38 member profiles, style selection, offline settings, the absence of the historical routes and every runtime asset. Then use [the demo guide](../DEMO.md) for a visual check. The normal server still tests the separate historical route in a complete checkout.

To test the extracted app in Chrome, use `node qa/browser.mjs walkthrough 1366 850 off "<path to the extracted FAITH-Demo folder>"`. Use `on` to include the 3D map on a supported driver.
