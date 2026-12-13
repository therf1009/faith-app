# How FAITH evaluates a creator

[CHATGPT-LEAD] Phase 3 · [API examples](coordination/PHASE-3.md) · [Existing FAITH index](analytical-validation.md) · [Source code](../islands/insights.mjs)

## What the inputs mean

A comparison covers one primary account, platform, format and distribution. The first 28 days and the following 28 days determine which posts enter each period. Observe every release for 168 hours from publication, including releases near the boundary. The import needs 63 complete days from the UTC start. Include posts with no replies.

For topics, choose one stable label per post before comparing periods. An account can appear in more than one topic. Never add distinct audience totals across topics, platforms or people. A report contains at most eight topics. Topic activity is a separate, replaceable report on the primary channel. It leaves the Phase 2 comparison and original data intact.

| Evidence | What FAITH can measure | What stays unknown |
|---|---|---|
| Full fictional FAITH case | Reviewed response rates, topic and overlap under the saved review rules | Its aggregate period traffic does not establish a first-week view rate. Support and returning viewers are missing. |
| Older anonymous activity totals | The existing personal comparison in My space | Totals alone cannot identify returning accounts. |
| [Local activity file](../islands/public/topic-example.json) | Browser computes account overlap per topic. Use stable aliases across periods, a distinct reply ID, first-week views per post and a documented support flag where available. | Viewer identity, audience reach and AI-related view effects are unavailable from replies. |
| [Aggregate template](coordination/PHASE-3.md) | Enter already reviewed counts, unique viewers and overlap, documented support and any independently supported view comparisons. | A file cannot prove its own provenance, consent, coverage or correct randomization. |

The browser applies the [existing sampling and repetition rules](../islands/public/reply-rules.js) across each period before grouping by topic. The topic importer excludes source-marked automation and repeated promotions and retains ambiguous shared wording. It counts an account once per post. Other review settings in the original comparison do not change this separate import. Optional disclosure flags do not identify authorship. The server receives topic names and counts only, without the file's aliases, individual timestamps, text or flags. Use labels without names or sensitive information.

Support needs a recorded action, for example a confirmed event RSVP from a responding account. Define the same action before both windows. In a local file, mark each eligible reply true or false only when coverage is complete. A single true row suffices for that account in its period. Missing coverage with responses yields an unknown support count. A fully observed topic with posts and no responding accounts has zero supportive responders.

## Growth, topic trends and loyalty

The personal index is 100 × current reviewed responses per post ÷ earlier reviewed responses per post. It needs five posts in each window and 20 earlier reviewed responses. An index of 125 means +25% per post. It is not bounded at 100.

A view trend compares first-week views **per post**, with at least five posts each, complete views and a positive earlier rate. The largest strictly positive percentage change leads the path only if unique. Equal leaders, declines alone and missing evidence yield no leading topic. A topic can see more total views while its per-post trend falls. This is a description of the supplied content, independent of market supply. A change can reflect age, distribution, a low baseline or a single exceptional post. No significance test is implied.

Responding loyalty is the fraction of earlier distinct responding accounts that returned to respond on the same topic. Viewer loyalty uses the intersection of measured viewing accounts instead. Treat separately supplied viewer counts as unknown until the platform or export provides both totals and the overlap. Neither measure establishes a count of individual people.

## Potential and Scout

Both scores are bounded descriptions using provisional weights. The [checks](../qa/topics.mjs) exercise direction, missing values, arithmetic and stability. Calibration against later outcomes on independent real creators remains future work. Do not rank applicants, predict event sales or make eligibility decisions from these scores alone.

Both measures require a valid personal index, measured returning accounts and at least 20 distinct earlier responders. Use fractions from 0 to 1 in the following table. Round the final score to one decimal.

| Term | Definition |
|---|---|
| R | Returning responders divided by earlier distinct responders |
| V | Returning viewers divided by earlier unique viewers, when at least 20 earlier viewers are measured |
| G | Smaller of 1 and personal index divided by 200. No change gives 0.5. Doubling or more gives 1. |
| S | Smaller support count from the two periods divided by earlier responders. This rewards sustained breadth without claiming that the same supporters returned. |
| C | Smaller of 1 and current distinct responders divided by earlier distinct responders |

* **Potential** is 70R + 30G when V is missing or too sparse. With V, the score is 60R + 10V + 30G. Comparing scores with different coverage requires care.
* **FAITH Scout** is 60R + 25S + 10C + 5G. It requires a self-declared artist profile and measured support in both windows. An extreme growth spike contributes at most five points. Artists see Scout privately. A missing result stays unavailable.

