import type { Locale } from "./i18n.ts";
import type { CourtJudge } from "./court-judge.ts";

// 積盤予報 / Disc Forecast. See docs/design/forecast.md.
// Every value is a whole number. Month 0 is now; each month B discs arrive first,
// then up to W discs from the pile are watched for the first time.

export type ForecastCopy = readonly [ja: string, en: string];
export const forecastText = (locale: Locale, copy: ForecastCopy) => locale === "ja" ? copy[0] : copy[1];

export type ForecastValues = { stock: number; buy: number; watch: number; price: number | null };
export type ForecastField = keyof ForecastValues;
export const forecastFields: readonly ForecastField[] = ["stock", "buy", "watch", "price"];
export const forecastLimits: Record<ForecastField, number> = { stock: 99_999, buy: 999, watch: 999, price: 999_999 };
export const forecastExample: Record<ForecastField, string> = { stock: "300", buy: "10", watch: "5", price: "3000" };
export const forecastYears = 10;
export const forecastMonths = forecastYears * 12;

export type ForecastRaw = Record<ForecastField, string>;
export type ForecastParse =
  | { ok: true; values: ForecastValues; normalized: ForecastRaw }
  | { ok: false; field: ForecastField; limit: number };

export function normalizeForecastInput(value: string) {
  return value.trim().replace(/[０-９]/gu, digit => String.fromCharCode(digit.charCodeAt(0) - 0xfee0));
}

export function parseForecastInput(raw: ForecastRaw): ForecastParse {
  const values: Partial<Record<ForecastField, number | null>> = {};
  const normalized = {} as ForecastRaw;
  for (const field of forecastFields) {
    const text = normalizeForecastInput(raw[field]);
    const limit = forecastLimits[field];
    if (field === "price" && text === "") {
      values.price = null;
      normalized.price = "";
      continue;
    }
    if (!/^\d+$/.test(text)) return { ok: false, field, limit };
    const stripped = text.replace(/^0+(?=\d)/, "");
    if (stripped.length > String(limit).length || Number(stripped) > limit) return { ok: false, field, limit };
    values[field] = Number(stripped);
    normalized[field] = stripped;
  }
  return { ok: true, values: values as ForecastValues, normalized };
}

export type ForecastMode =
  | { kind: "base" }
  | { kind: "stop" }
  | { kind: "keep" }
  | { kind: "more"; extra: number };

export type ForecastCopyId = "keep" | "grow" | "empty" | "down" | "flat" | "still";
export type ForecastPose = "pile" | "hug" | "inspect" | "doubt";

export const forecastCopies: Record<ForecastCopyId, { title: ForecastCopy; line: readonly [ja: readonly [string, string], en: readonly [string, string]]; pose: ForecastPose }> = {
  keep: { title: ["購入、継続。", "Still buying."], line: [["買うのと観るのは、", "別の趣味です。"], ["Buying and watching", "are two hobbies."]], pose: "hug" },
  grow: { title: ["続編、制作決定。", "Sequel confirmed."], line: [["この山、全部", "初回限定なんです。"], ["Every last one", "is a limited edition."]], pose: "pile" },
  empty: { title: ["本編、完走。", "All caught up."], line: [["棚に空きが。", "……何を買う？"], ["Room on the shelf.", "What should we get?"]], pose: "hug" },
  down: { title: ["終映予定あり。", "The credits will roll."], line: [["最後の一本、", "もう決めてる？"], ["Picked your", "closing film yet?"]], pose: "hug" },
  flat: { title: ["永久上映中。", "Now playing. Forever."], line: [["観たぶんだけ、", "届くんですよ。"], ["I watch one.", "Another arrives."]], pose: "inspect" },
  still: { title: ["一時停止中。", "On pause."], line: [["リモコン、", "山の下かな。"], ["Is the remote", "under that pile?"]], pose: "doubt" },
};

export const forecastIntro = { line: [["この山、いつか", "見晴らしよくなる？"], ["Will I ever see", "the floor again?"]], pose: "pile" } as const;

export function forecastLine(locale: Locale, id: ForecastCopyId) {
  return forecastCopies[id].line[locale === "ja" ? 0 : 1];
}

/** Unwatched discs at the end of month m: max(0, S + m(B − W)). */
export function forecastPile(stock: number, buy: number, watch: number, month: number) {
  return Math.max(0, stock + month * (buy - watch));
}

/** Months until the pile first reaches zero: 0 when empty now, null when it never does. */
export function forecastFirstClear(stock: number, buy: number, watch: number) {
  if (stock === 0) return 0;
  if (watch <= buy) return null;
  return Math.ceil(stock / (watch - buy));
}

export function forecastCostKnown(values: ForecastValues, buy: number) {
  return values.price !== null || buy === 0;
}

/** Purchase cost over m months; null when no price was given and something is bought. */
export function forecastCost(values: ForecastValues, buy: number, month = forecastMonths) {
  if (buy === 0) return 0;
  return values.price === null ? null : month * buy * values.price;
}

export function forecastPace(values: ForecastValues, mode: ForecastMode) {
  return {
    buy: mode.kind === "stop" ? 0 : values.buy,
    watch: values.watch + (mode.kind === "more" ? mode.extra : 0),
  };
}

export function forecastCopyId(stock: number, buy: number, watch: number, mode: ForecastMode): ForecastCopyId {
  if (mode.kind === "keep") return "keep";
  if (buy > watch) return "grow";
  if (stock === 0) return "empty";
  if (watch > buy) return "down";
  return buy > 0 ? "flat" : "still";
}

