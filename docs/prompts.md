# Suggested Agent Prompts

These prompts are intended for Claude Code, Codex, or similar coding agents.

## 1. First-run bootstrap prompt

```md
Read `AGENTS.md`, `CLAUDE.md`, and every file under `docs/` before making any changes.

Implement Milestone 1 only:
- native characterization harness
- stable JSON output schema
- first fixture corpus
- golden outputs committed

Constraints:
- do not start the web UI yet
- do not port the Qt UI
- keep the bridge API narrow because the same surface will be reused by the WASM build
- log assumptions, commands, and results in `docs/status.md`

Before stopping:
- run the relevant verification commands
- fix failures if feasible
- update `docs/status.md`
- summarize what passed, what remains, and what the next milestone should do
```

## 2. Per-milestone prompt template

```md
Read `AGENTS.md`, `CLAUDE.md`, and the docs first.

Implement Milestone N from `docs/milestones.md`.

Before coding:
1. restate the acceptance criteria
2. identify the smallest verification commands for this milestone
3. note any assumptions in `docs/status.md`

During coding:
- prefer small, testable changes
- keep native/WASM parity in mind
- keep errors explicit and typed

Before stopping:
- run milestone verification
- fix failures if feasible
- update `docs/status.md` with decisions, commands, results, and next steps
```

## 3. Prompt for parity work

```md
Focus only on native-vs-WASM parity.

Tasks:
- compare current WASM outputs with the native fixture corpus
- identify the first smallest source of divergence
- fix only that divergence unless a broader fix is obviously safer
- add or update tests that catch the issue
- document the cause and the fix in `docs/status.md`

Do not work on UI tasks in this pass.
```

## 4. Prompt for asset/caching work

```md
Focus only on lexicon asset packaging and local caching.

Deliver:
- manifest schema
- checksum verification
- initial fetch or preload implementation
- corruption recovery
- tests for cold-start, warm-start, and cache invalidation

Keep the solver API unchanged unless absolutely necessary.
```
