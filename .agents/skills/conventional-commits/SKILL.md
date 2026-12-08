---
name: conventional-commits
description: Draft or verify a Conventional Commit for Binturong from the staged change. Use when preparing, reviewing, or rewriting a commit message.
---

# Binturong Conventional Commits

Read [the engineering workflow](../../../docs/engineering-workflow.md#commits) for the authoritative commit rules. Confirm the change and any commit operation are inside the user's authorization.

1. Inspect the staged files with `git diff --cached --stat` and `git diff --cached`. Compare recent subjects when the scope is unclear. Separate unrelated changes before choosing a message.
2. Choose the type by outcome. For example, a security correction is `fix` even when it includes tests, while an agent-workflow guide is `docs`. Use an optional short subsystem scope such as `agents`, `access`, or `db`.
3. Write `type(scope): imperative summary` in plain English. Aim for at most 72 characters and omit the final period. Describe what the staged change actually delivers.
4. Add a body when the rationale, compatibility, migration, or verification matters. Report only checks actually run. Use `!` or a `BREAKING CHANGE:` footer only for a genuine breaking change. Preserve real contributor metadata.
5. Before creating an authorized commit, review the exact staged diff and run `git diff --cached --check`. A request for a message alone authorizes drafting the message.

Examples

- `docs(agents): document repository skill discovery`
- `fix(access): reject inactive accounts before publication`
- `test(search): cover pagination with active filters`
