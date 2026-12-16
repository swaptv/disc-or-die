"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BASE_PATH } from "@/lib/base-path";
import { courtText } from "@/lib/court";
import { courtLocation, type CourtJudge } from "@/lib/court-judge";
import { film30MovieUrl } from "@/lib/links";
import { summarizeVerdicts, type CourtDocket, type CourtDocketEntry } from "@/lib/court-results";
import { useLanguage } from "./language-provider";

function DocketPoster({ path }: { path: string | null }) {
  const [failed, setFailed] = useState(false);
  if (!path || failed) return <span className="docket-poster" aria-hidden="true" />;
  // eslint-disable-next-line @next/next/no-img-element -- a fixed TMDB thumbnail size needs no Next.js image processing.
  return <img className="docket-poster" src={`https://image.tmdb.org/t/p/w342${path}`} alt="" width={116} height={174} loading="lazy"
    onError={() => setFailed(true)} />;
}

function DocketEntry({ entry, rank, judge }: { entry: CourtDocketEntry; rank: number; judge: CourtJudge }) {
  const { locale } = useLanguage();
  const formatPercent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const { allowed, stamps } = summarizeVerdicts(entry.verdicts);
  const title = courtText(locale, entry.title);
  return <li className="docket-entry">
    <span className="docket-rank">{locale === "ja" ? `${rank}位` : `#${rank}`}</span>
    <div className="docket-side">
      <DocketPoster path={entry.posterPath} />
      <Link className="docket-hear" href={`${courtLocation("/court", locale, judge)}&tmdb=${entry.tmdbId}`}
        aria-label={courtText(locale, [`『${title}』で出廷する`, `Take ${title} to court`])}>
        {courtText(locale, ["この作品で出廷", "Take it to court"])}<span aria-hidden="true">↗</span>
      </Link>
    </div>
    <div className="docket-body">
      {/* The title link covers the whole entry (see .docket-film-link::after); the hearing button sits above it. */}
      <h2><a className="docket-film-link" href={film30MovieUrl(entry.tmdbId)} target="_blank" rel="noopener"
        aria-label={courtText(locale, [`『${title}』を30 FILM CHALLENGEで見る（新しいタブ）`, `${title} on 30 FILM CHALLENGE (opens in a new tab)`])}>
        {title}</a></h2>
      <p className="docket-meta">
        {[entry.originalTitle !== title && entry.originalTitle, entry.releaseYear].filter(Boolean).join(" · ")}
      </p>
      <p className="docket-count">
        <strong>{locale === "ja" ? `${entry.total}件の審理` : `${entry.total} ${entry.total === 1 ? "hearing" : "hearings"}`}</strong>
        <span>{courtText(locale, ["購入許可", "Purchase allowed"])} {formatPercent.format(allowed / entry.total)}</span>
      </p>
      <div className="docket-track" aria-hidden="true"><span style={{ width: `${allowed / entry.total * 100}%` }} /></div>
      <ul className="docket-stamps" aria-label={courtText(locale, ["判決の内訳", "Verdicts"])}>
        {stamps.map(({ stamp, count, allowed: ok }) => <li key={stamp[0]} data-allowed={ok}>
          {courtText(locale, stamp)} <span>{count}</span>
        </li>)}
      </ul>
    </div>
  </li>;
}

export function CourtDocketView({ judge }: { judge: CourtJudge }) {
  const { locale } = useLanguage();
  const [docket, setDocket] = useState<CourtDocket | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    fetch(`${BASE_PATH}/api/court/results`, { cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Unable to load the docket");
        const data: CourtDocket = await response.json();
        if (!Array.isArray(data.entries)) throw new Error("Incomplete docket");
        if (active) setDocket(data);
      })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [retry]);

  return <section className="court-flow court-docket" aria-labelledby="court-docket-title">
    <h1 id="court-docket-title">{courtText(locale, ["みんなの判決", "The Public Docket"])}</h1>
    <p className="court-docket-lead">{courtText(locale, [
      "円盤購入裁判で審理された作品と、その判決の記録です。審理の多い順に並んでいます。",
      "Films heard by the Disc Court and how they were judged, most-heard first.",
    ])}</p>
    {docket ? <>
      {docket.total > 0 && <p className="court-docket-summary">{locale === "ja"
        ? `全${docket.films}作品・${docket.total}件の審理`
        : `${docket.total} hearings of ${docket.films} films`}</p>}
      {docket.entries.length
        ? <ol className="docket-list">{docket.entries.map((entry, index) => <DocketEntry key={entry.tmdbId} entry={entry} rank={index + 1} judge={judge} />)}</ol>
        : <p>{courtText(locale, ["まだ記録された審理がありません。", "No hearings recorded yet."])}</p>}
    </> : <>
      <p role="status">{failed
        ? courtText(locale, ["判決の記録を取得できませんでした。", "The docket is temporarily unavailable."])
        : courtText(locale, ["判決の記録を読み込み中…", "Loading the docket…"])}</p>
      {failed && <button type="button" className="back" onClick={() => { setFailed(false); setRetry(value => value + 1); }}>
        {courtText(locale, ["再試行", "Try again"])}</button>}
    </>}
    <p className="fine-print">{courtText(locale, [
      "作品を検索して選んだ審理だけを記録しています。作品情報・ポスターはTMDBのものです。",
      "Only hearings for films picked from search are recorded. Film details and posters are from TMDB.",
    ])}</p>
    <Link className="primary court-wide" href={courtLocation("/court", locale, judge)}>
      {courtText(locale, ["出廷する", "Enter the court"])}<span aria-hidden="true">↗</span>
    </Link>
  </section>;
}
