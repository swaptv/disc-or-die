import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { ClubAnswer } from "../src/lib/club.ts";
import {
  isManiacResultSet, maniacArtFile, maniacIds, maniacMembers, maniacProgress, maniacQuestions, maniacResultSets,
  maniacShelfThreshold, maniacTieLimit, maniacTieOptions, maniacTieQuestions, maniacWeights, nextManiacTieQuestion,
  scoreManiac, type ManiacId,
} from "../src/lib/club-maniac.ts";
import { maniacImagePath, maniacPost, maniacShareParams, readManiacShare } from "../src/lib/club-maniac-share.ts";

/** Answers keyed by title, turned into the order the questions are shown in. */
const byTitle = (values: Partial<Record<ManiacId, ClubAnswer>>, rest: ClubAnswer = 0) =>
  maniacQuestions.map(({ id }) => values[id] ?? rest);
const same = (value: ClubAnswer) => byTitle({}, value);
const shown = (value: string) => value.split("").map(Number) as ClubAnswer[];

test("the twelve titles, questions and pictures line up", () => {
  assert.deepEqual(maniacQuestions.map(({ id }) => id).sort(), [...maniacIds]);
  for (const id of maniacIds) {
    for (const judge of ["cat", "dog"] as const) {
      assert.ok(existsSync(join(import.meta.dirname, "../public", maniacArtFile(id, judge))), `${id} ${judge}`);
      assert.ok(existsSync(join(import.meta.dirname, "../docs/design/maniac", `${maniacMembers[id].art}-${judge}.png`)), `${id} ${judge}`);
    }
  }
  assert.equal(maniacMembers["04"].title[0], "絶版救助隊長");
  assert.equal(maniacMembers["12"].line[0], "もはや棚があなたを所有しています。");
});

test("every regular title can score from 0 to 8", () => {
  const low = scoreManiac(same(0));
  assert.ok(low?.kind === "ranked");
  for (const [key, { related, restraint = [] }] of Object.entries(maniacWeights)) {
    const id = key as keyof typeof maniacWeights;
    assert.equal(related.length + restraint.length, 2, id);
    assert.ok(!related.includes(id) && !restraint.includes(id), id);
    assert.equal(low.scores[id], 0, id);
    const best = scoreManiac(byTitle({ [id]: 2, ...Object.fromEntries(related.map(other => [other, 2])) }));
    assert.equal(best?.scores[id], 8, id);
  }
});

test("answering “That's so me” to one question alone gives its title", () => {
  for (const { id } of maniacQuestions) {
    if (id === "12") continue;
    assert.deepEqual(maniacProgress(byTitle({ [id]: 2 })), { done: true, steps: [], ids: [id] }, id);
  }
  // The shelf question alone is not broad collecting: it ties the titles that count it.
  assert.deepEqual(scoreManiac(byTitle({ "12": 2 })), {
    kind: "ranked", scores: { ...scoreManiac(same(0))!.scores, "02": 2, "09": 2 }, top: 2, candidates: ["02", "09"],
  });
});

test("12 needs “That's so me” on its own question and broad collecting elsewhere", () => {
  assert.deepEqual(maniacProgress(same(2)), { done: true, steps: [], ids: ["12"] });
  const below = byTitle({ "01": 0, "02": 0, "03": 1 }, 2);
  assert.equal(below.reduce<number>((sum, value) => sum + value, 0) - 2, maniacShelfThreshold - 1);
  assert.equal(scoreManiac(below)?.kind, "ranked");
  const at = byTitle({ "01": 0, "02": 0 }, 2);
  assert.equal(at.reduce<number>((sum, value) => sum + value, 0) - 2, maniacShelfThreshold);
  assert.equal(scoreManiac(at)?.kind, "shelf");
  assert.equal(scoreManiac(byTitle({ "12": 1 }, 2))?.kind, "ranked");
});

test("11 counts restraint only after a positive answer to its own question", () => {
  const zero = scoreManiac(same(0));
  assert.ok(zero?.kind === "ranked");
  assert.equal(zero.candidates.length, 11);
  const relate = scoreManiac(byTitle({ "11": 1 }));
  assert.ok(relate?.kind === "ranked");
  assert.equal(relate.scores["11"], 4);
  assert.deepEqual(relate.candidates, ["11"]);
});

