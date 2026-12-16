import assert from "node:assert/strict";
import { test } from "node:test";
import { clubQuestions } from "../src/lib/club.ts";
import { maniacQuestionCount } from "../src/lib/club-maniac.ts";
import { rankClubResults, readClubSubmission } from "../src/lib/club-results.ts";
import { readManiacClubSession, readQuickClubSession, resumeManiacSubmission, saveClubSession } from "../src/lib/club-session.ts";

test("restores both completed results independently and clears only the restarted edition", t => {
  const values = new Map<string, string>();
  const newAttemptId = "a7118e2e-645f-4b5d-82fb-11422bd47379";
  const randomUUID = t.mock.fn(() => newAttemptId);
  Object.defineProperty(globalThis, "window", { configurable: true, value: {
    crypto: { randomUUID },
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
  assert.deepEqual(readManiacClubSession(), { answers: maniacAnswers, ties, step: maniacQuestionCount + ties.length, resultIds: ["08"], submission: null });
  const resumed = { attemptId: newAttemptId, revision: 1, mode: "maniac", resultIds: ["08"] };
  assert.deepEqual(resumeManiacSubmission(), resumed);
  assert.deepEqual(resumeManiacSubmission(), resumed);
  assert.equal(randomUUID.mock.callCount(), 1);
  saveClubSession("maniac", { answers: maniacAnswers, ties, attempt });
  assert.deepEqual(resumeManiacSubmission(), { ...attempt, mode: "maniac", resultIds: ["08"] });
  assert.equal(randomUUID.mock.callCount(), 1);

  saveClubSession("quick", null);
  assert.equal(readQuickClubSession(), null);
  assert.ok(readManiacClubSession());

  saveClubSession("maniac", { answers: maniacAnswers, ties: [0] });
  assert.equal(readManiacClubSession(), null);
  assert.equal(resumeManiacSubmission(), null);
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

test("sorts recorded titles by count, shares ranks for ties, and leaves zero-count titles unranked", () => {
  assert.deepEqual(rankClubResults(["01", "02", "03", "04", "05"], { "01": 3, "03": 9, "04": 3, "05": 1, "99": 20 }), [
    { id: "03", count: 9, rank: 1 },
    { id: "01", count: 3, rank: 2 },
    { id: "04", count: 3, rank: 2 },
    { id: "05", count: 1, rank: 4 },
    { id: "02", count: 0, rank: null },
  ]);
});