The two-topic exercise has 80 earlier Art responders and 60 returning, so R = 0.75. Of 500 earlier viewers, 200 returned. The index is 125. Potential is 67.8 and Scout is 64.4. The separate raw activity fixture uses different counts and no viewer identities, giving 71.3 and 70.6 respectively.

## FAITH Diagnosis

Repeated comments, suspicious ratios and changes in external AI-generated content cannot determine how many views an AI system caused or prevented. Diagnosis covers the **current period only**. Neither its comparison nor any anomaly warning changes personal performance, Potential or Scout.

1. With no compatible evidence show unknown. If only one direction has a declared estimate from a platform or experiment, display only that direction. Never substitute zero for the other.
2. With declared added and lost estimates, net is added minus lost. The comparison total is observed views minus net. A negative net raises the comparison total. This is a scenario based on supplied estimates.
3. With an equal-arm experiment, use disjoint predeclared segments of exposure slots, randomized within segment. Specify the AI intervention, comparable control, same observation interval and counting rule before testing. Each slot can count once. Include both arms in observed views. The owner attests to these assumptions. Do not include inferred labels, overlapping arms, differently sized arms or post-hoc groupings.

For each segment subtract control views from views with the intervention. Add positive differences separately from the magnitude of negative differences. The net describes the tested slots. Untested views stay untouched. The comparison models replacing the tested AI arm with an equal-sized control. Individual altered views remain unidentifiable. Removing each segment in turn checks whether a segment determines the net direction. Sampling noise can inflate both sign-specific totals, especially with many segments. The method does not compute a confidence interval or establish a cause from observational data.

In the fictional exercise, 500 versus 380 gives +120. Another segment with 210 versus 250 gives −40. The comparison covers 1,340 of 1,500 views. Net is +80 and the adjusted scenario is 1,420. Dropping the first segment reverses the sign.

## Collab and renewal

Listing an island and joining Collab are separate choices. The [matching service](../islands/partnerships.mjs) considers two participating creators, including artists, or a creator and a brand. Two brands cannot match. A brand can express a topic through its interests without claiming an audience. Exact shared topic names ignore case, accents and extra whitespace. Creators need measured views, a comparable view trend and available Potential. Real and fictional participation stay separate. Topics come from the member's own work. The app does not change content or recommend editorial directions to meet a sponsor's needs.

For each shared topic, the private ordering uses 45% Potential, 20% returning responder rate, 10% returning responder volume, 10% view trend, 5% views per post, and up to 10% from separately measured viewer overlap. The trend component is 1 for rising, 0.5 for steady and 0 for falling. The volume components use count ÷ (count + 10), with 1,000 in place of 10 for views per post. Viewer overlap divides its weight equally between rate and volume. Missing viewer evidence contributes no bonus. For two creators the topic score averages the two sides. The brand contributes no audience score. The best common topic supplies 85% of ordering, and up to three shared interests supply 15%. Weights are a design choice. Stronger data coverage can improve placement. Never interpret placement as estimated commercial success.

Only up to 12 candidates are shown together. A suggested match exposes the member name, profile kind, one shared topic and shared interests. The other party must accept before either can write. In-app messages are private to the pair. Members should avoid sensitive data. This prototype has no external delivery, identity verification, payment, contract or commercial reporting integration.

Choose one unit when inviting. Each side compares its own two comparable periods, then shares before and after counts and a renewal decision once. Both reports become visible to the pair as submitted. A positive change for one person can accompany a decline for the other. The summary distinguishes these outcomes. Costs, exposure, attribution and goals still need discussion. Both parties must choose renewal. Either can close a link. Leaving Collab, unlisting or withdrawing removes shared history for both sides.

## Island preparation and notification

The existing island is an instant preview. A request saves its state to SQLite and processes the local path and artwork in separate steps. The server resumes unfinished work at start, including after an extended shutdown. It keeps an unread notice until acknowledged. There is no artificial waiting, external queue, background platform scan, model billing or email. Only an explicit user request creates work. Profile or source changes retire outdated output.

The private path begins with the craft, uses up to three declared genres and can finish with the leading topic. The [offline model](../islands/design.mjs) chooses decoration using that topic when available, otherwise the profile context. A private seed keeps the selected variation reproducible. If listed, the prepared decoration is visible and may suggest a subject. Neither the path nor the supporting measurements enter the member card.
