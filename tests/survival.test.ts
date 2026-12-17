import assert from "node:assert/strict";
import { test } from "node:test";
import {
  currentSurvivalBracket as bracket, readSurvivalShare, readSurvivalSubmission, readSurvivalTally, survivalChampionRanking,
  survivalMatchCount, survivalMatches, survivalOpeningMatches, survivalPost, survivalResults, survivalRoundName,
  survivalShareFromPicks, survivalShareParams, survivalVerdict, type SurvivalTally,
} from "../src/lib/survival.ts";

const attemptId = "a7118e2e-645f-4b5d-82fb-11422bd47379";
const ids = bracket.films.map(film => film.id);

/** Plays a whole bracket, always keeping the first film of each match. */
function firstAlways() {
  const picks: number[] = [];
  while (picks.length < survivalMatchCount(bracket)) picks.push(survivalMatches(bracket, picks)!.at(-1)!.a);
  return picks;
}

test("the horror bracket has 16 different films and 15 matches", () => {
  assert.equal(ids.length, 16);
  assert.equal(new Set(ids).size, 16);
  assert.equal(survivalMatchCount(bracket), 15);
});

test("first-round pairs follow the seed order, and later rounds pair the winners in order", () => {
  const opening = survivalMatches(bracket, [])!;
  assert.deepEqual(opening, [{ index: 0, round: 0, a: ids[0], b: ids[1] }]);
  const firstRound = [ids[1], ids[2], ids[4], ids[6], ids[8], ids[10], ids[12], ids[14]];
  const next = survivalMatches(bracket, firstRound)!;
  assert.equal(next.length, 9);
  assert.deepEqual(next[8], { index: 8, round: 1, a: ids[1], b: ids[2] });
  const all = survivalMatches(bracket, firstAlways())!;
  assert.equal(all.length, 15);
  assert.deepEqual(all.map(match => match.round), [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 3]);
  assert.deepEqual(all[14], { index: 14, round: 3, a: ids[0], b: ids[8] });
});

test("a pick that is not in its match is refused", () => {
  assert.equal(survivalMatches(bracket, [ids[2]]), null);
  assert.equal(survivalMatches(bracket, [ids[0], ids[2], ids[0]]), null);
  assert.equal(survivalMatches(bracket, [...firstAlways(), ids[0]]), null);
});

test("rounds are named from the number of matches left", () => {
  assert.deepEqual([0, 1, 2, 3].map(round => survivalRoundName(bracket, round)[0]), ["1回戦", "準々決勝", "準決勝", "決勝"]);
});

test("a finished run becomes winners and losers, ending with the champion", () => {
  const results = survivalResults(bracket, firstAlways())!;
  assert.equal(results.length, 15);
  assert.deepEqual(results[0], { match: 0, winner: ids[0], loser: ids[1] });
  assert.deepEqual(results[14], { match: 14, winner: ids[0], loser: ids[8] });
  assert.equal(survivalResults(bracket, firstAlways().slice(0, 14)), null);
});

test("only complete, valid runs of a known bracket are accepted", () => {
  const picks = firstAlways();
  assert.deepEqual(readSurvivalSubmission({ attemptId, revision: 1, bracket: bracket.id, picks, extra: "<b>" }),
    { attemptId, revision: 1, bracket: bracket.id, picks });
  for (const value of [
    { attemptId, revision: 1, bracket: "toString", picks },
    { attemptId, revision: 1, bracket: bracket.id, picks: picks.slice(1) },
    { attemptId, revision: 1, bracket: bracket.id, picks: [ids[1], ...picks.slice(1)] },
    { attemptId, revision: 1, bracket: bracket.id, picks: picks.map(String) },
    { attemptId: "x", revision: 1, bracket: bracket.id, picks },
    { attemptId, revision: 1, bracket: bracket.id },
    null,
  ]) assert.equal(readSurvivalSubmission(value), null, JSON.stringify(value));
});

const tally = (results: SurvivalTally["results"], champions: SurvivalTally["champions"] = {}, total = 0): SurvivalTally => ({ total, champions, results });

test("others' picks: head-to-head share when enough people met the pair", () => {
  const [alien, thing] = ids;
  const data = tally([{ winner: alien, loser: thing, count: 37 }, { winner: thing, loser: alien, count: 63 }]);
  assert.deepEqual(survivalVerdict(data, alien, thing), { kind: "pair", percent: 63, agree: false, votes: 100 });
  assert.deepEqual(survivalVerdict(data, thing, alien), { kind: "pair", percent: 63, agree: true, votes: 100 });
});

test("others' picks: the film's overall survival rate when the pair is rare, then a count when votes are few", () => {
  const [a, b, c, d] = ids;
  const data = tally([{ winner: a, loser: b, count: 3 }, { winner: a, loser: c, count: 6 }, { winner: d, loser: a, count: 3 }]);
  assert.deepEqual(survivalVerdict(data, a, b), { kind: "film", percent: 75, votes: 12 });
  assert.deepEqual(survivalVerdict(data, b, a), { kind: "few", votes: 3 });
  assert.deepEqual(survivalVerdict(tally([]), a, b), { kind: "few", votes: 0 });
});

test("the tally lists every film by champion count and the first-round shares", () => {
  const data = tally([{ winner: ids[1], loser: ids[0], count: 4 }, { winner: ids[0], loser: ids[1], count: 1 }], { [ids[3]]: 5, [ids[0]]: 2 }, 7);
  const ranking = survivalChampionRanking(bracket, data);
  assert.equal(ranking.length, 16);
  assert.deepEqual(ranking.slice(0, 3).map(entry => [entry.film.id, entry.count]), [[ids[3], 5], [ids[0], 2], [ids[1], 0]]);
  const opening = survivalOpeningMatches(bracket, data);
  assert.equal(opening.length, 8);
  assert.deepEqual([opening[0].a.id, opening[0].aCount, opening[0].bCount], [ids[0], 1, 4]);
  assert.equal(readSurvivalTally({ total: 1, champions: {}, results: [{ winner: 1, loser: 2, count: 1 }, { winner: "x" }] })!.results.length, 1);
  assert.equal(readSurvivalTally({ total: "1" }), null);
});

test("a share link carries the champion and the film it beat in the final", () => {
  const share = survivalShareFromPicks(bracket, firstAlways(), "ja")!;
  assert.deepEqual(share, { bracket: bracket.id, champion: ids[0], runnerUp: ids[8], locale: "ja" });
  const params = survivalShareParams(share);
  assert.deepEqual(readSurvivalShare(params, "en"), share);
  assert.match(survivalPost(share), /最後に残したのは『エイリアン』。\n決勝で『ナイト・オブ・ザ・リビング・デッド』を消しました。/);
  for (const change of [["champion", "603"], ["final", String(ids[0])], ["bracket", "nope"], ["lang", "fr"], ["v", "2"], ["x", "1"]]) {
    const bad = new URLSearchParams(params);
    bad.set(change[0], change[1]);
    assert.equal(readSurvivalShare(bad, "ja"), null, change.join("="));
  }
});
