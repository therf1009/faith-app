# FAITH · Is my audience growing, and what should I do next?

**Private creator workspace · HackStage product proposal · 12 December 2026**  
[Interface and controls](FAITH-Frontend.md) · [Creator team research and commercial opportunities](FAITH-Teams.md)

A creator authorises analysis of their own accounts. FAITH measures how people respond to their work, checks whether artificial activity changes that picture and identifies an opportunity worth testing. The creator's work never receives an AI-authorship verdict. Fan profiles, public scores and partner access are outside the first release.

## The first screen answers three questions

| Question | What the creator sees | Which data can change it? |
| --- | --- | --- |
| Is my own audience responding more? | A personal FAITH score with the underlying counts, previous period and data coverage | Only the creator's own comparable results, using the same measurement rules in both periods |
| How much does filtering matter? | Observed and adjusted performance side by side, plus separate evidence for synthetic content and artificial activity in the wider market | The creator's engagement affects the first comparison. External posts affect the market view only. |
| What can I do with this information? | One proposed booking, collaboration, affiliate pilot or creative experiment, with evidence for and against | The creator's goals and constraints, their own audience requests and the surrounding market |

**Design principle.** Someone spamming a creator should not be able to lower their score simply by increasing the share of bad traffic. Count qualifying responses after removing supported invalid activity. Never multiply performance by a “human percentage” or penalise the creator for what others publish.

## A personal score that can be checked by hand

For the first version, measure **audience response per comparable post**. A score of 100 means the creator has maintained their previous response rate. A score of 150 means it grew by 50%. This index has no upper cap. It measures one kind of performance and says nothing about artistic merit or the probability that a person is human.

1. Select the creator's account, platform, format and organic or paid distribution. Keep these fixed. Use two consecutive 28-day publishing windows ending seven days before the last complete observation day. Count only the first seven days after each post. Show the dates and time zone. Exclude posts with partial observation from both the total and the denominator and show their count.
2. For each eligible post, count distinct source-scoped accounts with at least one substantive on-topic reply. Count the same account once on each post it responded to. Include criticism, questions and requests. Exclude the creator's own replies, duplicate event IDs, obvious off-topic advertising and unintelligible replies from both series. Keep genuine zero-response posts in the denominator.
3. The **observed** series counts eligible account–post pairs before the automation checks. The **filtered** series removes a pair only when every otherwise qualifying reply for that pair was excluded by a supported automation or coordination rule. Never remove an entire person because of a single suspicious comment. A second valid reply preserves the pair.
4. In each window divide qualifying pairs by eligible posts. **FAITH score = 100 × current filtered rate ÷ previous filtered rate.** Compute the observed comparison the same way. Show both series, the difference and the exclusion reasons. Use unrounded numbers for arithmetic. Keep raw platform totals separately.

| Fictional example | Previous 28 days | Current 28 days | Change |
| --- | ---: | ---: | ---: |
| Eligible posts | 10 | 10 | Same volume |
| Observed account–post pairs | 100 | 240 | +140% |
| Pairs set aside under the rules | 20 | 120 | Inspect reasons |
| Filtered account–post pairs | 80 | 120 | +50% |
| Filtered responses per post | 8 | 12 | +50% |
| Personal FAITH score | 100 | **150** | **+50%** |

Here the observed index is 240 and the filtered index is 150. The 90-point gap describes what the rules changed. It cannot establish that AI caused 90 points of growth. Report how many exclusions came from confirmed automation, promotional patterns and any other rules. Keep uncertain signals available in a separate scenario. A stricter scenario recalculates both windows and never silently replaces the default.

**When to abstain.** Show counts without a score if the baseline is zero, account keys are unavailable, the source cannot support this use, collection is incomplete or the windows are materially different. Start the demo with a provisional minimum of five comparable posts per period and 20 qualifying baseline pairs. A complete current period with zero responses can score zero. New creators see “Building your baseline” and a description of what is missing. Check whether removing one exceptional post reverses the direction. If so, label growth fragile and show the outlier.

