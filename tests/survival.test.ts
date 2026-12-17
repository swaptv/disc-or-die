import assert from "node:assert/strict";
import { test } from "node:test";
import {
  currentSurvivalBracket as bracket, isSurvivalOrder, readSurvivalShare, readSurvivalSubmission, readSurvivalTally,
  survivalChampionRanking, survivalMatchCount, survivalMatches, survivalPost, survivalResults, survivalShareFromRun,
  survivalShareParams, survivalShuffle, survivalSplitPairs, survivalSurvivalRates, survivalVerdict, survivalWaiting,
  type SurvivalTally,
} from "../src/lib/survival.ts";

const attemptId = "a7118e2e-645f-4b5d-82fb-11422bd47379";
const ids = bracket.films.map(film => film.id);

/** Plays a whole run, keeping the holder (`true`) or the challenger (`false`) as `keep` says for each match. */
function play(order: number[], keep: (index: number) => boolean) {
  const picks: number[] = [];
  while (picks.length < survivalMatchCount(bracket)) {
    const match = survivalMatches(bracket, order, picks)!.at(-1)!;
    picks.push(keep(match.index) ? match.holder : match.challenger);
  }
  return picks;
}

test("the horror bracket has 16 different films and 15 matches", () => {
  assert.equal(ids.length, 16);
  assert.equal(new Set(ids).size, 16);
  assert.equal(survivalMatchCount(bracket), 15);
});

test("a shuffled order brings on every film once, and varies with the random source", () => {
  let seed = 1;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const first = survivalShuffle(bracket, random);
  const second = survivalShuffle(bracket, random);
  assert.ok(isSurvivalOrder(bracket, first));
  assert.ok(isSurvivalOrder(bracket, second));
  assert.notDeepEqual(first, second);
  assert.equal(isSurvivalOrder(bracket, [...ids.slice(1), ids[1]]), false);
  assert.equal(isSurvivalOrder(bracket, ids.slice(1)), false);
  assert.equal(isSurvivalOrder(bracket, [...ids.slice(1), 603]), false);
  assert.equal(isSurvivalOrder(bracket, ids.map(String)), false);
});

test("winner stays: the kept film meets the next film in the order and counts its streak", () => {
  assert.deepEqual(survivalMatches(bracket, ids, []), [{ index: 0, holder: ids[0], challenger: ids[1], streak: 0 }]);
  // Keep the first film twice, then the challenger takes over.
  const matches = survivalMatches(bracket, ids, [ids[0], ids[0], ids[3]])!;
  assert.deepEqual(matches.map(({ holder, challenger, streak }) => [holder, challenger, streak]),
    [[ids[0], ids[1], 0], [ids[0], ids[2], 1], [ids[0], ids[3], 2], [ids[3], ids[4], 1]]);
  assert.equal(survivalWaiting(bracket, matches[0]), 14);
  const all = survivalMatches(bracket, ids, play(ids, () => true))!;
  assert.equal(all.length, 15);
  assert.deepEqual(all[14], { index: 14, holder: ids[0], challenger: ids[15], streak: 14 });
  assert.equal(survivalWaiting(bracket, all[14]), 0);
});

test("a pick that is not in its match, or a broken order, is refused", () => {
  assert.equal(survivalMatches(bracket, ids, [ids[2]]), null);
  assert.equal(survivalMatches(bracket, ids, [ids[1], ids[0]]), null);
  assert.equal(survivalMatches(bracket, ids, [...play(ids, () => true), ids[0]]), null);
  assert.equal(survivalMatches(bracket, [ids[0], ...ids], []), null);
});

test("a finished run becomes winners and losers, ending with the last film standing", () => {
  const picks = play(ids, index => index !== 4);
  const results = survivalResults(bracket, ids, picks)!;
  assert.equal(results.length, 15);
  assert.deepEqual(results[0], { match: 0, winner: ids[0], loser: ids[1] });
  assert.deepEqual(results[4], { match: 4, winner: ids[5], loser: ids[0] });
  assert.deepEqual(results[14], { match: 14, winner: ids[5], loser: ids[15] });
  assert.equal(survivalResults(bracket, ids, picks.slice(0, 14)), null);
});

