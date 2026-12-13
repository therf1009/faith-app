# FAITH · 20 synthetic creators

All creator identities, ages, creative routines, audience metrics, comments, offers and calendar entries are fictional. The profiles are original writing assisted by Codex. The records come from a deterministic simulation designed to exercise the FAITH engine. Platform and city labels provide context only. No account data, personal histories, creator media or social exports were used.

The collection contains 267 posts and 14,025 reply records across two 28-day periods. The totals include deliberately duplicated, late and automated records. Use these examples for software testing. They cannot establish real-world model performance or market demand.

## Start here

1. Read [creators.json](creators.json) for the twenty profiles. Each record has a unique `id`, a test prompt and a relative `dataset` path to one editable event log.
2. Load an individual file from [datasets](datasets/) using **Data → Choose file → Run file**. To use the API, send a JSON body to `POST /api/analyze` with `id` set to `"demo"`, `consent` set to `true` for the simulation and `scenario` set to that file's parsed event log.
3. Join [analysis.json](analysis.json) to the roster by `id` to compare against the six engines' default results. The engine requires `"id": "demo"` inside each individual event log. Account and reply keys are local to their file.
4. See the [Phase 3 results](../../docs/phase-3-review/creator-audit.md) for all 20 return rates, 18 Potential scores and the two withheld cases. The new `phase3` field uses the same reviewed cohort as Creator tools. `withoutSharedWording` is a second run with only the shared wording rule changed. Reproduce both with `node qa/creators.mjs`.
## Profiles and expected results

| Dataset | Age | Activity | Platform | Test case | FAITH Index |
| --- | ---: | --- | --- | --- | ---: |
| [Sorina Lutofir](datasets/sorina.json) | 32 | Ceramicist | Instagram | Fan campaign | 115.8 |
| [Corvin Stufărel](datasets/corvin.json) | 58 | Urban birdwatcher | YouTube | Returning viewers | 75.0 |
| [Zenia Colțifer](datasets/zenia.json) | 24 | Miniature room maker | TikTok | Reach spike | 135.4 |
| [Miron Frământel](datasets/miron.json) | 40 | Bread baker | YouTube | Breakout post | 115.8 |
| [Ilinca Fălțescu](datasets/ilinca.json) | 49 | Bookbinder | Instagram | Product interest | 172.0 |
| [Petru Botălin](datasets/petru.json) | 35 | Dog enrichment coach | TikTok | Missing watch time | 125.4 |
| [Sabina Roțivan](datasets/sabina.json) | 21 | Roller skater | Instagram | Limited history | Withheld |
| [Lazăr Răchitaru](datasets/lazar.json) | 61 | Basket weaver | YouTube | Too few responses | Withheld |
| [Naia Scoicălin](datasets/naia.json) | 28 | Tide pool illustrator | Instagram | External supply | 133.1 |
| [Flori Lăstărică](datasets/flori.json) | 53 | Balcony gardener | YouTube | Date conflict | 159.5 |
| [Călin Cheițan](datasets/calin.json) | 38 | Puzzle maker | TikTok | One-post demand | 139.8 |
| [Nora Peticaru](datasets/nora.json) | 33 | Textile mender | Instagram | Click spike | 166.8 |
| [Silvan Potecel](datasets/silvan.json) | 45 | Trail sketcher | YouTube | Market divergence | 58.2 |
| [Iulia Plisărescu](datasets/iulia.json) | 26 | Dumpling maker | TikTok | Follower surge | 137.7 |
| [Octav Motărilă](datasets/octav.json) | 50 | Cat furniture builder | YouTube | Stable baseline | 100.0 |
| [Brina Cartonaș](datasets/brina.json) | 42 | Paper engineer | Instagram | More uploads | 78.5 |
| [Alin Saltovei](datasets/alin.json) | 23 | Jump rope coach | TikTok | Fewer uploads | 152.4 |
| [Alva Cojinar](datasets/alva.json) | 56 | Natural dyer | YouTube | No returning accounts | 150.2 |
| [Vlad Penițean](datasets/vlad.json) | 31 | Fountain pen reviewer | YouTube | Promotional burst | 71.2 |
| [Felix Vântureac](datasets/felix.json) | 29 | Kite maker | Instagram | No direct requests | 142.7 |

## How to read the summary

- The earlier and current windows run from 10 October to 6 November and from 7 November to 4 December 2026, respectively. All event times are UTC milliseconds. Replies count during the first seven days after a post.
- The default review excludes source-marked automation and repeated promotions, keeps fan campaigns and filters disclosed generated works out of the external market sample.
- The personal index equals 100 times the current reviewed response rate divided by the earlier rate. The rate counts each account once per post. Insufficient evidence yields a null score and a reason.
- Return rate, filtered growth and market growth are percentages. Traffic flags call for review. The market filter only affects outside evidence.
- The suggestion is a zero-based index into the profile’s options. A null suggestion means no available offer qualifies. Every proposed experiment is simulated.
