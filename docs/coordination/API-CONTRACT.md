# Phase 2 API · version 1

[CHATGPT-LEAD] Integration target `phase-2`. These examples define the contract for parallel work. See STATUS for implementation progress. Extend the Phase 1 API described in [islands/README.md](../../islands/README.md). Same origin, session cookie and no-store throughout. POST JSON with `X-FAITH-Request: 1`. No client chooses a user ID. Errors are JSON, for example `{"error":"Reload your workspace and try again."}`. Use 400 for bad fields, 401 for sign-in, 403 for consent or origin, 404 for an unavailable resource, 409 for stale revisions or duplicate accounts and 413 for size. Show a recovery action. Never silently replace a failed report with a sample.

## Registration and private home

POST /api/auth/register accepts the existing email and password plus optional `role` of `creator` or `explorer`. Omission means explorer, also for existing accounts. Login and register still return `{email,expiresAt}`. Selecting creator does not grant consent. GET /api/workspace after sign-in. Creators land on My space, explorers can browse the Feed, Creators and Islands and opt in later.

```json
{
  "role":"creator","revision":0,"consentedAt":null,"listed":false,
  "profile":null,"accounts":[],"primary":null,"career":null,"island":null,"islandChoice":null,"islandOptions":[],
  "providers":[
    {"platform":"YouTube","configured":false,"live":false},
    {"platform":"Instagram","configured":false,"live":false},
    {"platform":"Threads","configured":false,"live":false},
    {"platform":"TikTok","configured":false,"live":false}
  ],
  "samples":[{"id":"vlad","name":"Vlad Penițean","platform":"YouTube"}]
}
```

The samples list above is abbreviated. Configuration reports local presence only. Show “Configured · offline” or “Offline”. No token, redirect, remote probe, connection or verification. Consent covers storing the profile and processing selected local activity until withdrawal. Publication is independent and off by default.

POST /api/workspace returns the updated workspace. Send the latest integer revision with every operation. Use one JSON object per request. Examples in order, with symbolic IDs where the server generates them.

```jsonl
{"revision":0,"action":"setup","consent":true,"name":"Mira","craft":"Printmaker","goal":"Try a workshop"}
{"revision":1,"action":"add","platform":"YouTube","handle":"@miraprints","format":"Shorts","distribution":"organic","genres":["Printmaking","Design"]}
{"revision":2,"action":"sample","id":"ACCOUNT","sample":"vlad"}
{"revision":3,"action":"primary","id":"ACCOUNT"}
{"revision":4,"action":"visibility","listed":true}
{"revision":5,"action":"clear","id":"ACCOUNT"}
{"revision":6,"action":"remove","id":"ACCOUNT"}
{"revision":7,"action":"revoke","confirm":true}
```

Setup can update the profile. Goal may be empty. Each account is a separate platform, handle, format and distribution (organic or paid) with one to eight genres. Other platforms can be entered by name. Keep separate accounts and formats even on one platform. First is primary by default. Clear removes only its activity. Remove deletes that account. Revoke deletes creator data, island, membership and shared contributions, retaining sign-in. Confirm destructive actions. A private profile is available after setup even without activity. Response excerpt after add, with illustrative design values:

```json
{
  "role":"creator","revision":2,"consentedAt":1797112800000,"listed":false,
  "profile":{"name":"Mira","craft":"Printmaker","goal":"Try a workshop"},
  "primary":"ACCOUNT",
  "accounts":[{"id":"ACCOUNT","platform":"YouTube","handle":"@miraprints","format":"Shorts","distribution":"organic","genres":["Printmaking","Design"],"source":"empty","sample":null,"updatedAt":null,"result":null}],
  "career":"Mira · Printmaker. Posts about Printmaking and Design on YouTube.",
  "island":{"version":1,"seed":13271,"palette":"lagoon","motif":"studio","landform":"cove","accents":["leaves","prints"],"method":"local"}
}
```

Island settings are decorative. Render from closed choices and the unsigned seed, with no HTML, URLs, scripts, missing avatars or metric-driven decoration. Palettes are lagoon, coral, iris, honey, forest, dusk. Motifs are studio, garden, stage, arcade, trail, kitchen. Landforms are cove, terrace, ridge. Accents are leaves, prints, notes, stars, flags, tiles, rings, stones. A model never controls the score.

## Evidence per account

