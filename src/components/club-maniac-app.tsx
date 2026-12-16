"use client";

import { trackResult } from "@/lib/analytics";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { clubChoices, clubText, type ClubAnswer } from "@/lib/club";
import {
  maniacProgress, maniacQuestionCount, maniacSeverity, scoreManiac, type ManiacScores, maniacQuestions, maniacReaction, maniacTieLimit, maniacTieOptions,
  type ManiacId, type ManiacStep,
} from "@/lib/club-maniac";
import { maniacImagePath, maniacPost, maniacShareParams, type ManiacShare } from "@/lib/club-maniac-share";
import type { ManiacSubmission } from "@/lib/club-results";
import { nextClubAttempt, readManiacClubSession, resumeManiacSubmission, saveClubSession } from "@/lib/club-session";
import { courtLocation, courtNewHearingLocation, type CourtJudge } from "@/lib/court-judge";
import type { Locale } from "@/lib/i18n";
import { ClubShareDialog } from "./club-app";
import { ClubArt, ClubModes } from "./club-card";
import { ManiacCard, ManiacHabits } from "./club-maniac-card";
import { useCourtJudge } from "./court-shell";
import { ClubSessionShell, useDropFreshParam } from "./club-session-shell";
import { ClubStats } from "./club-stats";
import { Film30Banner } from "./film30-banner";
import { useLanguage } from "./language-provider";

const total = maniacQuestionCount;
type Copy = readonly [string, string];

function Speech({ text, pose, locale }: { text: Copy; pose: "hug" | "pile" | "inspect"; locale: Locale }) {
  return <div className="court-speech">
    <ClubArt pose={pose} />
    <p lang={locale}>{clubText(locale, text)}</p>
  </div>;
}

function Choices({ options, selected, onAnswer }: {
  options: readonly { value: number; label: string }[]; selected: number | undefined; onAnswer: (value: number, pointer: boolean) => void;
}) {
  return <div className="answers court-answers">
    {options.map(({ value, label }, index) => <button type="button" key={value} className="answer" aria-pressed={selected === value}
      onClick={event => onAnswer(value, event.detail > 0)}>
      <span className="answer-letter" aria-hidden="true">{"ABC"[index]}</span><span>{label}</span>
    </button>)}
  </div>;
}

function BaseQuestion({ step, answers, onAnswer, onBack }: {
  step: number; answers: readonly (ClubAnswer | undefined)[]; onAnswer: (value: number, pointer: boolean) => void; onBack: () => void;
}) {
  const { locale } = useLanguage();
  const { text, pose } = maniacReaction(step);
  return <section className="court-flow">
    {step === 0 && <ClubModes current="maniac" locale={locale} />}
    {step === 0 && <p className="club-lead">{clubText(locale, [
      "直感でどうぞ。全12問のあと、称号が並んだときだけ追加質問が最大3問続きます。",
      "Go with your gut. Twelve questions, plus up to three tie-breakers only if titles are level.",
    ])}</p>}
    <div className="court-progress club-progress">
      <span>{String(step + 1).padStart(2, "0")} / {total}</span>
      <div className="club-spines" role="progressbar" aria-label={clubText(locale, ["質問", "Question"])} aria-valuemin={1} aria-valuemax={total} aria-valuenow={step + 1}
        aria-valuetext={clubText(locale, [`${total}問中${step + 1}問目`, `Question ${step + 1} of ${total}`])}>
        {maniacQuestions.map((_, index) => <span key={index} data-answered={answers[index] !== undefined} data-current={index === step} />)}
      </div>
    </div>
    <Speech text={text} pose={pose} locale={locale} />
    <h1 className="court-question-title" data-club-focus tabIndex={-1}>{clubText(locale, maniacQuestions[step].title)}</h1>
    <Choices key={step} options={clubChoices.map(choice => ({ value: choice.value, label: clubText(locale, choice.label) }))}
      selected={answers[step]} onAnswer={onAnswer} />
    <button type="button" className="back" onClick={onBack}>← {step === 0
      ? clubText(locale, ["表紙に戻る", "Back to the covers"])
      : clubText(locale, ["前の質問に戻る", "Previous question"])}</button>
  </section>;
}

