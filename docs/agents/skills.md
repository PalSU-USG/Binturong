# Agent skills in Binturong

Read the relevant `SKILL.md` from the checkout if your agent does not list it
automatically. Start with [AGENTS.md](../../AGENTS.md) and the
[engineering workflow](../engineering-workflow.md) for project rules and authorization.

| Task | Skill |
| --- | --- |
| Draft or review a commit message | [Conventional Commits](../../.agents/skills/conventional-commits/SKILL.md) |
| Review or implement UI | [Antislop core](../../.agents/skills/antislop/SKILL.md) and [UI](../../.agents/skills/antislop-ui/SKILL.md) |
| Reflow a page or check its narrow layout | [Antislop mobile layout](../../.agents/skills/antislop-layoutmobile/SKILL.md) |
| Keyboard, contrast, and accessibility | [Antislop human](../../.agents/skills/antislop-human/SKILL.md) |
| Interface wording or comments | [Antislop copywriting](../../.agents/skills/antislop-copywriting/SKILL.md) or [Antislop code](../../.agents/skills/antislop-code/SKILL.md) |
| Assess navigation, tasks, or discoverability | [UX Heuristics](../../.agents/skills/ux-heuristics/SKILL.md) |
| Refine hierarchy, typography, spacing, or depth | [Refactoring UI](../../.agents/skills/refactoring-ui/SKILL.md) |
| Review or verify an interface in a browser | [Senior Frontend](../../.agents/skills/senior-frontend/SKILL.md) |
| Research current HTML, CSS, and browser behavior | [Modern Web Guidance](../../.agents/skills/modern-web-guidance/SKILL.md) |
| Payload schema, APIs, hooks, or admin | [Payload](../../binturong-open-usg/.agents/skills/payload/SKILL.md) |
| Supabase, Postgres, or Vercel | [Project task guidance](../../AGENTS.md#skills-and-references) |
| Neon (Lakebase Postgres on Neon) connections, pooling, migrations, branching | [Neon Postgres](../../.agents/skills/neon-postgres/SKILL.md), parent [Neon](../../.agents/skills/neon/SKILL.md) |

The UI guides are snapshots imported from the local setup. The Antislop
contrast checker uses Python. The Senior Frontend browser script uses the
app's installed Playwright and a Chromium build. Run it from `binturong-open-usg/`
and write screenshots outside the checkout. Modern Web Guidance uses its
documented CLI to retrieve guides. Its entrypoint is available in the repository.

[`skills-lock.json`](../../skills-lock.json) tracks the package-managed Vercel
and Supabase skills. Git tracks the imported snapshots and the app's Payload
guide. Figma and Superpowers still come from the agent harness. Agent skill
availability does not grant permission to install dependencies, change
repository state, access hosted systems, or publish content.
