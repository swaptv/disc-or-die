import { readClubAttempt, type ClubAttempt } from "./club-results.ts";
import { courtVerdicts, isVerdictId, type VerdictId } from "./court.ts";

type Copy = readonly [ja: string, en: string];

/** One hearing sent to the public docket. Only the TMDB id is taken from the browser; titles come from TMDB. */
export type CourtSubmission = ClubAttempt & { tmdbId: number; verdict: VerdictId };

export type CourtDocketEntry = {
  tmdbId: number; title: Copy; originalTitle: string; releaseYear: string | null; posterPath: string | null;
  total: number; verdicts: Partial<Record<VerdictId, number>>;
};
export type CourtDocket = { total: number; films: number; entries: CourtDocketEntry[] };

const isTmdbId = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value <= 2_147_483_647;

export function readCourtSubmission(value: unknown): CourtSubmission | null {
  const attempt = readClubAttempt(value);
  if (!attempt || !value || typeof value !== "object" || !("tmdbId" in value) || !("verdict" in value)) return null;
  const { tmdbId, verdict } = value;
  return isTmdbId(tmdbId) && typeof verdict === "string" && isVerdictId(verdict) ? { ...attempt, tmdbId, verdict } : null;
}

/**
 * A film's verdicts grouped by the stamp shown on the ruling (two verdicts can share a stamp),
 * most frequent first, plus how many hearings allowed the purchase.
 */
export function summarizeVerdicts(verdicts: CourtDocketEntry["verdicts"]) {
  const stamps = new Map<string, { stamp: Copy; count: number; allowed: boolean }>();
  let allowed = 0;
  for (const [id, count] of Object.entries(verdicts)) {
    if (!isVerdictId(id) || !count) continue;
    const verdict = courtVerdicts[id];
    if (verdict.allowed) allowed += count;
    const key = verdict.stamp[0];
    const entry = stamps.get(key) ?? { stamp: verdict.stamp, count: 0, allowed: verdict.allowed };
    entry.count += count;
    stamps.set(key, entry);
  }
  return { allowed, stamps: [...stamps.values()].sort((a, b) => b.count - a.count) };
}

/** A TMDB poster path such as "/abc123.jpg"; anything else is not put into an image URL. */
export const isPosterPath = (value: unknown): value is string =>
  typeof value === "string" && /^\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/.test(value);

/** The first posters of the docket, most-heard first, without repeats. */
export function docketPosterPaths(docket: unknown, count: number): string[] {
  const entries = docket && typeof docket === "object" && Array.isArray((docket as CourtDocket).entries) ? (docket as CourtDocket).entries : [];
  const paths = entries.map(entry => entry?.posterPath).filter(isPosterPath);
  return [...new Set(paths)].slice(0, count);
}