The private workspace `career` describes only an eligible saved comparison on the primary series. In a workspace with several series, a measured statement names the owner's primary handle, platform, format and distribution. Selecting another tab or previewing a rule leaves this statement unchanged. The member API builds a separate public description from declared profile fields, platforms and genres. Never copy a private workspace description into a card or Forum byline.

`source` is empty, sample, fictional, summary or local. The [browser-only file review](#browser-only-reply-review--12) is the local source. A sample is the named fictional creator's own snapshot. Never attribute its numbers to the member. For fictional event logs use `{"revision":2,"action":"import","id":"ACCOUNT","scenario":{...}}` with the full existing fictional template (see [event log fields](../../README.md#event-log-fields)). 1 MiB request limit. No raw personal exports. For manually supplied, authorised, anonymous counts use this format:

```json
{"revision":2,"action":"summary","id":"ACCOUNT","complete":true,"start":"2026-10-10","prior":[[5,4],[4,4],[5,4],[4,4],[6,4]],"current":[[7,6],[6,6],[6,6],[7,6],[6,6]]}
```

Each pair is [observed, reviewed] distinct responding accounts on one comparable post in its first 168 hours. Supply every post, including [0,0]. Start is UTC day one of two successive 28-day publishing windows. Require complete observation through the last seven-day follow-up. Reviewed cannot exceed observed. No record-level checks, audience overlap, external activity or matches can be inferred from these counts.

Each nonempty account has a `result`, using these common fields (excerpt from the counts above):

```json
{"score":150,"reason":"","fragile":false,"filteredGrowth":50,"observedGrowth":33.33333333333335,
 "prior":{"posts":5,"observed":24,"filtered":20,"removed":4,"rate":4,"observedRate":4.8},
 "current":{"posts":5,"observed":32,"filtered":30,"removed":2,"rate":6,"observedRate":6.4},
 "loyalty":null,"activity":[],"marketGrowth":null,"unfilteredGrowth":null,"suggested":null,"options":[]}
```

Baseline = 100. A null score has a reason. Zero can be measured. Samples and fictional logs also include the six-engine fields of POST /api/analyze (groups, market, activity, options, suggested, advice, loyalty, rules). POST /api/workspace/review with `{"revision":3,"id":"ACCOUNT","decisions":{"promotion":"exclude","prompt":"keep"},"excludeGenerated":true}` returns a temporary result for these sources. No write. Highlight a changed scenario and restore the last saved rules on exit unless the user saves the preview. Never combine audiences, subtract flagged traffic, infer AI authorship or expose private metrics in the directory.

## Discovery

GET /api/cases and /api/feed keep their Phase 1 shapes. The 21 special islands stay in their original scene. GET /api/members?page=1&limit=12&q=print&platform=YouTube&genre=Design returns only opted-in member cards, in stable order. Every filter is optional. Limit 1–20. Render one group at a time, independently of the 21-slot map. A single member can be retrieved with GET /api/members?id=MEMBER using the same envelope. Remove departed cards when reloading.

```json
{"page":1,"limit":12,"total":1,"items":[{"id":"MEMBER","name":"Mira","craft":"Printmaker","platforms":["YouTube"],"genres":["Printmaking","Design"],"career":"Mira · Printmaker. Posts about Printmaking and Design on YouTube.","island":{"version":1,"seed":13271,"palette":"lagoon","motif":"studio","landform":"cove","accents":["leaves","prints"],"method":"local"},"mine":false,"following":false}]}
```

POST /api/members/follow with `{"id":"MEMBER","following":true}` returns `{"following":true}`. GET /api/members?following=1 filters to private follows. Unlisting removes discovery and follows. No email, handle, goal, source data, score or private identifiers in member cards. Public career descriptions use declared fields only.

## Sensitivity and feed provenance · #8

Both /api/analyze and account event reports include a second comparison. This is the actual default result for sorina, rounded here to three decimals.

```json
{"promptSensitivity":{"alternative":"exclude","score":84.345,"filteredGrowth":-15.655,"reason":"","directionChanged":true}}
```

This changes the shared wording rule only, preserving the current promotion and source rules across both periods. If either score is unavailable, directionChanged is null. A summary with no replies has promptSensitivity null. Separately, sensitivity reports single-post omissions with checked, directionChanges, undefinedChecks, lowest and highest. That range is descriptive. It is not a statistical confidence interval. A missing baseline after an omission deserves a caution.

Account reports also return observedIndex and reviewGap (observed growth minus reviewed growth in percentage points). These values describe rule effects. No AI causation can be inferred. No score, traffic ratio, disclosure or request share comes from the decorative model.

In GET /api/feed, each fictional post's text, initial likes, reviewer identity, stars and review text are scripted. Post order, suggested people and the choice of figures are editorial. Dates are picked from the event log. Voices are selected repeated phrases with occurrence counts. The path is fictional roster context. Other stats are derived from the default calculations. Plans use the selected fictional opportunity and its supporting account count. Visitor contributions are separate from calculated evidence.

## Forum continuity · #9

GET /api/feed retains the scripted Phase 1 layer. GET /api/forum?page=1 returns a separate page of account posts, including signed-in members' explicitly shared posts. Add following=1 for followed authors. The page size is ten. A demo reaction is a private overlay for the current visitor, keyed by the existing post id. No action affects the six engines. All text is plain text.

```json
{"page":1,"limit":10,"total":1,"items":[{"id":"POST","text":"I tried two inks.","at":1797112800000,"mine":true,"author":null,"shared":false,"likes":0,"liked":false,"reviews":[],"reviewStats":{"count":0,"average":null}}],"demo":[{"id":"by-sorina","liked":true,"review":{"text":"Clear comparison","stars":4}}]}
```

A shared post has `author: {id,name,craft}` from the creator's current listing. Likes on member posts are actual aggregate counts, including the viewer's like. Reviews have text, stars, mine and author. A private entry has no other viewers. A demo overlay has at most one saved review per account per post. Show the difference between scripted totals and the viewer's own response.

POST /api/forum accepts one of the following objects and returns at least `{"ok":true}`. See the [reliability contract](#forum-reliability-and-following--16) for retry IDs and aggregate review statistics. Reload the affected page. All writes require a session, same-origin JSON and the FAITH request header. A new post returns its id as well.

```jsonl
{"action":"post","text":"I tried two inks.","shared":false}
{"action":"like","id":"POST","liked":true}
{"action":"review","id":"POST","stars":4,"text":"Clear comparison","shared":false}
{"action":"unreview","id":"POST"}
{"action":"delete","id":"POST"}
```

Post and review text are 1–280 characters. A shared post requires a listed profile and explicit sharing. Reviews on shared posts also require a listed profile and shared=true. Reviews on samples and private posts must use shared=false. Only the author can delete a post. Unlisting deletes shared posts and shared reviews together with incoming follows. Revocation also removes the owner's private Forum records and outgoing follows. Confirm these consequences in the interface.

## Browser-only reply review · #12

This is an additional input for My space. No live platform, model or external endpoint is used. Import only with permission. The [downloadable fictional example](../../islands/public/reply-example.json) is served as `/reply-example.json`. An example stays visibly fictional and cannot supply career claims.

The browser helper `await localActivity(file)` in `public/local-activity.js` returns only `{start, fictional, prior, current}` or throws an explanatory error. It accepts a 2 MiB maximum JSON file with `version:1`, Boolean `fictional`, UTC `start` (YYYY-MM-DD) and `posts`. Each post has a unique alias `id`, UTC ISO publication time `at`, and a `replies` array including zero-length arrays. Each reply has a unique `id`, `user` alias, UTC ISO `time`, `text` and optional Boolean `bot` for a source-confirmed automatic reply. Use `creator` for self replies. Use aliases, omit names, URLs and handles. The two 28-day periods require seven complete days of follow-up. Neither the file, identifiers, times, text nor per-account histories go to the server. Require explicit permission before calling the helper. Send the resulting counts only.

`POST /api/workspace` with the signed-in session and existing request header. The example reduces to

```json
{"action":"local","revision":2,"id":"ACCOUNT","complete":true,"fictional":true,"start":"2026-10-10",
 "prior":[[4,1,0,0,0],[4,1,0,0,0],[4,1,0,0,0],[4,1,0,0,0],[4,1,0,0,0]],
 "current":[[5,1,0,0,0],[5,1,0,0,0],[5,1,0,0,0],[5,1,0,0,0],[5,1,0,0,0]]}
```

Each row counts unique responding accounts on one post in five disjoint groups. In order these are **has an ordinary reply**, **only source-marked automation**, **ads only**, **other repeated wording only**, **both kinds of repeated wording**. The last three groups ignore any additional automated replies. A pair with an ordinary reply always counts. A pair in the final group counts if either rule keeps it. An account never counts twice on the same post. Repetition describes behaviour, never authorship.

The response is the full updated workspace. A local account excerpt follows. The five totals in `buckets` are pairs, not individual messages. Retention, traffic, market and opportunity evidence are unavailable from these counts. `guidance` gives a short caution and next measurement for both local and manual counts. The existing `POST /api/workspace/review` accepts this source with `{revision,id,decisions:{promotion:"exclude",prompt:"keep"}}` and returns the recalculated result only. Preview never changes the saved career or island. Hide the market toggle for local counts.

```json
{"source":"local","fictional":true,"result":{"score":125,"filteredGrowth":25,"observedGrowth":20,
 "rules":{"automation":"exclude","promotion":"exclude","prompt":"keep"},
 "prior":{"posts":5,"observed":25,"filtered":20,"buckets":[20,5,0,0,0]},
 "current":{"posts":5,"observed":30,"filtered":25,"buckets":[25,5,0,0,0]},
 "promptSensitivity":{"alternative":"exclude","directionChanged":false,"score":125},
 "guidance":{"caution":"These figures describe the supplied posts only.","next":"Repeat the comparison with the same format and distribution."},
 "loyalty":null,"activity":[],"marketGrowth":null,"options":[],"suggested":null}}
```

`POST /api/workspace` with `{"action":"rules","revision":3,"id":"ACCOUNT","decisions":{"promotion":"exclude","prompt":"exclude"}}` deliberately saves a preview. Include `excludeGenerated` for event logs and named examples. These choices persist across sign-in, and use the exact same input as before. Manual counts have no adjustable rules. Unsupported fields, malformed buckets or review switches get 400. A changed revision gets 409.

## Forum reliability and Following · #16

`POST /api/forum` accepts an optional `requestId` for the post action, generated once per draft with `crypto.randomUUID()` on a secure context or loopback. Resend it after a lost response **only** if both the trimmed text and the selected audience have stayed the same. A successful response clears the draft identity. A new post gets a fresh UUID even when the words match an earlier post. Clear unsent state on sign-out and withdrawal.

```json
{"action":"post","text":"I tried two inks.","shared":false,"requestId":"02af82aa-5609-49d4-bbda-6056359407af"}
```

An identical retry by the same author returns the original `{"ok":true,"id":"POST"}`. A changed payload or a deleted post returns 409. This identifier is private and is never part of a feed or a public card.

`GET /api/forum?page=1&following=1` returns only posts from listed creators the viewer follows. Default `following=0` returns private posts by the viewer and shared posts from members. Both modes page in groups of ten. Keep the example section distinct. A shared post or review author's `id` names the `#members/<id>` island.

Each saved entry now also has `"reviewStats":{"count":22,"average":4.5}` based on **all** its saved reviews, or `{"count":0,"average":null}` for none. Show this total and average, even if the viewer can see only the latest twenty reviews including their own. State the display limit when relevant. `POST /api/forum` for `review` or `unreview` on a saved post returns `{"ok":true,"reviewStats":{"count":22,"average":4.5}}` to update these fields in place. Example posts keep their separate scripted counts with no member review statistics.

## Three island looks · #18

A setup profile has a private `islandChoice` (integer 0, 1 or 2) and `islandOptions` (three complete design objects). `island` remains the current design. Without a profile these are null, [] and null respectively. Choice zero is the original local design. All three are computed locally from the same creative context. They keep the same subject and vary palette, small details and silhouette. They do not consume trial credits. New crafts or genres can change the set of options.

`GET /api/workspace` and successful workspace writes include the following fields. This abbreviated example illustrates the shape, not an actual member.

```json
{"revision":7,"islandChoice":0,
 "island":{"version":1,"seed":19,"motif":"studio","landform":"ridge","palette":"iris","accents":["prints","tiles"],"method":"local"},
 "islandOptions":[
   {"version":1,"seed":19,"motif":"studio","landform":"ridge","palette":"iris","accents":["prints","tiles"],"method":"local"},
   {"version":1,"seed":51,"motif":"studio","landform":"cove","palette":"forest","accents":["prints","stones"],"method":"local"},
   {"version":1,"seed":67,"motif":"studio","landform":"terrace","palette":"dusk","accents":["prints","leaves"],"method":"local"}]}
```

Save the chosen index with `POST /api/workspace` and `{"revision":7,"action":"design","choice":1}`. The response is the full workspace at revision 8. Invalid choices or client-provided styling get 400. A missing profile gets 403, a stale revision gets 409. A listed card updates immediately. Only the chosen design appears in discovery, and the score is unchanged. Cancelling a preview must not save a preference. There is no live model endpoint.

## Explicit AI disclosures in local files · #23

This is an optional sensitivity check. The original index, its history rules and the separate market toggle do not change. Use `disclosedAI: true` on an individual reply only when the author or source explicitly disclosed generative AI assistance for that reply. Omitted or false means no declaration supplied. It cannot establish human authorship. Never infer the flag from wording, repetition, tone or style. An automated reply can also carry a disclosure. Do not remove the same response twice.

`localActivity(file)` still returns `{start, fictional, prior, current}`. When eligible disclosures are present it also returns `disclosures`, which must be passed through on the existing `POST /api/workspace` action `local`. Send only these named fields plus the existing action, revision, account id and confirmation. No reply text, time, aliases, identifiers or file name. Version 1 files without disclosures keep their current shape.

The separate [fictional example](../../islands/public/reply-disclosure-example.json) is served at `/reply-disclosure-example.json`. Its request has the same fields as the earlier local example plus this object. Each row represents one post in the same order. First comes the number of account–post pairs with a disclosure. Then come the five disjoint groups after omitting disclosed replies, with the original repeat classifications held fixed. Count a remaining eligible reply by the same account on the same post once.

```json
{"disclosures":{
 "prior":[[0,4,1,0,0,0],[0,4,1,0,0,0],[0,4,1,0,0,0],[0,4,1,0,0,0],[0,4,1,0,0,0]],
 "current":[[1,4,1,0,0,0],[1,4,1,0,0,0],[1,4,1,0,0,0],[1,4,1,0,0,0],[1,4,1,0,0,0]]}}
```

`result.disclosureCheck` on the local account and the temporary review returns the following excerpt. This field may be absent or null for files without declarations. Display no comparative claim then. Keep the primary result visible and show the alternate result with its own reason if withheld. Use the same filter choices in both periods.

```json
{"score":125,"filteredGrowth":25,"disclosureCheck":{
 "prior":{"marked":0,"removed":0,"filtered":20,"rate":4},
 "current":{"marked":5,"removed":5,"filtered":20,"rate":4},
 "score":100,"filteredGrowth":0,"reason":"","directionChanged":true,"fragile":false}}
```

`marked` counts pairs carrying at least one declared reply. `removed` counts only previously reviewed pairs no longer retained. `filtered` and `rate` are the alternative reviewed count and per-post rate. The alternative uses all original posts, including zeros. If either score is null, `directionChanged` is null. A change to or from flat counts as a change. `fragile` reports single-post sensitivity. This comparison is descriptive and cannot identify who wrote an unmarked reply, quantify the share of AI authors or estimate what would have happened without AI. No disclosure results enter listing, ranking or island design.

## Correct an account series · #30

`POST /api/workspace` accepts a new `edit` action for an existing owned series. Submit both the handle and the full list of genres. Keep the platform, format and organic/paid setting fixed and visible. A new platform, format, distribution or different account must start a separate series.

```json
{"action":"edit","revision":8,"id":"ACCOUNT","handle":"@mirapress","genres":["Printmaking","Paper craft"],"sameAccount":true}
```

`sameAccount` is an optional Boolean. It must be true if the normalized handle changes. Only send true after the owner confirms this is the same account. Trimming, Unicode compatibility normalization, case and the initial `@` are ignored for comparing handles. A simple genre edit needs no confirmation. Apply the same validation as `add`. A saved series allows 1–8 distinct genres of up to 32 characters each, and a handle up to 64 characters. A platform may have multiple accounts.

Success returns the full updated workspace. Example excerpt after editing the active series, with the original result omitted for brevity.

```json
{"revision":9,"primary":"ACCOUNT","accounts":[{"id":"ACCOUNT","platform":"YouTube","format":"Shorts","distribution":"organic","handle":"@mirapress","genres":["Printmaking","Paper craft"],"source":"local"}]}
```

The server keeps the primary selection, id, evidence, original dates, saved rules and listing id. Genres can update the public topics, career and island designs. The saved design choice index remains selected. A handle never appears in member search or the public card. The server rejects scope changes, bad values or missing confirmation with 400, an unavailable or foreign id with 404, and a stale revision or duplicate series with 409. On validation failure, keep the editor and its values available for correction. Cancelling sends no request.

## Phase 3 additions

[Creator tools, preparation, diagnosis, Collab and Scout](PHASE-3.md) extend this contract.