Keep one score per comparable series. The creator chooses the primary channel. Other channels appear beside it. Never sum audiences across platforms, use another creator as the denominator or change weights when data goes missing. Show returning participation, retention, saves, registrations and sales as corroborating outcomes with their own units. They answer different questions.

## How to separate AI influence from other activity

AI authorship, automation and manipulation are different observations. A fan can use AI to translate a sincere request. A paid human can post spam. A genuine viewer may enjoy a generated video. Record the evidence for each finding separately.

| Channel | Evidence and test | How FAITH uses it |
| --- | --- | --- |
| Other creators' posts | Group the same work across reposts. Inspect disclosures and component-specific provenance. Run a tested media model only on permitted external material. | Show trend growth with and without disclosed generated works. Model-only flags are a sensitivity test. Never change the personal score. |
| Comments and live chat | Remove explicitly identified automated replies and supported promotional clusters. Show repeated templates, timing and spread. A text classifier can prompt review. | Recompute affected account–post pairs. Style, short praise, a translation or an AI writing guess alone never removes a reply. |
| Views, streams and watch time | Use source-reported invalid traffic where available. For aggregate data compare time-matched views, watch duration, referrals and return behaviour. Check for paid promotion, a release or press coverage. | Display source totals, any documented corrections and anomalies. Never subtract an estimated bot fraction from aggregate views. If the source already corrected a figure, use it once. Views cannot change the response score. |
| Likes, follows, saves and shares | Look for synchronized bursts and rapid reversals, with source and account evidence where supplied. Distinguish paid delivery from organic activity. | Keep these as context. Aggregate bursts alone get a review note. Do not equate paid reach, viral growth or a giveaway with AI. |
| Reposts, mentions and hashtag flooding | Track original works, unique publishing accounts and repeated campaigns separately. A hundred copies of one work can drive exposure without a hundred distinct creative contributions. | Report post volume alongside unique works and retained requests. Show when the conclusion depends on one publisher. |
| Referral clicks, leads and affiliate orders | Deduplicate event IDs. Check for invalid clicks reported by the provider. Reconcile confirmed sign-ups, cancellations, returns and settled orders. | A click spike alone cannot justify a partnership. Show commercial outcomes separately with reporting dates and attribution limits. |

**Illustrative trend check.** Comparable samples contain 80 distinct works in the previous period and 160 now. Of those, 10 and 80 respectively disclose full generation. Observed volume doubled. The remainder rose from 70 to 80, or 14.3%. The 80 remaining works can include unknown or assisted material. This is a comparison of sampled supply, not proof of lost human reach. Show distinct listener or viewer requests separately.

