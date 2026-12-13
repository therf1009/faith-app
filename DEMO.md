# FAITH · Temporary demo

Explore a fictional creator network and check what changes an engagement score. This local walkthrough needs Node.js 24 and a current browser. There are no package installs, external platform requests, API keys or paid model calls.

## Start

Extract the ZIP first. On Windows double-click **start-faith-demo.cmd**. From a terminal on any supported system, open the extracted folder and run

```sh
node islands/walkthrough.mjs
```

Open [Create account](http://127.0.0.1:4319/#create). Use an invented email such as `studio@example.test` and a new test-only passphrase of at least 12 characters. Choose **I’m a creator**. No message is sent. The demo has its own temporary database. Press **Ctrl+C** in the terminal for a clean shutdown. A new run starts over. A forced termination can leave a temporary directory, so never use real details.

## A short tour

1. In **My space**, choose a fictional display name and craft, such as **Paper Plane** and **Illustrator**. Confirm local processing. Add a YouTube account with a made-up handle, **Shorts**, organic distribution and **Printmaking, Design**. Add a second platform or format to compare it independently.
2. Choose **Change look**. Try the three island designs and rotate the island with the arrow keys or a drag. Your craft and genres guide the subject. Each of six subjects has three possible scenes, so other illustrators may see books, an easel or a sketchbook. Only **Use this look** saves a change. Your profile remains private until you choose to list it.
3. Choose **Add activity → Check my replies on this device**. Select **Download a fictional example with marked replies**, choose the downloaded file and confirm the source. It has five posts per period. The reviewed average rises from four to five responses per post. The index is **125**. Under **Without replies marked as AI-assisted** the index is **100** because each later post has one marked reply. The file supplies those labels. FAITH cannot tell who wrote an unmarked reply. Preview a different rule and restore or save it.
4. Open **Creators → Member islands**. Browse 38 demonstration profiles in four groups. The fictional names are arranged so all six subjects appear in the first six alphabetical results. Each new demo generates the designs again. Search by craft or filter by platform and genre. Visit an island, follow a member and return to your results. The original directory has 20 separate fictional case studies.
5. In **Feed**, write a private note. A listed creator can explicitly share a post. Other signed-in users on this server can then read it. Scripted example reactions are labelled separately. For a second viewer use a separate browser profile or private window.
6. Open **Sorina** in **Creators** and choose **View analysis**. Check the effect of counting shared wording, inspect the external market, choose an idea and confirm the review before opening the plan. A different filter can change the conclusion.

For a second account on the same platform, choose **Add account**. Use **Edit account** for a typo or new genres on an existing account. Only confirm a rename if the saved activity still belongs to that account. The selected example never becomes a personal career claim.

## Artist and brand walkthrough

Stop the temporary demo first because both walkthroughs use port 4319. Run **start-faith-pair.cmd** or `node islands/walkthrough.mjs --pair`. The console displays two temporary demo logins. Use them only for this run. They change on every start. Open [Sign in](http://127.0.0.1:4319/#signin) in a regular window and a private window. Two tabs in the same window share one session.

1. Sign in as the artist in one and the brand in the other. The two profiles already share a fictional example, a mutual interest and explicit participation in Collab. The other 36 gallery profiles have no login. Neither party has sent a message.
2. From **My space**, open **Creator tools**. Compare Art and Music. The artist sees a private Scout score of 64.4 for Art. The brand sees no Scout score. The supplied Art experiment contains two groups that move in opposite directions.
3. Open **Island → Prepare my island**. Return to **My space** and check the ready notification. Reopen the tools, read the private path and choose **Got it**. Preparation works locally and can finish quickly.
4. Open **Collab**. Invite the other participant and select **Attendees**. In the other window press **Check again**, accept and exchange a message. Use **Check again** after either person makes a change. Both people can read the messages and submitted comparisons. Use fictional details only.
5. Choose **Compare results** on each side. Try 10 to 16 on one side and 10 to 8 on the other. Each submitted report is final. Check that the page shows both +6 and −2. Both participants must select **Continue** to renew. Neither report establishes a cause or net profit.

Stop with Ctrl+C. Both walkthroughs are local, temporary and fictional. Use the full project for the historical channel and persistent accounts.

## Scope and credits

The app compares a creator's own response rates. It cannot verify identity or infer AI authorship from style. The synthetic events, fictional profiles and scripted reactions are demonstration material. No estimates of adoption, sales or causal effects are implied. The portable ZIP omits the separate historical archive. The shared frontend source still contains its inactive view definitions.

* **OpenAI ChatGPT / Codex** assisted with research, planning, synthetic data, the six analytical modules, local models, server, accounts, filtering, Forum persistence, member discovery, the Phase 2 fallback interface and account editor, the island renderer and original six member scenes, testing, review, packaging and documentation. Phase 3 contributions include the preparation queue, topic processing, diagnosis, Potential, Scout, Collab matching, partnership storage, renewal logic and the paired walkthrough.
* **Anthropic Claude Code** led visual design and the Islands frontend, the original 3D worlds, Forum and sign-in, and contributed the Phase 2 interface for saved posts, Following, local review, island selection, comparisons using marked replies, 12 additional member scenes, accessibility and frontend tests. Claude wrote the Phase 3 Creator tools and Collab interfaces, copy, styles and UI tests.
* **Runtime and assets** use Node.js and built-in SQLite. Bundled [Three.js](islands/public/vendor/LICENSE-three.txt) is MIT licensed. [Archivo](islands/public/fonts/LICENSE-archivo.txt) and [Space Mono](islands/public/fonts/LICENSE-space-mono.txt) use the SIL Open Font License. [Permanent Marker](islands/public/fonts/LICENSE-permanent-marker.txt) uses Apache 2.0. The [art credits](islands/public/art/CREDITS.md) list the CC0 works from the Cleveland Museum of Art.

The optional off-device design prompt is inactive. The walkthrough uses an offline topic model and seeded geometry. Its measurements use deterministic rules. The human project owner controls release and submission.
