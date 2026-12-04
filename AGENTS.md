# GSTProof contributor instructions

- Run `node demo/build.cjs` before `node --test tests/*.test.js demo/parity.test.cjs`. The browser bundle is built from the same checker as the CLI.
- Use synthetic invoices and pinned target revisions for new fixtures. Keep real invoices, credentials, and local target clones out of the repository.
- When a rule changes, update `RULE_COVERAGE.md` with its source and assumptions. Include a failing example and a valid control for changes that can create false positives.
- Document adapter prerequisites and record exactly which target code and behavior a saved run exercised.

## graphify

Local checkouts may have a knowledge graph under `graphify-out/`.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
