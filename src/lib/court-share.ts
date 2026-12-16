import { BASE_PATH } from "./base-path.ts";
import { courtText, courtVerdicts, isVerdictId, type VerdictId } from "./court.ts";
import { isLocale, type Locale } from "./i18n.ts";
import { isMovieId } from "./tmdb-api.ts";
import type { MovieInfo } from "./types.ts";
import type { CourtJudge } from "./court-judge.ts";

export const siteOrigin = "https://discordie.swaptv.tokyo";
export const courtFallbackImage = `${BASE_PATH}/court/preview.png`;
export type QueryParams = Record<string, string | string[] | undefined>;
type CourtSubject = { tmdb: string; title?: never } | { title: string; tmdb?: never } | { tmdb?: never; title?: never };
export type CourtShare = { id: VerdictId; locale: Locale; judge?: CourtJudge } & CourtSubject;

export function cleanCourtTitle(title: string) {
  return Array.from(title.replace(/[\p{Cc}\u2028\u2029\u202a-\u202e\u2066-\u2069]/gu, " ").replace(/\s+/gu, " ").trim())
    .slice(0, 200).join("").trim();
}

export function readCourtShare(params: URLSearchParams, fallbackLocale: Locale): CourtShare | null {
  const allowed = ["v", "game", "id", "tmdb", "title", "lang", "judge"];
  const keys = [...params.keys()];
  if (keys.some(key => !allowed.includes(key)) || new Set(keys).size !== keys.length) return null;
  const id = params.get("id");
  const lang = params.get("lang");
  const judge = params.get("judge");
  if (params.get("v") !== "2" || params.get("game") !== "court" || !id || !isVerdictId(id)) return null;
  if (lang !== null && !isLocale(lang)) return null;
  if (judge !== null && judge !== "dog" && judge !== "cat") return null;

  const verdict: CourtShare = { id, locale: lang ?? fallbackLocale, ...(judge === "dog" ? { judge } : {}) };
  const tmdb = params.get("tmdb");
  const title = params.get("title");
  if (tmdb !== null) return title === null && isMovieId(tmdb) ? { ...verdict, tmdb } : null;
  if (title !== null) {
    const clean = cleanCourtTitle(title);
    return clean ? { ...verdict, title: clean } : null;
  }
  return verdict;
}

export function courtShareFromMovie(id: VerdictId, movie: MovieInfo, named: boolean, locale: Locale, judge: CourtJudge = "cat"): CourtShare {
  const verdict: CourtShare = { id, locale, ...(judge === "dog" ? { judge } : {}) };
  if (!named) return verdict;
  if (movie.tmdb) return { ...verdict, tmdb: String(movie.tmdb.id) };
  const title = cleanCourtTitle(movie.title);
  return title ? { ...verdict, title } : verdict;
}

export function courtShareParams(share: CourtShare) {
  const params = new URLSearchParams({ v: "2", game: "court", id: share.id, lang: share.locale });
  if (share.tmdb) params.set("tmdb", share.tmdb);
  if (share.title) params.set("title", share.title);
  if (share.judge === "dog") params.set("judge", share.judge);
  return params;
}

export function toSearchParams(query: QueryParams) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === "string") params.append(key, value);
    else if (value) for (const item of value) params.append(key, item);
  }
  return params;
}

export function courtImagePath(share: CourtShare, portrait = false) {
  const params = courtShareParams(share);
  if (portrait) params.set("format", "portrait");
  return `${BASE_PATH}/share/court-image?${params}`;
}

export const anonymousFilm = (locale: Locale) => courtText(locale, ["ある一本", "An unnamed film"]);
/** The film as shown on the verdict: named films quoted as in the post (『…』 / “…”), unnamed ones plain. */
export const courtFilmLabel = (title: string | null | undefined, locale: Locale) =>
  title ? (locale === "ja" ? `『${title}』` : `“${title}”`) : anonymousFilm(locale);

export function courtPost(share: CourtShare, movieTitle: string | null) {
  const { locale } = share;
  const verdict = courtVerdicts[share.id];
  const stamp = courtText(locale, verdict.stamp);
  const target = movieTitle ? cleanCourtTitle(movieTitle) : anonymousFilm(locale);
  const characters = Array.from(target);
  const title = characters.length > 48 ? characters.slice(0, 47).join("") + "…" : target;
  const intro = locale === "ja" ? `『${title}』の円盤購入裁判で${stamp}。` : `The Disc Court ruled ${stamp.toLowerCase()} for “${title}”.`;
  const reply = verdict.allowed
    ? courtText(locale, ["あなたなら買う？", "Would you buy it?"])
    : courtText(locale, ["どなたか弁護をお願いします。", "Anyone willing to defend me?"]);
  const hashtags = locale === "ja" ? "#円盤購入裁判 #DiscOrDie" : "#DiscOrDie";
  return `${intro}\n${courtText(locale, verdict.order)}\n${reply}\n${hashtags}`;
}
