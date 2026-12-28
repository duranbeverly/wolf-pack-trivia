# 001: Answer streak

**Why:** players like seeing a run of right answers; it gives a reason to keep a round going.

**What:** the question screen shows how many questions in a row the player has answered correctly.

**Out of scope:** scoring, the results screen, saving streaks between rounds.

## Acceptance criteria

1. Given a new round, the question screen shows "Streak 0" next to the score.
2. Given a correct answer, the streak goes up by one as soon as the answer is picked.
3. Given a wrong answer, the streak goes back to 0.
4. Given "Play again", the streak starts at 0.
5. The streak has the test hook `data-testid="streak"`.

## Flows affected

Flow 1 (play a full round) and flow 2 (wrong answer feedback) look at the question screen. Their checks should still pass; only new assertions are needed for the streak.
