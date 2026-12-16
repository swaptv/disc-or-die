"use client";

import Image from "next/image";
import { BASE_PATH } from "@/lib/base-path";
import { courtJudgeFile } from "@/lib/court-judge";
import { courtFilmLabel } from "@/lib/court-share";
import { courtText, courtVerdicts, type CourtDialogue, type JudgePose, type VerdictId } from "@/lib/court";
import type { Locale } from "@/lib/i18n";
import { useCourtJudge } from "./court-shell";

export function CourtArt({ pose, priority = false }: { pose: JudgePose; priority?: boolean }) {
  const judge = useCourtJudge();
  return <Image className="court-art" src={`${BASE_PATH}/court/${courtJudgeFile(judge, pose)}`} width={384} height={384}
    alt="" loading={priority ? "eager" : "lazy"} unoptimized />;
}

/** The judge speaking. `live` (or `contempt`) announces a line that appears in response to the visitor. */
export function CourtSpeech({ text, pose, locale, contempt = false, live = false }: {
  text: CourtDialogue; pose: JudgePose; locale: Locale; contempt?: boolean; live?: boolean;
}) {
  return <div className={contempt ? "court-speech court-contempt" : "court-speech"} role={contempt || live ? "status" : undefined}>
    <CourtArt pose={pose} />
    <p lang={locale}>{locale === "ja" ? text[0].map(phrase => <span className="court-phrase" key={phrase}>{phrase}</span>) : text[1]}</p>
  </div>;
}

export function CourtPaper({
  id, title, locale, animate = false, heading = false,
}: {
  id: VerdictId; title: string | null; locale: Locale; animate?: boolean; heading?: boolean;
}) {
  const verdict = courtVerdicts[id];
  const Stamp = heading ? "h1" : "span";
  return <article className="court-paper">
    <header className="court-paper-label">
      <strong>{courtText(locale, ["円盤購入裁判所", "The Disc Court"])}</strong>
      <span>{courtText(locale, ["判決書", "Verdict"])}</span>
    </header>
    <div className="court-paper-figure">
      <CourtArt pose={verdict.pose} />
      <Stamp className="court-stamp" data-animate={animate} tabIndex={heading ? -1 : undefined}>
        {courtText(locale, verdict.stamp)}
      </Stamp>
    </div>
    <p className="court-paper-title">{courtFilmLabel(title, locale)}</p>
    <p className="court-order">{courtText(locale, verdict.order)}</p>
    <p className="court-remark">{courtText(locale, verdict.remark)}</p>
    <footer className="court-paper-footer"><strong>DISC / OR DIE®</strong><span className="court-barcode" aria-hidden="true" /></footer>
  </article>;
}
