import { BASE_PATH } from "./base-path.ts";
import { isManiacId, isManiacResultSet, maniacIds, maniacMembers, type ManiacId } from "./club-maniac.ts";
import type { CourtJudge } from "./court-judge.ts";
import { isLocale, type Locale } from "./i18n.ts";

/** One title, or the titles still tied after the tie-break questions, in title order. */
export type ManiacShare = { ids: ManiacId[]; locale: Locale; judge?: CourtJudge };

/** `v=2&game=maniac&ids=02-08&lang=ja&judge=dog`. Only results the diagnosis can produce are accepted. */
export function readManiacShare(params: URLSearchParams, fallbackLocale: Locale): ManiacShare | null {
  const allowed = ["v", "game", "ids", "lang", "judge"];
  const keys = [...params.keys()];
  if (keys.some(key => !allowed.includes(key)) || new Set(keys).size !== keys.length) return null;
  if (params.get("v") !== "2" || params.get("game") !== "maniac") return null;
  const raw = params.get("ids");
  if (!raw || !/^\d{2}(?:-\d{2}){0,11}$/.test(raw)) return null;
  const ids = raw.split("-");
  if (!ids.every(isManiacId)) return null;
  const ordered = ids.every((id, index) => index === 0 || maniacIds.indexOf(ids[index - 1]) < maniacIds.indexOf(id));
  if (!ordered || !isManiacResultSet(ids)) return null;
  const lang = params.get("lang");
  const judge = params.get("judge");
  if (lang !== null && !isLocale(lang)) return null;
  if (judge !== null && judge !== "dog" && judge !== "cat") return null;
  return { ids, locale: lang ?? fallbackLocale, ...(judge === "dog" ? { judge } : {}) };
}

export function maniacShareParams(share: ManiacShare) {
  const params = new URLSearchParams({ v: "2", game: "maniac", ids: share.ids.join("-"), lang: share.locale });
  if (share.judge === "dog") params.set("judge", share.judge);
  return params;
}

export function maniacImagePath(share: ManiacShare, portrait = false) {
  const params = maniacShareParams(share);
  if (portrait) params.set("format", "portrait");
  return `${BASE_PATH}/share/maniac-image?${params}`;
}

export function maniacPost(share: ManiacShare) {
  const members = share.ids.map(id => maniacMembers[id]);
  if (share.locale === "ja") {
    const titles = members.map(member => `「${member.title[0]}」`).join("×");
    const lines = members.map(member => member.line[0]).join("\n");
    return `${titles}\n映画コレクター重症度診断・マニアック版の結果です\n\n${lines}\n\nあなたは何タイプ？\n#映画コレクター重症度診断 #DiscOrDie`;
  }
  const titles = members.map(member => member.title[1]).join(" × ");
  const lines = members.map(member => member.line[1]).join("\n");
  return `My Film Collector Severity Check (Maniac Edition) result:\n\n${titles}\n${lines}\n\nWhat type is your shelf? #DiscOrDie`;
}
