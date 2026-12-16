"use client";

import { trackResult } from "@/lib/analytics";
import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { siteOrigin } from "@/lib/court-share";
import Link from "next/link";
import { BASE_PATH } from "@/lib/base-path";
import { nextClubAttempt } from "@/lib/club-session";
import { courtLocation, type CourtJudge } from "@/lib/court-judge";
import type { ForecastSubmission } from "@/lib/forecast-results";
import {
  forecast, forecastActions, forecastCopies, forecastEntryUrl, forecastExample, forecastFields,
  forecastImageName, forecastImageSize, forecastIntro, forecastLine, forecastNextMode, forecastPost, forecastPublic,
  forecastScenario, forecastText, forecastXUrl, formatDiscs, formatFirstClear, formatNumber, formatSignedDiscs, formatYen,
  parseForecastInput, type ForecastField, type ForecastMode, type ForecastPose, type ForecastPublic, type ForecastRaw,
  type ForecastValues,
} from "@/lib/forecast";
import { drawForecastCard, forecastArtPath } from "@/lib/forecast-image";
import type { Locale } from "@/lib/i18n";
import { CourtShell, useCourtJudge } from "./court-shell";
import { Film30Banner } from "./film30-banner";
import { useLanguage } from "./language-provider";

type Screen = "input" | "result" | "share";
const emptyRaw: ForecastRaw = { stock: "", buy: "", watch: "", price: "" };

function ForecastArt({ pose }: { pose: ForecastPose }) {
  const judge = useCourtJudge();
  return <Image className="court-art" src={forecastArtPath(judge, pose)} width={384} height={384} alt="" unoptimized />;
}

function ForecastVoice({ pose, lines, locale }: { pose: ForecastPose; lines: readonly string[]; locale: Locale }) {
  return <div className="forecast-voice">
    <ForecastArt pose={pose} />
    <p lang={locale}>{lines.map((line, index) => <span key={index}>{line}</span>)}</p>
  </div>;
}

function Mast({ children, heading = false }: { children: React.ReactNode; heading?: boolean }) {
  return heading
    ? <h1 className="forecast-mast" tabIndex={-1} data-forecast-focus>{children}</h1>
    : <div className="forecast-mast">{children}</div>;
}

const fieldCopy: Record<ForecastField, { label: [string, string]; unit: [string, string] }> = {
  stock: { label: ["いま未鑑賞", "Unwatched"], unit: ["枚", "discs"] },
  buy: { label: ["毎月買う", "Buy / month"], unit: ["枚", "discs"] },
  watch: { label: ["毎月初めて観る", "Watch¹ / month"], unit: ["枚", "discs"] },
  price: { label: ["平均単価（任意）", "Price each (opt.)"], unit: ["円", "JPY"] },
};

function ForecastInput({ raw, error, onChange, onExample, onSubmit }: {
  raw: ForecastRaw; error: { field: ForecastField; limit: number } | null; onChange: (field: ForecastField, value: string) => void;
  onExample: () => void; onSubmit: () => void;
}) {
  const { locale } = useLanguage();
  return <section className="forecast-flow">
    <form className="forecast-paper" noValidate onSubmit={event => { event.preventDefault(); onSubmit(); }}>
      <Mast>DISC FORECAST</Mast>
      <h1 className="forecast-title" tabIndex={-1} data-forecast-focus>{forecastText(locale, ["積盤予報", "Disc Forecast"])}</h1>
      <ForecastVoice pose={forecastIntro.pose} lines={forecastIntro.line[locale === "ja" ? 0 : 1]} locale={locale} />
      {forecastFields.map(field => <label className="forecast-field" key={field}>
        <span>{forecastText(locale, fieldCopy[field].label)}</span>
        <input type="text" inputMode="numeric" autoComplete="off" name={field} value={raw[field]}
          placeholder={field === "price" ? "—" : undefined}
          aria-invalid={error?.field === field || undefined} aria-describedby={error?.field === field ? "forecast-error" : undefined}
          onChange={event => onChange(field, event.target.value)} />
        <span className="forecast-unit">{forecastText(locale, fieldCopy[field].unit)}</span>
      </label>)}
      <p className="forecast-note">{forecastText(locale, ["再鑑賞は除きます。BOXは作品ごとに1枚。", "¹ First watches only. Count each film in a box set separately."])}</p>
      <p className="forecast-error" id="forecast-error" role="alert">{error && forecastText(locale, [
        `0〜${formatNumber(error.limit)}の整数を入力してください。`, `Enter a whole number from 0 to ${formatNumber(error.limit)}.`,
      ])}</p>
      <button type="submit" className="forecast-action forecast-primary">{forecastText(locale, ["10年後の棚を見る", "See my shelf in 10 years"])}</button>
      <button type="button" className="forecast-link" onClick={onExample}>{forecastText(locale, ["入力例を入れる", "Fill in an example"])}</button>
    </form>
  </section>;
}

