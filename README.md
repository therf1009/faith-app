# FAITH · Phase 3

**HackStage 2026 · Tools for Artists & Talents · Supervised prototype**

FAITH compares responses on a creator's own posts, shows which filters affected the result and identifies requests worth testing. Keep accounts separate, explore other creators and inspect the six calculations. No process in FAITH verifies human identity or media authorship.

## Start the app

Use Node.js 24 or newer. There is nothing to install, and it works without an internet connection.

```sh
node islands/server.mjs
```

On Windows double-click **`start-faith.cmd` in the Phase 3 folder**. Check that the window says **FAITH Phase 3**. If the port is busy, stop the older server in its own window with Ctrl+C and try again. The launcher waits for its own server to start. The root `index.html` and port 4317 belong to the separate analysis console.

Open [the full app](http://127.0.0.1:4318/) and sign in or choose **Create account**. The directory has 20 fictional cases and the historical notOcto channel. For your own tools, finish the profile and consent step in [My space](http://127.0.0.1:4318/#me), then open [Creator tools](http://127.0.0.1:4318/#studio). These links use the default local port. Stop with Ctrl+C.

For a [populated fictional walkthrough](DEMO.md), double-click `start-faith-demo.cmd` or run `node islands/walkthrough.mjs`. Open [the temporary demo](http://127.0.0.1:4319/#create) and use invented details. It starts with 20 fictional cases and 38 demo members across four pages. It uses a separate database and cookie, omits the historical channel and removes the demo data on clean shutdown. Use Ctrl+C to stop it.

For the [two-person Collab walkthrough](DEMO.md#artist-and-brand-walkthrough), run `start-faith-pair.cmd` or `node islands/walkthrough.mjs --pair`. Sign in as the fictional artist and brand in separate browser profiles with the temporary credentials displayed in the console. Both use the same local server. Run only one temporary demo at a time.

Run `node --test` from the repository root. Tests use temporary folders. Run `node qa/evidence.mjs` for the separate [analytical audit](docs/analytical-validation.md) and `node qa/topics.mjs` for loyalty, Scout and experiment checks. See [browser and complete archive checks](qa/README.md) for additional verification.

Accounts and creator data are kept in `faith-data/`, which Git ignores. [islands/README.md](islands/README.md) explains the accounts, backups, moving to another PC and deployment.

## Try the creator tools

The [21 creator results](docs/phase-3-review/creator-audit.md) include all 20 fictional cases and a separate historical notOcto assessment. Open a creator’s **Overview** to see how many responding accounts returned and whether the series has enough history for Potential. Changing the reply filter recomputes both measures. In notOcto’s **Change** step the overlap refers to visible commenters on two historical groups of Shorts.

The **FAITH index** compares responses per post. An index of 100 means no change. **Potential** is an exploratory score from 0 to 100. In the fictional directory up to 70 points come from returning responders and up to 30 from the index. For example, Sorina’s index is 115.8 and her Potential is 43.1/100. When measured returning viewers are available for a topic, they contribute up to 10 of the 70 loyalty points.

See the [Phase 3 walkthrough and screenshots](docs/phase-3-review/README.md) for the topic comparison, prepared island and two sides of a renewal.

Set up a profile, add a primary channel and open **My space → Creator tools → Topics → Add topics → Use the example**. The fictional exercise compares Art and Music. Use **Clear topics** to return to the saved channel comparison. See [how the measures work](docs/creator-tools.md) for definitions, weights and limitations.

| Tool | What to check |
|---|---|
| Island preparation | Request the enhanced local design. An in-app notice appears when it is ready. The path combines declared genres with a leading topic where supported. |
| Diagnosis | Compare supplied additional and lost view estimates, or equal-size experimental groups. Missing evidence stays unknown. |
| Potential and trends | Compare views per post, responses per post, returning responders and separately measured returning viewers for each topic. |
| FAITH Scout | Set the profile type to artist. The private 0–100 indicator prioritizes loyal responders and sustained support. |
| FAITH Collab | List the island and explicitly opt in. Find a shared topic, agree to contact, compare the outcomes on both sides and make independent renewal decisions. |

Two or more active participants are needed for a conversation. The normal server starts with zero user accounts. The [Phase 2 creator audit and screenshots](docs/phase-2-review/README.md) accompany the full project. Local databases and credentials stay outside Git. Existing users should [make a local backup](islands/README.md#move-to-another-pc) before starting a newer version against their data.

## Core workspace and directory

1. Choose **I’m a creator** to open **My space**, or **Explore creators** to start with the Feed. Registering gives no permission to process posts.
2. Set up a profile, confirm local processing and add an account, format and genres. Add a separate series for each channel, format or distribution. **Edit account** corrects a handle or changes its genres without losing its analysis. Only the primary series can supply a private career measurement. Choose **Change look** to try three island designs based on your work.
3. Choose **Add activity**. For a quick comparison use a named fictional example. For a reproducible file check, open **Check my replies on this device** and try the example with marked replies. The reviewed rate rises from four to five per post, an index of 125. Setting aside five explicitly marked replies gives 100. No text detector is involved. Preview a rule change and restore or save it.
4. Choose **List my island** only if you want to share a profile. Open **Creators → Member islands** to find and follow other listed creators. Private measurements, handles, goals and email stay out of listings.
5. In **Feed**, save a private post. A listed creator can also choose to share one with other signed-in users. The original fictional examples retain their own labelled figures and scripted reactions.

For the normal app, `FAITH_FICTIONAL_ONLY=on` with a fresh `FAITH_DATA_DIR` disables the historical channel and its report routes. This switch cannot validate user input, change an existing database or remove historical documents from the repository. No platform data or remote model is requested. Optional provider indicators show only whether local settings are present. See [offline models and integrations](docs/coordination/AI-INTEGRATIONS.md) for what runs locally and how the optional model request is constrained.

## The earlier debug console

The first, single-case demo is still here and stays separate. It has no sign-in, stores nothing and cannot reach the accounts or the database.

```sh
node server.mjs
```

Open [the debug console](http://127.0.0.1:4317/). Stop with Ctrl+C. Keep the loopback address for local use. All choices disappear on refresh. The application opens the synthetic scenario with simulated consent.

For parallel work use `phase-3`, built on Phase 2 at `379a758`. See [ownership](AGENTS.md), [task assignments](docs/coordination/TASKS.md), [core API](docs/coordination/API-CONTRACT.md) and [creator tools API](docs/coordination/PHASE-3.md). The debug console remains separate.

- [Current interface, controls and acceptance checks](FRONTEND-PROTOTYPE.md)
- [Original product plan](FAITH-Plan.md), [broader UI roadmap](FAITH-Frontend.md) and [team research](FAITH-Teams.md) describe future capabilities. Their illustrative figures differ from this runnable sample.

## Four-minute walkthrough of the debug console

| Time | Show | What changes |
| --- | --- | --- |
| 0:00–0:40 | Report | Observed responses per post grew from 10 to 24. After review, 8 became 12. The index is 150 and growth is 50%. Of 80 previous accounts, 32 returned. |
| 0:40–1:20 | Turn off **Set aside repeated ads**, then open **Calculation** | The FAITH index becomes 200. The earlier debug console labels this calculation **Potential** and shows 100 × 18 ÷ 9. Return to Report and restore defaults. |
| 1:20–2:00 | Expand the external trend and traffic evidence | Including disclosed generated works changes growth from 14.3% to 100%. The personal index stays 150. A jump in views with falling watch time triggers review. No individual views are subtracted. |
| 2:00–2:50 | Debug console → Matching | Test “Când mai cântați la Cluj?” and “Nu veniți la Cluj”. Inspect recognized terms, score, negation guard and ranking. |
| 2:50–3:35 | Report → Review opportunities | Cluj has requests from 28 accounts across five posts. Check the calendar conflict. Approve an available option and preview its one-page brief. No outreach occurs. |
| 3:35–4:00 | Data | Download the editable event log or load a different fictional example. Each run uses the same engines. |

## Engine contracts

Both apps use the same engine for event logs. The signed-in app also accepts authorised per-post counts, which only support the personal comparison. A second calculation flips the shared wording rule. Its result is separate from the single-post sensitivity test.

[engine.mjs](engine.mjs) coordinates the modules. Each exports a pure calculation and a trace containing input values, substituted steps and outputs. The API returns all six in `debug`. The console displays the last successful run and can download its traces. The report uses the same outputs.

| Module | Inputs | Calculation and output |
| --- | --- | --- |
| [Human Integrity](integrity.mjs) | Posts, replies, start time, supervisor choices | Remove invalid, late, duplicate and self events. Exclude source-marked automation. Detect normalized repeats of at least eight words from five accounts across three posts in a rolling ten-minute window. Keep possible fan prompts by default. Count each account once per post. Criticism still counts. |
| [Traffic](traffic.mjs) | Two sets of aggregate counters | Views at least 2× with watch time below 0.6×, follows or shares at least 3×, or clicks at least 3× with sign-ups below 2× prompt review. Missing or zero baselines stay unavailable. |
| [Market](market.mjs) | External works, publisher keys, component-specific origin, disclosures, requests | Group reposts by work. Exclude generated works only with supporting disclosure when the filter is on. Conflicts and unsupported labels remain unknown. Assisted works remain visible. Show distinct requesting accounts both within the filter and across the wider conversation. |
| [FAITH index](potential.mjs) | Reviewed rates and account sets | Index = 100 × current rate ÷ earlier rate. Require at least five posts in both periods and 20 earlier reviewed responses. Check whether omitting any one post changes direction. Count how many earlier accounts returned. |
| [Matching](matching.mjs) | Reviewed replies, retained external requests, options | Fit a local multinomial Naive Bayes classifier on 24 original bilingual examples at startup. Require a topic match and check for negation, cancellation and avoidance. Require requests on two own posts and an eligible offer. Rank by distinct own requesting accounts, then external support, then input order. |
| [Faith](faith.mjs) | FAITH index, external change, traffic flags, top eligible match | Explain growth and evidence quality, flag divergence and choose a measurable experiment from the available offers. Without a qualifying match, recommend gathering more evidence. |

The classifier uses unique tokens, add-one smoothing and a 0.75 positive threshold. It abstains on unfamiliar or weak evidence and on a high score with recognised cancellation or avoidance language. The score is uncalibrated. Mixed requests, shared phrases, coordinated fans and missing evidence can all mislead these rules. A single requesting account can recur across two posts. FAITH highlights that limitation. No classifier here verifies human identity, detects AI authorship of audio or determines whether individual views were automated. Data acquisition, authenticated platform access, automatic outreach and sales projections are outside this prototype.

## Editable data and local API of the debug console

Use **Data → Download template**. Edit the UTF-8 JSON, then **Data → Choose file → Run file** after confirming fictional data. Only submit fictional event logs. Keep private exports out of Git and out of the demo. The [separate historical research](data/youtube/notOcto/2026-12-12/README.md) is not an event-log input. The server validates structure and the fictional flag. It cannot verify that a person supplied fictional content.

| Route | Request or result |
| --- | --- |
| `GET /api/cases` | One scenario summary with ID `demo`. |
| `GET /api/template` | Complete editable fictional dataset. This is the input template. The console trace is a different output file. |
| `POST /api/analyze` | Send JSON controls below. Add the entire template as the optional `scenario` field to replace the built-in records for this request. |
| `POST /api/intent` | Send `{"fictional":true,"text":"Când mai cântați la Cluj?"}`. Returns label, score, reason, features and log odds for up to 500 characters. |

```json
{
  "id": "demo",
  "consent": true,
  "decisions": { "promotion": "exclude", "prompt": "keep" },
  "excludeGenerated": true
}
```

The analysis response includes `prior`, `current`, `score`, `reason`, `loyalty`, growth rates, `activity`, `rules`, `options`, a zero-based or null `suggested` option, `advice` and `debug`. HTTP errors preserve the last successful report. The server does not save submitted files.

### Event log fields

Use `fictional: true`, `id: "demo"`, a topic, medium, options and two periods. Time values are UTC epoch milliseconds. The sample covers 10 October–6 November and 7 November–4 December 2026 inclusive. For other dates set period starts exactly 28 days apart. Each reply is eligible from publication up to, but excluding, 168 hours later. The sample can include replies through 11 December. Keep the source, format and coverage comparable between periods.

| Field | Records |
| --- | --- |
| `periods[].posts` | `{id, at}` with publication time. |
| `periods[].replies` | `{id, post, user, text, time, bot?}`. Use consistent fictional account keys across periods for retention. Reserve `creator` for the owner. Use `bot: true` only for explicit service flags. |
| `periods[].traffic` | `views, seconds, follows, shares, clicks, actions`. Seconds means average watch time. Actions means sign-ups. Use null for unavailable counters. |
| `periods[].feed` | `{id, publisher, origin, disclosure?, requests, bot?}`. Reuse a work ID across reposts. Origin is `generated`, `assisted`, `documented` or `unknown`. Each request has `user, text, bot?`. Keep creator-owned material out. |
| `options` | Each option is an ordered array of topic, title, partner, caution, action and optional blocking reason. Use an empty array when no offers are known. |

Controls alone have a 4 KiB limit. With a scenario the entire JSON request must fit 1 MiB. Up to 256 posts, 5,000 replies and 2,000 external records per period, 256 requests per external record and 32 offers. No live credentials. Missing data should stay missing.

## Disclosures

The [official event rules](https://hackstage.ai/rules) cover build timing, disclosure, submission, permitted materials and fictional test data in Articles 2, 5 and 9. Submit the project link and disclosures by 13 December 2026 at 10:00 Bucharest time. For a private repository, grant jury and organizer accounts read access by the deadline and retain access as directed in Article 5.5.

- The project uses Node.js built-ins, browser APIs, native printing and the bundled Three.js library. See [art credits](islands/public/art/CREDITS.md) and [Islands disclosures](islands/README.md#disclosure). Data includes [the 20 original simulations](data/synthetic-creators/README.md), [the debug scenario](cases.mjs) and the separate public research snapshot. No live APIs are used.
- The supplied design directions informed the layout and provided the fonts. Anton and Space Mono use the SIL Open Font License 1.1. Permanent Marker uses Apache 2.0. Notices accompany the embedded fonts in [type.css](type.css).
- OpenAI ChatGPT / Codex assisted with research, planning, the earlier interface, event logs, scoring, classifiers, backend services, account analysis, design settings, preparation, matching, outcome comparisons, testing, review and documentation. Anthropic Claude Code led visual design and the Islands frontend, including the 3D worlds, Forum, sign-in, directory, Creator tools, Collab interface and frontend tests. No external model is invoked by the application. See [current status](docs/coordination/STATUS.md) for the full contribution record.
