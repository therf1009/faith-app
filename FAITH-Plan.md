# FAITH · What are people in my field asking for?

**Product proposal for HackStage · 12 December 2026**  
[Frontend specification with every screen and control](FAITH-Frontend.md)

FAITH helps a creator see which trends in their field are backed by independent audience responses. It studies **other people's posts and public conversations around the creator**. The creator's stated interests and publishing channels guide the search. Their work is never scanned for AI or given an authenticity score.

## One product for different creators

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

**First demo.** A musician chooses a booking opportunity. Then switch to a food creator and show the same engine finding requests for a tutorial. The second example tests whether the design really works outside music. The creator can choose any topic. The demo must clearly indicate where it has sample coverage.

## The most important design decision

A fan can genuinely love a generated song. Someone can also paste the same promotional comment under twenty live performances. Treating every reply under an AI track as fake would lose useful evidence. Treating every reply under a concert clip as genuine would reward spam.

| Question | Unit of analysis | Effect |
| --- | --- | --- |
| What content is circulating? | External posts grouped by work | Identify disclosed generation, flag uncertain media and show which works contribute to a trend. |
| How independent is the discussion? | Replies, account patterns and timing | Collapse duplicates and optionally set aside coordinated-looking activity. Never declare a person a bot. |
| What do people actually want? | Evidence in a relevant reply | Separate praise, criticism, requests, concrete intent and uncertainty. |
| Which opportunity fits? | Compatible options and comparable samples | Recommend an action with counts and limitations. The creator decides. |

## The 60-second demo

Take a fictional indie musician who is available for two shows. A third show conflicts with their calendar. Start with the same observation period and source for both cities. Numbers below are illustrative and come from a single fictional source.

| Measure | Bucharest | Cluj-Napoca |
| --- | ---: | ---: |
| All comments on relevant posts | 500 | 300 |
| Accounts expressing live interest / accounts with a musical opinion, all music and activity | 36 / 100 | 26 / 100 |
| After excluding posts with disclosed generated music | 18 / 80 | 25 / 90 |
| After also setting aside coordinated-looking replies | 12 / 60 | 24 / 80 |
| Share expressing live interest in the filtered sample | 20% | 30% |

1. Select **Indie** and compare the two cities. Bucharest leads by comment volume and by the unfiltered share expressing interest in live music.
2. Select **Filtered** and open **What changed?** The first step shows what **Exclude disclosed AI content** removed. Open a post whose author describes the song as generated. Its audience's replies are still available in the separate discussion view.
3. Toggle **Filter repeated promotion** off and back on. Inspect a burst of copied ticket requests and compare it with a genuine discussion after a concert.
4. Open **Live interest**. “Când mai cântați la Cluj?” asks about a show. “Piesa e superbă” praises the song. “Nu aș plăti pentru asta” is a negative opinion. Only the first is positive evidence of live interest.
5. Pick the compatible Cluj show. The one-page brief says **24 of 80 distinct accounts discussing indie music in the Cluj sample expressed live interest**. It cannot say that 24 people will buy tickets, live in Cluj or already follow this musician.

The interesting moment is the ranking change. Each result should lead to the posts and replies behind it. If switching filters leaves the answer unchanged, show that too.

## How the filtering works

### 1. Find the surrounding conversation

Query the available sources for the selected places, topics and related accounts. Match alternatives within a filter and require each active filter to match. For example, “Cluj or Bucharest” plus “indie” plus “these promoters” narrows the sample to those promoters' local indie posts. A comparison can group results by any one of these dimensions. Keep source, time window, language coverage and sampling method comparable. If a location, topic or peer has no matching data, show that gap.

Use event listings, geotags, venues and explicit mentions to identify a local discussion. Store the reason. A caption in Romanian does not establish residence. Keep ambiguous locations in topic results but outside city comparisons. Avoid assuming that someone commenting on a scene follows the creator.

