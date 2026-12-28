# Wolf Pack Trivia

How well do you know your pack? A quick 10-question trivia game about wolves, bugs, and QA.

**Play it:** [wolf-pack-trivia.vercel.app](https://wolf-pack-trivia.vercel.app) · Staging: [wolf-pack-trivia-git-staging-bev-me.vercel.app](https://wolf-pack-trivia-git-staging-bev-me.vercel.app)

This is a practice app for a PR → staging → production pipeline with QA Wolf testing at each step. It has no backend and collects nothing; the only saved data is your best score, in your own browser.

- **What it does:** [docs/PRODUCT_MAP.md](docs/PRODUCT_MAP.md)
- **How changes ship:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Rules for agents and contributors:** [AGENTS.md](AGENTS.md)

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests
npm run build      # production build in dist/
```

Add `?seed=42` to the URL to get the same round every time.

Colours follow QA Wolf's public design tokens. Questions are original.
