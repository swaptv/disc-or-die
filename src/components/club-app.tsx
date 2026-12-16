"use client";

import { trackResult } from "@/lib/analytics";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  clubChoices, clubNote, clubQuestions, clubReaction, clubText, evaluateClub,
  type ClubAnswer, type ClubAnswers, type ClubResult,
} from "@/lib/club";
import { clubImagePath, clubPost, clubShareParams, type ClubShare } from "@/lib/club-share";
import type { QuickSubmission } from "@/lib/club-results";
import { nextClubAttempt, readQuickClubSession, saveClubSession } from "@/lib/club-session";
import { courtLocation, courtNewHearingLocation, courtNewLocation, type CourtJudge } from "@/lib/court-judge";
import { siteOrigin } from "@/lib/court-share";
import { BASE_PATH } from "@/lib/base-path";
import type { Locale } from "@/lib/i18n";
import { copyText } from "@/lib/copy-text";
import { ClubArt, ClubCard, ClubHabits, ClubModes } from "./club-card";
import { ImageShareButton } from "./court-result";
import { useCourtJudge } from "./court-shell";
import { ClubSessionShell, useDropFreshParam } from "./club-session-shell";
import { ClubStats } from "./club-stats";
import { Film30Banner } from "./film30-banner";
import { useLanguage } from "./language-provider";

const total = clubQuestions.length;

function ClubSpeech({ step, answers, locale }: { step: number; answers: ClubAnswers; locale: Locale }) {
  const { text, pose } = clubReaction(step, answers);
  return <div className="court-speech">
    <ClubArt pose={pose} />
    <p lang={locale}>{clubText(locale, text)}</p>
  </div>;
}

function ClubQuestion({ step, answers, onAnswer, onBack }: {
  step: number; answers: ClubAnswers; onAnswer: (value: ClubAnswer, pointer: boolean) => void; onBack: () => void;
}) {
  const { locale } = useLanguage();
  const question = clubQuestions[step];
  const label = clubText(locale, ["質問", "Question"]);
  return <section className="court-flow">
    {step === 0 && <ClubModes current="quick" locale={locale} />}
    {step === 0 && <p className="club-lead">{clubText(locale, ["直感でどうぞ。全10問で、あなたの会員証を発行します。", "Go with your gut. Ten questions, and we'll issue your membership card."])}</p>}
    <div className="court-progress club-progress">
      <span>{String(step + 1).padStart(2, "0")} / {total}</span>
      <div className="club-spines" role="progressbar" aria-label={label} aria-valuemin={1} aria-valuemax={total} aria-valuenow={step + 1}
        aria-valuetext={clubText(locale, [`${total}問中${step + 1}問目`, `Question ${step + 1} of ${total}`])}>
        {clubQuestions.map((_, index) => <span key={index} data-answered={answers[index] !== undefined} data-current={index === step} />)}
      </div>
    </div>
    <ClubSpeech step={step} answers={answers} locale={locale} />
    <h1 className="court-question-title" data-club-focus tabIndex={-1}>{clubText(locale, question.title)}</h1>
    <div className="answers court-answers">
      {clubChoices.map(({ value, label: option }, index) => <button type="button" key={`${step}-${value}`} className="answer" aria-pressed={answers[step] === value}
        onClick={event => onAnswer(value, event.detail > 0)}>
        <span className="answer-letter" aria-hidden="true">{"ABC"[index]}</span><span>{clubText(locale, option)}</span>
      </button>)}
    </div>
    <button type="button" className="back" onClick={onBack}>← {step === 0
      ? clubText(locale, ["表紙に戻る", "Back to the covers"])
      : clubText(locale, ["前の質問に戻る", "Previous question"])}</button>
  </section>;
}

export function ClubShareDialog({ query, post, portrait, note, children }: {
  query: URLSearchParams; post: string; portrait: string; note: string; children: ReactNode;
}) {
  const { locale } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [origin, setOrigin] = useState(siteOrigin);
  const [copied, setCopied] = useState<"done" | "failed" | false>(false);
  const [open, setOpen] = useState(false);
  const publicUrl = `${origin}${BASE_PATH}/share?${query}`;
  const xUrl = `https://twitter.com/intent/tweet?${new URLSearchParams({ text: post, url: publicUrl })}`;

  async function copy() {
    setCopied(await copyText(publicUrl) ? "done" : "failed");
  }

  return <>
    <button type="button" className="primary court-wide" ref={trigger} onClick={() => {
      setOrigin(window.location.origin);
      setCopied(false);
      setOpen(true);
      dialog.current?.showModal();
    }}>{clubText(locale, ["会員証を共有する", "Share your card"])} <span aria-hidden="true">↗</span></button>
    <dialog className="court-dialog" ref={dialog} aria-labelledby="club-share-title" onClose={() => { setOpen(false); trigger.current?.focus(); }}>
      <form method="dialog">
        <button type="submit" className="court-dialog-close">{clubText(locale, ["閉じる", "Close"])}</button>
      </form>
      <h2 id="club-share-title">{clubText(locale, ["共有する会員証", "Your card to share"])}</h2>
      <p className="fine-print">{note}</p>
      {children}
      <p className="court-post">{post}</p>
      <div className="court-share-actions">
        <a href={xUrl} className="primary" target="_blank" rel="noopener noreferrer">{clubText(locale, ["Xで投稿", "Post on X"])} ↗</a>
        <a href={portrait} className="secondary" download="disc-or-die-club.png" target="_blank" rel="noopener">{clubText(locale, ["画像を保存", "Save image"])}</a>
        <button type="button" className="secondary" onClick={() => void copy()}>{clubText(locale, ["リンクをコピー", "Copy link"])}</button>
        {open && <ImageShareButton key={portrait} imagePath={portrait} filename="disc-or-die-club.png" text={`${post}\n${publicUrl}`} />}
      </div>
      <p role="status" className="fine-print">{copied && clubText(locale, copied === "done" ? ["リンクをコピーしました。", "Link copied."] : ["コピーできませんでした。「Xで投稿」をお使いください。", "The link could not be copied. Use “Post on X” instead."])}</p>
    </dialog>
  </>;
}

