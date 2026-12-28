# Wolf Pack Trivia: architecture and delivery pipeline

This repo mirrors QA Wolf's own agentic SDLC (the "Agentic SDLC at QA Wolf" TIP) at a small scale: **six stages, three tiers of autonomy.** Humans decide what and why, agents do the how, and validation and release run on their own while everything is green.

| Stage | Tier | QA Wolf does it with | This repo does it with |
| --- | --- | --- | --- |
| 1. Problem identification | Human-directed | Linear; QA Wolf test failures file issues automatically | GitHub Issues (bug and feature templates); QA Wolf files confirmed bugs to GitHub Issues |
| 2. Shaping | Human-directed | A TIP: why, what, scope, trade-offs | A short spec in `docs/specs/NNN-name.md` with acceptance criteria. The criteria are what UAT checks. |
| 3. Planning | Agent-led, human-guided | Linear Agent, or Claude Code + Linear MCP | Claude Code turns a spec into GitHub issues; the owner approves them |
| 4. Implementation | Agent-led, human-guided | Local agents in worktrees open PRs | Claude Code on a branch opens a PR using the template (issue, spec, risk) |
| 5. Validation | Autonomous on green | Risk assessment, agent review, Smart Smoke on a preview, AI investigation | CI checks, a risk label, Vercel preview, QA Wolf Smart Smoke + UAT on the preview, AI investigation on failures |
| 6. Release | Autonomous on green | Release cut, full regression, greenlight, production deploy | Release PR `staging` → `main`, full QA Wolf suite on staging gates it, production deploy, smoke on production |

Guardrails, as in the TIP: `AGENTS.md` and `.claude/rules/` tell agents how this repo works; unit tests and typecheck run on every PR.

## Branches and environments

```mermaid
graph LR
    F["feature branch<br>(agent or human)"] -->|PR| P["Preview<br>per-PR Vercel URL"]
    P -->|merge, checks green| S["staging branch<br>= Staging"]
    S -->|release PR, suite green| M["main branch<br>= Production"]
```

| Environment | Branch | URL | What runs there |
| --- | --- | --- | --- |
| Preview | any PR branch | Vercel's per-PR URL | CI, Smart Smoke (flows matched to the diff), UAT against the spec |
| Staging | `staging` (the repo's default branch, so PRs target it) | Vercel branch URL for `staging` | Full QA Wolf suite with AI investigation on each deploy |
| Production | `main` (Vercel's production branch) | Production URL | Smart Smoke after each deploy |

Vercel's free plan has no custom environments (Pro only), so Staging is the `staging` branch's own preview URL.

**Vercel project settings the pipeline depends on** (Settings in the Vercel project):

| Setting | Value | Why |
| --- | --- | --- |
| Environments › Production › Branch | `main` | Vercel defaults to the repo's default branch, which is `staging`. Left alone, every merge to staging would go straight to production. |
| Deployment Protection › Vercel Authentication | Off | QA Wolf's runners must load preview and staging URLs without a Vercel login. The app has nothing private. |
| Git › `deployment_status` Events | On | Off by default for new projects. QA Wolf's deployment triggers listen for these GitHub events; without them only a commit status is posted and no tests start. |

**GitHub branch protection** on `staging` and `main`: a pull request is required (no approvals needed, so the owner can merge their own), the CI check must pass, and the rules apply to admins too.

## Validation on every PR

```mermaid
graph TD
    PR["PR opened → staging"] --> CI["CI: typecheck, unit tests, build"]
    PR --> Risk["Risk label: low / standard / high"]
    PR --> Prev["Vercel preview deploy"]
    Prev --> Smoke["QA Wolf Smart Smoke<br>flows matched to the diff"]
    Prev --> UAT["QA Wolf UAT<br>spec acceptance criteria"]
    Smoke -->|failure| Inv["AI investigation"]
    Inv -->|test needs updating| Upd["Flow updated, rerun"]
    Inv -->|real bug| Bug["Bug filed → fix-bugs loop opens a fix PR"]
    CI --> Ready["Ready to merge"]
    Smoke -->|green| Ready
    UAT -->|green| Ready
    Risk -->|standard or high| Human["Owner reviews"] --> Ready
```

**Risk levels** (same rule as the TIP): low = copy, questions, styles, test-only; standard = game logic, new features, dependencies, config; high = anything touching the pipeline, secrets or permissions. Low-risk PRs can merge on green; standard and high need the owner's review.

## Release

1. Open a release PR from `staging` to `main` once staging's full suite is green.
2. QA Wolf's result on the staging deploy gates the merge. A failure gets AI investigation; a confirmed bug is fixed on `staging` first, then the release PR picks it up.
3. Merge deploys production; Smart Smoke runs against production.

## App

- **Stack:** React 19 + TypeScript, built with Vite, static files only. Tests: Vitest.
- **Code:** `src/game.ts` holds the rules (round building, seeded shuffle, scoring, best score) with no UI, so unit tests cover them directly. `src/App.tsx` is the three screens. `src/questions.json` is the question bank.
- **Look:** colours copied by hand from the public Wolf UI tokens (ui.qawolf.com) into `src/styles.css`, with Inter as the font. No Wolf UI code is used, because the package is private.
- **Data:** none collected. The best score sits in the visitor's `localStorage`.
