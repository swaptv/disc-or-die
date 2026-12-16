import { readClubAttempt, type ClubAttempt } from "./club-results.ts";
import { forecastLimits, type ForecastCopyId } from "./forecast.ts";

/** One forecast sent to the public tally: the three disc counts only, never the price. */
export type ForecastSubmission = ClubAttempt & { stock: number; buy: number; watch: number };

export type ForecastTally = {
  total: number;
  counts: Partial<Record<ForecastCopyId, number>>;
  stockSum: number;
  finalSum: number;
  median: { stock: number | null; buy: number | null; watch: number | null };
};

/** The forecast types a visitor's own pace can produce ("keep" only appears as a what-if). */
export const forecastTallyCopies = ["grow", "flat", "down", "still", "empty"] as const satisfies readonly ForecastCopyId[];

const count = (value: unknown, limit: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= limit;

export function readForecastSubmission(value: unknown): ForecastSubmission | null {
  const attempt = readClubAttempt(value);
  if (!attempt || !value || typeof value !== "object") return null;
  const { stock, buy, watch } = value as Record<string, unknown>;
  if (!count(stock, forecastLimits.stock) || !count(buy, forecastLimits.buy) || !count(watch, forecastLimits.watch)) return null;
  return { ...attempt, stock, buy, watch };
}
