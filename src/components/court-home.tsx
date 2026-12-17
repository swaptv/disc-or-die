"use client";

import Link from "next/link";
import { useState } from "react";
import { courtText } from "@/lib/court";
import { courtLocation, courtNewHearingLocation, courtNewLocation, type CourtJudge } from "@/lib/court-judge";
import { ClubArt } from "./club-card";
import { CourtArt } from "./court-paper";
import { CourtShell } from "./court-shell";
import { useLanguage } from "./language-provider";
import { SurvivalPoster } from "./survival-app";
import { currentSurvivalBracket } from "@/lib/survival";

export function CourtHome({ initialJudge }: { initialJudge: CourtJudge }) {
  const { locale } = useLanguage();
  const [judge, setJudge] = useState(initialJudge);

  function chooseJudge(next: CourtJudge) {
    setJudge(next);
    const url = new URL(window.location.href);
    url.searchParams.set("judge", next);
    window.history.replaceState(null, "", url);
  }

  return <CourtShell judge={judge}>
    <section className="court-home">
      <h1>{courtText(locale, ["映画を愛しすぎた人たちへ", "For people who love movies a little too much"])}<span className="red">{locale === "ja" ? "。" : "."}</span></h1>
      <fieldset className="court-judge-choice">
        <legend className="sr-only">{courtText(locale, ["案内役を選ぶ", "Choose your guide"])}</legend>
        <label><input type="radio" name="court-judge" checked={judge === "dog"} onChange={() => chooseJudge("dog")} />
          {courtText(locale, ["わたしは犬です", "I’m a dog"])}</label>
        <label><input type="radio" name="court-judge" checked={judge === "cat"} onChange={() => chooseJudge("cat")} />
          {courtText(locale, ["わたしは猫です", "I’m a cat"])}</label>
      </fieldset>
      <div className="court-covers">
        <div className="court-cover">
          <div className="court-cover-label">DOD — 001 <span>THE DISC COURT</span></div>
          <CourtArt pose="judge" priority />
          <div className="court-cover-copy">
            <h2>{courtText(locale, ["円盤購入裁判", "The Disc Court"])}</h2>
            <p>{courtText(locale, ["その一本、買う理由を述べよ。", "Tell the court why you need that disc."])}</p>
            <div className="club-cover-ctas">
              <Link className="court-cover-cta" href={courtNewHearingLocation(locale, judge)}>
                {courtText(locale, ["出廷する", "Enter the court"])}<small>{courtText(locale, ["全6問", "6 QUESTIONS"])} ↗</small>
              </Link>
              <Link className="court-cover-cta club-cover-results" href={courtLocation("/court/results", locale, judge)}>
                {courtText(locale, ["みんなの判決を見る", "See the public docket"])}<span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>
        </div>
        <div className="court-cover club-cover">
          <div className="court-cover-label">DOD — 002 <span>COLLECTORS CLUB</span></div>
          <ClubArt pose="pile" priority />
          <div className="court-cover-copy">
            <h2>{courtText(locale, ["映画コレクター重症度診断", "Film Collector Severity Check"])}</h2>
            <p>{courtText(locale, ["観るのが先か、棚が埋まるのが先か。", "Watch it first, or fill the shelf first?"])}</p>
            <div className="club-cover-ctas">
              <Link className="court-cover-cta" href={courtNewLocation("/club", locale, judge)}>
                {courtText(locale, ["簡易版", "Quick"])}<small>{courtText(locale, ["全10問", "10 QUESTIONS"])} ↗</small>
              </Link>
              <Link className="court-cover-cta club-cover-maniac" href={courtNewLocation("/club/maniac", locale, judge)}>
                {courtText(locale, ["マニアック版", "Maniac"])}<small>{courtText(locale, ["全12問＋α", "12+ QUESTIONS"])} ↗</small>
              </Link>
              <Link className="court-cover-cta club-cover-results" href={courtLocation("/club/results", locale, judge)}>
                {courtText(locale, ["みんなの診断結果を見る", "See everyone’s results"])}<span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>
        </div>
        <div className="court-cover forecast-cover">
          <div className="court-cover-label">DOD — 003 <span>DISC FORECAST</span></div>
          <ClubArt pose="hug" />
          <div className="court-cover-copy">
            <h2>{courtText(locale, ["積盤予報", "Disc Forecast"])}</h2>
            <p>{courtText(locale, ["その山、10年後は何枚？", "How big will your pile be in 10 years?"])}</p>
            <div className="club-cover-ctas">
              <Link className="court-cover-cta" href={courtLocation("/forecast", locale, judge)}>
                {courtText(locale, ["予報を見る", "Get my forecast"])}<small>{courtText(locale, ["必須3項目", "3 NUMBERS"])} ↗</small>
              </Link>
              <Link className="court-cover-cta club-cover-results" href={courtLocation("/forecast/results", locale, judge)}>
                {courtText(locale, ["みんなの積盤予報を見る", "See everyone’s forecasts"])}<span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>
        </div>
        <div className="court-cover survival-cover">
          <div className="court-cover-label">DOD — 004 <span>FILM SURVIVAL</span></div>
          <div className="survival-cover-art" aria-hidden="true">
            <SurvivalPoster film={currentSurvivalBracket.films[0]} locale={locale} size="w185" />
            <span>VS</span>
            <SurvivalPoster film={currentSurvivalBracket.films[1]} locale={locale} size="w185" />
          </div>
          <div className="court-cover-copy">
            <h2>{courtText(locale, ["映画二択サバイバル", "Film Survival"])}</h2>
            <p>{courtText(locale, ["どちらかしか残せない。", "You can only keep one."])}</p>
            <div className="club-cover-ctas">
              <Link className="court-cover-cta" href={courtNewLocation("/survival", locale, judge)}>
                {courtText(locale, currentSurvivalBracket.name)}<small>{courtText(locale, ["全15試合", "15 MATCHES"])} ↗</small>
              </Link>
              <Link className="court-cover-cta club-cover-results" href={courtLocation("/survival/results", locale, judge)}>
                {courtText(locale, ["みんなの結果を見る", "See everyone’s results"])}<span aria-hidden="true">↗</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  </CourtShell>;
}
