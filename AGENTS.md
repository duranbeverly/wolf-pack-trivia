# Wolf Pack Trivia: agent instructions

A public trivia game used to practise an agentic SDLC with QA Wolf. Read `docs/PRODUCT_MAP.md` (what the app does) and `docs/ARCHITECTURE.md` (how changes ship) before changing anything.

## How work flows

1. Every change starts from a GitHub issue. Features also need a spec in `docs/specs/` with acceptance criteria; copy `000-template.md`.
2. Work on a branch off `staging` and open the PR into `staging`. Never push to `staging` or `main` directly.
3. Fill in the PR template. The Risk label workflow sets low, standard or high from the files changed.
4. A PR is ready when CI is green and QA Wolf's results on the preview are green or explained. Standard and high risk PRs wait for the owner's review.
5. Releases are a PR from `staging` to `main`. Only the owner merges it.

## Code rules

- Game rules live in `src/game.ts` with no React. Change a rule there and add or update a test in `src/game.test.ts`.
- `src/App.tsx` renders the three screens. Keep every `data-testid` listed in the product map; QA Wolf flows depend on them. Renaming one is a breaking change: say so in the PR.
- `?seed=` must keep giving the same round for the same seed.
- Colours come from the tokens at the top of `src/styles.css` (copied from the public Wolf UI tokens). Do not add new hex values in components; do not add Wolf UI code, it is private.
- Questions in `src/questions.json`: four distinct choices, one answer, an explanation, written from scratch and checked for accuracy. Keep 10 per topic or update the tests.
- No backend, analytics, sign-in, or collected data. The site is public.

## Before opening a PR

`npm run typecheck && npm test && npm run build`
