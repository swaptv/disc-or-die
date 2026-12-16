"use client";

import { trackHandoff, trackResult } from "@/lib/analytics";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BASE_PATH } from "@/lib/base-path";
import { nextClubAttempt } from "@/lib/club-session";
import { courtQuestions, courtText, evaluateCourt, type Appeal, type CourtAnswers, type CourtChoice } from "@/lib/court";
import type { CourtSubmission } from "@/lib/court-results";
import type { ShopConfig } from "@/lib/affiliate";
import { courtLocation, type CourtJudge } from "@/lib/court-judge";
import type { MovieInfo } from "@/lib/types";
import { CourtQuestionView } from "./court-question";
import { CourtResult, type AfterVerdict } from "./court-result";
import { CourtShell } from "./court-shell";
import { useLanguage } from "./language-provider";
import { MovieForm } from "./movie-form";

const emptyMovie: MovieInfo = { title: "", price: null };

export function CourtApp({
  initialMovie = emptyMovie, from30film, failedHandoff, shops, judge, recordEnabled = false,
}: {
  initialMovie?: MovieInfo; from30film: boolean; failedHandoff: boolean; shops: ShopConfig; judge: CourtJudge; recordEnabled?: boolean;
}) {
  const { locale, t } = useLanguage();
  const router = useRouter();
  const [movie, setMovie] = useState(initialMovie);
  const [fromFilmPage, setFromFilmPage] = useState(from30film);
  const [unavailable, setUnavailable] = useState(failedHandoff);
  const [screen, setScreen] = useState<"form" | "hearing" | "result">(initialMovie.tmdb ? "hearing" : "form");
  const [editing, setEditing] = useState<"movie" | "price" | null>(null);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<CourtAnswers>({});
  const [appeal, setAppeal] = useState<Appeal>();
  const [after, setAfter] = useState<AfterVerdict>(null);
  const lastPointerAnswer = useRef(-Infinity);
  const content = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    content.current?.querySelector<HTMLElement>("[data-court-focus], h1[tabindex]")?.focus({ preventScroll: true });
  }, [screen, step, appeal]);

  const handoffId = from30film ? initialMovie.tmdb?.id : undefined;
  useEffect(() => { if (handoffId !== undefined) trackHandoff(handoffId); }, [handoffId]);

  const backToFilm = fromFilmPage && movie.tmdb ? `https://30film.swaptv.tokyo/movies/${movie.tmdb.id}` : null;
  const original = screen === "result" ? evaluateCourt(answers) : null;
  const verdict = screen === "result" ? evaluateCourt(answers, appeal) : null;
  const recorded = useRef<CourtSubmission | null>(null);
  const tmdbId = movie.tmdb?.id;

  // Each hearing of a film picked from TMDB goes to the public docket once; a changed verdict
  // (an appeal or revised answers) replaces it under the same attempt.
  useEffect(() => {
    if (!recordEnabled || !verdict || tmdbId === undefined) return;
    const last = recorded.current;
    if (last?.tmdbId === tmdbId && last.verdict === verdict) return;
    const attempt = last?.tmdbId === tmdbId ? { attemptId: last.attemptId, revision: last.revision + 1 } : nextClubAttempt(null);
    if (!attempt) return;
    const submission: CourtSubmission = { ...attempt, tmdbId, verdict };
    recorded.current = submission;
    void fetch(`${BASE_PATH}/api/court/results`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(submission), keepalive: true,
    }).catch(() => undefined);
  }, [recordEnabled, verdict, tmdbId]);

  function resetResult() {
    setAppeal(undefined);
    setAfter(null);
  }

  function submitMovie(next: MovieInfo) {
    const changedMovie = next.title !== movie.title || next.tmdb?.id !== movie.tmdb?.id;
    if (changedMovie) {
      setAnswers({});
      setFromFilmPage(false);
      resetResult();
    } else if (next.price !== movie.price) {
      setAnswers(previous => { const remaining = { ...previous }; delete remaining.price; return remaining; });
      resetResult();
    }
    setMovie(next);
    setEditing(null);
    setUnavailable(false);
    setStep(0);
    setScreen("hearing");
  }

  function answer(choice: CourtChoice, pointer: boolean) {
    if (pointer) {
      const now = performance.now();
      if (now - lastPointerAnswer.current < 260) return;
      lastPointerAnswer.current = now;
    }
    const question = courtQuestions[step].id;
    if (answers[question] !== choice) {
      setAnswers({ ...answers, [question]: choice });
      resetResult();
    }
    if (step === courtQuestions.length - 1) {
      setScreen("result");
      trackResult("court");
    }
    else setStep(step + 1);
  }

  function editMovie(field: "movie" | "price" = "movie") {
    setEditing(field);
    setScreen("form");
  }

  function restart() {
    recorded.current = null;
    setMovie(emptyMovie);
    setAnswers({});
    setFromFilmPage(false);
    resetResult();
    setEditing(null);
    setStep(0);
    setScreen("form");
  }

  return <CourtShell shops={shops} judge={judge}>
    <div ref={content}>
      {backToFilm && screen === "hearing" && <p className="handoff-strip">
        <span>{t("30 FILM CHALLENGE の作品ページから")}</span><a href={backToFilm}>{t("← 作品ページへ")}</a>
      </p>}
      {screen === "form" && <>
        {unavailable && <p className="court-handoff-error" role="status">{courtText(locale, ["作品を引き継げませんでした。検索または手入力で審理を始められます。", "The film couldn't be loaded. Search for it or enter its title to start the hearing."])}</p>}
        <MovieForm initial={movie} shops={shops} onSubmit={submitMovie} focusPrice={editing === "price"}
          backLabel={editing ? courtText(locale, ["← 審理に戻る", "← Back to the hearing"]) : undefined}
          onBack={() => { if (editing) setScreen("hearing"); else router.push(courtLocation("/", locale, judge)); }} />
      </>}
      {screen === "hearing" && <CourtQuestionView key={step} step={step} movie={movie} answers={answers} shops={shops}
        onAnswer={answer} onBack={() => { if (step) setStep(step - 1); else editMovie(); }} onEdit={editMovie} />}
      {screen === "result" && original && verdict && <>
        <CourtResult original={original} id={verdict} appeal={appeal} recorded={recordEnabled && tmdbId !== undefined} after={after} movie={movie} shops={shops}
          onAppeal={value => { if (!appeal) { setAfter(null); setAppeal(value); } }} onAfter={setAfter}
          onReview={() => { setStep(courtQuestions.length - 1); setScreen("hearing"); }} onRestart={restart} />
        {backToFilm && <div className="court-flow court-return"><a href={backToFilm} className="secondary">{t("30 FILM CHALLENGE 作品ページに戻る")}</a></div>}
      </>}
    </div>
  </CourtShell>;
}