Exclude known creator-authored posts and matched reshares of their material. If ownership is unclear, keep the item out of automated media checks until resolved. The creator's own recordings, scripts, captions and portfolio never enter a detection model. An authorised export of replies to the creator may be displayed as a separate feedback group, without classifying the parent work or blending it into the comparison.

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

### 3. Filter interactions independently

- Remove duplicate source IDs before counting. Preserve raw counts before optional filtering. A source must support this analysis and supply the relevant fields.
- Normalise case, spaces and URLs for matching. Preserve the original language, punctuation and negations for interpretation. Multiple comments from one account can contain different opinions, but that account contributes at most once to each group's request share.
- As a first test rule, flag an identical promotional message of at least eight words copied by five or more accounts across three or more posts within ten minutes. Show the repeated phrase, account count, post count and elapsed time. Apply the filter only to those replies. A viral burst, an emoji, a polished sentence or a short “Bravo!” alone is insufficient.
- Keep relevant replies under excluded works in **Wider discussion**. Recalculate this view without the content exclusions, keeping the interaction filter unchanged. A real request under an AI song remains discoverable. Avoid double counting accounts that appear in both views.
- Missing account keys prevent deduplication. Retain the comment in raw counts and explain its exclusion from account-level metrics. Do not equate an account with a verified person.

### 4. Extract opinions and recommend an action

Start with Romanian and English examples. Record the topic, stance, request type, intent and an evidence phrase for each relevant reply. Use rules for explicit requests and negation. A language model may help if the source permits processing. Require structured output and verify the supporting phrase against the reply. Keep criticism visible. Mark sarcasm, ambiguous targets and unsupported inferences uncertain.

**Request share = distinct accounts with explicit intent matching the goal ÷ distinct accounts with an interpretable on-topic contribution.** Compute per group, per platform and per period. Mixed intent stays in the denominator only. Recalculate both counts after each change. Keep likes and views separate. For trends, compare the share in two equal windows and report the change in percentage points. Suppress the change if the earlier sample is missing or too small. For a discovery view, surface themes by distinct contributors and show the change in each theme's share of the same discussion.

For the prototype, require 30 contributing accounts, five distinct works and three distinct publishers per market or topic group. Withhold a winner if one publisher accounts for over half the contributors, the groups are incomparable or evidence is too sparse. For an individual peer's own page, omit the publisher threshold and label the result as specific to that page. These are provisional demo settings. Show the actual counts and let the user inspect the limits.

Compare options within each platform. Never add platform audiences or claim to identify the same person across services. Use only sources with adequate comparable coverage on both sides. Show agreement or disagreement across sources. When rankings conflict, display **Mixed evidence** and let the user decide. When only one source qualifies, identify it in the recommendation.

Match opportunities to the creator's goal and constraints first. For a show, check genre and availability. For a tutorial, group explicit requests by subject and compare them within the same sample. Rank compatible options by request share, showing ties honestly. Return the winning reason, competing evidence, missing sources and an action the creator can take. No talent score, bot percentage or prediction of ticket sales.

## Backend and platform coverage

Use one Next.js and TypeScript application. Keep analysis functions separate from request handling. Validate incoming records and responses with Zod. Begin with reproducible example files and a session in the browser. Add persistent storage and scheduled connectors when there is approved data to refresh. A separate model process is only needed if the selected classifier requires it.

| Component | Contract |
| --- | --- |
| Creator context | Goals, publishing platforms, account references to exclude, related accounts, topics, places, language, date window and constraints. No creator media required. |
| Source connector | Returns permitted post IDs, publisher keys, links, timestamps, context, disclosures, reply IDs, source-scoped account keys and permitted text or media references. Records access limits and freshness. |
| Analysis | Retains a reason for inclusion, exclusion or uncertainty on each record. Stores media findings separately from interaction flags and opinion labels. |
| Comparison | Per-source counts and shares before and after each filter, denominators, evidence references, coverage gaps, trend changes and eligibility reasons. |
| Brief | Selected action, rationale, sample size, period, sources, opposing evidence and limitations. Exclude usernames, raw replies and private notes. |