test("all “Not me” and all “I can relate” go to the tie-breakers; all “That's so me” is 12", () => {
  for (const value of [0, 1] as const) {
    const first = maniacProgress(same(value));
    assert.ok(first && !first.done);
    assert.equal(first.current.question.key, "back");
    assert.equal(first.current.candidates.length, 11);
    const done = maniacProgress(same(value), [0, 0, 0]);
    assert.ok(done?.done);
    assert.deepEqual(done.ids, ["08"]);
    assert.deepEqual(done.steps.map(step => step.question.key), ["back", "deluxe", "import"]);
  }
});

test("the tie-breakers stop as soon as one title is left", () => {
  const answers = byTitle({ "02": 2, "03": 2, "10": 2 });
  const base = scoreManiac(answers);
  assert.ok(base?.kind === "ranked");
  assert.deepEqual(base.candidates, ["02", "03"]);
  const progress = maniacProgress(answers, [1]);
  assert.ok(progress?.done);
  assert.deepEqual(progress.ids, ["03"]);
  assert.equal(progress.steps.length, 1);
  // Answers left over from an earlier path are ignored once a title is decided.
  assert.deepEqual(maniacProgress(answers, [1, 0, 2]), progress);
});

test("titles still level after three tie-breakers are shown together", () => {
  const cases: [string, number[], string[], string][] = [
    ["111011121100", [0, 0, 0], ["budget", "deluxe", "unbox"], "02-08"],
    ["221102111102", [1, 1, 1], ["unbox", "budget", "bargain-bin"], "01-04"],
  ];
  for (const [answers, ties, keys, ids] of cases) {
    const progress = maniacProgress(shown(answers), ties);
    assert.ok(progress?.done, answers);
    assert.deepEqual(progress.steps.map(step => step.question.key), keys);
    assert.equal(progress.ids.join("-"), ids);
  }
});

test("the design document's pair questions settle their pairs", () => {
  const pairs: [Partial<Record<ManiacId, ClubAnswer>>, string, [ManiacId, ManiacId]][] = [
    [{ "02": 2, "03": 2, "10": 2 }, "upgrade", ["02", "03"]],
    [{ "01": 2, "04": 2 }, "last-chance", ["01", "04"]],
  ];
  for (const [values, key, ids] of pairs) {
    const first = maniacProgress(byTitle(values));
    assert.ok(first && !first.done);
    assert.deepEqual(first.current.candidates, ids);
    assert.equal(first.current.question.key, key);
    assert.deepEqual(maniacProgress(byTitle(values), [0]), { done: true, steps: [{ ...first.current, answer: 0 }], ids: [ids[0]] });
    assert.deepEqual(maniacProgress(byTitle(values), [1]), { done: true, steps: [{ ...first.current, answer: 1 }], ids: [ids[1]] });
  }
});

test("an answer that names no remaining title asks the question again", () => {
  const pending = maniacProgress(same(0), [2, 2]);
  assert.ok(pending && !pending.done);
  assert.equal(pending.current.question.key, "bargain-bin");
  assert.deepEqual(pending.current.candidates, ["01", "04", "05", "07"]);
  assert.deepEqual(maniacTieOptions(pending.current.question, pending.current.candidates).map(option => option.index), [0, 1]);
  assert.equal(pending.steps.length, 2);
});

test("incomplete or invalid answers never produce a result", () => {
  assert.equal(scoreManiac([]), null);
  assert.equal(maniacProgress(same(2).slice(0, 11)), null);
  const gap: (ClubAnswer | undefined)[] = same(2);
  gap[3] = undefined;
  assert.equal(maniacProgress(gap), null);
  assert.equal(maniacProgress([...same(1).slice(0, 11), 3 as ClubAnswer]), null);
  assert.equal(maniacProgress([...same(1).slice(0, 11), 1.5 as ClubAnswer]), null);
  assert.equal(maniacProgress([...same(1), 1]), null);
});

test("tie-break questions cover each of their titles once and never repeat", () => {
  const keys = new Set<string>();
  for (const question of maniacTieQuestions) {
    assert.ok(!keys.has(question.key));
    keys.add(question.key);
    const ids = question.options.flatMap(option => option.ids);
    assert.equal(new Set(ids).size, ids.length, question.key);
    assert.ok(!ids.includes("12"), question.key);
    assert.ok(question.options.length >= 2 && question.options.length <= 3, question.key);
  }
});

