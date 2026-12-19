---
description: Commit, open the pull request and merge after approval
argument-hint: "[spec number or slug]"
---
The spec is $ARGUMENTS (a number or slug). If empty, take the spec in `.claude/spec/` whose `Branch:`
line matches the current branch. Stop if there is none, or if the current branch is `master`.

Read `.claude/commands/build-feature.md` and follow only the stages named here, then stop.
Stages: `6. Ship`, `7. Merge`. Merge only after a clear yes.
