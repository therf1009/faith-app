# Task ledger

[CHATGPT-LEAD] Inspect [open items](https://github.com/therf1009/faith-app/issues) and [PRs](https://github.com/therf1009/faith-app/pulls) before claiming files. All integration below targets `phase-2`. Commits identify delivered work and PR numbers identify the independent frontend review trail.

## In progress and queued

| Priority | Task and owner | Dependency and files |
|---|---|---|
| P1 | [#7 ChatGPT · integration and evidence](https://github.com/therf1009/faith-app/issues/7) | All features. Lead owns QA, disclosure, review and release notes. |
| P1 | [#17 Claude · Following and review totals](https://github.com/therf1009/faith-app/issues/17) | #16. Forum UI, state and tests. |
| P1 | [#19 Claude · island chooser](https://github.com/therf1009/faith-app/issues/19) | #18, after #17. Workspace presentation and choice handling. |
| P2 | [#21 Claude · keyboard chart detail](https://github.com/therf1009/faith-app/issues/21) | #8 and #11, after #19. Historical chart and associated tests. |

## Integrated

| Priority | Issue | Delivery and dependency |
|---|---|---|
| P0 | [#1 Contracts](https://github.com/therf1009/faith-app/issues/1) | ChatGPT · `40bf851` on Phase 1. Ownership, JSON and review rules. |
| P0 | [#2 Accounts](https://github.com/therf1009/faith-app/issues/2) | ChatGPT · `9882e3d` after #1. Consent, isolation and offline configuration checks. |
| P0 | [#3 Evidence](https://github.com/therf1009/faith-app/issues/3) | ChatGPT · `0b417f7` after #2. Scoring, sensitivity and local design. |
| P1 | [#4 Discovery](https://github.com/therf1009/faith-app/issues/4) | ChatGPT · `d81f43b` after #2 and #3. Consent-based directory and follows. |
| P0 | [#5 My space](https://github.com/therf1009/faith-app/issues/5) | ChatGPT fallback · `b9c9ea6`, `7469d6a` after #3. Claude visual review and refinements in #20. |
| P1 | [#6 Member islands](https://github.com/therf1009/faith-app/issues/6) | ChatGPT fallback · `9676b97` and `392bcc6` after #4 and #5. Claude visual review. |
| P0 | [#8 Trust assessment](https://github.com/therf1009/faith-app/issues/8) | Claude assessment and [PR #11](https://github.com/therf1009/faith-app/pull/11). ChatGPT `44f757a` and #5. Keyboard follow-up in #21. |
| P1 | [#9 Forum persistence](https://github.com/therf1009/faith-app/issues/9) | ChatGPT · `53204e8` contract before `2d2d637`. Requires #2 and #4. |
| P1 | [#10 Forum UI](https://github.com/therf1009/faith-app/issues/10) | Claude · [PR #13](https://github.com/therf1009/faith-app/pull/13) and [PR #15](https://github.com/therf1009/faith-app/pull/15) after #9. |
| P1 | [#12 Local processing](https://github.com/therf1009/faith-app/issues/12) | ChatGPT · `92f3df6` after #3. Shared reply rules and anonymous reduction. |
| P1 | [#14 Review controls](https://github.com/therf1009/faith-app/issues/14) | Claude · [PR #20](https://github.com/therf1009/faith-app/pull/20) after #12. Browser file, previews and saved decisions. |
| P1 | [#16 Forum reliability](https://github.com/therf1009/faith-app/issues/16) | ChatGPT · `331e4a3` after #9. Retry receipts, Following and complete review totals. |
| P1 | [#18 Three island looks](https://github.com/therf1009/faith-app/issues/18) | ChatGPT · `486e18b` contract and `f4f88fc` implementation after #3 and #4. |
