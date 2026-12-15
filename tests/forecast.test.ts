import { test } from "node:test";
import assert from "node:assert/strict";
import {
  forecast, forecastActions, forecastCopyId, forecastEntryUrl, forecastNextMode, forecastPost, forecastPublic, forecastXUrl,
  formatFirstClear, formatYen, parseForecastInput, type ForecastMode, type ForecastValues,
} from "../src/lib/forecast.ts";

const values = (stock: number, buy: number, watch: number, price: number | null): ForecastValues => ({ stock, buy, watch, price });
const raw = (stock: string, buy: string, watch: string, price = "") => ({ stock, buy, watch, price });

/** Month-by-month reference: buy first, then watch up to W of what is on the pile. */
function simulate({ stock, buy, watch, price }: ForecastValues, months: number) {
  let pile = stock;
  let firstClear: number | null = stock === 0 ? 0 : null;
  let cost = 0;
  const piles = [stock];
  for (let month = 1; month <= months; month++) {
    pile += buy;
    cost += buy * (price ?? 0);
    pile -= Math.min(pile, watch);
    if (pile === 0 && firstClear === null) firstClear = month;
    piles.push(pile);
  }
  return { piles, firstClear, cost };
}

test("matches the acceptance table", () => {
  const rows: [ForecastValues, number, number, string, string][] = [
    [values(300, 10, 5, 3000), 60, 900, "このままでは尽きない", "3,600,000円"],
    [values(300, 0, 5, 3000), -60, 0, "5年後", "0円"],
    [values(300, 10, 6, 3000), 48, 780, "このままでは尽きない", "3,600,000円"],
    [values(3, 1, 3, 500), -3, 0, "2か月後", "60,000円"],
    [values(24, 2, 2, null), 0, 24, "このままでは尽きない", "hidden"],
    [values(24, 0, 0, null), 0, 24, "このままでは尽きない", "0円"],
    [values(0, 1, 0, 0), 12, 120, "いま0枚", "0円"],
    [values(0, 0, 0, null), 0, 0, "いま0枚", "0円"],
    [values(121, 1, 2, 100), -12, 1, "10年1か月後", "12,000円"],
  ];
  for (const [input, firstYear, final, clear, cost] of rows) {
    const result = forecast(input);
    assert.equal(result.firstYear, firstYear, JSON.stringify(input));
    assert.equal(result.final, final, JSON.stringify(input));
    assert.equal(formatFirstClear("ja", result.firstClear), clear, JSON.stringify(input));
    assert.equal(result.cost === null ? "hidden" : formatYen("ja", result.cost), cost, JSON.stringify(input));
  }
});

test("agrees with the month-by-month simulation", () => {
  const samples = [0, 1, 2, 3, 5, 7, 12, 99];
  for (const stock of [0, 1, 24, 121, 300, 99_999]) {
    for (const buy of samples) {
      for (const watch of samples) {
        const input = values(stock, buy, watch, 1234);
        const reference = simulate(input, 400);
        const result = forecast(input);
        assert.deepEqual(result.checkpoints.map(point => point.pile), [0, 12, 60, 120].map(month => reference.piles[month]));
        assert.equal(result.cost, simulate(input, 120).cost);
        const clear = result.firstClear;
        if (clear !== null && clear <= 400) assert.equal(clear, reference.firstClear);
        if (clear === null) assert.notEqual(reference.piles[400], 0);
      }
    }
  }
  assert.equal(forecast(values(99_999, 0, 1, null)).firstClear, 99_999);
  assert.equal(formatFirstClear("ja", 99_999), "8,333年3か月後");
});

test("keeps the largest cost in whole yen", () => {
  assert.equal(forecast(values(99_999, 999, 999, 999_999)).cost, 119_879_880_120);
  assert.equal(formatYen("ja", 119_879_880_120), "119,879,880,120円");
  assert.equal(formatYen("en", 3_600_000), "¥3,600,000");
});

test("validates and normalizes input", () => {
  assert.deepEqual(parseForecastInput(raw(" ３００ ", "010", "5", "")), {
    ok: true, values: values(300, 10, 5, null), normalized: raw("300", "10", "5", ""),
  });
  assert.deepEqual(parseForecastInput(raw("0", "0", "0", "0")).ok, true);
  assert.deepEqual(parseForecastInput(raw("000", "0", "0")), { ok: true, values: values(0, 0, 0, null), normalized: raw("0", "0", "0") });
  for (const [input, field, limit] of [
    [raw("", "1", "1"), "stock", 99_999],
    [raw("100000", "1", "1"), "stock", 99_999],
    [raw("1", "-1", "1"), "buy", 999],
    [raw("1", "1", "1.5"), "watch", 999],
    [raw("1", "1", "1e2"), "watch", 999],
    [raw("1", "1000", "1"), "buy", 999],
    [raw("1", "1", "1", "1,000"), "price", 999_999],
    [raw("1", "1", "1", "+5"), "price", 999_999],
    [raw("x", "x", "x"), "stock", 99_999],
  ] as const) assert.deepEqual(parseForecastInput(input), { ok: false, field, limit });
  assert.equal(parseForecastInput(raw("1", "1", "1", "999999")).ok, true);
  assert.equal(parseForecastInput(raw("00000000000099999", "1", "1")).ok, true);
});

