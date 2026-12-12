# FAITH · Private creator workspace

**Interface proposal for HackStage · 12 December 2026**  
[Score, worked example and backend](FAITH-Plan.md) · [Creator team research](FAITH-Teams.md)

A returning creator lands on **My performance**. The first screen shows what changed on their account, what the filters removed and one action worth considering. External trends appear in a separate view. There are no public profiles, fan sign-ins, leaderboards or automatic partner messages.

**Prototype scope.** Demonstrate both fictional examples, the score calculation, impact of filtering, external comparisons, an opportunity and a printable brief. Live connections and imports appear only for sources actually supported. Offer tracking and renewal reviews are later additions. Never use a button that silently returns a fictional result for a real account.

## Layout and shared behaviour

Use a dark, high-contrast background with large, readable type. Draw the original results as outlined bars with filtered results filled in alongside them. Label both values directly. Use amber for uncertainty, always paired with text. When the leader changes, move the bars and update the explanation together. Respect reduced motion.

On desktop, keep the current scope in the left column, comparisons in the centre and evidence in a right-hand drawer. On mobile, put the active filters above the results and open evidence as a full-height panel. Every control needs a keyboard focus state and text label. Charts have equivalent tables. No essential detail requires hovering.

| Control or feature | Behaviour |
| --- | --- |
| **FAITH** | Return to My performance, or account setup for a first-time visitor. Preserve the current session. |
| **New scan** | Open a copy of the current search for editing. The last completed results remain available until a replacement succeeds. |
| **My performance**, **Trends**, **Evidence**, **Opportunities** | Switch between the creator’s results, the surrounding market, supporting records and actions. Keep the two sets of filters independent. |
| **Sources** | Open the platform list and show where data came from, what was accessible, when it was updated and what failed. |
| **Back** and **Close** | Back returns to the previous view. Close or Escape dismisses a panel and returns focus to its opener. |
| **Reset demo** | Available only for samples. Ask before clearing example selections. **Reset** restores the first example. **Cancel** preserves the current work. |

## 1. Connect the creator's data

Start with **“How has my audience responded to my recent work?”** The creator can try the demo without connecting anything. A live connection does not require the creator to publish a profile.

| Control or feature | Behaviour |
| --- | --- |
| **Try musician example** | Load two matched publishing periods, a wider trend, city requests and three fictional booking briefs. Open the personal score. Label every screen and export as sample data. |
| **Try food creator example** | Load a creator with requests for lower-cost recipes and an offer for a premium appliance. Demonstrate why high trend volume alone cannot justify a sponsorship. |
| **Connect account** | List available providers and the fields each can supply. Explain the use of account statistics and replies, retention and disconnect options. **Continue to provider** opens read-only authorisation. **Cancel** returns without adding anything. |
| **Import report** | Show the permitted report types. **Choose file** validates dates, IDs, field meanings, duplicate events and coverage. **Review import** previews the account, counts and missing fields. **Use report** adds the approved data. **Cancel** discards the draft. |
| **Data coverage** | Show which post and comment fields are available, last refresh, permitted calculations, which checks ran and why others could not. An incomplete report can still show its original metrics. |
| **Disconnect** | Show the selected account. **Stop collection** revokes or removes the connection and marks the last snapshot stale. **Cancel** leaves it intact. Explain remaining stored data. |
| **Delete saved data** | List affected imports, results and saved briefs. **Delete these records** removes the selected stored information and invalidates derived reports. **Cancel** makes no change. |

## 2. My performance

Example headline for the fictional musician — **“Your audience left 12 qualifying responses per release, up from 8.”** Put the FAITH score of **150** beside “Your previous rate = 100.” The change is **+50%**. The unfiltered change was +140%. Display the time windows directly below the result.

