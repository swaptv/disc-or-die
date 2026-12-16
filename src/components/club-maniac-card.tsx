"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { BASE_PATH } from "@/lib/base-path";
import { clubText } from "@/lib/club";
import { maniacArtFile, maniacMembers, maniacRanking, type ManiacId, type ManiacScores } from "@/lib/club-maniac";
import type { Locale } from "@/lib/i18n";
import { useCourtJudge } from "./court-shell";

/** Drawn area of each 512px illustration (x, y, width, height), padded slightly, for views that crop the empty margin. */
const maniacArtBounds: Record<string, readonly [number, number, number, number]> = {
  "01-archive-cat": [69, 82, 410, 370],
  "01-archive-dog": [32, 81, 419, 393],
  "02-rebuyer-cat": [8, 77, 495, 378],
  "02-rebuyer-dog": [24, 101, 480, 347],
  "03-specs-cat": [25, 34, 463, 454],
  "03-specs-dog": [37, 72, 437, 385],
  "04-rescue-cat": [53, 42, 398, 452],
  "04-rescue-dog": [58, 72, 397, 410],
  "05-stack-cat": [62, 31, 385, 473],
  "05-stack-dog": [11, 62, 478, 425],
  "06-extras-cat": [9, 85, 495, 373],
  "06-extras-dog": [10, 58, 494, 414],
  "07-sale-cat": [75, 12, 359, 490],
  "07-sale-dog": [51, 27, 378, 463],
  "08-imports-cat": [10, 51, 482, 454],
  "08-imports-dog": [13, 66, 487, 420],
  "09-steelbook-cat": [10, 73, 502, 368],
  "09-steelbook-dog": [8, 92, 496, 372],
  "10-inserts-cat": [47, 32, 419, 462],
  "10-inserts-dog": [50, 36, 411, 471],
  "11-selective-cat": [50, 73, 425, 389],
  "11-selective-dog": [38, 116, 429, 321],
  "12-shelf-cat": [33, 30, 445, 473],
  "12-shelf-dog": [20, 30, 468, 478]
};

export function ManiacArt({ id, priority = false, cropped = false }: { id: ManiacId; priority?: boolean; cropped?: boolean }) {
  const judge = useCourtJudge();
  const image = <Image className="court-art" src={`${BASE_PATH}/${maniacArtFile(id, judge)}`} width={512} height={512}
    alt="" loading={priority ? "eager" : "lazy"} unoptimized />;
  const bounds = cropped ? maniacArtBounds[`${maniacMembers[id].art}-${judge}`] : undefined;
  if (!bounds) return image;
  const [x, y, width, height] = bounds;
  return <span className="maniac-art-crop" style={{
    "--crop-ratio": width / height, "--crop-x": `${-x / width * 100}%`, "--crop-y": `${-y / height * 100}%`,
    "--crop-scale": `${512 / width * 100}%`,
  } as CSSProperties}>{image}</span>;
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
    {ids.includes("12") && <p className="fine-print">{clubText(locale, [
      "映画棚そのものは、幅広い「まさに私」と棚の増設もいとわない回答で決まる特別枠です。棒は、それ以外の称号の点です。",
      "The Shelf Itself is a special title for broad “That's so me” answers plus a willingness to add shelves. The bars show your other titles.",
    ])}</p>}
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
