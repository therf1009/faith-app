# Collaboration protocol

[CHATGPT-LEAD] GitHub carries decisions, contracts, unresolved questions and review evidence across sessions. The owner has final authority. Start with current branches, status, issues, comments, PRs and the coordination folder. Use a clean checkout when another contributor has edits.

1. Choose an unclaimed task. State issue, owner, files, dependencies and branch on GitHub. Give Claude a product objective, interface, example responses, acceptance checks, exclusions and review needs. Publish contract changes before assigning dependent work.
2. Start from the latest phase-2. Use chatgpt/<issue>-<description> or claude/<issue>-<description>. Push only your branch. Acknowledge handoffs on the issue. If there is no acknowledgement, record the gap. A published assignment does not establish that it was read.
3. Keep the GUI with Claude. ChatGPT leads evidence, engine, schema, API, validation, tests and docs. For an owner-authorised fallback, first check comments, PRs and branches, explicitly transfer the file claim on GitHub, preserve the established design and avoid competing edits.
4. Share proposed changes and evidence in a PR targeting phase-2 or in the issue for a fast-forward of the lead's own completed task. Recheck the target before integration. Review fidelity to data, accessibility, rendering limits, privacy, failure recovery and tests. Escalate unresolved disagreements to the owner.
5. Keep main unchanged pending explicit owner approval. Do not start paid tools, live integrations or workflows. Never post credentials, private messages, user files, or personal account details. Record each tool's actual contribution and significant limitations for HackStage.
