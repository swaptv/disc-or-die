import type { JudgePose } from "./court.ts";
import type { Locale } from "./i18n.ts";

export type CourtJudge = "cat" | "dog";

export function courtJudge(value: unknown): CourtJudge {
  return value === "dog" ? "dog" : "cat";
}

export function courtJudgeFile(judge: CourtJudge, pose: JudgePose) {
  return judge === "dog" ? `dog-${pose}.png` : `${pose}.png`;
}

/** The query flag that starts the court from film selection instead of showing a hearing saved in this tab. */
export const courtNewHearingParam = "new";

/** A link that always opens a new hearing, even when this tab still holds a finished one. */
export function courtNewHearingLocation(locale: Locale, judge: CourtJudge) {
  return courtNewLocation("/court", locale, judge);
}

/** A link that starts the court or a collector check from the beginning, discarding a result saved in this tab. */
export function courtNewLocation(path: "/court" | "/club" | "/club/maniac" | "/survival", locale: Locale, judge: CourtJudge) {
  return `${courtLocation(path, locale, judge)}&${courtNewHearingParam}=1`;
}

export function courtLocation(path: "/" | "/court" | "/court/results" | "/club" | "/club/maniac" | "/club/results" | "/forecast" | "/forecast/results" | "/survival" | "/survival/results", locale: Locale, judge: CourtJudge) {
  const query = new URLSearchParams({ lang: locale });
  if (path === "/" || judge === "dog") query.set("judge", judge);
  return `${path}?${query}`;
}