test("all 531,441 answer sheets reach a result within three tie-breakers, and all twelve titles appear", () => {
  const sheet: ClubAnswer[] = new Array(maniacQuestions.length).fill(0);
  const ties = new Map<string, number>();
  const firstPlace = new Map<string, number>();
  let shelf = 0;
  for (let n = 0; n < 3 ** sheet.length; n++) {
    let rest = n;
    for (let index = 0; index < sheet.length; index++) { sheet[index] = (rest % 3) as ClubAnswer; rest = Math.floor(rest / 3); }
    const base = scoreManiac(sheet);
    assert.ok(base);
    if (base.kind === "shelf") { shelf++; continue; }
    const key = base.candidates.join("-");
    ties.set(key, (ties.get(key) ?? 0) + 1);
    if (base.candidates.length === 1) firstPlace.set(key, (firstPlace.get(key) ?? 0) + 1);
  }
  assert.ok(shelf > 0);
  // No title wins outright more than twice as often as another.
  const counts = [...firstPlace.values()];
  assert.equal(counts.length, 11);
  assert.ok(Math.max(...counts) < Math.min(...counts) * 2, String(counts));

  const results = new Set<string>(["12"]);
  for (const key of ties.keys()) {
    const walk = (candidates: ManiacId[], asked: string[]) => {
      const question = candidates.length > 1 && asked.length < maniacTieLimit ? nextManiacTieQuestion(candidates, asked) : null;
      if (!question) { results.add(candidates.join("-")); return; }
      assert.ok(!asked.includes(question.key));
      const options = maniacTieOptions(question, candidates);
      assert.ok(options.length >= 2);
      assert.deepEqual(options.flatMap(option => option.ids).sort(), [...candidates].sort());
      for (const option of options) walk(option.ids, [...asked, question.key]);
    };
    walk(key.split("-") as ManiacId[], []);
  }
  assert.deepEqual([...results].sort(), maniacResultSets.map(ids => ids.join("-")).sort());
  for (const id of maniacIds) assert.ok(results.has(id), id);
});

test("maniac shares carry one title or a reachable tie, with the guide and language", () => {
  const single = { ids: ["05" as const], locale: "ja" as const };
  assert.equal(maniacShareParams(single).toString(), "v=2&game=maniac&ids=05&lang=ja");
  assert.deepEqual(readManiacShare(maniacShareParams(single), "en"), single);
  const tie = { ids: ["02", "08"] as ManiacId[], locale: "en" as const, judge: "dog" as const };
  assert.equal(maniacShareParams(tie).toString(), "v=2&game=maniac&ids=02-08&lang=en&judge=dog");
  assert.deepEqual(readManiacShare(maniacShareParams(tie), "ja"), tie);
  assert.equal(maniacImagePath(tie, true), "/share/maniac-image?v=2&game=maniac&ids=02-08&lang=en&judge=dog&format=portrait");
  assert.deepEqual(readManiacShare(new URLSearchParams("v=2&game=maniac&ids=12"), "en"), { ids: ["12"], locale: "en" });
  assert.deepEqual(readManiacShare(new URLSearchParams("v=2&game=maniac&ids=01&judge=cat"), "ja"), { ids: ["01"], locale: "ja" });
  assert.ok(isManiacResultSet(["01", "04"]));
  const parse = (query: string) => readManiacShare(new URLSearchParams(query), "ja");
  for (const query of [
    "v=2&game=maniac", "v=2&game=maniac&ids=", "v=2&game=maniac&ids=13", "v=2&game=maniac&ids=00", "v=2&game=maniac&ids=1",
    "v=2&game=maniac&ids=08-02", "v=2&game=maniac&ids=02-02", "v=2&game=maniac&ids=02-03", "v=2&game=maniac&ids=02-08-12",
    "v=2&game=maniac&ids=12-01", "v=2&game=maniac&ids=02--08", "v=2&game=maniac&ids=02,08", "v=2&game=maniac&ids=__proto__",
    "v=2&game=maniac&ids=05&ids=06", "v=2&game=maniac&ids=05&score=50", "v=2&game=club&ids=05", "v=3&game=maniac&ids=05",
    "v=2&game=maniac&ids=05&lang=fr", "v=2&game=maniac&ids=05&judge=bird",
  ]) assert.equal(parse(query), null, query);
});

test("maniac posts list every title with its description", () => {
  assert.equal(maniacPost({ ids: ["07"], locale: "ja" }),
    "「セールの申し子」\n映画コレクター重症度診断・マニアック版の結果です\n\n定価では買わないが、セールで10枚買う。\n\nあなたは何タイプ？\n#映画コレクター重症度診断 #DiscOrDie");
  assert.match(maniacPost({ ids: ["02", "08"], locale: "ja" }), /^「永遠の買い直し職人」×「海外盤密輸王」\n/);
  assert.match(maniacPost({ ids: ["02", "08"], locale: "en" }), /\n\nEternal Rebuying Artisan × King of Import Discs\n/);
});
