import { describe, expect, it } from "vitest";
import {
  nextStreak,
  QUESTIONS,
  ROUND_SIZE,
  buildRound,
  isCorrect,
  readBest,
  saveBest,
  scoreMessage,
  seedFromUrl,
  seededRandom,
} from "./game";

describe("question bank", () => {
  it("has 10 questions per topic, each with 4 choices and a valid answer", () => {
    for (const category of ["wolves", "bugs", "qa"] as const) {
      expect(QUESTIONS.filter((q) => q.category === category)).toHaveLength(10);
    }
    for (const q of QUESTIONS) {
      expect(q.choices).toHaveLength(4);
      expect(new Set(q.choices).size).toBe(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(4);
      expect(q.explain.length).toBeGreaterThan(0);
    }
  });

  it("has unique ids", () => {
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
  });
});

describe("buildRound", () => {
  it("builds a round of 10 distinct questions", () => {
    const round = buildRound("all", seededRandom(1));
    expect(round).toHaveLength(ROUND_SIZE);
    expect(new Set(round.map((q) => q.id)).size).toBe(ROUND_SIZE);
  });

  it("only uses the chosen topic", () => {
    const round = buildRound("wolves", seededRandom(7));
    expect(round.every((q) => q.category === "wolves")).toBe(true);
  });

  it("keeps the answer pointing at the same text after shuffling choices", () => {
    const original = new Map(QUESTIONS.map((q) => [q.id, q.choices[q.answer]]));
    for (const q of buildRound("all", seededRandom(42))) {
      expect(q.choices[q.answer]).toBe(original.get(q.id));
    }
  });

  it("gives the same round for the same seed", () => {
    const a = buildRound("all", seededRandom(123));
    const b = buildRound("all", seededRandom(123));
    expect(a).toEqual(b);
  });
});

describe("scoring", () => {
  it("counts only the right choice as correct", () => {
    const q = QUESTIONS[0];
    expect(isCorrect(q, q.answer)).toBe(true);
    expect(isCorrect(q, (q.answer + 1) % 4)).toBe(false);
  });

  it("picks a message by score band", () => {
    expect(scoreMessage(10, 10)).toMatch(/Leader of the pack/);
    expect(scoreMessage(8, 10)).toMatch(/Top of the pack/);
    expect(scoreMessage(5, 10)).toMatch(/Solid pack member/);
    expect(scoreMessage(4, 10)).toMatch(/Every pup/);
  });
});

describe("seedFromUrl", () => {
  it("reads an integer seed", () => {
    expect(seedFromUrl("?seed=42")).toBe(42);
  });

  it("ignores a missing or invalid seed", () => {
    expect(seedFromUrl("")).toBeNull();
    expect(seedFromUrl("?seed=")).toBeNull();
    expect(seedFromUrl("?seed=abc")).toBeNull();
    expect(seedFromUrl("?seed=1.5")).toBeNull();
  });
});

describe("best score", () => {
  function memoryStorage() {
    const data = new Map<string, string>();
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    };
  }

  it("only goes up", () => {
    const storage = memoryStorage();
    expect(readBest(storage)).toBe(0);
    expect(saveBest(storage, 6, 0)).toBe(6);
    expect(saveBest(storage, 4, 6)).toBe(6);
    expect(readBest(storage)).toBe(6);
  });

  it("works without storage", () => {
    expect(readBest(undefined)).toBe(0);
    expect(saveBest(undefined, 3, 0)).toBe(3);
  });
});

describe("answer streak", () => {
  it("goes up by one on a correct answer", () => {
    expect(nextStreak(0, true)).toBe(1);
    expect(nextStreak(4, true)).toBe(5);
  });

  it("goes back to 0 on a wrong answer", () => {
    expect(nextStreak(4, false)).toBe(0);
    expect(nextStreak(0, false)).toBe(0);
  });
});
