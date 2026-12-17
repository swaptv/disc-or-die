"use client";

import Link from "next/link";
import { courtLocation, courtNewLocation } from "@/lib/court-judge";
import { survivalBrackets, survivalFilm, survivalText, survivalWinsText, type SurvivalShare } from "@/lib/survival";
import { CourtShell } from "./court-shell";
import { useLanguage } from "./language-provider";
import { SurvivalPoster } from "./survival-app";

export function SurvivalShareView({ share }: { share: SurvivalShare | null }) {
  const { locale } = useLanguage();
  const bracket = share ? survivalBrackets[share.bracket] : null;
  const champion = share && bracket ? survivalFilm(bracket, share.champion) : null;
  const runnerUp = share && bracket ? survivalFilm(bracket, share.runnerUp) : null;
  return <CourtShell judge="cat">
    <section className="survival-flow survival-result">
      {bracket && champion && runnerUp ? <>
        <p className="survival-kicker">{survivalText(locale, ["映画二択サバイバル", "Film Survival"])} / {survivalText(locale, bracket.name)}</p>
        <div className="survival-champion">
          <SurvivalPoster film={champion} locale={locale} size="w500" />
          <div>
            <p className="survival-label">{survivalText(locale, ["最後に残った1本", "The last film standing"])}</p>
            <h1>{survivalText(locale, champion.title)}</h1>
            <p className="survival-choice-year">{champion.year}</p>
            <p className="survival-streak">{survivalText(locale, [`${survivalWinsText(locale, share!.wins)}で生き残りました`, `Survived with ${survivalWinsText(locale, share!.wins)}`])}</p>
            <p className="survival-final">{survivalText(locale, [
              `最後に『${survivalText(locale, runnerUp.title)}』を消しました。`,
              `The last one let go: “${survivalText(locale, runnerUp.title)}”.`,
            ])}</p>
          </div>
        </div>
      </> : <>
        <h1>{survivalText(locale, ["結果が見つかりません", "Result unavailable"])}</h1>
        <p>{survivalText(locale, ["映画二択サバイバルで、最後の1本を選べます。", "Pick your own last film standing in Film Survival."])}</p>
      </>}
      <Link className="primary survival-wide" href={courtNewLocation("/survival", locale, "cat")}>
        {survivalText(locale, ["自分も選ぶ", "Pick your own"])}<span aria-hidden="true">→</span></Link>
      <Link className="back" href={courtLocation("/survival/results", locale, "cat")}>{survivalText(locale, ["みんなの結果を見る", "See everyone’s results"])} ↗</Link>
    </section>
  </CourtShell>;
}