function TieQuestion({ index, step, selected, onAnswer, onBack }: {
  index: number; step: ManiacStep; selected: number | undefined; onAnswer: (value: number, pointer: boolean) => void; onBack: () => void;
}) {
  const { locale } = useLanguage();
  const options = maniacTieOptions(step.question, step.candidates);
  return <section className="court-flow">
    <div className="court-progress club-progress">
      <span>{clubText(locale, [`追加質問 ${index + 1} / ${maniacTieLimit}`, `Tie-breaker ${index + 1} / ${maniacTieLimit}`])}</span>
      <div className="club-spines maniac-tie-spines" role="progressbar" aria-label={clubText(locale, ["追加質問", "Tie-breaker"])}
        aria-valuemin={1} aria-valuemax={maniacTieLimit} aria-valuenow={index + 1}
        aria-valuetext={clubText(locale, [`追加質問 最大${maniacTieLimit}問中${index + 1}問目`, `Tie-breaker ${index + 1} of up to ${maniacTieLimit}`])}>
        {Array.from({ length: maniacTieLimit }, (_, spine) => <span key={spine} data-answered={spine < index} data-current={spine === index} />)}
      </div>
    </div>
    <Speech text={index === 0
      ? [`${step.candidates.length}種の称号が並びました。もう少しだけ聞かせてください。`, `${step.candidates.length} titles are level. Just a little more, please.`]
      : ["まだ互角です。次の場面ではどうでしょう。", "Still level. How about this one?"]} pose="inspect" locale={locale} />
    <h1 className="court-question-title" data-club-focus tabIndex={-1}>{clubText(locale, step.question.title)}</h1>
    <Choices key={index} options={options.map(option => ({ value: option.index, label: clubText(locale, option.text) }))}
      selected={selected} onAnswer={onAnswer} />
    <button type="button" className="back" onClick={onBack}>← {clubText(locale, ["前の質問に戻る", "Previous question"])}</button>
  </section>;
}

