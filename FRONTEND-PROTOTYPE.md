# FAITH Engine · frontend brief for the supervised prototype

**Build this version first.** [The full interface plan](FAITH-Frontend.md) is the longer roadmap. [Scoring rationale](FAITH-Plan.md) and [team research](FAITH-Teams.md) explain the decisions. The prototype is private and uses fictional test data only.

## What every design must demonstrate

A team member sits with one creator. Together they select their case, check what the report covers, review suspicious replies, explore the surrounding trend and take away a brief for one realistic opportunity. The creator never receives an AI-authorship verdict. There is no public profile, login, automated posting or leaderboard.

Keep the entire working journey under four minutes. Other designers may change the layout and visual approach. Preserve these interactions and the shared backend so the comparison is fair.

## Screens and controls

| Surface | Required behaviour |
| --- | --- |
| Start | Show FAITH Engine, the fictional-data label, a creator selector and their goal. Offer a musician, a food creator and a streamer. Changing creator clears the previous session. Show what data is analysed. The operator confirms simulated consent and starts the review. |
| Performance | Lead with the filtered index, current and previous responses per post, dates, and the difference from observed growth. Show the formula and exact counts on demand. A zero or insufficient baseline shows a reason instead of a score. |
| Review | Inspect a flagged cluster with its sample wording, source, timing, spread, and effect on both periods. Keep or set aside uncertain replies. Confirmed automated replies stay excluded. Let the supervisor restore defaults. Show view, follow, share and click anomalies separately. A spike alone cannot remove views. |
| Market | Compare external posts with distinct works and disclosed generated works. Toggle the exclusion of generated works and inspect unknowns. Keep real requests under excluded posts visible as context. Never recalculate the personal score from market volume. |
| Opportunities | Explain each option with the creator's requests, external context, counterevidence and constraints. A blocked option cannot be selected. A reviewer can choose another eligible option. |
| Brief | Require a human review before finalising. Preview and print or save a one-page brief with a measurable next step, counts, scope and limitations. Exclude private comments and handles. No automatic outreach. |
| Shared | Navigate back without losing decisions. Switching cases or resetting cancels pending requests and discards changes. Provide a retry action on errors. No false success or stale exports. |

## Comparison contract

Use the supplied Node server. Keep analysis, example generation and tests unchanged when comparing frontends. The reference frontend lives in `index.html`, `app.js` and `style.css`, with optional local font assets. No dependency installation or API keys.

- `GET /api/cases` returns the case selector and available context.
- `POST /api/analyze` takes the case ID, consent, supervisor decisions and market filter. Use its result for every displayed metric, evidence item, comparison and recommendation.
- Display an account at most once per post. The personal index is 100 × current filtered responses per post ÷ the creator’s previous filtered responses per post. Preserve negative opinions. A rate of 12 after 8 gives an index of 150, or 50% growth.
- Recheck the latest result before exporting. A change invalidates prior review. Preserve the sample label on every export.

## Visual direction

Use the supplied design boards as art direction. Keep the distinctive typography, strong colour contrast, concise labels and print-inspired graphic details. Let the data and the next action lead inside the workspace. Use keyboard-accessible controls, visible focus, readable charts with counts, reduced motion and responsive layouts for a 390 px phone and a projector.

## Review script for comparing variants

1. Start the musician case and explain why the raw and filtered growth differ.
2. Change a suspicious cluster, verify the result changes, then restore defaults.
3. Switch the external content filter. Market figures should change while the personal index stays fixed.
4. Choose an eligible opportunity, review the evidence and print the brief.
5. Switch creators. No previous results should remain. Check the sparse-data case and a narrow screen.

Compare completion time, incorrect interpretations, ease of finding evidence and whether the creator knows what to do next. Keep sample figures and algorithms identical across variants.
