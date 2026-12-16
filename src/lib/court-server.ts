import "server-only";
import { cache } from "react";
import { cleanCourtTitle, type CourtShare, type QueryParams } from "./court-share";
import { shopConfig } from "./affiliate";
import { tmdbMovie } from "./tmdb-server";
import type { Locale } from "./i18n";
import { courtJudge, courtNewHearingParam } from "./court-judge";
import { clubStatsConfig } from "./club-stats-server";

const fetchCourtMovie = cache((id: string, locale: Locale) => tmdbMovie(id, locale));

export async function resolveCourtEntry(query: QueryParams, locale: Locale) {
  const rawId = typeof query.tmdb === "string" ? query.tmdb : undefined;
  const movie = rawId ? await fetchCourtMovie(rawId, locale) : null;
  const manual = !movie && query.tmdb === undefined && typeof query.title === "string" ? cleanCourtTitle(query.title) : "";
  return {
    judge: courtJudge(query.judge),
    initialMovie: movie ? { title: movie.title, price: null, tmdb: movie } : manual ? { title: manual, price: null } : undefined,
    from30film: query.from === "30film" && !!movie,
    failedHandoff: query.tmdb !== undefined && !movie,
    newHearing: query[courtNewHearingParam] === "1",
    // Hearings are recorded on the public docket from every entry point (/court and the 30 FILM handoff on /).
    recordEnabled: clubStatsConfig() !== null,
    shops: shopConfig({ AMAZON_TAG: process.env.AMAZON_TAG, RAKUTEN_AFFILIATE_ID: process.env.RAKUTEN_AFFILIATE_ID }),
  };
}

export async function resolveCourtTitle(share: CourtShare) {
  if (share.title) return share.title;
  if (!share.tmdb) return null;
  const movie = await fetchCourtMovie(share.tmdb, share.locale);
  return movie ? cleanCourtTitle(movie.title) || null : null;
}