const checkpointNames: [string, string][] = [["いま", "Now"], ["1年後", "1 yr"], ["5年後", "5 yrs"], ["10年後", "10 yrs"]];

function ForecastResult({ values, mode, recorded, onMode, onShare, onEdit }: {
  values: ForecastValues; mode: ForecastMode; recorded: boolean; onMode: (action: "stop" | "keep" | "more" | "base") => void;
  onShare: () => void; onEdit: () => void;
}) {
  const { locale } = useLanguage();
  const judge = useCourtJudge();
  const result = forecast(values, mode);
  const original = forecast(values);
  const actions = forecastActions(values, mode);
  const copy = forecastCopies[result.copy];
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // A branch button that disappears takes focus with it; hand it to the new heading.
    if (document.activeElement === document.body) heading.current?.focus({ preventScroll: true });
  }, [mode]);
  const max = Math.max(...result.checkpoints.map(point => point.pile));
  const unit = locale === "ja" ? "枚" : result.final === 1 ? "disc" : "discs";
  return <section className="forecast-flow">
    <article className="forecast-paper" aria-live="off">
      <Mast>DISC FORECAST</Mast>
      <p className="forecast-kicker">{forecastScenario(locale, mode)} / {forecastText(locale, ["10年後の未鑑賞", "Unwatched in 10 years"])}</p>
      <p className="forecast-hero">{formatNumber(result.final)}<small> {unit}</small></p>
      <h1 className="forecast-title" ref={heading} tabIndex={-1} data-forecast-focus>{forecastText(locale, copy.title)}</h1>
      <ForecastVoice pose={copy.pose} lines={forecastLine(locale, result.copy)} locale={locale} />
      <ul className="forecast-chart" aria-label={forecastText(locale, ["未鑑賞の推移", "Unwatched over time"])}>
        {result.checkpoints.map((point, index) => <li key={point.month} data-final={index === 3 || undefined}>
          <span>{forecastText(locale, checkpointNames[index])}</span>
          <span className="forecast-bar" aria-hidden="true"><i style={{ width: max ? `${(100 * point.pile) / max}%` : 0 }} /></span>
          <span>{formatDiscs(locale, point.pile)}</span>
        </li>)}
      </ul>
      <dl className="forecast-rows">
        <div><dt>{forecastText(locale, ["最初の1年", "First year"])}</dt><dd>{formatSignedDiscs(locale, result.firstYear)}</dd></div>
        <div><dt>{values.stock ? forecastText(locale, ["積みが尽きるのは", "First clear"]) : forecastText(locale, ["未鑑賞のスタート", "Starting backlog"])}</dt>
          <dd>{formatFirstClear(locale, result.firstClear)}</dd></div>
        {result.cost !== null && <div><dt>{forecastText(locale, ["10年間の購入費", "10 years of purchases"])}</dt><dd>{formatYen(locale, result.cost)}</dd></div>}
      </dl>
      <p className="forecast-note">{forecastText(locale, [
        `毎月 ${formatNumber(result.buy)}枚購入 ／ 最大${formatNumber(result.watch)}枚を初鑑賞`,
        `Buy ${formatNumber(result.buy)} / watch up to ${formatNumber(result.watch)} per month`,
      ])}</p>
      {actions.original && <aside className="forecast-original">
        {forecastText(locale, ["元のペースなら10年後 ", "At your original pace in 10 years, "])}{formatDiscs(locale, original.final)}
        {original.cost !== null && <> · {formatYen(locale, original.cost)}</>}
      </aside>}
    </article>
    <div className="forecast-actions">
      <button type="button" className="forecast-action forecast-primary" onClick={onShare}>{forecastText(locale, ["予報をシェア", "Share forecast"])}</button>
      {actions.keep && <button type="button" className="forecast-action" onClick={() => onMode("keep")}>{forecastText(locale, ["それでも買い続ける", "Keep buying anyway"])}</button>}
      {actions.back && <button type="button" className="forecast-action" onClick={() => onMode("base")}>{forecastText(locale, ["元のペースに戻す", "Back to my pace"])}</button>}
      {actions.stop && <button type="button" className="forecast-action" onClick={() => onMode("stop")}>{forecastText(locale, ["今日から買わない未来を見る", "What if I stop buying?"])}</button>}
      {actions.more && <button type="button" className="forecast-action" onClick={() => onMode("more")}>{forecastText(locale, ["毎月あと1枚観る", "Watch one more per month"])}</button>}
      <button type="button" className="forecast-link" onClick={onEdit}>{forecastText(locale, ["数字を入れ直す", "Edit numbers"])}</button>
      <Link className="forecast-link" href={courtLocation("/forecast/results", locale, judge)}>
        {forecastText(locale, ["みんなの積盤予報を見る", "See everyone’s forecasts"])} ↗</Link>
      {recorded && <p className="forecast-note">{forecastText(locale, [
        "予報の枚数（単価を除く）は、匿名で「みんなの積盤予報」に集計されます。",
        "Your disc counts (not the price) are added anonymously to everyone’s forecasts.",
      ])}</p>}
    </div>
    <Film30Banner locale={locale} />
  </section>;
}

