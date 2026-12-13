# Phase 3 · Creator tools API

[CHATGPT-LEAD] Branch `phase-3` starts with all of Phase 2 at 379a758. User sessions, workspace and membership endpoints remain compatible. Keep one small entry in My space. New APIs use the existing cookie and JSON / X-FAITH-Request guard, error statuses and no-store policy. Require a consented creator workspace, including for a representative who selects brand. Return 403 before setup. Never upload secrets, raw replies or audience identities. No remote integrations.

## GET /api/studio and POST /api/studio

Return the same private shape. Read the primary channel via /api/workspace. All actions require the latest workspace revision, including selection of a different primary. Reload the workspace after a write. Example of an opted-out account using the supplied two-topic exercise, abbreviated to one topic before an island request:

```json
{
 "revision":4,"kind":"artist","interests":["Printmaking"],"collab":false,
 "primary":"channel-id","source":"example","fictional":true,"start":"2026-08-01",
 "report":{"leader":"Art","topics":[{
   "name":"Art","prior":{"posts":5,"views":1000,"viewers":500,"responses":100,"responders":80,"supporters":20,"aiAdded":null,"aiLost":null},
   "current":{"posts":5,"views":1500,"viewers":600,"responses":125,"responders":100,"supporters":30,"aiAdded":null,"aiLost":null,"basis":"experiment","split":{"randomized":true,"disjoint":true,"segments":[{"slotsPerArm":1000,"withAI":500,"control":380},{"slotsPerArm":800,"withAI":210,"control":250}]}},
   "returning":60,"returningViewers":200,"viewerLoyalty":40,"index":125,"growth":25,"loyalty":75,
   "viewGrowth":50,"trend":"rising","potential":67.8,"scout":64.4,
   "diagnosis":{"added":120,"lost":40,"net":80,"adjusted":1420},
   "comparison":{"segments":2,"coveredViews":1340,"sensitive":true},
   "notes":["The reported experiment covers 1340 of 1500 views. Differences between equal groups can arise by chance.","Removing one segment changes the direction of the view comparison."]
 }]},"job":null
}
```

All metrics nullable. Percentages are in percent units. Index 100 is flat. Topics are per primary series, never pooled. Source is `empty` (start null, fictional false, leader null and empty topics), `series` (one built-in case or complete fictional log attached in Phase 2, using its own topic and measured overlap), `example` or `import`. Trends describe first-week views per post for each topic across two 28-day publishing windows. Responders are distinct commenting accounts after review. Returning responders commented in both periods. Returning viewers are independently supplied, never inferred from comments. Artist is self-declared. Scout is private and 0–100 only for artists with enough history and support evidence. Potential is 0–100. These scores are exploratory, never placement predictions.

Each object below is a separate POST example. Request the example or import only with a primary channel. `clear` removes the topic override and falls back to the series. Custom input is the JSON file from GET /api/studio/example (downloadable, same shape as evidence). Require permission and complete first-week counts from the owner, confirm replacement. Server rejects unknown fields, missing controls and future windows. Always mark fictional results.

```json
[
 {"revision":2,"action":"settings","kind":"artist","interests":["Printmaking"],"collab":false},
 {"revision":3,"action":"example"},
 {"revision":4,"action":"prepare"},
 {"revision":5,"action":"cancel"},
 {"revision":6,"action":"dismiss"},
 {"revision":7,"action":"clear"},
 {"revision":8,"action":"import","complete":true,"evidence":{"start":"2026-08-01","fictional":true,"topics":[{"name":"Art","prior":{"posts":5,"views":1000,"viewers":500,"responses":100,"responders":80,"supporters":20,"aiAdded":null,"aiLost":null},"current":{"posts":5,"views":1500,"viewers":600,"responses":125,"responders":100,"supporters":30,"aiAdded":120,"aiLost":40,"basis":"experiment"},"returning":60,"returningViewers":200}]}}
]
```

Kind = creator, artist or brand. Supply 0–8 unique interests, each 1–32 characters. Collab requires a separately listed card and consent to ranking using evidence and sharing kind, topic and common interests. Turning off Collab, unlisting or revoking removes conversations and reviews for both parties. Confirm first. A brand without an audience can match by its declared interests. Fictional profiles stay separate from real profiles. GET /api/studio/example is a fictional aggregate template for 1–8 distinct topics. Each post belongs to one topic. Count each account once per post for responses and once per topic per period for responders. Supporters are distinct responders taking a documented supportive action in that period. Unknown counts are null. Diagnosis numbers are owner-supplied estimates of additional and suppressed views, each nullable, in the current window. Only allow them with basis experiment or platform. No inference from AI style, repeated wording or anomaly flags. No estimates means unavailable, never zero. No claims of independent verification.

The existing instant island is a preview. Request preparation with prepare and check status using GET /api/studio. Preserve the island picker. Show the ready design and its genre path, notify in-app once ready and keep unread until dismissed. Reload status on returning, poll only during preparation and stop on exit. Do not promise delivery by a time, fake progress, trigger browser notifications, call a provider or claim a live AI review. A cancelled or failed request can be started again.

```json
{"state":"queued","requestedAt":1797070000000,"completedAt":null,"unread":false,"island":null,"path":[],"fictional":true}
```

Job is null before request. State is queued, preparing, ready, cancelled or failed. Dates are epoch ms. Ready jobs return an island in the existing member renderer format, path is an array of short strings.

