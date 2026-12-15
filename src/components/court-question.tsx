"use client";

import { useState } from "react";
import { courtChoices, courtQuestions, courtReaction, courtText, type CourtAnswers, type CourtChoice } from "@/lib/court";
import { formatPrice } from "@/lib/links";
import type { ShopConfig } from "@/lib/affiliate";
import type { MovieInfo } from "@/lib/types";
import { CourtArt } from "./court-paper";
import { useLanguage } from "./language-provider";
import { MoviePoster } from "./movie-poster";
import { ShopLinks } from "./shop-links";
import { WatchProviders } from "./watch-providers";

export function CourtQuestionView({
  step, answers, movie, shops, onAnswer, onBack, onEdit,
}: {
  step: number; answers: CourtAnswers; movie: MovieInfo; shops: ShopConfig;
  onAnswer: (choice: CourtChoice, pointer: boolean) => void; onBack: () => void; onEdit: (field: "movie" | "price") => void;
}) {
  const { locale, t } = useLanguage();
  const [providersOpen, setProvidersOpen] = useState(false);
  const question = courtQuestions[step];
  const reaction = courtReaction(question.id, answers);
  const total = courtQuestions.length;
  const label = courtText(locale, ["質問", "Question"]);
  return <section className="court-flow">
    <div className="court-progress">
      <span>{label} {step + 1} / {total}</span>
      <div className="court-track" role="progressbar" aria-label={label} aria-valuemin={1} aria-valuemax={total} aria-valuenow={step + 1}>
        {courtQuestions.map(({ id }, index) => <span key={id} data-complete={index <= step} />)}
      </div>
    </div>
    <div className="question-movie court-movie">
      {movie.tmdb?.posterPath && <MoviePoster path={movie.tmdb.posterPath} title={movie.title} className="question-poster" />}
      <div className="question-movie-body">
        <p className="question-movie-title">{movie.title}</p>
        {step === 0 && <div className="question-movie-actions">
          <button type="button" onClick={() => onEdit("movie")}>{t("作品を変更")}</button>
          <button type="button" onClick={() => onEdit("price")}>{movie.price === null ? t("価格を入れる") : courtText(locale, ["価格を変更", "Edit price"])}</button>
        </div>}
      </div>
    </div>
    <div className="court-speech"><CourtArt pose={reaction.pose} /><p>{courtText(locale, reaction.text)}</p></div>
    <h1 className="court-question-title" data-court-focus tabIndex={-1}>{courtText(locale, question.title)}</h1>
    {question.id === "price" && movie.price !== null && <p className="price-callout">{t("購入予定価格：")}{formatPrice(movie.price, locale)}</p>}
    <div className="answers court-answers">
      {question.options.map((option, index) => {
        const choice = courtChoices[index];
        return <button type="button" key={choice} className="answer" aria-pressed={answers[question.id] === choice}
          onClick={event => onAnswer(choice, event.detail > 0)}>
          <span className="answer-letter" aria-hidden="true">{choice}</span><span>{courtText(locale, option)}</span>
        </button>;
      })}
    </div>
    {question.id === "when" && movie.tmdb && <details className="court-providers" onToggle={event => setProvidersOpen(event.currentTarget.open)}>
      <summary>{t("日本の配信情報")}</summary>
      {providersOpen && <WatchProviders movieId={movie.tmdb.id} />}
    </details>}
    {(question.id === "stock" || question.id === "price") && <ShopLinks title={movie.title} shops={shops}
      heading={question.id === "stock" ? "stock" : "price"} amazonFallback={question.id === "stock"}
      hint="「{title}」のDVD・Blu-rayを別タブで検索します。" />}
    <button type="button" className="back" onClick={onBack}>← {step === 0 ? t("作品情報に戻る") : t("前の質問に戻る")}</button>
  </section>;
}
