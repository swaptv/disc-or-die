"use client";

import Link from "next/link";
import { useState } from "react";
import { courtLocation, courtNewLocation, type CourtJudge } from "@/lib/court-judge";
import { survivalBrackets, survivalChampionRanking, survivalOpeningMatches, survivalText } from "@/lib/survival";
import { CourtShell } from "./court-shell";
import { useLanguage } from "./language-provider";
import { SurvivalPoster, useSurvivalTally } from "./survival-app";

const percent = (count: number, total: number) => total ? Math.round((100 * count) / total) : 0;

function SurvivalTallyBody({ bracketId, judge }: { bracketId: string; judge: CourtJudge }) {
  const { locale } = useLanguage();
  const bracket = survivalBrackets[bracketId];
  const [retry, setRetry] = useState(0);
  const tally = useSurvivalTally(bracket, true, retry);
  const ready = tally.status === "ready" ? tally.tally : null;

  return <section className="survival-flow survival-tally" aria-labelledby="survival-tally-title">
    <p className="survival-kicker">DOD — 004 <span>FILM SURVIVAL</span></p>
    <h1 id="survival-tally-title">{survivalText(locale, ["みんなの結果", "Everyone’s Results"])}</h1>
    <p className="survival-topic">{survivalText(locale, bracket.name)}</p>
    {!ready ? <>
      <p role="status">{tally.status === "failed"
        ? survivalText(locale, ["集計を取得できませんでした。", "The results are temporarily unavailable."])
        : survivalText(locale, ["集計を読み込み中…", "Loading the results…"])}</p>
      {tally.status === "failed" && <button type="button" className="back" onClick={() => setRetry(value => value + 1)}>
        {survivalText(locale, ["再試行", "Try again"])}</button>}
    </> : <>
      <p className="survival-summary">{survivalText(locale, [`${ready.total}人が最後の1本まで選びました。`, `${ready.total} ${ready.total === 1 ? "player has" : "players have"} played to the end.`])}</p>
      <h2 className="survival-subhead">{survivalText(locale, ["最後に残った作品", "Last film standing"])}</h2>
      <ol className="survival-ranking">
        {survivalChampionRanking(bracket, ready).map(({ film, count }) => <li key={film.id}>
          <SurvivalPoster film={film} locale={locale} size="w92" className="survival-ranking-poster" />
          <span className="survival-ranking-title">{survivalText(locale, film.title)}<small>{film.year}</small></span>
          <span className="survival-ranking-count">{percent(count, ready.total)}%<small>{survivalText(locale, [`${count}人`, `${count}`])}</small></span>
          <span className="survival-ranking-bar" aria-hidden="true"><i style={{ width: `${percent(count, ready.total)}%` }} /></span>
        </li>)}
      </ol>
      <h2 className="survival-subhead">{survivalText(locale, ["1回戦の対決", "First-round matches"])}</h2>
      <p className="fine-print">{survivalText(locale, [
        "1回戦の組み合わせは全員共通です。どちらを残したかの割合です。",
        "Everyone meets the same first-round pairs. These are the shares of players who kept each film.",
      ])}</p>
      <ul className="survival-openers">
        {survivalOpeningMatches(bracket, ready).map(({ a, b, aCount, bCount }) => {
          const votes = aCount + bCount;
          const aShare = percent(aCount, votes);
          return <li key={a.id}>
            <div className="survival-opener-films">
              <span>{survivalText(locale, a.title)}</span>
              <span>{survivalText(locale, b.title)}</span>
            </div>
            {votes ? <div className="survival-split">
              <span style={{ width: `${aShare}%` }}>{aShare}%</span>
              <span style={{ width: `${100 - aShare}%` }}>{100 - aShare}%</span>
            </div> : <p className="fine-print">{survivalText(locale, ["まだ記録がありません。", "No picks yet."])}</p>}
          </li>;
        })}
      </ul>
    </>}
    <p className="fine-print">{survivalText(locale, [
      "最後まで選んだ回だけを集計しています。作品情報・ポスターはTMDBのものです。",
      "Only finished runs are counted. Film details and posters are from TMDB.",
    ])}</p>
    <Link className="primary survival-wide" href={courtNewLocation("/survival", locale, judge)}>
      {survivalText(locale, ["自分も選ぶ", "Play"])}<span aria-hidden="true">→</span></Link>
    <Link className="back" href={courtLocation("/", locale, judge)}>{survivalText(locale, ["← トップに戻る", "← Home"])}</Link>
  </section>;
}

export function SurvivalTallyView({ bracketId, judge }: { bracketId: string; judge: CourtJudge }) {
  return <CourtShell judge={judge}><SurvivalTallyBody bracketId={bracketId} judge={judge} /></CourtShell>;
}
