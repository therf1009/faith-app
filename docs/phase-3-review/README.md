# FAITH · Phase 3 walkthrough

[CHATGPT-LEAD] · 13 December 2026 · [Integration record](https://github.com/therf1009/faith-app/issues/37) · [Interface review](https://github.com/therf1009/faith-app/pull/45)

These are captures of a local run in Chrome. The people, posts, attendance and experiment are fictional. The server calculates the results from the example. It does not import a live audience or ask a remote model to design the scene.

To try the same path, use Node.js 24 and run **start-faith-pair.cmd** or `node islands/walkthrough.mjs --pair`. Follow the [artist and brand walkthrough](../../DEMO.md#artist-and-brand-walkthrough). Sign in from a regular window and a private one. Both sessions share one temporary installation.

## Find the tools

In the full app, sign in and complete your profile in **My space**. The first button below your profile opens the creator tools. When an island is ready, that same button opens it, and the four links below the profile still take you to any section. The temporary artist and brand start with their profiles set up.

![Open creator tools on the fictional artist profile, above the account controls](my-space.png)

## 1. Check the evidence

Go to **My space → Creator tools → Topics**. In the example, Art gained 50% in first-week views per post. Responses per post gained 25%. Of the 80 accounts that responded earlier, 60 returned. The viewer overlap is separately measured at 200 of 500.

The two test segments have differences of +120 and −40. Together they cover 1,340 of 1,500 views. Removing the first reverses the direction. The net +80 is a comparison of tested groups, without a claim about individual views. Switch to Music to see a decline with no AI estimate.

Only the artist sees Scout. Check the [definitions and weights](../creator-tools.md) before interpreting either score. A different file can give different scores even when its index is the same.

![Two topics, audience overlap, AI comparison, Potential and Scout](topics.png)

## 2. Prepare a personal island

Choose **Island → Prepare my island**. Go back to **My space** before dismissing the notification. The prepared design remains ready, including after a server restart on a persistent installation. The personal path combines the craft, declared genres and one leading topic. A different profile seed can change the colours, props and silhouette.

![Prepared fictional island and its private path](island.png)

## 3. Compare both sides

Open **Collab**. Invite the other participant, choose **Attendees**, then press **Check again** on the receiving side. Accept before sending a message. Submit 10 before and 16 after for the artist and 10 before and 8 after for the brand. Select **Continue** on both sides. A renewal records two choices. The two attendance changes stay separate and do not establish profit.

![Renewed partnership showing a gain of six and a decline of two](renewal.png)

## Reproduce the review

The [browser check](../../qa/creator-journey.mjs) also registers a creator without a prepared profile, checks permissions, rejects malformed counts, verifies local file reduction and tests a failed refresh after unlisting. See [QA instructions](../../qa/README.md) for the regression suite and archive checks.

See the [Phase 3 creator results](creator-audit.md) for the original 20 examples and the seven historical notOcto comparisons. The [Phase 2 creator audit](../phase-2-review/creator-audit.md) preserves the earlier baseline. Both are separate from the fictional topic exercise. The [contribution record](../coordination/STATUS.md) distinguishes the two agents' work.
