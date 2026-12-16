import type { JudgePose } from "./court.ts";
import type { Locale } from "./i18n.ts";

export type CourtJudge = "cat" | "dog";

export function courtJudge(value: unknown): CourtJudge {
  return value === "dog" ? "dog" : "cat";
}

export function courtJudgeFile(judge: CourtJudge, pose: JudgePose) {
  return judge === "dog" ? `dog-${pose}.png` : `${pose}.png`;
}

export function courtLocation(path: "/" | "/court" | "/court/results" | "/club" | "/club/maniac" | "/club/results" | "/forecast" | "/forecast/results", locale: Locale, judge: CourtJudge) {
  const query = new URLSearchParams({ lang: locale });
  if (path === "/" || judge === "dog") query.set("judge", judge);
  return `${path}?${query}`;
}
