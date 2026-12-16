import { evaluateClub, type ClubAnswer } from "./club.ts";
import { maniacProgress, maniacQuestionCount } from "./club-maniac.ts";
import { readClubAttempt, type ClubAttempt, type ClubMode, type ManiacSubmission, type QuickSubmission } from "./club-results.ts";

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

export function nextClubAttempt(previous: ClubAttempt | null): ClubAttempt | null {
  const attemptId = previous?.attemptId ?? window.crypto?.randomUUID?.();
  return attemptId ? { attemptId, revision: (previous?.revision ?? 0) + 1 } : null;
}

export function readQuickClubSession() {
  const data = readSession("quick");
  if (!data || !Array.isArray(data.answers)) return null;
  const answers = data.answers as ClubAnswer[];
  const result = evaluateClub(answers);
  if (!result) return null;
  const attempt = readClubAttempt(data.attempt);
  const submission: QuickSubmission | null = attempt && { ...attempt, mode: "quick", resultId: result.id };
  return { answers, submission };
}

export function readManiacClubSession() {
  const data = readSession("maniac");
  if (!data || !Array.isArray(data.answers) || !Array.isArray(data.ties)) return null;
  const answers = data.answers as ClubAnswer[];
  const ties = data.ties as number[];
  const progress = maniacProgress(answers, ties);
  if (!progress?.done || progress.steps.length !== ties.length) return null;
  const attempt = readClubAttempt(data.attempt);
  const submission: ManiacSubmission | null = attempt && { ...attempt, mode: "maniac", resultIds: progress.ids };
  return { answers, ties, step: maniacQuestionCount + progress.steps.length, resultIds: progress.ids, submission };
}

export function resumeManiacSubmission(): ManiacSubmission | null {
  const saved = readManiacClubSession();
  if (!saved) return null;
  if (saved.submission) return saved.submission;

  const attempt = nextClubAttempt(null);
  if (!attempt || !saveClubSession("maniac", { answers: saved.answers, ties: saved.ties, attempt })) return null;
  return { ...attempt, mode: "maniac", resultIds: saved.resultIds };
}

export function saveClubSession(mode: ClubMode, data: object | null) {
  try {
    if (data) window.sessionStorage.setItem(key(mode), JSON.stringify(data));
    else window.sessionStorage.removeItem(key(mode));
    return true;
  } catch {
    // The current result still works when browser storage is unavailable.
    return false;
  }
}
