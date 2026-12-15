"use client";

import Link from "next/link";
import { courtText } from "@/lib/court";
import { CourtArt } from "./court-paper";
import { CourtShell } from "./court-shell";
import { useLanguage } from "./language-provider";

export function CourtHome() {
  const { locale } = useLanguage();
  return <CourtShell>
    <section className="court-home">
      <h1>{courtText(locale, ["映画を愛しすぎた人たちへ", "For people who love movies a little too much"])}<span className="red">{locale === "ja" ? "。" : "."}</span></h1>
      <Link className="court-cover" href={`/court?lang=${locale}`}>
        <div className="court-cover-label">THE DISC COURT</div>
        <CourtArt pose="judge" priority />
        <div className="court-cover-copy">
          <h2>{courtText(locale, ["映画購入裁判", "The Disc Court"])}</h2>
          <p>{courtText(locale, ["その一本、買う理由を述べよ。", "Tell the court why you need that disc."])}</p>
          <span className="court-cover-cta">{courtText(locale, ["出廷する", "Enter the court"])}<small>{courtText(locale, ["全6問", "6 QUESTIONS"])} ↗</small></span>
        </div>
      </Link>
    </section>
  </CourtShell>;
}
