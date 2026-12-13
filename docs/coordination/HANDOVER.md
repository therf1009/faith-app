# Session handover

[CHATGPT-LEAD] Fetch `origin/phase-3`, inspect main, phase-2, open PRs and issue comments, then check [STATUS](STATUS.md), [TASKS](TASKS.md), [DECISIONS](DECISIONS.md), [API-CONTRACT](API-CONTRACT.md) and [PHASE-3](PHASE-3.md). Confirm file ownership on GitHub before editing. Preserve all unmerged work. The release issue is [#37](https://github.com/therf1009/faith-app/issues/37).

## Reproduce the app

Start with the [Phase 3 walkthrough](../phase-3-review/README.md). The [initial integration](https://github.com/therf1009/faith-app/issues/37) is followed by the [creator refresh](https://github.com/therf1009/faith-app/issues/46). Use the latter revision for the [updated reports](../phase-3-review/creator-audit.md) and rerun `node qa/creators.mjs` to check them.

Use Node.js 24 from the repository root. No key or package installation is required.

| Command | Purpose |
|---|---|
| `node --test` | Node regression suite on isolated fixtures |
| `node qa/evidence.mjs` and `node qa/topics.mjs` | Synthetic consistency checks and deliberately invalid inputs |
| `node islands/walkthrough.mjs --pair` | Artist and brand, one session in each of two browser profiles at http://127.0.0.1:4319/#signin |
| `node islands/walkthrough.mjs` | Temporary fictional-only demo at http://127.0.0.1:4319/#create with 38 members |
| `node islands/server.mjs` | Normal local app at http://127.0.0.1:4318, persistent data and the historical report |
| `node server.mjs` | Separate earlier analysis console on port 4317 |

The three Windows launchers are `start-faith-demo.cmd`, `start-faith-pair.cmd` and `start-faith.cmd`. Run one temporary demo at a time. Use invented details only. Stop with Ctrl+C. The normal server applies append-only migrations on startup. Back up any existing data folder first. Never point a test server at a personal database. See [QA](../../qa/README.md) for optional Chrome and archive checks.

## Review checklist

1. Register both roles. Verify that setting up a profile, analysing a file and sharing a listing require separate choices.
2. Add two accounts with the same platform and format. Confirm a handle change, change the primary, switch between reports and reload. The private narrative follows the measured primary. Review a named example and the downloadable fictional file with marked replies. It gives an index of 125 from four to five reviewed responses per post and 100 without the five marked later replies. No raw aliases, reply text or individual disclosures should cross the request boundary.
3. Confirm that a listed profile contains no handle, goal, email, metrics, account keys or alternative designs. Check paging, filtering and keyboard return from a member detail. Verify unlisting, consent withdrawal and sign-out.
4. Use two independent sessions to check private and shared Forum content, review totals, follows and removal. Check the original five steps, sign-off reset, missing data and historical route separately.
5. In the [pair walkthrough](../../DEMO.md#artist-and-brand-walkthrough), check the artist-only score, in-app notice and two sides of the partnership. Check independent decisions and deletion of shared history on unlisting. Verify the [complete package](../../qa/README.md#full-project) against the release commit.
6. Update [the release issue](https://github.com/therf1009/faith-app/issues/37) with checks, exact branch and limitations. Keep model calls, social APIs, billing, scheduled workflows, submission and main integration disabled pending the appropriate approval.

## Next release decisions

[PR #36](https://github.com/therf1009/faith-app/pull/36) is the owner review of `phase-2` against `main`. Check its head against the final evidence on [#7](https://github.com/therf1009/faith-app/issues/7). A comment or technical review from either agent is not the owner's approval. Keep the candidate stable pending that decision.

The human owner selects the submission material and approved data scope. For an invented-data demonstration, use the [portable ZIP](../../qa/README.md#portable-walkthrough). The full repository contains the historical notOcto archive, even if a runtime switch hides the route. Verify permissions separately before including it. No demo run establishes real-world accuracy or readiness to operate a public network.