type Prepared = { key: string; file: File; url: string };

function ForecastShare({ values, mode, onBack }: { values: ForecastValues; mode: ForecastMode; onBack: () => void }) {
  const { locale } = useLanguage();
  const judge = useCourtJudge();
  const [showCount, setShowCount] = useState(true);
  const [showCost, setShowCost] = useState(false);
  const [origin] = useState(() => typeof window === "undefined" ? siteOrigin : window.location.origin);
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [notice, setNotice] = useState<{ key: string; text: string } | null>(null);
  const result = forecast(values, mode);
  const costAvailable = result.cost !== null;
  const share: ForecastPublic = forecastPublic(locale, values, mode, showCount, showCost && costAvailable);
  const entryUrl = forecastEntryUrl(origin, locale, judge);
  const post = forecastPost(share, entryUrl);
  const key = JSON.stringify([share, judge]);
  const ready = prepared?.key === key ? prepared : null;
  const canShareFiles = typeof navigator !== "undefined" && !!navigator.share && !!navigator.canShare && !!ready
    && navigator.canShare({ files: [ready.file] });

  useEffect(() => {
    let cancelled = false;
    const card: ForecastPublic = JSON.parse(key)[0];
    drawForecastCard(card, judge).then(blob => {
      if (cancelled) return;
      const file = new File([blob], forecastImageName, { type: "image/png" });
      setPrepared({ key, file, url: URL.createObjectURL(file) });
    }).catch(() => { if (!cancelled) setFailed(key); });
    return () => { cancelled = true; };
  }, [key, judge]);

  useEffect(() => () => { if (prepared) URL.revokeObjectURL(prepared.url); }, [prepared]);

  async function shareImage() {
    if (!ready || sharing) return;
    const fallback = { key, text: forecastText(locale, ["画像を保存して、投稿に添付してください。", "Save the image and attach it to your post."]) };
    if (!canShareFiles) {
      setNotice(fallback);
      return;
    }
    setSharing(true);
    setNotice(null);
    try {
      await navigator.share({ files: [ready.file], text: post });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setNotice(fallback);
      }
    } finally {
      setSharing(false);
    }
  }

  function save() {
    if (!ready) return;
    const link = document.createElement("a");
    link.href = ready.url;
    link.download = forecastImageName;
    document.body.append(link);
    link.click();
    link.remove();
  }

  const status = failed === key
    ? forecastText(locale, ["画像を作れませんでした。公開する項目を切り替えると作り直します。", "The image could not be made. Change an option to try again."])
    : !ready ? forecastText(locale, ["画像を準備しています…", "Preparing your image…"]) : notice?.key === key ? notice.text : "";

  return <section className="forecast-flow">
    <div className="forecast-paper">
      <Mast heading>{forecastText(locale, ["共有プレビュー", "Share preview"])}</Mast>
      <div className="forecast-print" style={{ aspectRatio: `${forecastImageSize.width} / ${forecastImageSize.height}` }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- local blob URL generated in the browser */}
        {ready && <img src={ready.url} alt={forecastPost(share, "").trim()} width={forecastImageSize.width} height={forecastImageSize.height} />}
      </div>
      <fieldset className="forecast-options">
        <legend>{forecastText(locale, ["公開する項目", "What to show"])}</legend>
        <label><span>{forecastText(locale, ["10年後の枚数を載せる", "Show projected count"])}</span>
          <input type="checkbox" checked={showCount} onChange={event => setShowCount(event.target.checked)} /></label>
        {costAvailable && <label><span>{forecastText(locale, ["10年分の購入費を載せる", "Show projected spending"])}</span>
          <input type="checkbox" checked={showCost} onChange={event => setShowCost(event.target.checked)} /></label>}
      </fieldset>
      <p className="forecast-post">{post}</p>
    </div>
    <div className="forecast-actions">
      <button type="button" className="forecast-action forecast-primary" disabled={!ready || sharing} onClick={() => void shareImage()}>
        {forecastText(locale, ["画像と投稿文を共有", "Share image and text"])}</button>
      <button type="button" className="forecast-action" disabled={!ready} onClick={save}>{forecastText(locale, ["画像を保存", "Save image"])}</button>
      <a className="forecast-action" href={forecastXUrl(share, entryUrl)} target="_blank" rel="noopener noreferrer">
        {forecastText(locale, ["Xで投稿", "Post on X"])} ↗</a>
      <p className="forecast-note">{forecastText(locale, ["Xでは画像が自動で添付されません。保存した画像を添付してください。", "X won’t attach the image for you. Attach the saved image yourself."])}</p>
      <p className="forecast-note" role="status">{status}</p>
      <button type="button" className="forecast-link" onClick={onBack}>{forecastText(locale, ["予報に戻る", "Back to forecast"])}</button>
    </div>
  </section>;
}

