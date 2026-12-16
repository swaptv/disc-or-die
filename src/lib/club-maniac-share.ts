import { BASE_PATH } from "./base-path.ts";
import {
  isManiacId, isManiacResultSet, isManiacSeverity, maniacIds, maniacMembers, maniacPointsCode, readManiacPoints,
  type ManiacId, type ManiacScores,
} from "./club-maniac.ts";
import type { CourtJudge } from "./court-judge.ts";
import { isLocale, type Locale } from "./i18n.ts";

/**
 * One title, or the titles still tied after the tie-break questions, in title order, with the severity (%).
 * Links made before severity was added have no score and show the card without it.
 */
export type ManiacShare = { ids: ManiacId[]; score?: number; locale: Locale; judge?: CourtJudge; points?: ManiacScores };

/**
 * `v=2&game=maniac&ids=02-08&score=42&lang=ja&judge=dog&pts=…`. Only results and severities the diagnosis can produce
 * are accepted. `pts` (points per title, for the chart) is optional and must agree with the result.
 */
export function readManiacShare(params: URLSearchParams, fallbackLocale: Locale): ManiacShare | null {
  const allowed = ["v", "game", "ids", "score", "lang", "judge", "pts"];
  const keys = [...params.keys()];
  if (keys.some(key => !allowed.includes(key)) || new Set(keys).size !== keys.length) return null;
  if (params.get("v") !== "2" || params.get("game") !== "maniac") return null;
  const raw = params.get("ids");
  if (!raw || !/^\d{2}(?:-\d{2}){0,11}$/.test(raw)) return null;
  const ids = raw.split("-");
  if (!ids.every(isManiacId)) return null;
  const ordered = ids.every((id, index) => index === 0 || maniacIds.indexOf(ids[index - 1]) < maniacIds.indexOf(id));
  if (!ordered || !isManiacResultSet(ids)) return null;
  const rawScore = params.get("score");
  if (rawScore !== null && (!/^(?:0|[1-9]\d{0,2})$/.test(rawScore) || !isManiacSeverity(ids, Number(rawScore)))) return null;
  const lang = params.get("lang");
  const judge = params.get("judge");
  if (lang !== null && !isLocale(lang)) return null;
  if (judge !== null && judge !== "dog" && judge !== "cat") return null;
  const share: ManiacShare = { ids, ...(rawScore === null ? {} : { score: Number(rawScore) }), locale: lang ?? fallbackLocale, ...(judge === "dog" ? { judge } : {}) };
  const code = params.get("pts");
  if (code === null) return share;
  const points = readManiacPoints(code, ids);
  return points ? { ...share, points } : null;
}

export function maniacShareParams(share: ManiacShare) {
  const params = new URLSearchParams({ v: "2", game: "maniac", ids: share.ids.join("-") });
  if (share.score !== undefined) params.set("score", String(share.score));
  params.set("lang", share.locale);
  if (share.judge === "dog") params.set("judge", share.judge);
  if (share.points) params.set("pts", maniacPointsCode(share.points));
  return params;
}

export function maniacImagePath(share: ManiacShare, portrait = false) {
  const params = maniacShareParams(share);
  params.delete("pts");
  if (portrait) params.set("format", "portrait");
  return `${BASE_PATH}/share/maniac-image?${params}`;
}

export function maniacPost(share: ManiacShare) {
  const members = share.ids.map(id => maniacMembers[id]);
  if (share.locale === "ja") {
    const titles = members.map(member => `「${member.title[0]}」`).join("×");
    const lines = members.map(member => member.line[0]).join("\n");
    const severity = share.score === undefined ? "映画コレクター重症度診断・マニアック版の結果です" : `私の映画コレクター重症度（マニアック版）は ${share.score}% です`;
    return `${titles}\n${severity}\n\n${lines}\n\nあなたは何タイプ？\n#映画コレクター重症度診断 #DiscOrDie`;
  }
  const titles = members.map(member => member.title[1]).join(" × ");
  const lines = members.map(member => member.line[1]).join("\n");
  const severity = share.score === undefined ? "My Film Collector Severity Check (Maniac Edition) result:" : `My film collector severity (Maniac Edition) is ${share.score}%.`;
  return `${severity}\n\n${titles}\n${lines}\n\nWhat type is your shelf? #DiscOrDie`;
}
