# Status Log

Use this file as the running audit log for agent work.

---

## Template entry

### YYYY-MM-DD HH:MM TZ — Milestone / Task name

**Summary**
- one or two sentences describing the change

**Assumptions**
- assumption 1
- assumption 2

**Files changed**
- path/to/file
- path/to/another-file

**Commands run**
```bash
command one
command two
```

**Results**
- what passed
- what failed
- what is still unclear

**Decisions**
- why a specific approach was chosen

**Next steps**
- next task 1
- next task 2

---

## Initial project notes

### Scope baseline
- browser-local solver
- modern browsers only
- Android mobile browser support required
- single-threaded WASM first
- threaded WASM later if it is clearly worth the added complexity

### Open questions to resolve early
- exact frontend stack choice
- exact fixture schema for native harness
- lexicon packaging and redistribution plan
- whether simulation output is deterministic enough for exact snapshot parity
