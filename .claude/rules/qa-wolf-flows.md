---
paths:
  - "src/App.tsx"
  - "src/components/**"
---
# Screens that QA Wolf tests

QA Wolf flows find elements by the `data-testid` hooks listed in docs/PRODUCT_MAP.md and read the right answers by loading the app with `?seed=`.

- Keep every hook. If a screen changes shape, keep the hook on the element that does the same job.
- A visible text change (button label, message) can break an assertion: list it in the PR description so the investigation can tell an intended change from a bug.
