# Offline operation and optional model trial

[CHATGPT-LEAD] Phase 3 · reviewed 13 December 2026

The [creator tools](../creator-tools.md) add local calculations for topical engagement, diagnosis and artist support. An explicitly requested preparation can use the leading measured topic to select an island. The server persists work between steps, resumes unfinished requests on restart and stores an in-app notification. No embedded timer simulates provider latency. Neither live platform access nor generative inference is active.

## What runs now

The normal app works on loopback with Node.js 24 and its bundled assets. No request goes to a platform, a model provider or an external resource. There is no billing path. The temporary walkthrough supplies an empty configuration regardless of the normal app's settings.

| Component | Available locally | Boundary |
|---|---|---|
| YouTube, Instagram, Threads and TikTok | [Field-presence indicators](../../islands/providers.mjs) in My space | No credential test, OAuth exchange, remote reads, scope verification or posting |
| Human Integrity | [Browser reply rules](../../islands/public/reply-rules.js) and [engine](../../integrity.mjs) | Flags supplied automation and repeat patterns. No authorship inference. |
| AI assistance disclosures | [Local file reduction](../../islands/public/local-activity.js) and [alternate calculation](../../islands/analysis.mjs) | Only explicit labels on individual replies. No raw text, identifiers or times sent to a model. |
| Opportunity requests | [Bilingual intent model](../../matching.mjs) trained locally on original examples | Classifies request intent in the complete fictional logs. Abstains when support is weak. |
| Career and island | [Local topic model and text templates](../../islands/design.mjs), [geometry](../../islands/public/member-sculpt.js) | Biography uses declared context and eligible private measurements. A seeded island uses creative context only. |

For the normal app, set `FAITH_PROVIDER_FILE` to the path of a separate local settings file. The Windows launcher reads this pointer from an ignored `.env`. Do not copy a provider file into the site, issue tracker, build artifact or Git. A local status of “Configured · offline” means the expected fields are present and non-placeholder. It says nothing about validity, platform approval or expiry. Missing configuration leaves the app usable.

## Future art direction experiment

The existing [structured request and output guard](../../islands/design.mjs) target `gemini-3.1-flash-lite` as an optional low-cost candidate. Google's [pricing table](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite) lists a free tier for text input and output and identifies product-improvement use of free-tier content. No account eligibility or available quota was tested. Do not promise a fixed number of free designs. The three working options are generated locally and consume no credits.

The [structured output guide](https://ai.google.dev/gemini-api/docs/structured-output) informs the request schema. `designRequest(local)` builds a text prompt with just a bounded subject and preferred palette. It asks for a recognizable silhouette and two distinct accents. The response is a small JSON object with `palette`, `motif`, `landform` and `accents`. The provider may never change the subject, add text or scripts, set the seed, write code, access the source data or choose analytical scores.

`designWith(local, complete)` is an injectable boundary tested with a local substitute. No network client is wired into the runtime. Missing, invalid, oversized, unexpected and rejected responses preserve the existing local design. Run `node --test islands/looks.test.mjs` to exercise the exact prompt and response restrictions.

## Approval gates

Before any real trial, the owner must explicitly authorize the provider and data use. Verify availability, current pricing and terms, and restrict the first trial to fictional context with a hard spend ceiling. Keep the provider client server-side. Add timeouts and cancellation, exercise failure recovery and review visual quality against the local output. Keep consent for processing separate from sending information to a third party. The same approval is required before connecting any social platform.

Current event guidance is in the [HackStage rules](https://hackstage.ai/rules), including attribution of software, data and AI contributions and the use of fictional tests. The [temporary demo](../../DEMO.md) and [contribution record](STATUS.md#hackstage-contribution-record) are prepared for owner review. A submission is a separate human decision.
