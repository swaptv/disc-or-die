"use client";

import Link from "next/link";
import { clubText } from "@/lib/club";
import type { ManiacShare } from "@/lib/club-maniac-share";
import { courtLocation, courtNewLocation, type CourtJudge } from "@/lib/court-judge";
import { useLanguage } from "./language-provider";
import { ClubArt } from "./club-card";
import { ManiacCard, ManiacHabits } from "./club-maniac-card";
import { CourtShell } from "./court-shell";

export function ClubManiacShareView({ share }: { share: ManiacShare | null }) {
  const { locale } = useLanguage();
  const judge: CourtJudge = share?.judge ?? "cat";
  return <CourtShell judge={judge}>
    <section className="court-flow court-result">
      {share ? <ManiacCard ids={share.ids} score={share.score} locale={locale} heading /> : <article className="court-paper">
        <ClubArt pose="hug" />
        <h1>{clubText(locale, ["会員証が見つかりません", "Membership card unavailable"])}</h1>
        <p>{clubText(locale, ["映画コレクター重症度診断のマニアック版で、自分の会員証を作れます。", "You can make your own card with the Maniac Edition of the Film Collector Severity Check."])}</p>
      </article>}
      {share?.points && <ManiacHabits ids={share.ids} points={share.points} locale={locale} />}
      <Link href={courtNewLocation("/club/maniac", locale, judge)} className="primary court-wide">
        {clubText(locale, ["マニアック版で診断する", "Take the Maniac Edition"])} <span aria-hidden="true">↗</span>
      </Link>
      <Link href={courtNewLocation("/club", locale, judge)} className="secondary court-wide">
        {clubText(locale, ["簡易版（全10問）で診断する", "Take the quick check (10 questions)"])}
      </Link>
      <Link href={courtLocation("/", locale, judge)} className="back">{clubText(locale, ["← トップに戻る", "← Home"])}</Link>
    </section>
  </CourtShell>;
}
