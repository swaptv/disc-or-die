"use client";

import Link from "next/link";
import { clubText } from "@/lib/club";
import type { ClubShare } from "@/lib/club-share";
import { courtLocation, type CourtJudge } from "@/lib/court-judge";
import { useLanguage } from "./language-provider";
import { ClubArt, ClubCard } from "./club-card";
import { CourtShell } from "./court-shell";

export function ClubShareView({ share }: { share: ClubShare | null }) {
  const { locale } = useLanguage();
  const judge: CourtJudge = share?.judge ?? "cat";
  return <CourtShell judge={judge}>
    <section className="court-flow court-result">
      {share ? <ClubCard id={share.id} score={share.score} locale={locale} heading /> : <article className="court-paper">
        <ClubArt pose="hug" />
        <h1>{clubText(locale, ["会員証が見つかりません", "Membership card unavailable"])}</h1>
        <p>{clubText(locale, ["円盤コレクター重症度診断で、自分の会員証を作れます。", "You can make your own card with the Disc Collector Severity Check."])}</p>
      </article>}
      <Link href={courtLocation("/club", locale, judge)} className="primary court-wide">
        {clubText(locale, ["自分の会員証を作る", "Get your own card"])} <span aria-hidden="true">↗</span>
      </Link>
      <Link href={courtLocation("/", locale, judge)} className="back">{clubText(locale, ["← トップに戻る", "← Home"])}</Link>
    </section>
  </CourtShell>;
}
