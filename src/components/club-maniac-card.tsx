"use client";

import Image from "next/image";
import { BASE_PATH } from "@/lib/base-path";
import { clubText } from "@/lib/club";
import { maniacArtFile, maniacMembers, maniacRanking, type ManiacId, type ManiacScores } from "@/lib/club-maniac";
import type { Locale } from "@/lib/i18n";
import { useCourtJudge } from "./court-shell";

export function ManiacArt({ id, priority = false }: { id: ManiacId; priority?: boolean }) {
  const judge = useCourtJudge();
  return <Image className="court-art" src={`${BASE_PATH}/${maniacArtFile(id, judge)}`} width={512} height={512}
    alt="" loading={priority ? "eager" : "lazy"} unoptimized />;
}

/** “Closest titles”: the result and the next-highest titles by points, out of 8. */
export function ManiacHabits({ ids, points, locale }: { ids: readonly ManiacId[]; points: ManiacScores; locale: Locale }) {
  return <section className="club-habits maniac-habits" aria-labelledby="maniac-habits-title">
    <h2 id="maniac-habits-title">{clubText(locale, ["近い称号", "Closest titles"])}</h2>
    <ul>
      {maniacRanking(points, ids).map(({ id, score, chosen, tied }) => <li key={id} data-deciding={chosen}>
        <span className="club-habit-name">{clubText(locale, maniacMembers[id].title)}
          {chosen && <em>{clubText(locale, ["決定", "Your title"])}</em>}
          {tied && <em className="maniac-tied">{clubText(locale, ["同点", "Tied"])}</em>}</span>
        <span className="club-bar" aria-hidden="true"><span style={{ width: `${score * 12.5}%` }} /></span>
        <span className="club-habit-value">{score}/8</span>
      </li>)}
    </ul>
    <p className="fine-print">{ids.includes("12")
      ? clubText(locale, ["映画棚そのものは、幅広い「まさに私」と棚の増設もいとわない回答で決まる特別枠です。棒は、それ以外の称号の点です。",
        "The Shelf Itself is a special title for broad “That's so me” answers plus a willingness to add shelves. The bars show your other titles."])
      : clubText(locale, ["各称号の点は、その称号の主な質問（2倍）と関連する2問の合計です（8点満点）。同点の称号は追加質問で決めています。",
        "Each title scores its main question (counted twice) plus two related questions, out of 8. Titles level on points were settled by the tie-breakers."])}</p>
  </section>;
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
