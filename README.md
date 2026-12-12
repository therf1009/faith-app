# FAITH Engine

**HackStage 2026 · Tools for Artists & Talents · Supervised prototype**

A creator and reviewer check how much of a surge survives filtering. They inspect a separate trend outside the creator's feed, choose a booking, partnership or collaboration, and leave with a short action brief. Every case is fictional. FAITH never scans the creator's work or compares their talent with other people.

## Run locally

Use Node.js 24. From this branch's root, run the tests and start the server.

```sh
node --test
node server.mjs
```

Open [the local app](http://127.0.0.1:4317/). No installation, account, API key, database or internet connection is required after checkout. Stop with Ctrl+C. A refresh starts a new session. Keep the default loopback address for the demo.

**For parallel frontend work**, start from `docs/ai-filtering-plan` or the matching `frontend/corridor` reference and branch separately. Read [FRONTEND-PROTOTYPE.md](FRONTEND-PROTOTYPE.md) first. Use the same backend, fixtures and tests to compare designs. The [full product plan](FAITH-Plan.md), [future screens](FAITH-Frontend.md) and [team research](FAITH-Teams.md) cover the longer roadmap. Their illustrative figures are separate from these runnable cases.

## Four-minute walkthrough

| Time | Show | Explain |
| --- | --- | --- |
| 0:00–0:35 | Select Mara Vell. Confirm simulated consent and start. | An indie musician wants a venue. Her observed responses per post grew from 10 to 24. |
| 0:35–1:15 | Open **View calculation**. | After filtering, 8 became 12. That gives 150 on a baseline of 100, or 50% growth. The raw figure was 140% growth. |
| 1:15–2:00 | In **Review**, keep the repeated promotion. Restore defaults and inspect traffic. | Keeping that group changes the index to 200. Watch time fell while views surged. We can flag the pattern without inferring which viewers were automated. |
| 2:00–2:40 | In **Market**, inspect a disclosed work and toggle the filter. | Distinct works grew 100% overall and 14.3% after excluding fully generated audio. The creator's own score stays 150. A request on generated music is still part of the wider discussion. |
| 2:40–3:35 | Compare the shows. Confirm review and preview the brief. | 28 accounts asked for Cluj across five posts. Test demand with 20 local waitlist sign-ups within seven days. The calendar blocks a conflicting show. |
| 3:35–4:00 | Switch to Ivo North. | Too few earlier posts for a score. Set aside the repeated fan prompt to see the suggestion change from a tournament to a co-op night. |

Toni Vale illustrates a different risk. Raw response growth of 26.7% becomes a 25% decline after review. A low-cost recipe pilot competes with an affiliate offer.

## Controls in the Corridor version

| Control | What it does |
| --- | --- |
| **How it works**, **Close** or Escape | Read the method and limitations. Dismiss the dialog and return to the opener. |
| Creator rows, consent, **Start review** | Choose one case, see its goal, confirm the simulated permission and calculate the first result. Switching cases clears consent. |
| Numbered steps and forward or back arrows | Move between the report, signal review, market, opportunities and brief while retaining decisions. On phones the current step expands. |
| **View calculation** | See both date ranges, post counts, observed and excluded responses, rates, thresholds and formula. |
| **Keep**, **Set aside**, **Restore defaults** | Apply a decision to one group in both periods or restore the default reply rules. Source-marked service replies stay excluded. Any recalculation restores the suggested option and clears sign-off. |
| **Traffic and other signals** | Expand or collapse the aggregate indicators, prior counts and reasons for review. |
| **Exclude disclosed AI works**, **Inspect a disclosed work** | Toggle the external sample. Check a fictional disclosure and an example request from the wider conversation. |
| **Choose option**, **Selected**, **Blocked** | Choose one available offer or leave the suggestion selected. Read the conflict on a disabled offer. |
| Review checkbox, **Preview brief**, **Print / Save PDF** | Confirm a joint review, check the selected action and open the browser print dialog. The print layout omits navigation, handles and comment text. No message is sent. |
| **Switch creator**, **Change case**, **Retry** | Clear the session or retry a failed request. The app keeps no persistent record. |

## API and implementation

`GET /api/cases` returns the three case summaries. `POST /api/analyze` accepts JSON controls only. Use `mara`, `toni` or `ivo`. The two decisions and external filter are optional and default to the values shown.

```json
{
  "id": "mara",
  "consent": true,
  "decisions": { "promotion": "exclude", "prompt": "keep" },
  "excludeGenerated": true
}
```

The response includes `prior` and `current` summaries, per-post counts, groups, market coverage, `activity`, `rules`, `score`, growth rates, `options` and a zero-based `suggested` index. A missing score has a reason. The server rejects real-data imports and unsupported control keys. The interface renders the last successful analysis and builds a brief for the reviewed option.

- **cases.mjs** generates fictional events, external works, requests, source annotations, aggregate counters and opportunities. Each case has a fixed topic, relevant medium and surrounding set of accounts. One simulated source keeps counts comparable.
- **engine.mjs** takes two 28-day publishing windows. It uses each post's first seven days, excludes self replies and duplicate records, and counts an account once per post. Critical opinions still count. It sets aside source-marked automation and groups long normalized repeats of at least eight words by five accounts on three posts within ten minutes. Promotion keywords set the default exclusion. Other repeated phrases stay in for review.
- **Personal index** equals 100 × current filtered responses per post ÷ prior filtered responses per post. It needs five posts per period and 20 earlier qualifying responses. A direction change after omitting one post triggers a caution. Views, follows, shares, clicks and external volume have no weight in this index.
- **Market and matching** group reposts by work ID and use fictional component disclosures. Assisted and unknown items remain visible. Explicit request phrases and topic matches supply distinct account counts. A request on at least two own posts takes priority, then account count, then external support. Conflicts remove an option. No sales or signing probability is inferred.
- **server.mjs** serves the API and an allowlist of static assets. **index.html**, **app.js**, **style.css** and **type.css** implement direction A, The Corridor. **faith.test.mjs** covers thresholds, review effects, independence of the market, scope, sparse cases, matching and HTTP behavior.

The rules are illustrative and uncalibrated. They can miss artificial activity and flag coordinated fans. No detector, social API, audio upload, real identity check, public fan page, platform-wide measurement or automatic outreach is included.

## HackStage disclosure

The [official rules](https://hackstage.ai/rules) cover the build window, permitted AI assistance, team contributions and submission in Articles 2 and 5. Article 9.5 requires fictional test data. Before the 13 December 2026, 10:00 Bucharest deadline, include the project link and disclosures in the submission and give the organizer and jury accounts read access if the repository is private. Keep the submission accessible as required by Article 5.5.

- The project uses Node.js built-ins, the browser DOM, Fetch and native printing. There are no third-party runtime packages or external datasets.
- The supplied design directions informed the layout and provided the bundled typefaces. Anton and Space Mono use the SIL Open Font License 1.1. Permanent Marker uses Apache 2.0. Copyright and license texts accompany the fonts in [type.css](type.css).
- OpenAI ChatGPT / Codex assisted with research, planning, interface design, code generation, fictional fixtures, tests, browser verification and documentation. No AI model runs during analysis. Include any further tools or contributions the team uses in the final description.
