import { courtQuestions, evaluateCourt, type Appeal, type CourtAnswers, type CourtChoice } from "./court.ts";
import { readCourtSubmission, type CourtSubmission } from "./court-results.ts";
import type { MovieInfo, MovieMatch } from "./types.ts";

/** A finished hearing kept in this tab so that reloading the result page shows the same verdict. */
export type CourtSession = {
  movie: MovieInfo; answers: CourtAnswers; appeal?: Appeal; after: "closed" | "contempt" | null;
  fromFilmPage: boolean; recorded: CourtSubmission | null;
};

const key = "disc-or-die:court:result:v1";
const text = (value: unknown, max: number): value is string => typeof value === "string" && value.length <= max;
const posterPath = (value: unknown) => value === null || value === undefined || (typeof value === "string" && /^\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/.test(value));

function readMovie(value: unknown): MovieInfo | null {
  if (!value || typeof value !== "object") return null;
  const { title, price, tmdb } = value as Record<string, unknown>;
  if (!text(title, 200) || !title.trim()) return null;
  if (price !== null && (typeof price !== "number" || !Number.isSafeInteger(price) || price < 0)) return null;
  if (tmdb === undefined) return { title, price };
  if (!tmdb || typeof tmdb !== "object") return null;
  const film = tmdb as Record<string, unknown>;
  if (typeof film.id !== "number" || !Number.isSafeInteger(film.id) || film.id <= 0 || !text(film.title, 300) || !text(film.originalTitle, 300)
    || !(film.releaseYear === null || (typeof film.releaseYear === "string" && /^\d{4}$/.test(film.releaseYear))) || !posterPath(film.posterPath)) return null;
  const match: MovieMatch = {
    id: film.id, title: film.title, originalTitle: film.originalTitle, releaseYear: film.releaseYear, posterPath: (film.posterPath as string | null | undefined) ?? null,
  };
  return { title, price, tmdb: match };
}

export function readCourtSession(): CourtSession | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    const data: unknown = raw ? JSON.parse(raw) : null;
    if (!data || typeof data !== "object") return null;
    const saved = data as Record<string, unknown>;
    const movie = readMovie(saved.movie);
    if (!movie || !saved.answers || typeof saved.answers !== "object") return null;
    const answers: CourtAnswers = {};
    for (const { id } of courtQuestions) {
      const choice = (saved.answers as Record<string, unknown>)[id];
      if (typeof choice === "string") answers[id] = choice as CourtChoice;
    }
    const appeal = saved.appeal === "screening" || saved.appeal === "cat" ? saved.appeal : undefined;
    if (saved.appeal !== undefined && !appeal) return null;
    if (!evaluateCourt(answers, appeal)) return null;
    const after = saved.after === "closed" || saved.after === "contempt" ? saved.after : null;
    const recorded = saved.recorded ? readCourtSubmission(saved.recorded) : null;
    return {
      movie, answers, appeal, after, fromFilmPage: saved.fromFilmPage === true,
      // A recorded hearing belongs to this film only.
      recorded: recorded?.tmdbId === movie.tmdb?.id ? recorded : null,
    };
  } catch {
    return null;
  }
}

export function saveCourtSession(session: CourtSession | null) {
  try {
    if (session) window.sessionStorage.setItem(key, JSON.stringify(session));
    else window.sessionStorage.removeItem(key);
  } catch {
    // The result still works when browser storage is unavailable; it just won't survive a reload.
  }
}