test("only complete, valid runs of a known bracket are accepted", () => {
  const order = [...ids].reverse();
  const picks = play(order, index => index % 3 !== 0);
  assert.deepEqual(readSurvivalSubmission({ attemptId, revision: 1, bracket: bracket.id, order, picks, extra: "<b>" }),
    { attemptId, revision: 1, bracket: bracket.id, order, picks });
  for (const value of [
    { attemptId, revision: 1, bracket: "toString", order, picks },
    { attemptId, revision: 1, bracket: bracket.id, order: ids, picks },
    { attemptId, revision: 1, bracket: bracket.id, order: order.slice(1), picks },
    { attemptId, revision: 1, bracket: bracket.id, order, picks: picks.slice(1) },
    { attemptId, revision: 1, bracket: bracket.id, order, picks: picks.map(String) },
    { attemptId, revision: 1, bracket: bracket.id, picks },
    { attemptId: "x", revision: 1, bracket: bracket.id, order, picks },
    null,
  ]) assert.equal(readSurvivalSubmission(value), null, JSON.stringify(value));
});

const tally = (results: SurvivalTally["results"], champions: SurvivalTally["champions"] = {}, total = 0): SurvivalTally => ({ total, champions, results });

test("others' picks: the head-to-head share from the very first vote", () => {
  const [alien, thing] = ids;
  assert.deepEqual(survivalVerdict(tally([{ winner: thing, loser: alien, count: 1 }]), alien, thing),
    { kind: "pair", percent: 100, agree: false, votes: 1 });
  const data = tally([{ winner: alien, loser: thing, count: 37 }, { winner: thing, loser: alien, count: 63 }]);
  assert.deepEqual(survivalVerdict(data, alien, thing), { kind: "pair", percent: 63, agree: false, votes: 100 });
  assert.deepEqual(survivalVerdict(data, thing, alien), { kind: "pair", percent: 63, agree: true, votes: 100 });
});

test("others' picks: the film's survival rate when nobody met the pair, then nothing at all", () => {
  const [a, b, c, d] = ids;
  const data = tally([{ winner: a, loser: c, count: 3 }, { winner: d, loser: a, count: 1 }]);
  assert.deepEqual(survivalVerdict(data, a, b), { kind: "film", percent: 75, votes: 4 });
  assert.deepEqual(survivalVerdict(data, b, a), { kind: "first" });
});

test("the tally ranks champions, survival rates and the most divided pairs", () => {
  const [a, b, c] = ids;
  const data = tally([
    { winner: a, loser: b, count: 2 }, { winner: b, loser: a, count: 2 },
    { winner: a, loser: c, count: 5 }, { winner: c, loser: a, count: 1 },
    { winner: b, loser: c, count: 1 },
  ], { [ids[3]]: 5, [a]: 2 }, 7);
  const ranking = survivalChampionRanking(bracket, data);
  assert.equal(ranking.length, 16);
  assert.deepEqual(ranking.slice(0, 3).map(entry => [entry.film.id, entry.count]), [[ids[3], 5], [a, 2], [b, 0]]);
  const rates = survivalSurvivalRates(bracket, data);
  assert.equal(rates.length, 16);
  assert.deepEqual(rates.slice(0, 3).map(entry => [entry.film.id, entry.wins, entry.matches]), [[a, 7, 10], [b, 3, 5], [c, 1, 7]]);
  assert.equal(rates[3].matches, 0);
  const split = survivalSplitPairs(bracket, data);
  // a–b is 2 to 2; a–c is 5 to 1; b–c has a single vote and is left out.
  assert.deepEqual(split.map(pair => [pair.a.id, pair.b.id, pair.aCount, pair.bCount]),
    [[Math.min(a, b), Math.max(a, b), 2, 2], [Math.min(a, c), Math.max(a, c), a < c ? 5 : 1, a < c ? 1 : 5]]);
  assert.equal(readSurvivalTally({ total: 1, champions: {}, results: [{ winner: 1, loser: 2, count: 1 }, { winner: "x" }] })!.results.length, 1);
  assert.equal(readSurvivalTally({ total: "1" }), null);
});

test("a share link carries the last film standing, its streak and the last film it eliminated", () => {
  const share = survivalShareFromRun(bracket, ids, play(ids, () => true), "ja")!;
  assert.deepEqual(share, { bracket: bracket.id, champion: ids[0], runnerUp: ids[15], wins: 15, locale: "ja" });
  const params = survivalShareParams(share);
  assert.deepEqual(readSurvivalShare(params, "en"), share);
  assert.match(survivalPost(share), /15連勝で生き残ったのは『エイリアン』。\n最後に『ゲット・アウト』を消しました。/);
  for (const change of [["champion", "603"], ["final", String(ids[0])], ["wins", "0"], ["wins", "16"], ["wins", "1.5"],
    ["bracket", "nope"], ["lang", "fr"], ["v", "1"], ["x", "1"]]) {
    const bad = new URLSearchParams(params);
    bad.set(change[0], change[1]);
    assert.equal(readSurvivalShare(bad, "ja"), null, change.join("="));
  }
});
