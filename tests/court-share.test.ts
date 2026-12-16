import { test } from "node:test";
import assert from "node:assert/strict";
import { courtFilmLabel, courtImagePath, courtPost, courtShareFromMovie, courtShareParams, readCourtShare } from "../src/lib/court-share.ts";

test("public verdicts accept only their named or anonymous payload", () => {
  const base = "v=2&game=court&id=cover";
  const parse = (extra: string) => readCourtShare(new URLSearchParams(base + extra), "ja");
  assert.deepEqual(parse("&tmdb=603&lang=en"), { id: "cover", tmdb: "603", locale: "en" });
  assert.deepEqual(parse("&title=%20A%0AB%20%26%20C%20"), { id: "cover", title: "A B & C", locale: "ja" });
  assert.deepEqual(parse(""), { id: "cover", locale: "ja" });
  for (const suffix of ["&id=clear", "&tmdb=603&title=X", "&tmdb=0", "&poster=https://example.com", "&lang=en&lang=ja", "&title=%0A", "&v=3"]) {
    assert.equal(parse(suffix), null);
  }
  assert.equal(readCourtShare(new URLSearchParams("v=2&game=court&id=__proto__"), "ja"), null);
});

test("anonymous share serialization drops the title, ID, price and other private fields", () => {
  const movie = { title: "Private title", price: 7890, tmdb: { id: 603, title: "Private title", originalTitle: "Private title", releaseYear: null } };
  const anonymous = courtShareFromMovie("cover", movie, false, "ja");
  assert.equal(courtShareParams(anonymous).toString(), "v=2&game=court&id=cover&lang=ja");
  assert.doesNotMatch(courtPost(anonymous, null), /Private title|7890|603/);
  assert.match(courtImagePath(anonymous, true), /id=cover&lang=ja&format=portrait$/);
  const named = courtShareFromMovie("cover", movie, true, "en");
  assert.equal(courtShareParams(named).get("tmdb"), "603");
  assert.equal(courtShareParams(named).has("title"), false);
});

test("court posts use the dedicated Japanese and English hashtags", () => {
  assert.equal(courtPost({ id: "cover", locale: "ja" }, "遊星からの物体X").split("\n").at(-1),
    "#円盤購入裁判 #DiscOrDie");
  assert.equal(courtPost({ id: "cover", locale: "en" }, "The Thing").split("\n").at(-1),
    "#DiscOrDie");
});

test("dog verdicts retain their judge in named and anonymous shares", () => {
  const movie = { title: "The Thing", price: null };
  const named = courtShareFromMovie("cover", movie, true, "ja", "dog");
  const anonymous = courtShareFromMovie("cover", movie, false, "ja", "dog");
  assert.deepEqual(readCourtShare(courtShareParams(named), "ja"), named);
  assert.deepEqual(readCourtShare(courtShareParams(anonymous), "ja"), anonymous);
  assert.match(courtImagePath(anonymous, true), /judge=dog&format=portrait$/);
  const invalid = courtShareParams(anonymous);
  invalid.set("judge", "unknown");
  assert.equal(readCourtShare(invalid, "ja"), null);
});

test("verdicts quote named films and leave unnamed ones plain", () => {
  assert.equal(courtFilmLabel("悪魔のいけにえ", "ja"), "『悪魔のいけにえ』");
  assert.equal(courtFilmLabel("Alien", "en"), "“Alien”");
  assert.equal(courtFilmLabel(null, "ja"), "ある一本");
  assert.equal(courtFilmLabel("", "en"), "An unnamed film");
});
