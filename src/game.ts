import bank from "./questions.json";

export type Category = "wolves" | "bugs" | "qa";
export type CategoryChoice = Category | "all";

export interface Question {
  id: string;
  category: Category;
  question: string;
  choices: string[];
  answer: number;
  explain: string;
}

export const QUESTIONS = bank as Question[];
export const ROUND_SIZE = 10;
export const BEST_SCORE_KEY = "wolf-pack-trivia:best";

export const CATEGORIES: { id: CategoryChoice; label: string; blurb: string }[] = [
  { id: "all", label: "The whole pack", blurb: "A mix of everything" },
  { id: "wolves", label: "Wolves", blurb: "Packs, pups and howls" },
  { id: "bugs", label: "Bugs", blurb: "Insects and famous software bugs" },
  { id: "qa", label: "QA and AI agents", blurb: "Testing, flakes and agents" },
];

export const CATEGORY_LABEL: Record<Category, string> = {
  wolves: "Wolves",
  bugs: "Bugs",
  qa: "QA and AI agents",
};

/** Small seeded random number generator (mulberry32), so a seed always gives the same round. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: T[], rand: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Picks a round of questions and shuffles each question's choices, keeping `answer` pointing at the right one. */
export function buildRound(
  category: CategoryChoice,
  rand: () => number,
  size: number = ROUND_SIZE,
  questions: Question[] = QUESTIONS,
): Question[] {
  const pool = category === "all" ? questions : questions.filter((q) => q.category === category);
  return shuffle(pool, rand)
    .slice(0, size)
    .map((q) => {
      const order = shuffle(
        q.choices.map((_, i) => i),
        rand,
      );
      return {
        ...q,
        choices: order.map((i) => q.choices[i]),
        answer: order.indexOf(q.answer),
      };
    });
}

export function isCorrect(question: Question, choice: number): boolean {
  return question.answer === choice;
}

/** Right answers in a row: up one on a correct pick, back to 0 on a wrong one. */
export function nextStreak(streak: number, correct: boolean): number {
  return correct ? streak + 1 : 0;
}

export function scoreMessage(score: number, total: number): string {
  const ratio = total === 0 ? 0 : score / total;
  if (ratio === 1) return "Alpha of the pack. A perfect round!";
  if (ratio >= 0.8) return "Top of the pack. Nicely done.";
  if (ratio >= 0.5) return "Solid pack member. Give it another howl.";
  return "Every pup starts somewhere. Try another round.";
}

/** Reads ?seed=123 from the URL, for repeatable rounds in tests. Returns null when absent or invalid. */
export function seedFromUrl(search: string): number | null {
  const raw = new URLSearchParams(search).get("seed");
  if (raw === null || raw.trim() === "") return null;
  const seed = Number(raw);
  return Number.isInteger(seed) ? seed : null;
}

export function readBest(storage: Pick<Storage, "getItem"> | undefined): number {
  const value = Number(storage?.getItem(BEST_SCORE_KEY) ?? 0);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function saveBest(storage: Pick<Storage, "setItem"> | undefined, score: number, best: number): number {
  const next = Math.max(score, best);
  if (next > best) storage?.setItem(BEST_SCORE_KEY, String(next));
  return next;
}
