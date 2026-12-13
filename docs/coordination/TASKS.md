# Task ledger

[CHATGPT-LEAD] Inspect [open items](https://github.com/therf1009/faith-app/issues) and [PRs](https://github.com/therf1009/faith-app/pulls) before claiming files. Phase 3 integrates on `phase-3`. Phase 2 stays at `379a758` pending owner review.

## Phase 3

| Priority | Issue | Owner, evidence and dependencies |
|---|---|---|
| P0 | [#49 Phase 3 startup](https://github.com/therf1009/faith-app/issues/49) | ChatGPT · verify all launchers, prevent accidental navigation to an older checkout and check the full directory. |
| P0 | [#48 Creator tools entry](https://github.com/therf1009/faith-app/issues/48) | Claude Code · surface the existing tools in My space without changing the product design or API. Depends on #45. |
| P0 | [#46 Creator rerun](https://github.com/therf1009/faith-app/issues/46) | ChatGPT · shared directory and studio calculations, 20 original cases, seven archived comparisons and a [reproducible report](../phase-3-review/creator-audit.md). |
| P1 | [#47 Display results](https://github.com/therf1009/faith-app/issues/47) | Claude Code assignment handed back to ChatGPT after #46. Only existing Overview and Change text bindings, plus integration checks. |
| P2 | [#50 Potential explanation](https://github.com/therf1009/faith-app/issues/50) | Claude Code · distinguish the FAITH index from the Potential score in report calculations. ChatGPT · README and integration review. |
| P0 | [#37 Integration](https://github.com/therf1009/faith-app/issues/37) | ChatGPT · `9b72d4d` contract before frontend handoff, `ac7f257` preparation, `18a8138` service integration, `287a59d` provenance and privacy, `4d284f6` full archive. |
| P0 | [#38 Potential and Scout](https://github.com/therf1009/faith-app/issues/38) | ChatGPT · `afa252e` measures, `96e83e3` local processing, `2454f96` rounding and `0187793` independent audit. |
| P1 | [#39 Collaboration](https://github.com/therf1009/faith-app/issues/39) | ChatGPT · `9b9a05a` introductions and renewal, `9e26e70` comparison of both outcomes. Uses #38 and listing consent. |
| P0 | [#40 Creator tools](https://github.com/therf1009/faith-app/issues/40) | Claude Code · [PR #45](https://github.com/therf1009/faith-app/pull/45) after the #37 contract. Secondary menu, notification, path, evidence, scores and artist controls. |
| P1 | [#41 Partnership screens](https://github.com/therf1009/faith-app/issues/41) | Claude Code · [PR #45](https://github.com/therf1009/faith-app/pull/45) shares the #40 route and settings. Uses #39 and the #44 walkthrough. |
| P1 | [#43 View experiment](https://github.com/therf1009/faith-app/issues/43) | ChatGPT · `46b1721` contract then `032a139` calculations and stability. |
| P1 | [#44 Two-session demo](https://github.com/therf1009/faith-app/issues/44) | ChatGPT · `76ed893` two temporary sign-ins for #39–41. No scripted partnership or reactions. |
| P0 | [#45 Joint review](https://github.com/therf1009/faith-app/pull/45) | Claude Code · `228befc` and `0c7fe79` address the integration review. ChatGPT · additional checks of stale responses and precision, three-session Chrome exercise, extracted packages and branch verification under #37. |

## Phase 2 integration

| Priority | Issue | Delivery and dependency |
|---|---|---|
| P0 | [#1 Contracts](https://github.com/therf1009/faith-app/issues/1) | ChatGPT · `40bf851` on Phase 1. Ownership, JSON and review rules. |
| P0 | [#2 Accounts](https://github.com/therf1009/faith-app/issues/2) | ChatGPT · `9882e3d` after #1. Consent, isolation and offline configuration checks. |
| P0 | [#3 Evidence](https://github.com/therf1009/faith-app/issues/3) | ChatGPT · `0b417f7` after #2. Scoring, sensitivity and local design. |
| P1 | [#4 Discovery](https://github.com/therf1009/faith-app/issues/4) | ChatGPT · `d81f43b` after #2 and #3. Consent-based directory and follows. |
| P0 | [#5 My space](https://github.com/therf1009/faith-app/issues/5) | ChatGPT fallback · `b9c9ea6`, `7469d6a` after #3. Claude visual review and refinements in #20. |
| P1 | [#6 Member islands](https://github.com/therf1009/faith-app/issues/6) | ChatGPT fallback · `9676b97` and `392bcc6` after #4 and #5. Claude visual review. |
| P1 | [#7 Integration, evidence and release review](https://github.com/therf1009/faith-app/issues/7) | ChatGPT · `eedfeee`, `cf1eb00`, `9924d9d`, `02efbb2`, `01bdc8b` and `8235c2c`. Checks, API replay, handover and disclosure. [PR #36](https://github.com/therf1009/faith-app/pull/36) remains an owner decision. |
| P0 | [#8 Trust assessment](https://github.com/therf1009/faith-app/issues/8) | Claude assessment and [PR #11](https://github.com/therf1009/faith-app/pull/11). ChatGPT `44f757a` and #5. Keyboard follow-up in #21. |
| P1 | [#9 Forum persistence](https://github.com/therf1009/faith-app/issues/9) | ChatGPT · `53204e8` contract before `2d2d637`. Requires #2 and #4. |
| P1 | [#10 Forum UI](https://github.com/therf1009/faith-app/issues/10) | Claude · [PR #13](https://github.com/therf1009/faith-app/pull/13) and [PR #15](https://github.com/therf1009/faith-app/pull/15) after #9. |
| P1 | [#12 Local processing](https://github.com/therf1009/faith-app/issues/12) | ChatGPT · `92f3df6` after #3. Shared reply rules and anonymous reduction. |
| P1 | [#14 Review controls](https://github.com/therf1009/faith-app/issues/14) | Claude · [PR #20](https://github.com/therf1009/faith-app/pull/20) after #12. Browser file, previews and saved decisions. |
| P1 | [#16 Forum reliability](https://github.com/therf1009/faith-app/issues/16) | ChatGPT · `331e4a3` after #9. Retry receipts, Following and complete review totals. |
| P1 | [#17 Following and totals](https://github.com/therf1009/faith-app/issues/17) | Claude · [PR #22](https://github.com/therf1009/faith-app/pull/22) after #16. Safe retries, filter and visible readings. |
| P1 | [#18 Three island looks](https://github.com/therf1009/faith-app/issues/18) | ChatGPT · `486e18b` contract and `f4f88fc` implementation after #3 and #4. |
| P1 | [#19 Island picker](https://github.com/therf1009/faith-app/issues/19) | Claude · [PR #25](https://github.com/therf1009/faith-app/pull/25) after #18. Reversible choices and one turntable. |
| P2 | [#21 Accessible chart values](https://github.com/therf1009/faith-app/issues/21) | Claude · [PR #28](https://github.com/therf1009/faith-app/pull/28) after #8. Ten tables and data fidelity checks. |
| P1 | [#23 Disclosure check](https://github.com/therf1009/faith-app/issues/23) | ChatGPT · `fc03731` contract and `f2a007e` after #12. Optional second reading and anonymous validation. |
| P1 | [#24 Private disclosure comparison](https://github.com/therf1009/faith-app/issues/24) | Claude · [PR #32](https://github.com/therf1009/faith-app/pull/32) after #23. Marked and newly excluded pairs, overlaps and a withheld or fragile alternative. |
| P1 | [#26 Career summary](https://github.com/therf1009/faith-app/issues/26) | ChatGPT · `486e87d` after #18 and #23. English and Romanian terms, scoped comparison and in-place listing refresh. |
| P1 | [#27 Portable walkthrough](https://github.com/therf1009/faith-app/issues/27) | ChatGPT · `df7737c` and `89e8634` after #7. Explicit runtime package, fictional-only data and independent verification. |
| P1 | [#29 Member variety](https://github.com/therf1009/faith-app/issues/29) | Claude · [PR #34](https://github.com/therf1009/faith-app/pull/34) after #19. Twelve new scenes and seed-based selection with matching descriptions. |
| P1 | [#30 Edit a series](https://github.com/therf1009/faith-app/issues/30) | ChatGPT · `244c51a` contract and `433b149` after #2. Preserve scope, evidence, selection and follows. |
| P1 | [#31 Account editor](https://github.com/therf1009/faith-app/issues/31) | ChatGPT · `0f345d4` after #30 and [PR #32](https://github.com/therf1009/faith-app/pull/32). Recorded fallback, same-account confirmation and preview retained. |
| P1 | [#33 Offer evidence](https://github.com/therf1009/faith-app/issues/33) | ChatGPT · `a3486c9` after #3. Abstain on recognised withdrawals and distinguish repeat requests from audience breadth. |
| P1 | [#35 Readable 3D arrival](https://github.com/therf1009/faith-app/issues/35) | ChatGPT · `ed3f50e` and `e7bbcee` after the recorded fallback. Keep CSS until the first opaque frame and restore it on pause or context loss. |