**Operational limit.** [YouTube's engagement documentation](https://support.google.com/youtube/answer/2991785?hl=en) explains why published counts can be revised. [Research on short social posts](https://arxiv.org/abs/2506.09975) illustrates the challenge of identifying generated text. Missing evidence stays unknown.

## Surrounding trends for any creator

The creator picks a goal and tells FAITH where they publish. Three optional filters can work alone or together.

| Filter | What it finds | Example |
| --- | --- | --- |
| Place | Discussions tied to a city, region, event or venue | Live shows in Cluj and Bucharest |
| Topic | A subject, style, genre, format or emerging trend across relevant platforms | Indie music, budget cooking, speedrunning, street photography |
| Related accounts | Conversations around selected peers, collaborators, organisers and communities | Local promoters, two similar bands and a festival account |

Start with every selected publishing platform. Suggest additional sources when the same topic, quoted post, linked account or collaborator appears elsewhere. Show **why** each source was suggested. A mention establishes a connection, without proving influence. The creator can remove an irrelevant source or add a community directly.

| Creator | Decision | Evidence worth finding |
| --- | --- | --- |
| Musician | Where should I pitch a set? | Requests for gigs and ticket information in comparable scenes |
| Food creator | Which recurring question deserves a video? | Independent requests for low-cost recipes or substitutions |
| Streamer | Which community should I approach for a collaboration? | Repeated crossover requests across different channels |
| Visual artist | Is there interest in a workshop? | Requests for classes, dates and registration, separated from praise for images |

## How the market and opinion filters work

### 1. Find the surrounding conversation

Query the available sources for the selected places, topics and related accounts. Match alternatives within a filter and require each active filter to match. For example, “Cluj or Bucharest” plus “indie” plus “these promoters” narrows the sample to those promoters' local indie posts. A comparison can group results by any one of these dimensions. Keep source, time window, language coverage and sampling method comparable. If a location, topic or peer has no matching data, show that gap.

Use event listings, geotags, venues and explicit mentions to identify a local discussion. Store the reason. A caption in Romanian does not establish residence. Keep ambiguous locations in topic results but outside city comparisons. Avoid assuming that someone commenting on a scene follows the creator.

Keep the creator’s account and matched reshares out of the external trend sample. Their authorised performance records and audience replies belong in the private analysis. Never classify the origin of the creator’s own work.

Group reshares by canonical work ID or permitted media fingerprint. Count a work once per topic, source and period to measure how widely a trend appears. Preserve distinct replies across its posts. Keep original post volume visible so users can see when one recording or clip accounts for most of a trend.

### 2. Identify generated content on external posts

Decide which component matters for this search. For a music trend, inspect the audio. For an illustration trend, inspect the image. A creator reviewing video tutorials may care about the lesson or demonstration independently of its soundtrack. Store a separate finding for each available component.

| Evidence | Status | Default treatment |
| --- | --- | --- |
| Source explicitly says the relevant work was fully generated, or reliable component-specific provenance records generation | Generated content disclosed | Set aside from the filtered trend. |
| Source identifies generated elements alongside human work | AI-assisted | Keep visible with a separate label. |
| A media-specific model raises a concern, or evidence conflicts | Review suggested | Retain unless the user also sets aside review flags. |
| Performance or production has supporting credits and context | Documented process | Include and show the evidence. |
| No usable evidence, general AI tag only or insufficient media | Unknown | Include with coverage warning. Never award a human-authorship badge. |

For captions, require a statement by the source about **the relevant component**. “We generated the video for our live recording” says nothing about synthetic music. “This sounds like AI” from a commenter is an opinion. Preserve a supporting phrase when allowed. Conflicting evidence takes priority over an automatic exclusion.

For authorised music clips, test an existing [music classifier](https://huggingface.co/AI-Music-Detection/ai_music_detection_large_10.24s) on three non-overlapping 10.24-second excerpts. Check reuse terms and establish a review threshold on known examples. Test on separate human, generated, assisted, remixed and compressed recordings. Two high-scoring excerpts can flag a review. If fewer than three excerpts are usable, keep the check inconclusive. Record the model revision and excerpts. [Research on music detection](https://arxiv.org/abs/2501.10111) identifies audio transformations and unfamiliar generators as challenges.

Use a separate evaluator for each media type. For images, video and text, begin with explicit disclosures and available provenance. If a valid model or media access is missing, display **Not analysed** for that check. Never transfer an audio score to a video, person or comment.

### 3. Use the same interaction rules on both datasets

- Remove duplicate source IDs before counting. Preserve raw counts before optional filtering. A source must support this analysis and supply the relevant fields.
- Normalise case, spaces and URLs for matching. Preserve the original language, punctuation and negations for interpretation. Multiple comments from one account can contain different opinions, but that account contributes at most once to each group's request share.
- As a first test rule, flag an identical promotional message of at least eight words copied by five or more accounts across three or more posts within ten minutes. Show the repeated phrase, account count, post count and elapsed time. Apply the filter only to matching promotional replies. If the phrase was requested as part of a fan campaign, label that context and move the cluster to review. Record any correction and recompute both periods. A viral burst, an emoji, a polished sentence or a short “Bravo!” alone is insufficient.
- Keep relevant replies under excluded works in **Wider discussion**. Recalculate this view without the content exclusions, keeping the interaction filter unchanged. A real request under an AI song remains discoverable. These external filters never modify the personal score. Avoid double counting accounts that appear in both views.
- Missing account keys prevent deduplication. Retain the comment in raw counts and explain its exclusion from account-level metrics. Do not equate an account with a verified person.

### 4. Extract opinions and recommend an action

Start with Romanian and English examples. Record the topic, stance, request type, intent and an evidence phrase for each relevant reply. Use rules for explicit requests and negation. A language model may help if the source permits processing. Require structured output and verify the supporting phrase against the reply. Keep criticism visible. Mark sarcasm, ambiguous targets and unsupported inferences uncertain.

For opportunity and trend comparisons, use a separate measure. **Request share = distinct accounts with explicit intent matching the goal ÷ distinct accounts with an interpretable on-topic contribution.** Compute per group, per platform and per period. Mixed intent stays in the denominator only. Recalculate both counts after each change. Keep likes and views separate. For trends, compare the share in two equal windows and report the change in percentage points. Suppress the change if the earlier sample is missing or too small. For a discovery view, surface themes by distinct contributors and show the change in each theme's share of the same discussion.

For an external market comparison, require 30 contributing accounts, five distinct works and three distinct publishers per market or topic group. Withhold a winner if one publisher accounts for over half the contributors, the groups are incomparable or evidence is too sparse. For an individual peer's own page, omit the publisher threshold and label the result as specific to that page. These are provisional demo settings. Show the actual counts and let the user inspect the limits.

Compare options within each platform. Never add platform audiences or claim to identify the same person across services. Use only sources with adequate comparable coverage on both sides. Show agreement or disagreement across sources. When rankings conflict, display **Mixed evidence** and let the user decide. When only one source qualifies, identify it in the recommendation.

Match opportunities to the creator's goal and constraints first. For a show, check genre and availability. For a tutorial, group explicit requests by subject and compare them within the same sample. Rank compatible options by request share, showing ties honestly. Return the winning reason, competing evidence, missing sources and an action the creator can take. No talent score, bot percentage or prediction of ticket sales.

## Backend and platform coverage

Start with a single TypeScript application, Next.js routes and Zod validation. Keep the score, source checks and matching algorithms in separate testable functions. A language model may extract opinion labels when permitted. Only deterministic code calculates the score. Model or connector failures must not turn a missing observation into zero.

### Two data paths, one private workspace

1. **Creator data.** The creator selects an account, reads which fields will be processed and for what purpose, and authorises read-only access or provides a permitted export. Record the account, permissions, time, expiry and revocation. Import post metadata, engagement and available outcomes. Never request private messages or passwords. Keep the creator's creative media outside authorship checks.
2. **External context.** Use allowed sources for place, topic and related-account research. Record coverage and allowed uses per source. A connection to one creator does not confer access to other accounts' private analytics or blanket permission to analyse third-party material.
3. **Storage.** Use labelled fictional snapshots for the demo. For live data, enforce creator-specific access on every request, keep credentials server-side, minimise raw text, scope account keys to the source and creator, and apply source-specific refresh and deletion windows. Disconnect stops collection. Deletion removes the selected import and invalidates affected scores and briefs. The only output to a team is a creator-reviewed export.

| Request | Responsibility |
| --- | --- |
| GET /api/sources | Show support for account insights, comments, media checks, trend discovery, derived metrics and export separately. Include permissions and last refresh. |
| POST /api/imports | Validate ownership, report type, time coverage, post IDs, timestamps, unique event keys and source corrections. A sample is visibly separate from a real import. |
| GET /api/performance | Return matched windows, post and pair counts, unadjusted and filtered rates, score, coverage, excluded reasons, stability and rule version. |
| POST /api/scans and POST /api/scans/{id}/compare | Query permitted market context, then recalculate only the external comparison from the snapshot. Reject stale revisions. |
| GET /api/evidence | Return redacted, paged evidence for an owned score or external comparison. Keep labels, exceptions and source provenance inspectable. |
| POST /api/opportunities | Check goals, dates and restrictions. Assemble one action and one counterargument with separate creator and market references. Never send it automatically. |
| DELETE /api/connections/{id} and DELETE /api/imports/{id} | Stop collection or remove saved data respectively. Confirm ownership and report what changed. |

**Access checks before going live.** [Meta documents professional-account and media insights](https://developers.facebook.com/docs/insights/references/). [YouTube's additional analytics policy](https://developers.google.com/youtube/terms/derived-metrics-policy?hl=en) describes conditions for custom scores and sentiment. Verify the applicable amendment and approval before using API data in a derived metric. Keep incompatible sources out of that calculation. The UI labels every FAITH number as an independent calculation.

### What “all platforms” means in practice

Include every platform relevant to the creator in the source list. Evaluate discovery, replies, media analysis, storage and aggregation permissions independently for each. Show **Connected**, **Sample**, **Limited**, **Unavailable** or **Failed** next to each source. A source without access contributes no observations. Never represent it as zero interest.

| Candidate source | First integration decision |
| --- | --- |
| Instagram, Facebook, TikTok, YouTube and Shorts | Prioritise based on where the creator publishes. Confirm permitted data and analysis for each account and use case. [TikTok research access](https://developers.tiktok.com/docs/en/research-api-faq/) has eligibility limits. [YouTube policies](https://developers.google.com/youtube/terms/developer-policies) restrict media downloads and aggregation. Do not rely on unrestricted access. |
| X, Bluesky, Reddit, community forums and streams | Evaluate threads and replies only where permitted. [Bluesky's API](https://docs.bsky.app/docs/api/app-bsky-feed-get-feed) is a candidate for a first discovery test. [Reddit requires approval](https://support.reddithelp.com/hc/en-us/articles/42728983564564-Responsible-Builder-Policy). |
| Music services, podcasts and event listings | Use approved feeds or partner data with explicit analysis rights. Exclude Spotify content from this analysis under its [developer policy](https://developer.spotify.com/business/documentation/policy). |
| Other channels and first-party sources | Accept the same record format for permitted exports, partner feeds or fictional examples. Respect original use limits. Do not infer analysis rights from public visibility. |

Use source-specific identifiers, avoid cross-platform identity matching, minimise retention and remove unavailable records on refresh. Keep live, imported and sample results visibly separate. If a connector fails, show partial coverage and let the user retry it without losing successful results.

## The 24-hour build after product agreement

| Time | Deliverable |
| --- | --- |
| Hours 0–3 | Define example imports for a musician and a second creator. Verify actual connector permissions, available fields and possible audio checks early. |
| Hours 3–8 | Compute both response series and reproduce the score by hand. Connect the private home screen and an evidence drawer. |
| Hours 8–14 | Add the external trend comparison, independent filters for posts and replies, a view anomaly and a missing-data example. |
| Hours 14–18 | Link one opportunity to both evidence sets. Add a private one-page export. Test a non-music example. |
| Hours 18–24 | Validate sample coverage, false alarms, mobile use and an offline fallback. Deploy and rehearse. Defer live integrations without verified access. |

**Demo script.** A musician sees 12 qualifying responses per release, up from 8. They inspect why observed response grew faster. A generated-post surge in the wider scene explains most of a trend's apparent growth. A Cluj request, “Când mai cântați la Cluj?”, appears under several of the musician's own releases. Those requests still matter. Compare compatible shows, rule out a date conflict and propose a local waitlist before promising ticket sales. Switch to a food creator with audience requests that contradict a sponsorship offer.

**Acceptance checks**

- Inject 1,000 known automated replies. The observed count can change. The filtered rate stays fixed when clean pairs are unchanged. Add one valid reply to an excluded pair and it counts once.
- Triple the external generated content. Only the market view changes. Keep genuine replies under those works available for wider discussion.
- Confirm that a release-day spike alone, AI cover art, legitimate paid distribution and a translated comment do not trigger automatic rejection. A source-corrected view total is never adjusted twice.
- Test equal rates with different posting frequency, zero and sparse baselines, missing account keys, an unusually successful post, conflicting sources and a withdrawn connection.
- Hand-label Romanian and English examples across niches. Hold back entire campaigns for evaluation. Report false exclusions of real requests, missed promotional clusters, unknown coverage and how often the recommendation changes. Version and revisit the prototype thresholds before real use.
- A review scenario cannot silently replace the saved score. An export includes source and dates, excludes usernames and private notes, and cannot publish a fan profile.
