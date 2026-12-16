"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { BASE_PATH } from "@/lib/base-path";
import { clubAxes, clubAxisNames, clubMembers, clubText, type ClubAxis, type ClubMemberId, type ClubPose, type ClubResult } from "@/lib/club";
import { courtLocation, type CourtJudge } from "@/lib/court-judge";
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

export function ClubModes({ current, locale }: { current: "quick" | "maniac" | "results"; locale: Locale }) {
  const judge = useCourtJudge();
  const modes = [
    { key: "quick", path: "/club", name: ["簡易版", "Quick"], size: ["全10問", "10 questions"] },
    { key: "maniac", path: "/club/maniac", name: ["マニアック版", "Maniac"], size: ["全12問＋追加最大3問", "12 + up to 3 tie-breakers"] },
    { key: "results", path: "/club/results", name: ["みんなの診断結果", "Everyone’s results"] },
  ] as const;
  return <nav className="club-modes" aria-label={clubText(locale, ["映画コレクター重症度診断", "Film Collector Severity Check"])}>
    {modes.map(mode => {
      const label = <><strong>{clubText(locale, mode.name)}</strong>{"size" in mode && <small>{clubText(locale, mode.size)}</small>}</>;
      return mode.key === current
        ? <span key={mode.key} aria-current="page">{label}</span>
        : <Link key={mode.key} href={courtLocation(mode.path, locale, judge)}>{label}</Link>;
    })}
  </nav>;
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
      <strong>{clubText(locale, ["映画収集家会員証", "Film Collectors Club"])}</strong>
      <span className="club-number">No. {id}</span>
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

export function ClubHabits({ axes, deciding, locale, children }: {
  axes: ClubResult["axes"];
  deciding: readonly ClubAxis[];
  locale: Locale;
  children?: ReactNode;
}) {
  return <section className="club-habits" aria-labelledby="club-habits-title">
    <h2 id="club-habits-title">{clubText(locale, ["棚のクセ", "Shelf habits"])}</h2>
    <ul>
      {clubAxes.map(axis => {
        const value = axes[axis];
        const isDeciding = deciding.includes(axis);
        return <li key={axis} data-deciding={isDeciding}>
          <span className="club-habit-name">{clubText(locale, clubAxisNames[axis])}
            {isDeciding && <em>{clubText(locale, ["決め手", "Key trait"])}</em>}</span>
          <span className="club-bar" aria-hidden="true"><span style={{ width: `${value * 25}%` }} /></span>
          <span className="club-habit-value">{value}/4</span>
        </li>;
      })}
    </ul>
    {children}
  </section>;
}