function ResultView({ ids, score, points, statsEnabled, submission, onReview, onRestart }: {
  ids: ManiacId[]; score: number; points: ManiacScores; statsEnabled: boolean; submission: ManiacSubmission | null;
  onReview: () => void; onRestart: () => void;
}) {
  const { locale } = useLanguage();
  const judge = useCourtJudge();
  const share: ManiacShare = { ids, score, locale, ...(judge === "dog" ? { judge } : {}), points };
  return <section className="court-flow court-result">
    <ManiacCard ids={ids} score={score} locale={locale} heading animate />
    <ClubShareDialog key={`${ids.join("-")}-${score}`} query={maniacShareParams(share)} post={maniacPost(share)} portrait={maniacImagePath(share, true)}
      note={clubText(locale, ["共有リンクを開くと、会員証と「近い称号」のグラフが表示されます。", "The share link shows your membership card and closest titles chart."])}>
      <ManiacCard ids={ids} score={score} locale={locale} />
    </ClubShareDialog>
    <ManiacHabits ids={ids} points={points} locale={locale} />
    <p className="fine-print maniac-fine-print">{clubText(locale, [
      "重症度は基本12問の合計（24点満点）を％にした、映画収集あるあるへの共感度です。称号もその回答から選んでいます。医学的な評価でも、映画愛の優劣でもありません。",
      "Severity is your total on the twelve main questions (out of 24) as a percentage: how much you relate to collector habits. Your title comes from the same answers. It is not a medical assessment or a ranking of how much you love film.",
    ])}</p>
    {statsEnabled && <ClubStats selection={{ mode: "maniac", resultIds: ids, submission, resumeSubmission: resumeManiacSubmission }} />}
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

type ClubManiacAppProps = { judge: CourtJudge; statsEnabled: boolean; fresh?: boolean };

export function ClubManiacApp(props: ClubManiacAppProps) {
  return <ClubSessionShell judge={props.judge}><ClubManiacFlow {...props} /></ClubSessionShell>;
}

/** A link that asks for a fresh check discards the result saved in this tab. */
function restorableSession(fresh: boolean) {
  if (!fresh) return readManiacClubSession();
  saveClubSession("maniac", null);
  return null;
}

/**
 * `step` counts base questions from 0 to 11, then tie-break questions from 12. The tie-break questions and the result
 * are replayed from the answers on every render, so changing an earlier answer never leaves a stale question behind.
 */
function ClubManiacFlow({ judge, statsEnabled, fresh = false }: ClubManiacAppProps) {
  const { locale } = useLanguage();
  const router = useRouter();
  const [saved] = useState(() => restorableSession(fresh));
  useDropFreshParam(fresh);
  const [step, setStep] = useState(saved?.step ?? 0);
  const [answers, setAnswers] = useState<(ClubAnswer | undefined)[]>(saved?.answers ?? []);
  const [ties, setTies] = useState<number[]>(saved?.ties ?? []);
  const [submission, setSubmission] = useState(saved?.submission ?? null);
  const lastPointerAnswer = useRef(-Infinity);
  const content = useRef<HTMLDivElement>(null);
  const progress = step >= total ? maniacProgress(answers, ties) : null;
  const tieIndex = step - total;
  const result = progress?.done && tieIndex >= progress.steps.length ? progress.ids : null;
  const tieStep = progress && !result ? progress.steps[tieIndex] : undefined;

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    content.current?.querySelector<HTMLElement>("[data-club-focus]")?.focus({ preventScroll: true });
  }, [step]);

  function accept(pointer: boolean) {
    if (!pointer) return true;
    const now = performance.now();
    if (now - lastPointerAnswer.current < 260) return false;
    lastPointerAnswer.current = now;
    return true;
  }

  function advance(nextAnswers: (ClubAnswer | undefined)[], nextTies: number[]) {
    const nextStep = step + 1;
    if (nextStep >= total) {
      const next = maniacProgress(nextAnswers, nextTies);
      if (next?.done && nextStep - total >= next.steps.length) {
        const attempt = nextClubAttempt(submission ?? readManiacClubSession()?.submission ?? null);
        saveClubSession("maniac", { answers: nextAnswers, ties: nextTies.slice(0, next.steps.length), attempt });
        setSubmission(attempt && { ...attempt, mode: "maniac", resultIds: next.ids });
        trackResult("club-maniac");
      }
    }
    setStep(nextStep);
  }

  function answerBase(value: number, pointer: boolean) {
    if (!accept(pointer)) return;
    const next = [...answers];
    // A changed base answer can change which titles tie, so the tie-break answers start over.
    const nextTies = next[step] === value ? ties : [];
    next[step] = value as ClubAnswer;
    setAnswers(next);
    setTies(nextTies);
    advance(next, nextTies);
  }

  function answerTie(value: number, pointer: boolean) {
    if (!accept(pointer)) return;
    // Later tie-break questions depend on this answer, so they are kept only when it stays the same.
    const nextTies = ties[tieIndex] === value ? ties : [...ties.slice(0, tieIndex), value];
    setTies(nextTies);
    advance(answers, nextTies);
  }

  function back() {
    if (step === 0) router.push(courtLocation("/", locale, judge));
    else setStep(step - 1);
  }

  return <div ref={content}>
    {result ? <ResultView ids={result} score={maniacSeverity(answers) ?? 0} points={scoreManiac(answers)!.scores}
      statsEnabled={statsEnabled} submission={submission}
      onReview={() => setStep(total + (progress?.steps.length ?? 0) - 1)}
      onRestart={() => { saveClubSession("maniac", null); setAnswers([]); setTies([]); setStep(0); setSubmission(null); }} />
      : tieStep ? <TieQuestion key={step} index={tieIndex} step={tieStep} selected={ties[tieIndex]} onAnswer={answerTie} onBack={back} />
        : <BaseQuestion key={step} step={Math.min(step, total - 1)} answers={answers} onAnswer={answerBase} onBack={back} />}
  </div>;
}
