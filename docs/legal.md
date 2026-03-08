# Legal and Distribution Notes

## 1. Why this file exists

This project depends on Quackle and likely on one or more lexicon assets. Both code licensing and dictionary redistribution need to be decided early.

## 2. Things to confirm
- the exact upstream Quackle revision being used
- the license terms of that revision
- whether the chosen lexicon files can be redistributed in a public web app
- whether the repository itself will be private, internal, or public
- whether the final app will bundle lexicon assets or require the user to provide them

## 3. Engineering implications
Licensing is not just paperwork here. It affects:
- whether assets can ship in the public build
- whether a default lexicon can be bundled
- whether setup scripts should download assets automatically
- whether the repository can be open-sourced as-is

## 4. Decision record template

### Decision
- example: "Public repository, but no bundled lexicon assets"

### Rationale
- why this approach was chosen

### Consequences
- what the build, docs, and UX must do differently

## 5. Minimum implementation requirement
Do not treat lexicon redistribution as solved until this file contains a concrete decision and any corresponding build/runtime adjustments are documented.
