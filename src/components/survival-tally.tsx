"use client";

import Link from "next/link";
import { useState } from "react";
import { courtLocation, courtNewLocation, type CourtJudge } from "@/lib/court-judge";
import { survivalBrackets, survivalChampionRanking, survivalSplitPairs, survivalSurvivalRates, survivalText } from "@/lib/survival";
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
      <h2 className="survival-subhead">{survivalText(locale, ["生存率", "Survival rate"])}</h2>
      <p className="fine-print">{survivalText(locale, [
        "登場順は人によって違うので、対戦したときに残された割合で比べています。",
        "Everyone meets the films in a different order, so films are compared by how often they were kept when they met another.",
      ])}</p>
      <ol className="survival-ranking">
        {survivalSurvivalRates(bracket, ready).map(({ film, wins, matches }) => <li key={film.id}>
          <SurvivalPoster film={film} locale={locale} size="w92" className="survival-ranking-poster" />
          <span className="survival-ranking-title">{survivalText(locale, film.title)}<small>{film.year}</small></span>
          <span className="survival-ranking-count">{matches ? `${percent(wins, matches)}%` : "—"}
            <small>{survivalText(locale, [`${wins}勝${matches - wins}敗`, `${wins}–${matches - wins}`])}</small></span>
          <span className="survival-ranking-bar" aria-hidden="true"><i style={{ width: `${percent(wins, matches)}%` }} /></span>
        </li>)}
      </ol>
      <h2 className="survival-subhead">{survivalText(locale, ["意見が割れた対決", "Most divided matchups"])}</h2>
      {(() => {
        const pairs = survivalSplitPairs(bracket, ready);
        return pairs.length ? <ul className="survival-openers">
          {pairs.map(({ a, b, aCount, bCount }) => {
            const aShare = percent(aCount, aCount + bCount);
            return <li key={`${a.id}-${b.id}`}>
              <div className="survival-opener-films">
                <span>{survivalText(locale, a.title)}</span>
                <span>{survivalText(locale, b.title)}</span>
              </div>
              <div className="survival-split">
                <span style={{ width: `${aShare}%` }}>{aShare}%</span>
                <span style={{ width: `${100 - aShare}%` }}>{100 - aShare}%</span>
              </div>
              <p className="survival-opener-votes">{survivalText(locale, [`${aCount + bCount}人`, `${aCount + bCount} players`])}</p>
            </li>;
          })}
        </ul> : <p className="fine-print">{survivalText(locale, [
          "同じ組み合わせを2人以上が選ぶと、ここに表示します。",
          "Matchups appear here once two or more players have met the same pair.",
        ])}</p>;
      })()}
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
