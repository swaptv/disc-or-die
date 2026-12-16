import { evaluateClub, type ClubAnswer } from "./club.ts";
import { maniacProgress, maniacQuestionCount } from "./club-maniac.ts";

type ClubMode = "quick" | "maniac";
type ClubAttempt = { attemptId: string; revision: number };
const key = (mode: ClubMode) => `disc-or-die:club:${mode}:result:v1`;

function readSession(mode: ClubMode): Record<string, unknown> | null {
  try {
    const raw = window.sessionStorage.getItem(key(mode));
    const data: unknown = raw ? JSON.parse(raw) : null;
    return data && typeof data === "object" ? data as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

function readAttempt(value: unknown): ClubAttempt | null {
  if (!value || typeof value !== "object" || !("attemptId" in value) || !("revision" in value)) return null;
  const { attemptId, revision } = value;
  if (typeof attemptId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(attemptId)
    || typeof revision !== "number" || !Number.isInteger(revision) || revision < 1 || revision > 2_147_483_647) return null;
  return { attemptId, revision };
}

export function readQuickClubSession() {
  const data = readSession("quick");
  if (!data || !Array.isArray(data.answers)) return null;
  const answers = data.answers as ClubAnswer[];
  const result = evaluateClub(answers);
  if (!result) return null;
  const attempt = readAttempt(data.attempt);
  return { answers, submission: attempt && { ...attempt, resultId: result.id } };
}

export function readManiacClubSession() {
  const data = readSession("maniac");
  if (!data || !Array.isArray(data.answers) || !Array.isArray(data.ties)) return null;
  const answers = data.answers as ClubAnswer[];
  const ties = data.ties as number[];
  const progress = maniacProgress(answers, ties);
  if (!progress?.done || progress.steps.length !== ties.length) return null;
  return { answers, ties, step: maniacQuestionCount + progress.steps.length };
}

export function saveClubSession(mode: ClubMode, data: object | null) {
  try {
    if (data) window.sessionStorage.setItem(key(mode), JSON.stringify(data));
    else window.sessionStorage.removeItem(key(mode));
  } catch {
    // The current result still works when browser storage is unavailable.
  }
}
