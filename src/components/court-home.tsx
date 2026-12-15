"use client";

import Link from "next/link";
import { useState } from "react";
import { courtText } from "@/lib/court";
import { courtLocation, type CourtJudge } from "@/lib/court-judge";
import { ClubArt } from "./club-card";
import { CourtArt } from "./court-paper";
import { CourtShell } from "./court-shell";
import { useLanguage } from "./language-provider";

export function CourtHome({ initialJudge }: { initialJudge: CourtJudge }) {
  const { locale } = useLanguage();
  const [judge, setJudge] = useState(initialJudge);

  function chooseJudge(next: CourtJudge) {
    setJudge(next);
    const url = new URL(window.location.href);
    if (next === "dog") url.searchParams.set("judge", next);
    else url.searchParams.delete("judge");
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
        <Link className="court-cover" href={courtLocation("/court", locale, judge)}>
          <div className="court-cover-label">DOD — 001 <span>THE DISC COURT</span></div>
          <CourtArt pose="judge" priority />
          <div className="court-cover-copy">
            <h2>{courtText(locale, ["円盤購入裁判", "The Disc Court"])}</h2>
            <p>{courtText(locale, ["その一本、買う理由を述べよ。", "Tell the court why you need that disc."])}</p>
            <span className="court-cover-cta">{courtText(locale, ["出廷する", "Enter the court"])}<small>{courtText(locale, ["全6問", "6 QUESTIONS"])} ↗</small></span>
          </div>
        </Link>
        <Link className="court-cover club-cover" href={courtLocation("/club", locale, judge)}>
          <div className="court-cover-label">DOD — 002 <span>COLLECTORS CLUB</span></div>
          <ClubArt pose="pile" priority />
          <div className="court-cover-copy">
            <h2>{courtText(locale, ["映画コレクター重症度診断", "Film Collector Severity Check"])}</h2>
            <p>{courtText(locale, ["観るのが先か、棚が埋まるのが先か。", "Watch it first, or fill the shelf first?"])}</p>
            <span className="court-cover-cta">{courtText(locale, ["診断する", "Take the test"])}<small>{courtText(locale, ["全10問", "10 QUESTIONS"])} ↗</small></span>
          </div>
        </Link>
        <Link className="court-cover forecast-cover" href={courtLocation("/forecast", locale, judge)}>
          <div className="court-cover-label">DOD — 003 <span>DISC FORECAST</span></div>
          <ClubArt pose="hug" />
          <div className="court-cover-copy">
            <h2>{courtText(locale, ["積盤予報", "Disc Forecast"])}</h2>
            <p>{courtText(locale, ["その山、10年後は何枚？", "How big will your pile be in 10 years?"])}</p>
            <span className="court-cover-cta">{courtText(locale, ["予報を見る", "Get my forecast"])}<small>{courtText(locale, ["必須3項目", "3 NUMBERS"])} ↗</small></span>
          </div>
        </Link>
      </div>
    </section>
  </CourtShell>;
}