test("chooses copy by the first matching condition", () => {
  const base: ForecastMode = { kind: "base" };
  assert.equal(forecastCopyId(300, 10, 5, { kind: "keep" }), "keep");
  assert.equal(forecastCopyId(0, 2, 1, base), "grow");
  assert.equal(forecastCopyId(0, 1, 2, base), "empty");
  assert.equal(forecastCopyId(0, 0, 0, base), "empty");
  assert.equal(forecastCopyId(5, 1, 2, base), "down");
  assert.equal(forecastCopyId(5, 2, 2, base), "flat");
  assert.equal(forecastCopyId(5, 0, 0, base), "still");
});

test("plays the example branches", () => {
  const input = values(300, 10, 5, 3000);
  let mode: ForecastMode = { kind: "base" };
  assert.deepEqual(forecastActions(input, mode), { stop: true, keep: false, more: true, back: false, original: false });

  const stop = forecastNextMode(mode, "stop");
  const stopped = forecast(input, stop);
  assert.equal(stopped.final, 0);
  assert.equal(stopped.cost, 0);
  assert.equal(stopped.copy, "down");
  assert.deepEqual(forecastActions(input, stop), { stop: false, keep: true, more: false, back: false, original: true });

  const keep = forecastNextMode(stop, "keep");
  assert.deepEqual({ final: forecast(input, keep).final, copy: forecast(input, keep).copy }, { final: 900, copy: "keep" });

  const steps: [number, string, number, number | null][] = [
    [5, "flat", 300, null], [6, "down", 180, 300], [7, "down", 60, 150], [8, "down", 0, 100],
  ];
  for (let extra = 1; extra <= 8; extra++) {
    mode = forecastNextMode(mode, "more");
    assert.deepEqual(mode, { kind: "more", extra });
    const step = steps.find(([count]) => count === extra);
    if (!step) continue;
    const result = forecast(input, mode);
    assert.deepEqual([result.copy, result.final, result.firstClear], step.slice(1));
  }
  assert.equal(formatFirstClear("ja", 300), "25年後");
  assert.equal(formatFirstClear("ja", 100), "8年4か月後");
  assert.equal(formatFirstClear("en", 100), "8y 4mo");
  assert.equal(forecastActions(input, mode).more, false);
  assert.deepEqual(forecastNextMode(mode, "base"), { kind: "base" });
});

test("offers more watching only while discs remain and below the limit", () => {
  assert.equal(forecastActions(values(0, 0, 0, null), { kind: "base" }).more, false);
  assert.equal(forecastActions(values(0, 0, 0, null), { kind: "base" }).stop, false);
  assert.equal(forecastActions(values(99_999, 997, 998, null), { kind: "base" }).more, true);
  assert.equal(forecastActions(values(99_999, 997, 998, null), { kind: "more", extra: 1 }).more, false);
});

test("builds the public post from chosen items only", () => {
  const input = values(300, 10, 5, 3000);
  const url = forecastEntryUrl("https://discordie.swaptv.tokyo", "ja", "dog");
  assert.equal(url, "https://discordie.swaptv.tokyo/forecast?lang=ja&judge=dog");
  assert.equal(forecastPost(forecastPublic("ja", input, { kind: "keep" }, true, false), url), [
    "購入、継続。", "買うのと観るのは、別の趣味です。", "それでも買い続ける", "10年後の未鑑賞 900枚", "#積盤予報 #DiscOrDie_Forecast", url,
  ].join("\n"));

  const hidden = forecastPublic("en", input, { kind: "more", extra: 3 }, false, false);
  assert.deepEqual(hidden, { locale: "en", copy: "grow", scenario: "Watch more", count: null, cost: null });
  assert.equal(forecastPost(hidden, "U"), "Sequel confirmed.\nEvery last one is a limited edition.\nWatch more\n#DiscOrDie_Forecast\nU");

  const costly = forecastPublic("ja", input, { kind: "more", extra: 3 }, true, true);
  assert.match(forecastPost(costly, url), /毎月あと3枚観る\n10年後の未鑑賞 540枚\n10年間の購入費 3,600,000円/);
  assert.equal(forecastPublic("ja", values(1, 1, 1, null), { kind: "base" }, true, true).cost, null);

  const x = new URL(forecastXUrl(costly, url));
  assert.equal(x.searchParams.get("url"), url);
  assert.ok(!x.searchParams.get("text")?.includes("http"));
  assert.equal(forecastEntryUrl("https://example.test", "en", "cat"), "https://example.test/forecast?lang=en");
});