export function ForecastApp({ judge, recordEnabled = false }: { judge: CourtJudge; recordEnabled?: boolean }) {
  const [screen, setScreen] = useState<Screen>("input");
  const [raw, setRaw] = useState<ForecastRaw>(emptyRaw);
  const [values, setValues] = useState<ForecastValues | null>(null);
  const [mode, setMode] = useState<ForecastMode>({ kind: "base" });
  const [error, setError] = useState<{ field: ForecastField; limit: number } | null>(null);
  const [focus, setFocus] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const recorded = useRef<ForecastSubmission | null>(null);

  // One forecast per visit goes to the public tally; entering new numbers replaces it.
  function record({ stock, buy, watch }: ForecastValues) {
    if (!recordEnabled) return;
    const last = recorded.current;
    if (last && last.stock === stock && last.buy === buy && last.watch === watch) return;
    const attempt = last ? { attemptId: last.attemptId, revision: last.revision + 1 } : nextClubAttempt(null);
    if (!attempt) return;
    const submission: ForecastSubmission = { ...attempt, stock, buy, watch };
    recorded.current = submission;
    void fetch(`${BASE_PATH}/api/forecast/results`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(submission), keepalive: true,
    }).catch(() => undefined);
  }

  useLayoutEffect(() => {
    if (!focus) return;
    root.current?.querySelector<HTMLElement>("[data-forecast-focus]")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [focus]);

  function go(next: Screen) {
    setScreen(next);
    setFocus(value => value + 1);
  }

  function submit() {
    const parsed = parseForecastInput(raw);
    if (!parsed.ok) {
      setError({ field: parsed.field, limit: parsed.limit });
      root.current?.querySelector<HTMLInputElement>(`input[name="${parsed.field}"]`)?.focus();
      return;
    }
    setError(null);
    setRaw(parsed.normalized);
    setValues(parsed.values);
    setMode({ kind: "base" });
    go("result");
    trackResult("forecast");
    record(parsed.values);
  }

  function changeMode(action: "stop" | "keep" | "more" | "base") {
    setMode(current => forecastNextMode(current, action));
  }

  return <CourtShell judge={judge}>
    <div ref={root} className="forecast">
      {screen === "input" || !values
        ? <ForecastInput raw={raw} error={error}
          onChange={(field, value) => setRaw(current => ({ ...current, [field]: value }))}
          onExample={() => { setRaw({ ...forecastExample }); setError(null); }} onSubmit={submit} />
        : screen === "result"
          ? <ForecastResult values={values} mode={mode} recorded={recordEnabled} onMode={changeMode} onShare={() => go("share")} onEdit={() => go("input")} />
          : <ForecastShare values={values} mode={mode} onBack={() => go("result")} />}
    </div>
  </CourtShell>;
}
