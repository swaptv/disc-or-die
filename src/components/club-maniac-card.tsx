"use client";

import Image from "next/image";
import { BASE_PATH } from "@/lib/base-path";
import { clubText } from "@/lib/club";
import { maniacArtFile, maniacMembers, type ManiacId } from "@/lib/club-maniac";
import type { Locale } from "@/lib/i18n";
import { useCourtJudge } from "./court-shell";

export function ManiacArt({ id, priority = false }: { id: ManiacId; priority?: boolean }) {
  const judge = useCourtJudge();
  return <Image className="court-art" src={`${BASE_PATH}/${maniacArtFile(id, judge)}`} width={512} height={512}
    alt="" loading={priority ? "eager" : "lazy"} unoptimized />;
}

/** The maniac edition card. Tied titles share one card, each with its own picture and description. */
function Severity({ score, locale }: { score: number; locale: Locale }) {
  return <p className="club-score">
    <small>{clubText(locale, ["重症度", "Severity"])}</small>
    <strong>{score}<span>%</span></strong>
  </p>;
}

export function ManiacCard({ ids, score, locale, animate = false, heading = false }: {
  ids: readonly ManiacId[]; score?: number; locale: Locale; animate?: boolean; heading?: boolean;
}) {
  const Title = heading ? "h1" : "p";
  const single = ids.length === 1;
  const titleProps = { tabIndex: heading ? -1 : undefined, "data-club-focus": heading || undefined };
  return <article className="court-paper club-card maniac-card" data-animate={animate} data-count={ids.length}>
    <header className="court-paper-label">
      <strong>{clubText(locale, ["映画収集家会員証", "Film Collectors Club"])}<span className="maniac-badge">{clubText(locale, ["マニアック版", "MANIAC"])}</span></strong>
      <span className="club-number">No. {ids.join(" × ")}</span>
    </header>
    {single ? <>
      {score === undefined
        ? <div className="maniac-figure"><ManiacArt id={ids[0]} priority={heading} /></div>
        : <div className="club-card-figure maniac-score-figure"><ManiacArt id={ids[0]} priority={heading} /><Severity score={score} locale={locale} /></div>}
      <Title className="club-title" {...titleProps}>{clubText(locale, maniacMembers[ids[0]].title)}</Title>
      <p className="court-remark">{clubText(locale, maniacMembers[ids[0]].line)}</p>
    </> : <>
      <Title className="club-title maniac-joint-title" {...titleProps}>
        {ids.map((id, index) => <span key={id}>{index > 0 && <span className="red">× </span>}{clubText(locale, maniacMembers[id].title)}</span>)}
      </Title>
      <p className="maniac-tie-note">{clubText(locale, ["追加質問でも決着がつかず、称号を併記しています。", "Even the tie-breakers couldn't split these, so you hold them together."])}</p>
      {score !== undefined && <div className="maniac-score-row"><Severity score={score} locale={locale} /></div>}
      <ul className="maniac-entries">
        {ids.map(id => <li key={id}>
          <ManiacArt id={id} priority={heading} />
          <div>
            <span className="club-number">No. {id}</span>
            <strong>{clubText(locale, maniacMembers[id].title)}</strong>
            <p className="court-remark">{clubText(locale, maniacMembers[id].line)}</p>
          </div>
        </li>)}
      </ul>
    </>}
    <footer className="court-paper-footer"><strong>DISC / OR DIE®</strong><span className="court-barcode" aria-hidden="true" /></footer>
  </article>;
}
