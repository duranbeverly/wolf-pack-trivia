import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CATEGORIES,
  CATEGORY_LABEL,
  type CategoryChoice,
  type Question,
  buildRound,
  isCorrect,
  nextStreak,
  readBest,
  saveBest,
  scoreMessage,
  seedFromUrl,
  seededRandom,
} from "./game";
import { HowlingWolf } from "./components/Wolf";

type Screen = "start" | "playing" | "done";

function safeStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export default function App() {
  const urlSeed = useMemo(() => seedFromUrl(window.location.search), []);
  const [screen, setScreen] = useState<Screen>("start");
  const [category, setCategory] = useState<CategoryChoice>("all");
  const [round, setRound] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(() => readBest(safeStorage()));
  const [newBest, setNewBest] = useState(false);

  const start = useCallback(() => {
    const seed = urlSeed ?? Math.floor(Math.random() * 2 ** 31);
    setRound(buildRound(category, seededRandom(seed)));
    setIndex(0);
    setPicked(null);
    setScore(0);
    setStreak(0);
    setNewBest(false);
    setScreen("playing");
  }, [category, urlSeed]);

  const question = round[index];
  const answered = picked !== null;
  const isLast = index === round.length - 1;
  const wasRight = picked !== null && question !== undefined && isCorrect(question, picked);

  const choose = useCallback(
    (choice: number) => {
      if (answered || !question) return;
      setPicked(choice);
      const correct = isCorrect(question, choice);
      if (correct && !isLast) setScore((s) => s + 1);
      setStreak((s) => nextStreak(s, correct));
    },
    [answered, question],
  );

  const next = useCallback(() => {
    if (!answered) return;
    if (isLast) {
      const updated = saveBest(safeStorage(), score, best);
      setNewBest(updated > best);
      setBest(updated);
      setScreen("done");
      return;
    }
    setIndex((i) => i + 1);
    setPicked(null);
  }, [answered, isLast, score, best]);

  // Keyboard: 1-4 picks an answer, Enter goes to the next question.
  useEffect(() => {
    if (screen !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= 4) choose(n - 1);
      else if (e.key === "Enter" && answered) {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen, choose, next, answered]);

  return (
    <div className="shell">
      <header className="topbar">
        <button className="brand" onClick={() => setScreen("start")} data-testid="home-link">
          <img src="/moon.svg" alt="" width={24} height={24} />
          <span>Wolf Pack Trivia</span>
        </button>
        {best > 0 && (
          <span className="best-chip" data-testid="best-score">
            Best {best}/10
          </span>
        )}
      </header>

      <main className="stage">
        {screen === "start" && (
          <section className="card start" aria-labelledby="start-title">
            <HowlingWolf size={128} />
            <h1 id="start-title">How well do you know your pack?</h1>
            <p className="muted">Ten quick questions about wolves, bugs and QA. Pick a topic to begin.</p>
            <div className="categories" role="radiogroup" aria-label="Topic">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  role="radio"
                  aria-checked={category === c.id}
                  className={`category ${category === c.id ? "selected" : ""}`}
                  onClick={() => setCategory(c.id)}
                  data-testid={`category-${c.id}`}
                >
                  <span className="category-label">{c.label}</span>
                  <span className="category-blurb">{c.blurb}</span>
                </button>
              ))}
            </div>
            <button className="btn primary big" onClick={start} data-testid="start-button">
              Start round
            </button>
          </section>
        )}

        {screen === "playing" && question && (
          <section className="card play" aria-labelledby="question-text">
            <div className="progress-row">
              <span className="muted" data-testid="progress">
                Question {index + 1} of {round.length}
              </span>
              <span className="tag">{CATEGORY_LABEL[question.category]}</span>
              <span className="muted score-live" data-testid="live-score">
                Score {score}
              </span>
              <span className="muted streak" data-testid="streak">
                Streak {streak}
              </span>
            </div>
            <div className="bar" aria-hidden="true">
              <div className="bar-fill" style={{ width: `${((index + (answered ? 1 : 0)) / round.length) * 100}%` }} />
            </div>

            <h2 id="question-text" data-testid="question-text">
              {question.question}
            </h2>

            <ol className="choices">
              {question.choices.map((choice, i) => {
                const state = !answered
                  ? ""
                  : i === question.answer
                    ? "correct"
                    : i === picked
                      ? "wrong"
                      : "dim";
                return (
                  <li key={choice}>
                    <button
                      className={`choice ${state}`}
                      onClick={() => choose(i)}
                      disabled={answered}
                      aria-pressed={picked === i}
                      data-testid={`choice-${i}`}
                    >
                      <kbd>{i + 1}</kbd>
                      <span>{choice}</span>
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="feedback-slot" aria-live="polite">
              {answered && (
                <div
                  className={`feedback ${wasRight ? "good" : "bad"}`}
                  data-testid="feedback"
                >
                  <strong>{wasRight ? "Correct!" : "Not quite."}</strong>{" "}
                  {question.explain}
                </div>
              )}
            </div>

            <div className="actions">
              <button className="btn primary" onClick={next} disabled={!answered} data-testid="next-button">
                {isLast ? "See my score" : "Next question"}
              </button>
            </div>
          </section>
        )}

        {screen === "done" && (
          <section className="card done" aria-labelledby="result-title">
            <HowlingWolf size={160} />
            <h1 id="result-title">
              <span data-testid="final-score">{score}</span> / {round.length}
            </h1>
            <p className="result-message" data-testid="result-message">
              {scoreMessage(score, round.length)}
            </p>
            {newBest && (
              <p className="tag good" data-testid="new-best">
                New best score
              </p>
            )}
            <div className="actions center">
              <button className="btn primary" onClick={start} data-testid="play-again">
                Play another round
              </button>
              <button className="btn" onClick={() => setScreen("start")} data-testid="change-topic">
                Change topic
              </button>
            </div>
          </section>
        )}
      </main>

      <footer className="footer muted">
        A practice app for testing pipelines. Questions are original and for fun.
      </footer>
    </div>
  );
}
