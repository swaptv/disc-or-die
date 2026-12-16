"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import apartmentArt from "../../public/forecast/stack-apartment.png";
import monsterArt from "../../public/forecast/stack-monster.png";
import shortStackArt from "../../public/forecast/stack-short.png";
import tallStackArt from "../../public/forecast/stack-tall.png";
import { BASE_PATH } from "@/lib/base-path";
import { courtLocation, type CourtJudge } from "@/lib/court-judge";
import { forecastCopies, forecastText, formatDiscs } from "@/lib/forecast";
import { forecastArtPath } from "@/lib/forecast-image";
import { forecastTallyCopies, type ForecastTally } from "@/lib/forecast-results";
import { CourtShell, useCourtJudge } from "./court-shell";
import { useLanguage } from "./language-provider";

function StackComparison({ count }: { count: number }) {
  const { locale } = useLanguage();
  const meters = count * 0.014;
  const useApartment = meters <= 18;
  const referenceMeters = useApartment ? 12 : 30;
  const referenceName = useApartment
    ? forecastText(locale, ["4階建てマンション", "4-story apartment building"])
    : forecastText(locale, ["架空の怪獣", "Imaginary monster"]);
  const scale = Math.min(4.5, 150 / Math.max(meters, referenceMeters));
  const comparisonStyle = {
    "--pile-height": `${meters * scale}px`,
    "--reference-height": `${referenceMeters * scale}px`,
  } as CSSProperties;
  const formatHeight = new Intl.NumberFormat(locale, {
    style: "unit",
    unit: "meter",
    maximumFractionDigits: meters > 0 && meters < 1 ? 2 : 1,
  });
  const height = formatHeight.format(meters);
  const approximate = (value: string) => forecastText(locale, [`約${value}`, `About ${value}`]);

  return <figure className="forecast-stack" style={comparisonStyle}>
    <div className="forecast-stack-scene" aria-hidden="true" data-empty={count === 0 || undefined}>
      <div>
        {count > 0 && <Image className="forecast-stack-pile" src={useApartment ? shortStackArt : tallStackArt} alt="" sizes="80px" />}
      </div>
      <Image className="forecast-stack-reference" src={useApartment ? apartmentArt : monsterArt} alt="" sizes="135px" />
    </div>
    <figcaption>
      <span>{forecastText(locale, ["積み上げた高さ", "Stack height"])}<strong>{count === 0 ? height : approximate(height)}</strong></span>
      <span>{referenceName}<strong>{useApartment ? approximate(formatHeight.format(referenceMeters)) : formatHeight.format(referenceMeters)}</strong></span>
    </figcaption>
  </figure>;
}

