## 11. Agent model and session handoff

Use one primary orchestrator to own scope, task assignments, integration, and documentation. Delegate focused independent work to subagents only when useful.

Suggested specialist agents:
- `product-researcher`: validates requirements, edge cases, and acceptance criteria; read-only unless explicitly assigned.
- `ui-designer`: defines interaction flows, responsive editor layout, visual system, and accessibility.
- `frontend-editor`: owns the Next.js editor and Fabric.js adapter.
- `image-processing`: owns FastAPI image upload, masks, segmentation, outline generation, and quality analysis.
- `print-export`: owns physical sizing, sheet layout, SVG/PDF/PNG export, cutline and bleed validation.
- `qa-reviewer`: independently tests workflows, edge cases, print math, and security; should not silently rewrite unrelated code.

Ownership rules:
- Do not assign two agents to edit the same files concurrently.
- Agree interfaces before parallel implementation.
- The orchestrator integrates changes and resolves conflicts.
- Subagents must return changed files, key decisions, test commands/results, remaining risks, and blockers.
- Never accept a claim that a feature is complete without running its relevant checks.

### Required end-of-session handoff
Before a session ends or context becomes full, update `docs/PROJECT_STATE.md` and `docs/HANDOFF.md` with:
- Date and current milestone.
- What works now, with links/paths to the relevant files.
- What changed in this session.
- Exact test/build/lint commands run and their results.
- Current git branch and working-tree status; include commit hash if one exists.
- Work in progress and unfinished files.
- Known bugs, limitations, and risks.
- Architecture/API decisions made and where they are documented.
- Environment variable names required (never write secret values).
- The next three concrete tasks in priority order, with likely files to touch.
- Exact local run commands and any startup prerequisites.

At the start of every new session:
1. Read `AGENTS.md`.
2. Read `agent.md`.
3. Read `docs/PROJECT_STATE.md` and `docs/HANDOFF.md`.
4. Run `git status` and inspect the current branch.
5. Inspect only the relevant source files for the next task.
6. Do not repeat completed work. Verify the reported state before continuing.

Keep `AGENTS.md` concise (target under 200 lines). Put detailed product, UI, print, and implementation references in the other documents so every session does not load the whole specification unnecessarily.

Frontend owns the root Next.js app, processing owns services, print owns the renderer, QA owns tests. Use small scoped reads and update contracts first.
