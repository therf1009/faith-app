# What the FAITH index measures

[CHATGPT-LEAD] Phase 2 · 13 December 2026

The index asks how many different accounts responded to each post, on average, compared with that creator’s earlier posts of the same kind. A score of 125 means a 25% increase in reviewed account responses per post. An index of 100 means no change. A score of zero requires a measurable baseline. A missing result has its own explanation.

## Worked example

The [fictional reply file](../islands/public/reply-example.json) covers two 28-day publishing windows. Follow each post for its first 168 hours, exclude the creator's own replies, deduplicate reply identifiers and count each responding account once per post. Include posts with no replies. Use the same rule choices in both periods.

| Quantity | Earlier | Later |
|---|---:|---:|
| Posts | 5 | 5 |
| Observed account–post pairs | 25 | 30 |
| Pairs with only automatic replies | 5 | 5 |
| Reviewed pairs | 20 | 25 |
| Reviewed pairs per post | 4 | 5 |

The reviewed index is `100 × (25 ÷ 5) ÷ (20 ÷ 5) = 125`. Observed growth is 20%. Reviewed growth is 25%. Their five percentage point difference describes a counting choice. It does not estimate an effect caused by AI.

The [second fictional example](../islands/public/reply-disclosure-example.json) preserves those counts and marks one eligible reply on each later post with an explicit AI assistance disclosure. Setting those replies aside leaves 20 reviewed pairs in both periods, giving an alternative index of 100. A pair still counts if the account supplied another eligible reply on that post. The check holds the original repeat labels fixed. Unmarked replies have unknown authorship. Self replies and records outside the window cannot trigger an alternative.

## Separate questions and evidence

| Question | Required evidence | Interpretation limit |
|---|---|---|
| How did engagement change? | At least five comparable posts per period and 20 earlier reviewed pairs | A within-series ratio. No cross-platform score, normalization by follower count or forecast. |
| How dependent is the comparison on the filter? | Both shared-wording choices or explicit reply disclosures | A different direction, including moving to flat, calls for review. A lost denominator is reported separately. |
| Could one post change the result? | Per-post counts for both periods | Omit one post at a time after the original threshold is met. Recalculate both rates. The range is descriptive and has no confidence level. |
| Did accounts return? | Stable, eligible identifiers across the two periods | Account overlap is unavailable from the anonymous aggregate uploads. |
| Is there unusual traffic? | Comparable traffic measurements with positive denominators | Rule-based warnings prompt a source check. They remove no views or responses. |
| Did external activity change? | Comparable external works, identifiers and origin declarations | Group reposts by work. Exclude only consistently labelled generated works with disclosure when the filter is enabled. Conflicts stay unknown. |
| Is an offer worth testing? | Retained requests on at least two own posts and an eligible offer | Rank by distinct own requesters, then external support. Uncalibrated request intent and support cannot predict a sale. |

The two anonymous input paths deliberately omit the last four measurements. Only the complete fictional logs exercise all six engine modules. A listed card uses declared identity fields and the selected design. A private score, owner goal, account handle, Forum reaction or external work never becomes a public performance ranking.

## Reproducible audit

From the repository root, run `node --test` and `node qa/evidence.mjs`. The [audit](../qa/evidence.mjs) uses the tracked synthetic logs directly and never opens a personal database. It enumerates the two promotional choices, two shared-wording choices and two market choices per case. The reference counter scans every candidate ten-minute window instead of reusing the production moving window. It recounts eligible pairs and returns, checks the index by cross multiplication and recomputes every single-post omission. It also checks the external work count, offer eligibility and ranking, then removes all traffic and external works to verify score independence.

| Baseline measure | Reconciled value |
|---|---:|
| Fictional creators / rule combinations | 20 / 160 |
| Posts / reply records | 267 / 14,025 |
| Eligible replies / observed pairs | 13,905 / 13,865 |
| Reviewed pairs at default settings | 12,464 |
| Scored / withheld | 18 / 2 |
| Cases with a traffic warning / suggested offer | 4 / 18 |

With the default filters, Sorina changes direction when shared wording is set aside. Miron and Octav are sensitive to a single post. The two diagnostics answer different questions. The counts above concern synthetic examples and should never appear as adoption or accuracy metrics.

## Checking possible requests

The local model uses 12 original examples per class in English and Romanian. It scores unique words with add-one smoothing. The score is an uncalibrated model output. At 0.75 or higher a message with an exact topic can count toward an offer if it passes the other checks. Negations are set aside. A second guard abstains on recognised cancellation or avoidance language, even when polite words raise the score. The same guard applies to the creator's own replies and to external evidence.

Run `node --test request-evidence.test.mjs` to reproduce the diagnostic examples. Before the guard, “Please cancel the concert in Cluj” and “Vă rog, fără concert în Cluj” both counted in favour of a Cluj concert. Each now returns `uncertain`. The unrounded model score is preserved for inspection. Replacing two invitations with two refusals in an otherwise identical fictional log removes the proposed offer without moving the index, traffic checks or external supply. One account on two posts still counts as a single source.

These are deliberately chosen regression cases. They cannot estimate error rates. The guard can miss paraphrases or withhold valid interest, for example when a message cancels one destination and requests another. FAITH leaves the entire ambiguous message out of both offers. Review the wording before acting.

## Limits before a live pilot

* The suite checks implementation consistency. It cannot validate real authorship, population-level precision, causal effects, actual demand or transport to a new audience.
* The English and Romanian request model uses a small original training set. Before live use, collect permitted labelled examples, split by creator and time, score errors and abstentions by language, and review false positive costs. Revisit the minimum history thresholds and repeat heuristics with that evidence.
* The historical notOcto report has no current comparison window. Views grouped by a video's release date are cumulative snapshot counts. They cannot reconstruct views earned during those months. The report stays outside the synthetic audit and the fictional walkthrough.