| Control or feature | Behaviour |
| --- | --- |
| **Account**, **Format** and **Distribution** | Select one connected platform account, comparable format and paid or organic distribution. Recalculate both periods together. Keep channels separate. |
| **How is this calculated?** | Expand the two 28-day publishing windows, matched seven-day observation rule and paired counts. Show how 80 qualifying account–post pairs across 10 posts became 120 across 10. A single account can respond on multiple posts. |
| **Observed** and **Filtered** | Compare each period with identical eligibility rules. Highlight the 20 and 120 pairs set aside in the example. Show both series without changing the saved default. |
| **What was filtered?** | List counts by reason, including automated replies and coordinated promotion. Separate data cleanup from suspected manipulation. Open any total to inspect supporting evidence. |
| **Test uncertain signals** | Recompute both periods under a more cautious assumption. Label the result a scenario. **Restore default** brings back the standard rules. No scenario silently alters the score or export. |
| **Views and watch time** | Display platform counts, any documented corrections, source and retention anomalies. Distinguish paid promotion from unexplained traffic. Show “Cannot verify individual views” where only totals exist. |
| **Review activity** | Inspect a burst or comment cluster. **Add context** records a launch, paid campaign, fan challenge or other event. **Save context** keeps a private note. A note alone cannot change the score. **Request review** records a disputed finding. Only a documented correction reapplied to both windows can revise it. |
| **Audience requests** | Group recurring questions, requests, objections and criticism under the creator's own posts. Show distinct accounts and releases separately. **Explore this topic** opens an external search without mixing the samples. |
| **Building your baseline** | When a score cannot be calculated, show the missing history, comparable posts, permissions or evidence. Never fill gaps with zero. If one post changes the direction of growth, show its contribution. |
| **Next action** | Open a relevant opportunity with one supporting fact and one uncertainty. When evidence is weak, suggest an opt-in test instead of forecasting demand. |

## 3. Set the scope for external trends

The opening prompt is **“What decision are you trying to make?”** This search covers other people’s posts. It cannot change the personal score. All three search dimensions work alone or together.

| Control or feature | Behaviour |
| --- | --- |
| **Goal** | Choose **Find a booking**, **Choose a topic**, **Find a collaborator** or **Explore opinions**. Update the question, request types and action labels. Explore opinions shows themes and views without forcing a winner. |
| **Where I publish** | Select all relevant platforms. **Add platform** lets the creator name an unlisted channel and shows whether data is available. Adding a name does not connect an account. |
| **Account exclusions** | Add optional platform handles or profile URLs to establish context and exclude identified creator posts. Unresolved handles show an explanation. No passwords, media or creative credits requested. |
| **Places** | Add cities, regions, venues or events. Show the matched location before selection. Leaving this blank removes the geographic restriction. |
| **Topics and genres** | Free-text entries for any niche, genre, phrase or hashtag. Offer matching variants with the option to remove them. |
| **Content to check** | Choose **Audio**, **Image**, **Video** or **Text**. Suggest the relevant medium from the topic, with an editable selection. Filtering music leaves posts with AI cover art alone. Show which checks are available on each source. |
| **Related accounts** | Add peers, communities, promoters, brands or collaborators. For each suggestion, show the mention, link or shared topic that led to it. **Add** includes it and **Dismiss** hides the suggestion. |
| **Remove** on a selected item | Remove just that place, topic, platform or account. The accessible name includes the item being removed. |
| **Compare by** | Choose place, topic or related account. With only one group, show a single summary and its trend over time. |
| **Period** and **Language** | Select 7 or 30 completed days and any supported languages. Show exact dates and indicate unsupported languages separately. |
| **Available dates** | For booking searches, select the dates when the creator can perform. Show the event's local time zone. Leave unspecified dates visibly unconfirmed. Exclude an unconfirmed date from firm booking suggestions until the artist checks it. |
| **Run scan** | Require a goal, at least one search dimension and a usable source. Show what is missing beside the relevant field. Run against the chosen data and display source progress. |
| **Cancel scan** | Stop waiting for the scan, ignore late results and return to setup with entries preserved. |

## 4. Compare the surrounding market

A sample headline might read **“Cluj has more requests for live shows in this sample. Bucharest has more comments.”** Under it, show the period, sources, share of posts with usable origin evidence and the number of comments with usable account keys.

| Control or feature | Behaviour |
| --- | --- |
| **All activity** and **Filtered** | Start the market comparison on All activity. Switch between baseline and the chosen filters. Keep both sets of counts visible. Returning to Filtered restores the last filter settings. |
| **Exclude disclosed AI content** | On by default in Filtered. Set aside works disclosed as fully generated in the relevant medium. Keep assisted and unknown works labelled. Recompute the comparison and show the number of affected posts. |
| **Also set aside review flags** | Off by default. Test how uncertain media findings change the result. Disable with an explanation if there are no review flags. |
| **Filter repeated promotion** | On by default in Filtered. Set aside flagged replies independently of the media filter. Update the numerator and denominator, keeping an explanation available. |
| **What changed?** | Show a breakdown from baseline to the current result. Separate post exclusions, reply exclusions and account deduplication. Never add unlike units together. |
| **Platform** | View one platform or a side-by-side comparison. Show disagreement explicitly. Never merge accounts across platforms. |
| **Trend** | Compare equal periods with counts and a change in percentage points. For missing or sparse history, show the available period and explain why change is unavailable. |
| **Comparison row** | Select a city, topic or group to highlight its result and open the underlying figures. Show counts as well as percentages. |
| **Chart** and **Table** | Switch between labelled bars and an accessible table using identical data. |
| **View evidence** | Open the records behind the selected figure, preserving filters. |
| **See opportunities** | Open actions for this goal. If comparisons are too weak, explain the gap and keep eligible options available for inspection. |