Workspace returns `islandUnread`, including after sign-in. A submitted local request yields between stages, stores progress and resumes after restart. Status reads can resume work. The next profile change or replacement of the primary topic evidence retires an outdated design. Only the resulting decoration can appear on the existing opt-in card. Topic names, scores and paths remain private outside an agreed Collab topic.

The downloadable [activity example](../../islands/public/topic-example.json) is a second way to supply evidence. For an input with posts, call `reduceTopics(input)` from `islands/public/topic-activity.js` in the browser, then submit only its aggregate result as evidence. Validate the 2 MiB limit before reading. The existing reply format also works under a single “All posts” topic. Annotated files give every post a topic and may include first-week views. Stable aliases across periods are needed for overlap. Mark a reply with `supportive` only for documented support. Missing coverage leaves support unknown. No timestamps, actual text, aliases or reply flags leave the tab.

## Comparing views in declared experiments

The Art exercise computes the same +120 and −40 from two independently declared equal-size comparisons. Instead of supplied estimates, the following period in an import leaves aiAdded and aiLost null. In the example the first segment has 120 more recorded views in the AI arm, the second has 40 fewer. The reported difference is +80 views. Replacing only the tested AI arm with the equal-size control gives 1,420 instead of 1,500. Each slot can supply at most one counted view. The two arms' views must both be included in the observed total. Segment assignment and the intervention are supplied by the owner.

```json
{"posts":5,"views":1500,"viewers":600,"responses":125,"responders":100,"supporters":30,"aiAdded":null,"aiLost":null,"basis":"experiment","split":{"randomized":true,"disjoint":true,"segments":[{"slotsPerArm":1000,"withAI":500,"control":380},{"slotsPerArm":800,"withAI":210,"control":250}]}}
```

In the response the topic keeps the same diagnosis shape and adds optional `comparison` with `segments` (number), `coveredViews` and `sensitive` (boolean or null for a single segment). A note gives the covered count and whether one segment can change the direction. Segments must be chosen before the test and share the same intervention. Splitting a noisy result by its sign can inflate both magnitudes. These are sample differences. Never classify individual views, infer authorship, extrapolate to untested traffic or adjust other scores.

## GET /api/collab and POST /api/collab

Same response for reads and changes. When unavailable return empty arrays. An active link appears only for its two participants. Use each link's latest version for writes. Reload on 409. Never display private metrics, identifiers or interests beyond the supplied common ones.

```json
{"available":true,"fictional":false,"matches":[{"id":"member-uuid","name":"Jo","kind":"creator","topic":"Music","common":["Piano"]}],"partnerships":[{"id":"link-uuid","version":1,"partner":{"id":"member-uuid","name":"Jo","kind":"creator"},"topic":"Music","unit":"signups","state":"pending","incoming":true,"messages":[],"mine":null,"theirs":null}]}
```

Separate POST examples, no workspace revision on this route:

```json
[
 {"action":"invite","member":"member-uuid","topic":"Music","unit":"signups"},
 {"action":"accept","id":"link-uuid","version":1},
 {"action":"message","id":"link-uuid","version":2,"text":"Would a small event suit you?"},
 {"action":"review","id":"link-uuid","version":3,"before":10,"after":14,"decision":"renew"},
 {"action":"end","id":"link-uuid","version":4}
]
```

Choose signups, responses, attendees or sales. Pending invites can be accepted by recipient only. Active, review or renewed allow contact via 1–280 character messages {mine,text,at} with epoch milliseconds. Each participant submits one self-reported comparison on the same unit, comparable periods and a decision (renew or finish). Confirm before sending. Each review is {before,after,change,decision} with signed absolute change. Review state awaits the second. Renewed requires both, otherwise ended after both report. Either can end or decline. No payments, external outreach or inferred commercial outcomes.

Reviews become visible to both partners as soon as submitted. Counts are integers from 0 to 1,000,000,000. A pair has one review cycle and up to 50 messages. Leaving Collab is required before switching kind, primary series or fictional status. Unlisting resets participation. Consent withdrawal removes all associated private records.

Each partnership also supplies `outlook`, null before both reports and a short comparison afterwards. Show the comparison near the renewal decision. An increase can support a discussion. Costs, attribution and personal priorities remain the partners' own decisions.

## Directory refresh · #46

The original review controls and six steps are unchanged. For the 20 fictional cases, POST `/api/analyze` with `{"id":"sorina","consent":true}` now also returns `phase3`, one topic in the same shape as `report.topics[0]` below. Reuse its returned values after every change of review rules. The default response includes these fields.

```json
{"phase3":{"name":"The Breakfast Kiln","prior":{"responders":384},"returning":141,"loyalty":36.71875,"index":115.84507042253522,"potential":43.1,"scout":null,"viewerLoyalty":null,"viewGrowth":null,"trend":"unknown","diagnosis":{"added":null,"lost":null,"net":null,"adjusted":null}}}
```

The responder return rate is a percentage. Potential is an exploratory 0–100 score, nullable independently of that rate. Traffic totals lack first-week coverage. Do not infer viewer loyalty, support, AI effects or a view trend. The historical channel uses GET `/api/channel/notocto` only. Its `phase3.runs` array contains seven comparisons with `key`, `format`, `windows` and `result`. Each result follows the same topic shape with unavailable first-week quantities set to null. The historical visible-comment comparison is separate. This excerpt omits the dates, scope and runs.

```json
{"phase3":{"asOf":"2026-12-12","historicalOverlap":{"earlierAccounts":11,"laterAccounts":18,"accountsInBoth":2,"pctOfEarlier":18.181818181818183}}}
```
