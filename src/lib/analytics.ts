// PostHog page views (public/pageview.js): Vercel Production only, with a public project token (phc_…).
// Unset or invalid: no script, nothing is sent. Read at request time on the server (not NEXT_PUBLIC_*).
export const ANALYTICS_HOSTS = ["https://us.i.posthog.com", "https://eu.i.posthog.com"];

export type AnalyticsConfig = { token: string; host: string };

export function analyticsConfig(env: Record<string, string | undefined> = process.env): AnalyticsConfig | null {
  const token = env.POSTHOG_TOKEN || "";
  const host = env.POSTHOG_HOST || ANALYTICS_HOSTS[0];
  return env.VERCEL_ENV === "production" && /^phc_[A-Za-z0-9]+$/.test(token) && ANALYTICS_HOSTS.includes(host) ? { token, host } : null;
}

export type AnalyticsGame = "court" | "club" | "forecast";

/** Tells public/pageview.js that a result screen was reached. Only the game's name is sent, never answers or results. */
export function trackResult(game: AnalyticsGame) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("swaptv:event", { detail: { event: "result reached", props: { game } } }));
}
