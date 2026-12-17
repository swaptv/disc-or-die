// PostHog page views (public/pageview.js): Vercel Production only, with a public project token (phc_…).
// Unset or invalid: no script, nothing is sent. Read at request time on the server (not NEXT_PUBLIC_*).
export const ANALYTICS_HOSTS = ["https://us.i.posthog.com", "https://eu.i.posthog.com"];

export type AnalyticsConfig = { token: string; host: string };

export function analyticsConfig(env: Record<string, string | undefined> = process.env): AnalyticsConfig | null {
  const token = env.POSTHOG_TOKEN || "";
  const host = env.POSTHOG_HOST || ANALYTICS_HOSTS[0];
  return env.VERCEL_ENV === "production" && /^phc_[A-Za-z0-9]+$/.test(token) && ANALYTICS_HOSTS.includes(host) ? { token, host } : null;
}

export type AnalyticsGame = "court" | "club" | "club-maniac" | "forecast" | "survival";

type AnalyticsEvent = { event: string; props?: Record<string, string> };
declare global { interface Window { swaptvEvents?: { push: (...events: AnalyticsEvent[]) => unknown } } }

/** Queues an event for public/pageview.js, which sends it once loaded (and only when analytics is on). */
function track(event: AnalyticsEvent) {
  if (typeof window === "undefined") return;
  (window.swaptvEvents ??= [] as AnalyticsEvent[]).push(event);
}

/** A result screen was reached. Only the game's name is sent, never answers or results. */
export function trackResult(game: AnalyticsGame) {
  track({ event: "result reached", props: { game } });
}

/** The court opened with a film handed over from 30 FILM CHALLENGE. Only the TMDB ID is sent, not the title. */
export function trackHandoff(tmdbId: number) {
  if (!Number.isSafeInteger(tmdbId) || tmdbId <= 0) return;
  track({ event: "handoff arrived", props: { from: "30film", tmdb: String(tmdbId) } });
}
