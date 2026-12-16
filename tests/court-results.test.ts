import assert from "node:assert/strict";
import { test } from "node:test";
import { docketPosterPaths, readCourtSubmission, summarizeVerdicts } from "../src/lib/court-results.ts";

const attemptId = "a7118e2e-645f-4b5d-82fb-11422bd47379";

test("accepts a hearing with a TMDB id and a known verdict", () => {
  assert.deepEqual(readCourtSubmission({ attemptId, revision: 2, tmdbId: 603, verdict: "clear" }),
    { attemptId, revision: 2, tmdbId: 603, verdict: "clear" });
});

test("rejects hearings without a valid film, verdict or attempt, and ignores extra fields", () => {
  for (const value of [
    { attemptId, revision: 1, tmdbId: 0, verdict: "clear" },
    { attemptId, revision: 1, tmdbId: 1.5, verdict: "clear" },
    { attemptId, revision: 1, tmdbId: "603", verdict: "clear" },
    { attemptId, revision: 1, tmdbId: 2_147_483_648, verdict: "clear" },
    { attemptId, revision: 1, tmdbId: 603, verdict: "toString" },
    { attemptId, revision: 1, tmdbId: 603 },
    { attemptId: "not-a-uuid", revision: 1, tmdbId: 603, verdict: "clear" },
    { attemptId, revision: 0, tmdbId: 603, verdict: "clear" },
    null,
  ]) assert.equal(readCourtSubmission(value), null, JSON.stringify(value));
  assert.deepEqual(readCourtSubmission({ attemptId, revision: 1, tmdbId: 603, verdict: "pile", title: "<script>" }),
    { attemptId, revision: 1, tmdbId: 603, verdict: "pile" });
});

test("groups verdicts that share a stamp and counts purchases allowed", () => {
  const { allowed, stamps } = summarizeVerdicts({ cover: 2, pile: 3, clear: 4, rescue: 1, wait: 1, hold: 0 });
  assert.equal(allowed, 5);
  assert.deepEqual(stamps.map(({ stamp, count, allowed }) => [stamp[0], count, allowed]),
    [["有罪", 5], ["無罪", 4], ["確保許可", 1], ["執行猶予", 1]].map(([stamp, count]) => [stamp, count, stamp === "無罪" || stamp === "確保許可"]));
});

test("takes the docket's poster paths in order, skipping missing, repeated and malformed ones", () => {
  const entry = (posterPath: unknown) => ({ posterPath });
  const docket = { entries: [entry("/a.jpg"), entry(null), entry("/a.jpg"), entry("https://evil.example/x.jpg"), entry("/b.png"), entry("/c.jpg")] };
  assert.deepEqual(docketPosterPaths(docket, 2), ["/a.jpg", "/b.png"]);
  assert.deepEqual(docketPosterPaths(docket, 6), ["/a.jpg", "/b.png", "/c.jpg"]);
  assert.deepEqual(docketPosterPaths(null, 6), []);
  assert.deepEqual(docketPosterPaths({ entries: "x" }, 6), []);
});