export const forecastCheckpoints = [0, 12, 60, 120] as const;

export function forecast(values: ForecastValues, mode: ForecastMode = { kind: "base" }) {
  const { buy, watch } = forecastPace(values, mode);
  const pile = (month: number) => forecastPile(values.stock, buy, watch, month);
  const copy = forecastCopyId(values.stock, buy, watch, mode);
  return {
    buy,
    watch,
    copy,
    final: pile(forecastMonths),
    firstYear: pile(12) - values.stock,
    firstClear: forecastFirstClear(values.stock, buy, watch),
    cost: forecastCost(values, buy),
    checkpoints: forecastCheckpoints.map(month => ({ month, pile: pile(month) })),
  };
}

export type Forecast = ReturnType<typeof forecast>;

/** Which branches the result screen offers. */
export function forecastActions(values: ForecastValues, mode: ForecastMode) {
  const result = forecast(values, mode);
  return {
    stop: values.buy > 0 && mode.kind !== "stop",
    keep: mode.kind === "stop",
    more: mode.kind !== "stop" && result.final > 0 && result.watch < forecastLimits.watch,
    back: mode.kind === "more",
    original: mode.kind === "more" || mode.kind === "stop",
  };
}

export function forecastNextMode(mode: ForecastMode, action: "stop" | "keep" | "more" | "base"): ForecastMode {
  if (action === "more") return { kind: "more", extra: mode.kind === "more" ? mode.extra + 1 : 1 };
  return { kind: action };
}

// ---- Formatting ----

export const formatNumber = (value: number) => value.toLocaleString("en-US");

export function formatDiscs(locale: Locale, value: number) {
  return locale === "ja" ? `${formatNumber(value)}枚` : `${formatNumber(value)} ${Math.abs(value) === 1 ? "disc" : "discs"}`;
}

export function formatSignedDiscs(locale: Locale, value: number) {
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatDiscs(locale, Math.abs(value))}`;
}

export function formatYen(locale: Locale, value: number) {
  return locale === "ja" ? `${formatNumber(value)}円` : `¥${formatNumber(value)}`;
}

export function formatFirstClear(locale: Locale, months: number | null) {
  if (months === 0) return forecastText(locale, ["いま0枚", "Empty now"]);
  if (months === null) return forecastText(locale, ["このままでは尽きない", "No end in sight"]);
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (locale === "ja") return `${years ? `${formatNumber(years)}年` : ""}${rest ? `${rest}か月` : ""}後`;
  return [years ? `${formatNumber(years)}y` : "", rest ? `${rest}mo` : ""].filter(Boolean).join(" ");
}

export function forecastScenario(locale: Locale, mode: ForecastMode, showCount = true) {
  switch (mode.kind) {
    case "keep": return forecastText(locale, ["それでも買い続ける", "Buying anyway"]);
    case "stop": return forecastText(locale, ["今日から買わない", "No more buying"]);
    case "more": return showCount
      ? forecastText(locale, [`毎月あと${mode.extra}枚観る`, `Watch ${mode.extra} more per month`])
      : forecastText(locale, ["もう少し観る", "Watch more"]);
    default: return forecastText(locale, ["今のペース", "Current pace"]);
  }
}

// ---- Sharing ----

export const forecastPath = "/forecast";

export function forecastEntryUrl(origin: string, locale: Locale, judge: CourtJudge) {
  const query = new URLSearchParams({ lang: locale });
  if (judge === "dog") query.set("judge", judge);
  return `${origin}${forecastPath}?${query}`;
}

export function forecastTags(locale: Locale) {
  return locale === "ja" ? "#積盤予報 #DiscOrDie_Forecast" : "#DiscOrDie_Forecast";
}

export type ForecastPublic = {
  locale: Locale;
  copy: ForecastCopyId;
  scenario: string;
  count: number | null;
  cost: number | null;
};

/** Only what the person chose to publish. Inputs, pace, comparisons and the clear date never leave this. */
export function forecastPublic(locale: Locale, values: ForecastValues, mode: ForecastMode, showCount: boolean, showCost: boolean): ForecastPublic {
  const result = forecast(values, mode);
  return {
    locale,
    copy: result.copy,
    scenario: forecastScenario(locale, mode, showCount),
    count: showCount ? result.final : null,
    cost: showCost && result.cost !== null ? result.cost : null,
  };
}

export function forecastPostLines(share: ForecastPublic) {
  const { locale } = share;
  const line = forecastLine(locale, share.copy).join(locale === "ja" ? "" : " ");
  return [
    forecastText(locale, forecastCopies[share.copy].title),
    line,
    share.scenario,
    share.count === null ? "" : `${forecastText(locale, ["10年後の未鑑賞", "Unwatched in 10 years"])} ${formatDiscs(locale, share.count)}`,
    share.cost === null ? "" : `${forecastText(locale, ["10年間の購入費", "10 years of purchases"])} ${formatYen(locale, share.cost)}`,
    forecastTags(locale),
  ].filter(Boolean);
}

export function forecastPost(share: ForecastPublic, entryUrl: string) {
  return [...forecastPostLines(share), entryUrl].join("\n");
}

export function forecastXUrl(share: ForecastPublic, entryUrl: string) {
  return `https://twitter.com/intent/tweet?${new URLSearchParams({ text: forecastPostLines(share).join("\n"), url: entryUrl })}`;
}

export const forecastImageSize = { width: 1080, height: 1350 } as const;
export const forecastImageName = "disc-or-die-forecast.png";