**Proposed requests**

- `GET /api/sources` lists supported functions, coverage, sample profiles and available opportunities.
- `POST /api/scans` validates the creator's scope and returns a snapshot ID, source states and baseline results. Reject invalid dates and duplicate or broken record references. Keep missing fields unknown.
- `POST /api/scans/{id}/compare` recalculates from that snapshot using the view, filters, goal and constraints. Return a revision so stale responses cannot overwrite current choices.
- `GET /api/scans/{id}/evidence` pages through permitted, redacted supporting records for a metric or exclusion reason. Print the current brief from the same comparison response.

### What “all platforms” means in practice

Include every platform relevant to the creator in the source list. Evaluate discovery, replies, media analysis, storage and aggregation permissions independently for each. Show **Connected**, **Sample**, **Limited**, **Unavailable** or **Failed** next to each source. A source without access contributes no observations. Never represent it as zero interest.

| Candidate source | First integration decision |
| --- | --- |
| Instagram, Facebook, TikTok, YouTube and Shorts | Prioritise based on where the creator publishes. Confirm permitted data and analysis for each account and use case. [TikTok research access](https://developers.tiktok.com/docs/en/research-api-faq/) has eligibility limits. [YouTube policies](https://developers.google.com/youtube/terms/developer-policies) restrict media downloads and aggregation. Do not rely on unrestricted access. |
| X, Bluesky, Reddit, community forums and streams | Evaluate threads and replies only where permitted. [Bluesky's API](https://docs.bsky.app/docs/api/app-bsky-feed-get-feed) is a candidate for a first discovery test. [Reddit requires approval](https://support.reddithelp.com/hc/en-us/articles/42728983564564-Responsible-Builder-Policy). |
| Music services, podcasts and event listings | Use approved feeds or partner data with explicit analysis rights. Exclude Spotify content from this analysis under its [developer policy](https://developer.spotify.com/business/documentation/policy). |
| Other channels and first-party sources | Accept the same record format for permitted exports, partner feeds or fictional examples. Respect original use limits. Do not infer analysis rights from public visibility. |

Use source-specific identifiers, avoid cross-platform identity matching, minimise retention and remove unavailable records on refresh. Keep live, imported and sample results visibly separate. If a connector fails, show partial coverage and let the user retry it without losing successful results.

## Build order after product agreement

| Time budget | Result to prove |
| --- | --- |
| Hours 0–3 | Agree on the two examples, define request types and prepare a small labelled dataset. Test access to one relevant source and the feasibility of the audio check early. |
| Hours 3–8 | Connect a single scan to the actual rules and a working comparison. Changing either filter updates counts independently. |
| Hours 8–14 | Add evidence inspection, source coverage, opinion grouping and opportunity matching. Run the second creator example without changing the engine. |
| Hours 14–18 | Finish the brief, mobile layout and accessible transitions. Integrate a tested media check or live source if available. Label actual coverage. |
| Hours 18–24 | Check false positives and sparse samples, deploy, rehearse and prepare a reliable offline demo. Cut decorative motion before cutting the evidence view. |

**Acceptance tests.** A generated song with an honest request remains visible in wider discussion. A real concert with copied promotions loses only the flagged replies. AI artwork does not exclude a song. A busy release day with varied messages passes. A missing platform never counts as zero. A creator's own work is never scanned. Changing the goal switches intent categories. An unavailable show cannot win. A small or divided sample produces an explicit uncertainty state. The exported brief matches the selected filters and counts.

**Decision before implementation.** Identify the first data sources the team can actually use and a small set of examples with known origin. Until those are tested, describe the prototype as filtering observable evidence in a sample. Claims about comprehensive coverage or verified human opinion would exceed the evidence.
