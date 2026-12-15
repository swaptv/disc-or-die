import { test } from "node:test";
import assert from "node:assert/strict";
import {
  clubMemberIds, clubMembers, clubQuestions, clubReachableScores, clubReaction, evaluateClub, type ClubAnswer, type ClubAxis,
} from "../src/lib/club.ts";
import { clubImagePath, clubPost, clubShareParams, readClubShare } from "../src/lib/club-share.ts";

const sheet = (value: string) => value.split("").map(Number) as ClubAnswer[];

test("matches the examples in the design document", () => {
  const examples: [string, string, number, string][] = [
    ["2211122222", "4 4 3 3 3", 85, "01"],
    ["2211122212", "4 4 3 3 2", 80, "01"],
    ["0000000000", "0 0 0 0 0", 0, "11"],
    ["2000000002", "4 0 0 0 0", 20, "11"],
    ["1111111111", "2 2 2 2 2", 50, "01"],
    ["2200000220", "2 2 0 2 2", 40, "10"],
    ["2222222222", "4 4 4 4 4", 100, "12"],
  ];
  for (const [answers, axes, score, id] of examples) {
    const result = evaluateClub(sheet(answers));
    assert.ok(result, answers);
    assert.equal(Object.values(result.axes).join(" "), axes, answers);
    assert.equal(result.score, score, answers);
    assert.equal(result.id, id, answers);
  }
});

test("every regular pair is reached at 40% by maxing its four questions", () => {
  for (const id of clubMemberIds) {
    const pair: readonly ClubAxis[] | null = clubMembers[id].pair;
    if (!pair) continue;
    const answers = clubQuestions.map(({ axis }) => (pair.includes(axis) ? 2 : 0) as ClubAnswer);
    const result = evaluateClub(answers);
    assert.equal(result?.id, id);
    assert.equal(result?.score, 40);
    assert.deepEqual([...result.deciding].sort(), [...pair].sort());
  }
});

test("rejects incomplete or invalid answer sheets instead of treating gaps as zero", () => {
  assert.equal(evaluateClub([]), null);
  assert.equal(evaluateClub(sheet("222222222")), null);
  const gap: (ClubAnswer | undefined)[] = sheet("2222222222");
  gap[4] = undefined;
  assert.equal(evaluateClub(gap), null);
  assert.equal(evaluateClub([...sheet("222222222"), 3 as ClubAnswer]), null);
});

test("all 59,049 answer sheets resolve to one card and reach all twelve", () => {
  const seen = new Set<string>();
  let count = 0;
  for (let n = 0; n < 3 ** 10; n++) {
    let rest = n;
    const answers = Array.from({ length: 10 }, () => { const value = rest % 3; rest = Math.floor(rest / 3); return value as ClubAnswer; });
    const result = evaluateClub(answers);
    assert.ok(result);
    assert.equal(result.score, answers.reduce<number>((sum, value) => sum + value, 0) * 5);
    assert.equal(result.score % 5, 0);
    assert.ok(result.score >= 0 && result.score <= 100);
    if (result.id === "11" || result.id === "12") assert.deepEqual(result.deciding, []);
    else assert.equal(result.deciding.length, 2);
    assert.deepEqual(evaluateClub([...answers]), result);
    seen.add(result.id);
    count++;
  }
  assert.equal(count, 59049);
  assert.deepEqual([...seen].sort(), clubMemberIds);
  assert.deepEqual([...clubReachableScores().get("12")!], [100]);
});

test("the cat reacts to the earlier answers", () => {
  assert.equal(clubReaction(0, []).pose, "hug");
  assert.equal(clubReaction(3, sheet("211")).text[0], "もう棚を一段、増やしますか？");
  assert.equal(clubReaction(4, sheet("2101")).text[0], "ここから売り場に移動します。");
  assert.equal(clubReaction(5, sheet("22222")).pose, "inspect");
  assert.equal(clubReaction(7, sheet("0000020")).text[0], "違いがわかる目ですね。");
  assert.equal(clubReaction(8, sheet("00000100")).text[0], "棚の奥も見てみましょう。");
  assert.equal(clubReaction(9, sheet("222222222")).pose, "hug");
});

test("club shares accept card-only links and links with a valid shelf graph", () => {
  const share = { id: "01" as const, score: 80, locale: "ja" as const };
  assert.equal(clubShareParams(share).toString(), "v=2&game=club&id=01&score=80&lang=ja");
  assert.deepEqual(readClubShare(clubShareParams(share), "en"), share);
  assert.deepEqual(readClubShare(new URLSearchParams("v=2&game=club&id=12&score=100"), "en"), { id: "12", score: 100, locale: "en" });
  const withGraph = { ...share, axes: { S: 4, P: 4, E: 3, B: 3, R: 2 }, judge: "dog" as const };
  const params = clubShareParams(withGraph);
  assert.equal(params.toString(), "v=2&game=club&id=01&score=80&lang=ja&judge=dog&axes=44332");
  assert.deepEqual(readClubShare(params, "en"), withGraph);
  assert.equal(clubImagePath(withGraph, true), "/share/club-image?v=2&game=club&id=01&score=80&lang=ja&judge=dog&format=portrait");
  const parse = (query: string) => readClubShare(new URLSearchParams(query), "ja");
  for (const axes of ["", "4433", "443322", "4433x", "54322", "44331", "34432", "44332&axes=44332"]) {
    assert.equal(parse(`v=2&game=club&id=01&score=80&axes=${axes}`), null, axes);
  }
  for (const query of [
    "v=2&game=club&id=01&score=82", "v=2&game=club&id=01&score=105", "v=2&game=club&id=01&score=-5",
    "v=2&game=club&id=01&score=080", "v=2&game=club&id=01&score=8e1", "v=2&game=club&id=01",
    "v=2&game=club&id=12&score=80", "v=2&game=club&id=11&score=90", "v=2&game=club&id=01&score=0",
    "v=2&game=club&id=13&score=50", "v=2&game=club&id=__proto__&score=50", "v=2&game=court&id=01&score=80",
    "v=2&game=club&id=01&score=80&score=85", "v=2&game=club&id=01&score=80&title=X", "v=3&game=club&id=01&score=80",
    "v=2&game=club&id=01&score=80&lang=fr", "v=2&game=club&id=01&score=80&judge=bird",
  ]) assert.equal(parse(query), null, query);
});

test("posts follow the sample in the design document", () => {
  assert.equal(clubPost({ id: "05", score: 90, locale: "ja" }),
    "「積みディスク建築家」\n私の映画コレクター重症度は 90% です\n\n同じ映画を重ねると、妙に階高がそろいます。\n\nあなたは何タイプ？\n#映画コレクター重症度診断 #DiscOrDie");
  assert.match(clubPost({ id: "01", score: 80, locale: "en" }), /^My film collector severity is 80%\.\n\nPresident of the One-Person Film Archive\n/);
});
