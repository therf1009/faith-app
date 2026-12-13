# Phase 3 status · 13 December 2026

[CHATGPT-LEAD] [phase-3](https://github.com/therf1009/faith-app/tree/phase-3) starts at 379a758 and has its own [integration record](https://github.com/therf1009/faith-app/issues/37). The original branch and owner review below remain separate. Use the [new API contract](PHASE-3.md) and [methods](../creator-tools.md).

* **OpenAI ChatGPT / Codex** coordinated the release and developed the SQLite migrations, queue and notification state, local file processing, recommendations for matching, trend and loyalty calculations, Scout, diagnosis, consent checks, partnership storage and outcome review. Internal Codex agents assisted with the analytics, backend modules and independent audits. The local walkthrough, archives and verification tools also come from Codex.
* **Anthropic Claude Code** implemented the Creator tools and Collab interfaces, including navigation, island status and controls, evidence and settings, keyboard support, partnership messages, invitation states, outcomes and renewal. [PR #45](https://github.com/therf1009/faith-app/pull/45) includes the interface code, copy, styles and UI tests for #40 and #41.
* **Project owner** decides what to submit, deploy and merge. The app has no provider transport, access to a live social stream or device push notification service. All account and partner interactions are between sessions of one local installation. No production performance, future bookings or causal effects are established.

See the [new walkthrough and screenshots](../phase-3-review/README.md) and the [original creator review](../phase-2-review/README.md). The full ZIP contains the project's complete committed source and historical reports. The smaller walkthrough omits historical data. Neither bundle carries the developer's local configuration, accounts or build outputs.

[CHATGPT-LEAD] [Startup verification](https://github.com/therf1009/faith-app/issues/49) covers all three Windows launchers. Codex changed browser startup to wait for the local port and added regression tests for occupied ports. For personal results sign in to the full app on 4318, finish My space setup and visit `#studio`. The two demos share 4319 and use disposable data.

Claude Code moved the existing entry beside the profile and added links to the four sections in [#51](https://github.com/therf1009/faith-app/pull/51). Claude also separated the FAITH index from the score out of 100 in [#52](https://github.com/therf1009/faith-app/pull/52). Codex reviewed the combined changes, checked a fictional Phase 2 account after migration and added browser checks for first-screen visibility, keyboard access and the score after filtering. The [walkthrough](../phase-3-review/README.md) shows where to start.

The joint review includes Claude's follow-up `0c7fe79` for deletion, small changes and partnership history. Codex added checks and corrections for stale refreshes and precision near zero or the baseline. The integrated version passed 208 Node tests and [browser checks](../../qa/creator-journey.mjs) with the artist, brand and a new creator at 1,366, 390 and 320 pixels. The evidence audits covered 20 original cases, 9,792 loyalty and support scenarios, 872 equal-arm comparisons and 14 invalid records. The local scale exercise created 128 profiles, checked every card and verified cleanup. None of these tests validates a prediction. Physical phones and screen readers still merit review.

## Directory refresh · 13 December 2026

[CHATGPT-LEAD] [All 21 results](../phase-3-review/creator-audit.md) were regenerated from the original evidence. ChatGPT / Codex shared the Phase 3 calculations between the engine and Creator tools, refreshed the archive and sample reports, and connected the new values to Claude’s existing analysis text under the [#47 handoff](https://github.com/therf1009/faith-app/issues/47). All 20 fictional series retain their index or original reason for withholding it. Only 18 support Potential. All seven historical comparisons lack first-week reply coverage. The separate historical comparison shows two of 11 earlier commenters again. No additional content was collected.

## Phase 2 baseline · 13 December 2026

[CHATGPT-LEAD] Integration is on [phase-2](https://github.com/therf1009/faith-app/tree/phase-2). It includes `feat/login-directory` at `5193111` and its ancestor `main` at `5ee37a2`. [PR #36](https://github.com/therf1009/faith-app/pull/36) is open for owner review. The owner decides the data scope, what to submit and whether to merge into main. No deployment, submission or live provider access has been performed.

## Working paths

* Creators start in **My space**. Explorers start in **Feed**. Registration never grants processing permission. A separate local consent and a second listing decision control analysis and discovery.
* One user can maintain several combinations of platform, handle, format and distribution. Each series has its own genres, evidence, review rules and baseline. Only the primary series can contribute a measured statement to the owner's career summary. A handle or genre correction can preserve the original report on its existing series.
* Named fictional cases and complete invented logs exercise all six analytical modules. Anonymous totals and locally processed reply files support narrower claims. Browser reply review sends five disjoint counts per post. If replies carry an explicit disclosure, a second set of counts shows what changes without them. No individual text, flags, aliases or reply times are sent.
* A local model chooses a theme from craft and genres using English and Romanian terms. Each creator can preview three looks and save one. The seed selects one of three rotatable scenes for each of six subjects. No bespoke asset is required. Discovery paints at most 12 member thumbnails at once. The original 21 authored places remain separate. Only a listed member's chosen design is visible to others.
* The Forum keeps private and explicitly shared member posts, likes and reviews across restarts. Scripted examples and visitor responses are distinct. Neither supplies evidence to the index.
* The optional temporary demo on port 4319 has 20 fictional cases, 38 listed demonstration members, a separate session cookie and no historical report. Its [portable ZIP](../../qa/README.md#portable-walkthrough) runs with the historical archive removed. Use invented input only.

## Evidence and limits

The Phase 1 baseline had 59 passing tests. With Phase 2, all 150 pass. The [analytical audit](../analytical-validation.md) reconciles the 20 source logs under eight combinations of the review and market controls. The 160 comparisons check implementation consistency on synthetic data.

| Local verification | Result |
|---|---|
| 12 [browser scenarios](../../qa/README.md) at 1366 × 850, 390 × 844 and 320 × 720 | All 36 Chrome runs passed with WebGL disabled and motion reduced. They include both roles, privacy, member paging, sign-out, shared Forum actions and accessible chart values. |
| WebGL startup, pause and simulated loss | Normal and reduced motion checks passed. Panels remained readable before rendering, after resuming from My space and on returning to CSS. |
| Normal and temporary Windows launchers | With browser opening suppressed, both served the app, accepted a fictional sign-in and cleared the session on sign-out. The temporary server cleaned its database on Ctrl+C. |
| Portable walkthrough | A clean extraction served 90 runtime assets, 20 fictional cases, 38 members and three selectable styles. The historical routes were unavailable. |

These are local Chrome viewport checks. Physical phones, other browser engines and assistive technology still need separate evaluation. See the [task ledger](TASKS.md) for attribution and [release issue](https://github.com/therf1009/faith-app/issues/7) for the final commit and archive fingerprint.

The original 20 synthetic logs contain 267 posts and 14,025 reply records. At the default settings 18 cases have an index and two lack enough evidence. One of the 18 changes direction when shared wording is excluded. No result validates human identity, automated authorship, a causal effect of AI or predictive accuracy on real creators. The historical notOcto snapshot is separate. Its 151 uploads cannot establish a current comparison. Cumulative views by publication date do not measure views gained within the window.

Configuration checks report presence only. No platform login, credential verification, API read, remote inference, earned reach forecast or billing occurs. The model contract is tested with local substitutes. Missing evidence stays missing. The account system is a supervised local prototype without email verification or password recovery.

## HackStage contribution record

* **OpenAI ChatGPT / Codex** led integration, planning and contracts, prior analysis and the debug console, storage and server changes, personal evidence, local filtering, design selection, member discovery, Forum persistence, tests and documentation. Under the agreed fallback it implemented the registration flow, owner workspace, account editor, member views and procedural island renderer in the Phase 1 style. It also fixed the 3D startup transition and checked the accuracy of the in-app explanations. It reviewed the integration of Claude's work.
* **Anthropic Claude Code** led visual design and frontend work for the original Islands, 3D worlds, Forum and sign-in. In Phase 2 it reviewed the fallback screens, corrected the presentation of examples and real counts, connected Forum posts and reviews to storage, added member links, keyboard-readable historical tables and Following, built local-file review, the disclosure comparison, saved filters, retry handling, aggregate ratings and the island picker, and contributed frontend tests. It modelled the 12 additional subject scenes, varied the silhouettes by seed and tied the descriptions to the artwork.
* **Project owner** retains creative and release authority. See [DECISIONS](DECISIONS.md) and the [task log](TASKS.md) for provenance. Asset licences and the pre-existing historical data source are listed in [Islands](../../islands/README.md#disclosure).