function ClubResultView({ result, statsEnabled, submission, onReview, onRestart }: {
  result: ClubResult; statsEnabled: boolean; submission: QuickSubmission | null; onReview: () => void; onRestart: () => void;
}) {
  const { locale } = useLanguage();
  const judge = useCourtJudge();
  const share: ClubShare = { id: result.id, score: result.score, axes: result.axes, locale, ...(judge === "dog" ? { judge } : {}) };
  return <section className="court-flow court-result">
    <ClubCard id={result.id} score={result.score} locale={locale} heading animate />
    <ClubShareDialog key={`${result.id}-${result.score}`} query={clubShareParams(share)} post={clubPost(share)} portrait={clubImagePath(share, true)}
      note={clubText(locale, ["共有リンクを開くと、会員証と「棚のクセ」のグラフが表示されます。", "The share link shows your membership card and shelf habits chart."])}>
      <ClubCard id={share.id} score={share.score} locale={locale} />
    </ClubShareDialog>
    <ClubHabits axes={result.axes} deciding={result.deciding} locale={locale}>
      <p>{clubNote(result, locale)}</p>
      <p className="fine-print">{clubText(locale, [
        "重症度は映画収集あるあるへの共感度です。医学的な評価でも、映画愛の優劣でもありません。",
        "Severity measures how much you relate to collector habits. It is not a medical assessment or a ranking of how much you love film.",
      ])}</p>
    </ClubHabits>
    {statsEnabled && <ClubStats selection={{ mode: "quick", resultIds: [result.id], submission }} />}
    <Link className="club-next" href={courtNewLocation("/club/maniac", locale, judge)}>
      <ClubArt pose="inspect" />
      <span>
        <strong>{clubText(locale, ["もっと細かく診断する？", "Want a closer look?"])}</strong>
        <small>{clubText(locale, ["マニアック版（全12問）に進む", "Try the Maniac Edition (12 questions)"])} ↗</small>
      </span>
    </Link>
    <Link className="club-next" href={courtNewHearingLocation(locale, judge)}>
      <ClubArt pose="pile" />
      <span>
        <strong>{clubText(locale, ["この棚に、もう一本？", "One more for the shelf?"])}</strong>
        <small>{clubText(locale, ["円盤購入裁判で審理する", "Take it to the Disc Court"])} ↗</small>
      </span>
    </Link>
    <div className="court-result-actions">
      <button type="button" className="back" onClick={onReview}>{clubText(locale, ["← 回答を見直す", "← Review answers"])}</button>
      <button type="button" className="back" onClick={onRestart}>{clubText(locale, ["もう一度診断する", "Take it again"])} ↻</button>
    </div>
    <Film30Banner locale={locale} />
  </section>;
}

type ClubAppProps = { judge: CourtJudge; statsEnabled: boolean; fresh?: boolean };

export function ClubApp(props: ClubAppProps) {
  return <ClubSessionShell judge={props.judge}><ClubFlow {...props} /></ClubSessionShell>;
}

/** A link that asks for a fresh check discards the result saved in this tab. */
function restorableSession(fresh: boolean) {
  if (!fresh) return readQuickClubSession();
  saveClubSession("quick", null);
  return null;
}

function ClubFlow({ judge, statsEnabled, fresh = false }: ClubAppProps) {
  const { locale } = useLanguage();
  const router = useRouter();
  const [saved] = useState(() => restorableSession(fresh));
  useDropFreshParam(fresh);
  const [step, setStep] = useState(saved ? total - 1 : 0);
  const [answers, setAnswers] = useState<(ClubAnswer | undefined)[]>(saved?.answers ?? []);
  const [finished, setFinished] = useState(saved !== null);
  const [submission, setSubmission] = useState(saved?.submission ?? null);
  const lastPointerAnswer = useRef(-Infinity);
  const content = useRef<HTMLDivElement>(null);
  const result = finished ? evaluateClub(answers) : null;

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    content.current?.querySelector<HTMLElement>("[data-club-focus]")?.focus({ preventScroll: true });
  }, [step, finished]);

  function answer(value: ClubAnswer, pointer: boolean) {
    if (pointer) {
      const now = performance.now();
      if (now - lastPointerAnswer.current < 260) return;
      lastPointerAnswer.current = now;
    }
    const next = [...answers];
    next[step] = value;
    setAnswers(next);
    if (step === total - 1) {
      const result = evaluateClub(next);
      if (!result) return;
      const attempt = nextClubAttempt(submission);
      saveClubSession("quick", { answers: next, attempt });
      setSubmission(attempt && { ...attempt, mode: "quick", resultId: result.id });
      setFinished(true);
      trackResult("club");
    }
    else setStep(step + 1);
  }

  return <div ref={content}>
    {result ? <ClubResultView result={result} statsEnabled={statsEnabled} submission={submission}
      onReview={() => { setStep(total - 1); setFinished(false); }}
      onRestart={() => { saveClubSession("quick", null); setAnswers([]); setStep(0); setFinished(false); setSubmission(null); }} />
      : <ClubQuestion key={step} step={step} answers={answers} onAnswer={answer}
        onBack={() => { if (step) setStep(step - 1); else router.push(courtLocation("/", locale, judge)); }} />}
  </div>;
}
