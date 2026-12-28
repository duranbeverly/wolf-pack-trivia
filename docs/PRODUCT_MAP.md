# Wolf Pack Trivia: product map

**One job:** a visitor plays a 10-question round about wolves, bugs and QA, learns something from each answer, and wants to play again.

Public site, no sign-in, no backend. The only thing saved is the best score, in the visitor's own browser.

## Screens

```mermaid
graph LR
    S["1. Start<br>pick a topic"] -->|Start round| Q["2. Question 1–10<br>pick → feedback → next"]
    Q -->|Next question| Q
    Q -->|See my score, after Q10| R["3. Results<br>score, message, best"]
    R -->|Play again| Q
    R -->|Change topic| S
    Q -.->|logo| S
```

| Screen | What the visitor sees | What they can do | Test hooks (`data-testid`) |
| --- | --- | --- | --- |
| **1. Start** | Howling wolf, "How well do you know your pack?", four topic cards, best score chip once one exists | Pick a topic (default: the whole pack), start | `category-all`, `category-wolves`, `category-bugs`, `category-qa`, `start-button`, `best-score` |
| **2. Question** | "Question N of 10", topic tag, live score, progress bar, the question, four numbered answers | Click an answer or press 1–4. Correct turns green, a wrong pick turns red and the right one shows green, then an explanation appears. Next is disabled until they answer. Enter goes to the next question. | `progress`, `live-score`, `question-text`, `choice-0`…`choice-3`, `feedback`, `next-button` |
| **3. Results** | Wolf howling at the moon, "7 / 10", a message by score band, "New best score" when beaten | Play again (same topic, new round), change topic | `final-score`, `result-message`, `new-best`, `play-again`, `change-topic` |

**Header on every screen:** the logo returns to Start (`home-link`); the best score chip shows once a round is finished.

## Rules the tests can check

- A round is 10 questions. The topic filter only shows that topic's questions.
- Each answer is scored once. Clicking again after answering does nothing.
- Score bands: 10 = "Alpha of the pack", 8–9 = "Top of the pack", 5–7 = "Solid pack member", 0–4 = "Every pup starts somewhere".
- Best score only goes up, and survives a page reload.
- `?seed=<number>` fixes the question and answer order, so a flow can know the right answers in advance. Without it, every round is random.

## Content

30 original questions, 10 per topic: **Wolves** (biology, packs, conservation), **Bugs** (insects plus famous software bugs), **QA and AI agents** (smoke tests, flakes, regressions, previews, what an AI investigation decides, reviewing an agent's fix). Nothing internal, no client names, nothing copied from other quizzes.

## First QA Wolf flows (the smoke suite)

1. **Play a full round** with a fixed seed, all answers correct → 10 / 10 and the "Alpha" message.
2. **Wrong answer feedback** → red pick, the right answer shown green, the explanation visible, Next enabled.
3. **Topic filter** → choose Wolves, every question's tag says Wolves.
4. **Best score persists** → finish a round, reload, the chip shows the best score.
5. **Play again resets** → after a round, Play again starts at Question 1 with score 0.

## Planned changes for the pipeline exercise

| Kind | Change | What should happen |
| --- | --- | --- |
| Intended change | Add a "streak" counter to the question screen (spec 001) | Smart Smoke picks the flows touching the question screen; AI investigation updates flows that only failed on the new layout; UAT checks the spec's acceptance criteria on the PR preview |
| Planted regression | The last question's correct answer stops counting (an off-by-one) | Flow 1 fails; AI investigation calls it a real bug and files it; the fix-bugs loop opens a PR with the fix |
| PR question | Tag QA Wolf on a PR: "which flows does this change affect?" | QA Wolf answers in the PR thread |
