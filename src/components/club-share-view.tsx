"use client";

import Link from "next/link";
import { clubMembers, clubText } from "@/lib/club";
import type { ClubShare } from "@/lib/club-share";
import { courtLocation, courtNewLocation, type CourtJudge } from "@/lib/court-judge";
import { useLanguage } from "./language-provider";
import { ClubArt, ClubCard, ClubHabits } from "./club-card";
import { CourtShell } from "./court-shell";

export function ClubShareView({ share }: { share: ClubShare | null }) {
  const { locale } = useLanguage();
  const judge: CourtJudge = share?.judge ?? "cat";
  return <CourtShell judge={judge}>
    <section className="court-flow court-result">
      {share ? <ClubCard id={share.id} score={share.score} locale={locale} heading /> : <article className="court-paper">
        <ClubArt pose="hug" />
        <h1>{clubText(locale, ["会員証が見つかりません", "Membership card unavailable"])}</h1>
        <p>{clubText(locale, ["映画コレクター重症度診断で、自分の会員証を作れます。", "You can make your own card with the Film Collector Severity Check."])}</p>
      </article>}
      {share?.axes && <ClubHabits axes={share.axes} deciding={clubMembers[share.id].pair ?? []} locale={locale} />}
      <Link href={courtNewLocation("/club", locale, judge)} className="primary court-wide">
        {clubText(locale, ["自分の会員証を作る", "Get your own card"])} <span aria-hidden="true">↗</span>
      </Link>
      <Link href={courtLocation("/", locale, judge)} className="back">{clubText(locale, ["← トップに戻る", "← Home"])}</Link>
    </section>
  </CourtShell>;
}
