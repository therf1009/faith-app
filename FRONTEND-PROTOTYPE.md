# FAITH Engine · interface contract for iteration 2

One unnamed fictional event log opens directly on **Report**. A creator and a reviewer can change assumptions together. **Debug console** explains exactly how the last successful run was calculated. No accounts, persona selection, public profiles, rankings or live integrations. This document replaces the earlier five-screen walkthrough for this branch.

Compare frontend variants using the same sample, API, model and tests. The original art direction remains on `frontend/corridor`. This iteration keeps the dark background, condensed type and acid-green accent from The Corridor. Use clear text, visible focus, native buttons, labeled switches and keyboard-accessible dialogs on desktop and phones.

## Shared controls

| Control | Effect |
| --- | --- |
| Report | Show the last successful calculation. Navigation keeps the review choices. |
| Debug console | Open the last inspected engine, starting with Human Integrity. |
| Data | Explain the two date windows and open the fictional JSON controls. |
| Download template | Save a complete synthetic scenario from `GET /api/template`. This is the data format for testing additional samples. |
| Choose file, fictional confirmation, Run file | Select edited JSON, confirm it contains only fictional records and run it through the same engines. Invalid input shows an error. The last successful report stays intact. |
| Use built-in sample | Discard the loaded data, restore the original inputs and calculate again. Refreshing also starts fresh. |
| Run again | Re-run the current event log with the current filter decisions. Every successful run increments the run number, selects the recommendation and clears manual approval. |
| Close or Escape | Dismiss the dialog without sending any information to a partner. |
| Retry | Repeat a failed report request after checking that the local server is running. |

## Report

| Element | Description |
| --- | --- |
| Creator potential card | The card shows a 1–99 Potential rating plus five 1–99 creator attributes: ENG (engagement), RET (retention), QLT (quality), EVD (evidence) and STA (stability). A rating is omitted when its input is unavailable; an instability caution appears if removing one post changes growth direction. These illustrative scales are not predictions. Open Potential for the underlying calculation and sample requirements. |
| Set aside repeated ads | Toggle exclusion of copied promotional clusters in both periods. Source-marked service replies stay excluded. |
| Set aside shared phrases | Test the effect of sidelining a coordinated-looking fan prompt. Shared wording is ambiguous. |
| Hide disclosed AI works | Exclude generated works with supporting disclosures from the external trend. This may change external support for a match. It has no weight in the personal index. |
| Restore defaults | Restore all three switches without replacing a loaded scenario. |
| Review examples | Expand sample replies, account counts, post counts and timing. Review calculation opens Human Integrity. |
| External trend | Compare distinct works and show post, repost and exclusion counts. Expand Where the trend comes from for origin labels and wider discussion. Inspect opens Market. |
| Traffic | Count flagged metrics. Compare traffic expands both periods, missing values and explanations. Inspect opens Traffic. |
| Next step | Explain the suggested opportunity, supporting requests, limitations and a measurable first experiment. Why this suggestion opens Faith. Matching details opens the model and option counts. |
| Review opportunities | Compare the recommendation and alternatives. A conflict disables selection. Choosing another offer clears approval. |
| Review checkbox and Preview brief | A reviewer must select and approve an available offer. The brief includes counts and limitations, without reply text or account identifiers. |
| Options and Print / Save PDF | Return to the available choices or open the native print dialog. No partner contact or booking occurs. |

## Debug console

Each engine button shows one summary from the same API response. Select a module to inspect its **Inputs**, ordered **Calculations** and **Outputs**. The report and console share the same run number. Every derivation comes from the backend.

| Module | Key evidence |
| --- | --- |
| 01 Human Integrity | Raw and eligible rows, skipped events, cluster rules, exclusions and unique account/post counts per window. |
| 02 Traffic | Previous and current counters, ratios, thresholds, missing baselines and flags. |
| 03 Market | Posts grouped by work, conflicting labels, disclosure evidence, external request counts and growth. |
| 04 Potential | Per-post rates, index, return rate and sensitivity to omitting one post. |
| 05 Matching | Training counts, model features, log odds, threshold, request counts, blocked offers and tie-breaking. |
| 06 Faith | Pattern of growth, evidence quality, market direction, recommended test and caution. |

**Classify** runs a fictional English or Romanian sentence through the local request model. It shows the recognized terms, reason, log odds, uncalibrated score and label. It cannot change the report. **Save trace** downloads the six traces for the current run as JSON. It omits the raw event log. Offer titles, topics, actions and model terms can be present, so use fictional examples only.

## Acceptance checks

1. Confirm the creator card shows ratings from 1–99. Run `python potential_calculator.py` and confirm its example Potential rating is 75. Open Potential to inspect the underlying calculation.
2. Keep all external works. Growth becomes 100% and the personal index stays 200. Restore defaults.
3. Exclude shared phrases. Bucharest has 9 requesting accounts, down from 19. Inspect the matching evidence.
4. Test “Când mai cântați la Cluj?” and “Nu veniți la Cluj” in Matching. Only the first is a request.
5. Approve an available alternative and preview it. Change a filter and verify approval is required again.
6. Import an edited fictional template. Verify a missing traffic metric stays unavailable. Try an invalid file, then restore the built-in scenario.

See [README.md](README.md) for running the app, the data format, engine limitations and contest notes.
