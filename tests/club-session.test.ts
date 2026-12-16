import assert from "node:assert/strict";
import { test } from "node:test";
import { clubQuestions } from "../src/lib/club.ts";
import { maniacQuestionCount } from "../src/lib/club-maniac.ts";
import { readManiacClubSession, readQuickClubSession, saveClubSession } from "../src/lib/club-session.ts";

test("restores both completed results independently and clears only the restarted edition", t => {
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, "window", { configurable: true, value: {
    sessionStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    },
  } });
  t.after(() => { Reflect.deleteProperty(globalThis, "window"); });

  const quickAnswers = clubQuestions.map(() => 0);
  const attempt = { attemptId: "f889165d-93a7-4ab7-a949-6ad374daece8", revision: 2 };
  const maniacAnswers = Array.from({ length: maniacQuestionCount }, () => 0);
  const ties = [0, 0, 0];
  saveClubSession("quick", { answers: quickAnswers, attempt });
  saveClubSession("maniac", { answers: maniacAnswers, ties });

  assert.deepEqual(readQuickClubSession(), { answers: quickAnswers, submission: { ...attempt, resultId: "11" } });
  assert.deepEqual(readManiacClubSession(), { answers: maniacAnswers, ties, step: maniacQuestionCount + ties.length });

  saveClubSession("quick", null);
  assert.equal(readQuickClubSession(), null);
  assert.ok(readManiacClubSession());

  saveClubSession("maniac", { answers: maniacAnswers, ties: [0] });
  assert.equal(readManiacClubSession(), null);
});
