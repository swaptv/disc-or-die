import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateCourt, courtVerdicts, type CourtAnswers, type CourtChoice } from "../src/lib/court.ts";

const answers = (value: string): CourtAnswers => {
  const [own, why, pile, when, stock, price] = value.split("") as CourtChoice[];
  return { own, why, pile, when, stock, price };
};

test("matches the verdict and appeal examples", () => {
  const examples = {
    CCDCAA: "cover", DDDCBC: "budget", BAAABD: "wait", DBDBCA: "silence", AAAABA: "watch",
    CBCDBA: "pile", CBABAA: "edition", BAABBA: "rescue", BDAABA: "hold", BAAAAA: "clear",
  };
  for (const [input, expected] of Object.entries(examples)) assert.equal(evaluateCourt(answers(input)), expected);
  assert.equal(evaluateCourt(answers("CCDCAA"), "screening"), "clear");
  assert.equal(evaluateCourt(answers("CCDCAA"), "cat"), "cover");
  assert.equal(evaluateCourt(answers("DDDCBC"), "screening"), "budget");
  assert.equal(evaluateCourt(answers("CBCDBA"), "screening"), "edition");
  assert.equal(evaluateCourt({}), null);
  assert.equal(evaluateCourt(answers("AAAADA")), null);
});

test("all 3,072 testimonies return a verdict and respect the budget even on appeal", () => {
  const seen = new Set();
  const choices = ["A", "B", "C", "D"];
  let count = 0;
  for (const own of choices) for (const why of choices) for (const pile of choices) {
    for (const when of choices) for (const stock of choices.slice(0, 3)) for (const price of choices) {
      const testimony = answers(own + why + pile + when + stock + price);
      const id = evaluateCourt(testimony);
      const appealed = evaluateCourt(testimony, "screening");
      assert.ok(id && appealed);
      if (price !== "A") {
        assert.equal(courtVerdicts[id].allowed, false);
        assert.equal(courtVerdicts[appealed].allowed, false);
      }
      seen.add(id);
      count++;
    }
  }
  assert.equal(count, 3072);
  assert.deepEqual([...seen].sort(), Object.keys(courtVerdicts).sort());
});
