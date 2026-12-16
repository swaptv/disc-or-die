import { courtText } from "@/lib/court";
import { film30HomeUrl, film30MovieUrl } from "@/lib/links";
import type { Locale } from "@/lib/i18n";
import type { MovieInfo } from "@/lib/types";

/** Invites the reader to the sister site 30 FILM CHALLENGE, and to the film's own page there when a film was picked from search. */
export function Film30Banner({ movie, locale }: { movie?: MovieInfo; locale: Locale }) {
  return <aside className="film30-banner" aria-labelledby="film30-banner-title">
    <a className="film30-banner-main" href={film30HomeUrl} target="_blank" rel="noopener">
      <span className="film30-sheet" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => <i key={index}>{index + 1}</i>)}
      </span>
      <span className="film30-banner-copy">
        <small>{courtText(locale, ["姉妹サイト", "Sister site"])}</small>
        <strong id="film30-banner-title">30 FILM CHALLENGE</strong>
        <span>{courtText(locale, ["30のお題に1本ずつ。あなたの30本を1枚の画像に。", "30 prompts, one film each, shared as a single image."])}</span>
      </span>
      <span className="film30-banner-cta">{courtText(locale, ["つくる", "Start"])}<span aria-hidden="true">↗</span>
        <span className="sr-only">{courtText(locale, ["（新しいタブ）", " (opens in a new tab)"])}</span></span>
    </a>
    {movie?.tmdb && <a className="film30-banner-film" href={film30MovieUrl(movie.tmdb.id)} target="_blank" rel="noopener">
      {courtText(locale, [`『${movie.title}』を選んだ人を見る`, `See who picked ${movie.title}`])}<span aria-hidden="true">↗</span>
      <span className="sr-only">{courtText(locale, ["（新しいタブ）", " (opens in a new tab)"])}</span>
    </a>}
  </aside>;
}
