"use client";

import { useEffect, useState } from "react";
import { BASE_PATH } from "@/lib/base-path";
import { courtText } from "@/lib/court";
import { isPosterPath } from "@/lib/court-results";
import { film30HomeUrl, film30MovieUrl } from "@/lib/links";
import type { Locale } from "@/lib/i18n";
import type { MovieInfo } from "@/lib/types";

const tiles = 3;

function SheetTile({ path, index }: { path: string | undefined; index: number }) {
  const [failed, setFailed] = useState(false);
  // eslint-disable-next-line @next/next/no-img-element -- a fixed TMDB thumbnail size needs no Next.js image processing.
  if (path && !failed) return <img src={`https://image.tmdb.org/t/p/w92${path}`} alt="" width={44} height={66} loading="lazy" onError={() => setFailed(true)} />;
  return <i>{index + 1}</i>;
}

/**
 * Invites the reader to the sister site 30 FILM CHALLENGE, and to the film's own page there when a film was picked from search.
 * The little sheet shows posters of films heard on the public docket, led by this hearing's film.
 */
export function Film30Banner({ movie, locale }: { movie?: MovieInfo; locale: Locale }) {
  const [docketPosters, setDocketPosters] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    fetch(`${BASE_PATH}/api/court/posters`)
      .then(response => response.ok ? response.json() : null)
      .then((data: { posters?: unknown } | null) => {
        if (active && Array.isArray(data?.posters)) setDocketPosters(data.posters.filter(isPosterPath));
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);
  const own = movie?.tmdb?.posterPath;
  const posters = [...new Set([...(own && isPosterPath(own) ? [own] : []), ...docketPosters])].slice(0, tiles);

  return <aside className="film30-banner" aria-labelledby="film30-banner-title">
    <a className="film30-banner-main" href={film30HomeUrl} target="_blank" rel="noopener">
      <span className="film30-sheet" aria-hidden="true">
        {Array.from({ length: tiles }, (_, index) => <SheetTile key={posters[index] ?? index} path={posters[index]} index={index} />)}
      </span>
      <span className="film30-banner-copy">
        <small>{courtText(locale, ["姉妹サイト", "Sister site"])}</small>
        <strong id="film30-banner-title">30 FILM CHALLENGE</strong>
      </span>
      <span className="film30-banner-lead">{locale === "ja"
        ? ["30のお題に1本ずつ。", "あなたの30本を1枚の画像に。"].map(phrase => <span key={phrase}>{phrase}</span>)
        : "30 prompts, one film each, shared as a single image."}</span>
      <span className="film30-banner-cta">{courtText(locale, ["つくる", "Start"])}<span aria-hidden="true">↗</span>
        <span className="sr-only">{courtText(locale, ["（新しいタブ）", " (opens in a new tab)"])}</span></span>
    </a>
    {movie?.tmdb && <a className="film30-banner-film" href={film30MovieUrl(movie.tmdb.id)} target="_blank" rel="noopener">
      {courtText(locale, [`『${movie.title}』を選んだ人を見る`, `See who picked ${movie.title}`])}<span aria-hidden="true">↗</span>
      <span className="sr-only">{courtText(locale, ["（新しいタブ）", " (opens in a new tab)"])}</span>
    </a>}
  </aside>;
}
