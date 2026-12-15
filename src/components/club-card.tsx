"use client";

import Image from "next/image";
import { BASE_PATH } from "@/lib/base-path";
import { clubMembers, clubText, type ClubMemberId, type ClubPose } from "@/lib/club";
import type { CourtJudge } from "@/lib/court-judge";
import type { Locale } from "@/lib/i18n";
import { useCourtJudge } from "./court-shell";

export function clubArtFile(judge: CourtJudge, pose: ClubPose) {
  return judge === "dog" ? `dog-${pose}.png` : `${pose}.png`;
}

export function ClubArt({ pose, priority = false }: { pose: ClubPose; priority?: boolean }) {
  const judge = useCourtJudge();
  return <Image className="court-art" src={`${BASE_PATH}/club/${clubArtFile(judge, pose)}`} width={384} height={384}
    alt="" loading={priority ? "eager" : "lazy"} unoptimized />;
}

export function ClubCard({
  id, score, locale, animate = false, heading = false,
}: {
  id: ClubMemberId; score: number; locale: Locale; animate?: boolean; heading?: boolean;
}) {
  const member = clubMembers[id];
  const Title = heading ? "h1" : "p";
  return <article className="court-paper club-card" data-animate={animate}>
    <header className="court-paper-label">
      <strong>{clubText(locale, ["円盤収集家会員証", "Disc Collectors Club"])}</strong>
      <span className="club-number">No. {id} / 12</span>
    </header>
    <div className="club-card-figure">
      <ClubArt pose={member.pose} />
      <p className="club-score">
        <small>{clubText(locale, ["重症度", "Severity"])}</small>
        <strong>{score}<span>%</span></strong>
      </p>
    </div>
    <Title className="club-title" tabIndex={heading ? -1 : undefined} data-club-focus={heading || undefined}>
      {clubText(locale, member.title)}
    </Title>
    <p className="court-remark">{clubText(locale, member.line)}</p>
    <footer className="court-paper-footer"><strong>DISC / OR DIE®</strong><span className="court-barcode" aria-hidden="true" /></footer>
  </article>;
}
