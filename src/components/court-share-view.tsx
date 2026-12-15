"use client";

import Link from "next/link";
import { courtText } from "@/lib/court";
import type { CourtShare } from "@/lib/court-share";
import { courtLocation } from "@/lib/court-judge";
import { useLanguage } from "./language-provider";
import { CourtArt, CourtPaper } from "./court-paper";
import { CourtShell } from "./court-shell";

export function CourtShareView({ share, title }: { share: CourtShare | null; title: string | null }) {
  const { locale } = useLanguage();
  const judge = share?.judge ?? "cat";
  const query = new URLSearchParams({ lang: locale });
  if (judge === "dog") query.set("judge", judge);
  let cta = courtText(locale, ["自分の一本を審理する", "Put your own film on trial"]);
  if (share?.tmdb && title) {
    query.set("tmdb", share.tmdb);
    cta = courtText(locale, ["同じ映画を審理する", "Put this film on trial"]);
  } else if (share?.title) {
    query.set("title", share.title);
    cta = courtText(locale, ["この題名で審理する", "Use this title in court"]);
  }
  return <CourtShell judge={judge}>
    <section className="court-flow court-result">
      {share ? <CourtPaper id={share.id} title={title} locale={locale} heading /> : <article className="court-paper">
        <CourtArt pose="judge" />
        <h1>{courtText(locale, ["判決書が見つかりません", "Verdict unavailable"])}</h1>
        <p>{courtText(locale, ["映画購入裁判で、新しい審理を始められます。", "You can open a new hearing in the Disc Court."])}</p>
      </article>}
      <Link href={`/court?${query}`} className="primary court-wide">{cta} <span aria-hidden="true">↗</span></Link>
      <Link href={courtLocation("/", locale, judge)} className="back">{courtText(locale, ["← トップに戻る", "← Home"])}</Link>
    </section>
  </CourtShell>;
}