## 5. Inspect the evidence

| Control or feature | Behaviour |
| --- | --- |
| **My audience** and **Market** | Switch between first-party engagement and external discussions. Label the source beside each example. Never count another creator’s audience as the user’s own. |
| **Included**, **Set aside** and **Wider discussion** | Inspect contributing records, removed records with reasons, or replies across all relevant works while keeping the interaction filter. The wider view never silently alters the recommendation. |
| **Content**, **Interactions** and **Opinions** | Show the work and media evidence, reply patterns, or grouped audience views. Label unavailable media and missing fields. |
| **Opinion type** | Filter by goal-specific requests such as **Live interest**, praise, criticism, mixed views or uncertain comments. This is an inspection filter. It cannot change the denominator of the headline metric. |
| **Why this result?** | Expand the evidence for one record. Show relevance to the search, source, applicable component, supporting phrase, model availability or repeat pattern. Never display a public accusation. |
| **Open original** | Open a permitted source link in a new tab. Hide the link for fictional data, deleted items or restricted sources. Mask commenter identifiers in the app. |
| **Show more** | Fetch the next page without losing scroll position. At the end, show the number reviewed and total available. |
| **Return to comparison** | Restore the selected row and previous filters. A change to the actual scope requires a new scan. |

## 6. Choose an opportunity

| Control or feature | Behaviour |
| --- | --- |
| **Opportunity card** | Separate evidence from this creator’s audience, supporting market context and unresolved objections. For a show, display venue, city, date, style fit, supporting evidence and conflicts. For a tutorial or collaboration, show the request or partner and the source of the suggestion. |
| **Why this match?** | Expand the matching rules, counts, competing options, missing sources and conflicting opinions. Explain why an unavailable show cannot be picked. |
| **Show excluded options** | Reveal incompatible dates, genres or missing details. **Edit scope** returns to the relevant field with the rest of the search intact. |
| **Choose this option** | Select any compatible option. Keep a manual choice distinct from FAITH's recommendation. An input change invalidates the old preview and rechecks eligibility. |
| **Preview brief** | Show one page with the chosen action, period, sources, evidence, counterpoints and limits. Keep the personal score private by default. **Include my score** adds the index with its baseline and units. For an exploratory scan, offer **Summarise findings** without requiring a selected option. |
| **Print / Save PDF** | Show a final redacted preview and open the browser's print dialogue for the current brief. Keep the sample label where applicable. Exclude usernames, raw replies and technical review records. Nothing is sent to another person. |
| **Back to options** | Return without losing the choice or opening a new scan. |

## 7. Source access and recovery

| State or control | Behaviour |
| --- | --- |
| **Source row** | Show where the creator publishes and where related discussions were found. Expand to see supported functions, coverage dates, retrieval status and missing fields. |
| **Include source** | Include or remove a usable source in the next scan. Keep unavailable sources visible, with a reason. Keep fictional examples separate from live or imported figures. |
| **Retry source** | Retry only a failed connection. Recompute affected results and show any coverage change. Preserve successful sources. |
| **No results** | Explain the active restrictions. **Edit scope** offers to broaden dates, topics or places. **Try example** opens the clearly labelled sample chooser. |
| **Limited evidence** | Show observed counts and the specific missing requirement. Suppress unsupported conclusions. If there are conflicting platforms, show each result and label the comparison mixed. |
| **Scan failed** | Preserve the last successful snapshot with its timestamp. **Retry scan** reruns the same scope. Do not silently substitute sample data. |

## 8. Proposed follow-up for creators and teams

These controls belong to the roadmap. Keep them out of the first demo unless their underlying workflow is implemented.

| Control or feature | Behaviour |
| --- | --- |
| **Review offer** | Enter a proposed partner, product, audience, required work, timing and restrictions. Compare the offer with the creator's existing requests and contrary evidence. Highlight missing commercial details for the manager. |
| **Plan a test** | Choose a waitlist, pilot post, collaboration or tracked affiliate offer. Record a success measure, cost, end date and decision threshold before starting. |
| **Record outcome** | Enter confirmed registrations or import permitted partner results. Show attribution limits, cancellations, returns, cost and retained commission when available. |
| **Review renewal** | Compare the agreed test with actual outcomes. Show the evidence for renewing, renegotiating or stopping. Keep the final decision with the creator and their team. |
