import assert from "node:assert/strict";
import { test } from "node:test";
import { forecastCopyId } from "../src/lib/forecast.ts";
import { forecastTallyCopies, readForecastSubmission } from "../src/lib/forecast-results.ts";

const attemptId = "a7118e2e-645f-4b5d-82fb-11422bd47379";

test("accepts the three disc counts and drops the price and other fields", () => {
  assert.deepEqual(readForecastSubmission({ attemptId, revision: 1, stock: 300, buy: 10, watch: 5, price: 3000 }),
    { attemptId, revision: 1, stock: 300, buy: 10, watch: 5 });
  assert.deepEqual(readForecastSubmission({ attemptId, revision: 3, stock: 0, buy: 0, watch: 0 }),
    { attemptId, revision: 3, stock: 0, buy: 0, watch: 0 });
});

test("rejects counts out of range, non-integers and bad attempts", () => {
  for (const value of [
    { attemptId, revision: 1, stock: 100_000, buy: 1, watch: 1 },
    { attemptId, revision: 1, stock: 1, buy: 1000, watch: 1 },
    { attemptId, revision: 1, stock: 1, buy: 1, watch: -1 },
    { attemptId, revision: 1, stock: 1.5, buy: 1, watch: 1 },
    { attemptId, revision: 1, stock: "1", buy: 1, watch: 1 },
    { attemptId, revision: 1, stock: 1, buy: 1 },
    { attemptId: "nope", revision: 1, stock: 1, buy: 1, watch: 1 },
    { attemptId, revision: 0, stock: 1, buy: 1, watch: 1 },
    null,
  ]) assert.equal(readForecastSubmission(value), null, JSON.stringify(value));
});

test("the tally lists every type a visitor's own pace can produce", () => {
  const seen = new Set<string>();
  for (const stock of [0, 5]) for (const buy of [0, 2]) for (const watch of [0, 1, 2, 3])
    seen.add(forecastCopyId(stock, buy, watch, { kind: "base" }));
  assert.deepEqual([...seen].sort(), [...forecastTallyCopies].sort());
});