function TallyBody({ tally }: { tally: ForecastTally }) {
  const { locale } = useLanguage();
  const judge = useCourtJudge();
  const formatPercent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const rows = forecastTallyCopies.map(id => ({ id, count: tally.counts[id] ?? 0 })).sort((a, b) => b.count - a.count);
  const leader = rows[0];
  const discs = (value: number | null) => value === null ? "—" : formatDiscs(locale, value);
  return <>
    <p className="forecast-kicker">{locale === "ja" ? `全${tally.total.toLocaleString("ja-JP")}件の予報` : `${tally.total.toLocaleString("en-US")} forecasts`}</p>
    <div className="forecast-voice">
      <Image className="court-art" src={forecastArtPath(judge, forecastCopies[leader.id].pose)} width={384} height={384} alt="" unoptimized />
      <p lang={locale}>
        <span>{forecastText(locale, ["いちばん多い予報は", "The most common forecast:"])}</span>
        <span>{forecastText(locale, forecastCopies[leader.id].title)}</span>
      </p>
    </div>
    <ul className="forecast-chart forecast-tally-chart" aria-label={forecastText(locale, ["予報の内訳", "Forecasts by type"])}>
      {rows.map(({ id, count }, index) => <li key={id} data-final={index === 0 || undefined}>
        <span>{forecastText(locale, forecastCopies[id].title)}</span>
        <span className="forecast-bar" aria-hidden="true"><i style={{ width: `${(100 * count) / tally.total}%` }} /></span>
        <span>{formatPercent.format(count / tally.total)}<small>{locale === "ja" ? `${count}件` : count}</small></span>
      </li>)}
    </ul>
    <dl className="forecast-rows">
      <div>
        <dt>{forecastText(locale, ["みんなの未鑑賞 合計", "Everyone’s unwatched, total"])}</dt>
        <dd>{formatDiscs(locale, tally.stockSum)}</dd>
        <dd className="forecast-stack-details"><StackComparison count={tally.stockSum} /></dd>
      </div>
      <div>
        <dt>{forecastText(locale, ["10年後の未鑑賞 合計", "Unwatched in 10 years, total"])}</dt>
        <dd>{formatDiscs(locale, tally.finalSum)}</dd>
        <dd className="forecast-stack-details"><StackComparison count={tally.finalSum} /></dd>
      </div>
      <div><dt>{forecastText(locale, ["いま未鑑賞（中央値）", "Unwatched now (median)"])}</dt><dd>{discs(tally.median.stock)}</dd></div>
      <div><dt>{forecastText(locale, ["毎月買う（中央値）", "Buy / month (median)"])}</dt><dd>{discs(tally.median.buy)}</dd></div>
      <div><dt>{forecastText(locale, ["毎月初めて観る（中央値）", "Watch¹ / month (median)"])}</dt><dd>{discs(tally.median.watch)}</dd></div>
    </dl>
  </>;
}

export function ForecastTallyView({ judge }: { judge: CourtJudge }) {
  const { locale } = useLanguage();
  const [tally, setTally] = useState<ForecastTally | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    fetch(`${BASE_PATH}/api/forecast/results`, { cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Unable to load the forecasts");
        const data: ForecastTally = await response.json();
        if (typeof data.total !== "number" || !data.counts || !data.median) throw new Error("Incomplete forecasts");
        if (active) setTally(data);
      })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [retry]);

  return <CourtShell judge={judge}>
    <div className="forecast">
      <section className="forecast-flow">
        <article className="forecast-paper">
          <div className="forecast-mast">DISC FORECAST</div>
          <h1 className="forecast-title">{forecastText(locale, ["みんなの積盤予報", "Everyone’s Forecasts"])}</h1>
          {tally && tally.total > 0 ? <TallyBody tally={tally} /> : <p className="forecast-note" role="status">{tally
            ? forecastText(locale, ["まだ集計された予報がありません。", "No forecasts recorded yet."])
            : failed
              ? forecastText(locale, ["集計を取得できませんでした。", "The forecasts are temporarily unavailable."])
              : forecastText(locale, ["集計を読み込み中…", "Loading forecasts…"])}</p>}
          {failed && <button type="button" className="forecast-link" onClick={() => { setFailed(false); setRetry(value => value + 1); }}>
            {forecastText(locale, ["再試行", "Try again"])}</button>}
          <p className="forecast-note">{forecastText(locale, [
            "予報ごとの枚数（いま未鑑賞・毎月買う・毎月初めて観る）を匿名で集計しています。単価は記録しません。予報の種類と10年後の枚数は、各人が入れたペースのまま計算します（「買わない未来」などの試算は含みません）。",
            "Each forecast’s disc counts (unwatched, bought and watched per month) are tallied anonymously; prices are never recorded. Types and 10-year piles use each visitor’s own pace, without the what-ifs.",
          ])}</p>
        </article>
        <div className="forecast-actions">
          <Link className="forecast-action forecast-primary" href={courtLocation("/forecast", locale, judge)}>
            {forecastText(locale, ["予報してみる", "Get my forecast"])} ↗</Link>
        </div>
      </section>
    </div>
  </CourtShell>;
}
