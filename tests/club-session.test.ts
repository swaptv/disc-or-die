import assert from "node:assert/strict";
import { test } from "node:test";
import { clubQuestions } from "../src/lib/club.ts";
import { maniacQuestionCount } from "../src/lib/club-maniac.ts";
import { readClubSubmission } from "../src/lib/club-results.ts";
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

  assert.deepEqual(readQuickClubSession(), { answers: quickAnswers, submission: { ...attempt, mode: "quick", resultId: "11" } });
  assert.deepEqual(readManiacClubSession(), { answers: maniacAnswers, ties, step: maniacQuestionCount + ties.length, submission: null });
  saveClubSession("maniac", { answers: maniacAnswers, ties, attempt });
  assert.deepEqual(readManiacClubSession()?.submission, { ...attempt, mode: "maniac", resultIds: ["08"] });

  saveClubSession("quick", null);
  assert.equal(readQuickClubSession(), null);
  assert.ok(readManiacClubSession());

  saveClubSession("maniac", { answers: maniacAnswers, ties: [0] });
  assert.equal(readManiacClubSession(), null);
});

test("accepts old quick results and only attainable maniac title combinations", () => {
  const attempt = { attemptId: "f889165d-93a7-4ab7-a949-6ad374daece8", revision: 2 };
  assert.deepEqual(readClubSubmission({ ...attempt, resultId: "11" }), { ...attempt, mode: "quick", resultId: "11" });
  const tied = { ...attempt, mode: "maniac", resultIds: ["02", "08"] };
  assert.deepEqual(readClubSubmission(tied), tied);
  for (const resultIds of [[], ["02", "02"], ["02", "12"], ["13"], [2]]) {
    assert.equal(readClubSubmission({ ...tied, resultIds }), null);
  }
});
