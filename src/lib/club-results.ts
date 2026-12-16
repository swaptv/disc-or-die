import { isClubMemberId, type ClubMemberId } from "./club.ts";
import { isManiacId, isManiacResultSet, type ManiacId } from "./club-maniac.ts";

export type ClubMode = "quick" | "maniac";
export type ClubAttempt = { attemptId: string; revision: number };
export type QuickSubmission = ClubAttempt & { mode: "quick"; resultId: ClubMemberId };
export type ManiacSubmission = ClubAttempt & { mode: "maniac"; resultIds: ManiacId[] };
export type ClubSubmission = QuickSubmission | ManiacSubmission;
export type ClubResults = Record<ClubMode, { total: number; counts: Record<string, number> }>;

export function rankClubResults<Id extends string>(ids: readonly Id[], counts: Record<string, number>) {
  let previousCount = 0;
  let rank = 0;
  return ids.map(id => ({ id, count: counts[id] ?? 0 }))
    .sort((a, b) => b.count - a.count)
    .map((entry, index) => {
      if (entry.count !== previousCount) rank = index + 1;
      previousCount = entry.count;
      return { ...entry, rank: entry.count > 0 ? rank : null };
    });
}

const attemptPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function readClubAttempt(value: unknown): ClubAttempt | null {
  if (!value || typeof value !== "object" || !("attemptId" in value) || !("revision" in value)) return null;
  const { attemptId, revision } = value;
  if (typeof attemptId !== "string" || !attemptPattern.test(attemptId)
    || typeof revision !== "number" || !Number.isInteger(revision) || revision < 1 || revision > 2_147_483_647) return null;
  return { attemptId, revision };
}

export function readClubSubmission(value: unknown): ClubSubmission | null {
  const attempt = readClubAttempt(value);
  if (!attempt || !value || typeof value !== "object") return null;
  const mode = "mode" in value ? value.mode : undefined;
  if (mode === undefined || mode === "quick") {
    const id = "resultId" in value ? value.resultId : undefined;
    return typeof id === "string" && isClubMemberId(id) ? { ...attempt, mode: "quick", resultId: id } : null;
  }
  if (mode !== "maniac" || !("resultIds" in value) || !Array.isArray(value.resultIds)) return null;
  const ids: unknown[] = value.resultIds;
  if (!ids.every((id): id is ManiacId => typeof id === "string" && isManiacId(id))) return null;
  return isManiacResultSet(ids) ? { ...attempt, mode, resultIds: ids } : null;
}
