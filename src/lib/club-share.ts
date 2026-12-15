import { BASE_PATH } from "./base-path.ts";
import { clubMembers, clubText, isClubMemberId, isClubScore, type ClubMemberId } from "./club.ts";
import type { CourtJudge } from "./court-judge.ts";
import { isLocale, type Locale } from "./i18n.ts";

export type ClubShare = { id: ClubMemberId; score: number; locale: Locale; judge?: CourtJudge };

export function readClubShare(params: URLSearchParams, fallbackLocale: Locale): ClubShare | null {
  const allowed = ["v", "game", "id", "score", "lang", "judge"];
  const keys = [...params.keys()];
  if (keys.some(key => !allowed.includes(key)) || new Set(keys).size !== keys.length) return null;
  const id = params.get("id");
  const rawScore = params.get("score");
  const lang = params.get("lang");
  const judge = params.get("judge");
  if (params.get("v") !== "2" || params.get("game") !== "club" || !id || !isClubMemberId(id)) return null;
  if (rawScore === null || !/^(?:0|[1-9]\d{0,2})$/.test(rawScore)) return null;
  const score = Number(rawScore);
  if (!isClubScore(id, score)) return null;
  if (lang !== null && !isLocale(lang)) return null;
  if (judge !== null && judge !== "dog" && judge !== "cat") return null;
  return { id, score, locale: lang ?? fallbackLocale, ...(judge === "dog" ? { judge } : {}) };
}

export function clubShareParams(share: ClubShare) {
  const params = new URLSearchParams({ v: "2", game: "club", id: share.id, score: String(share.score), lang: share.locale });
  if (share.judge === "dog") params.set("judge", share.judge);
  return params;
}

export function clubImagePath(share: ClubShare, portrait = false) {
  const params = clubShareParams(share);
  if (portrait) params.set("format", "portrait");
  return `${BASE_PATH}/share/club-image?${params}`;
}

export const clubGameName: readonly [string, string] = ["映画コレクター重症度診断", "Film Collector Severity Check"];

export function clubPost(share: ClubShare) {
  const { locale } = share;
  const member = clubMembers[share.id];
  const heading = locale === "ja"
    ? `私の映画コレクター重症度は ${share.score}% です`
    : `My film collector severity is ${share.score}%.`;
  const title = locale === "ja" ? `「${member.title[0]}」` : member.title[1];
  const question = clubText(locale, ["あなたの棚は何タイプ？", "What type is your shelf?"]);
  const hashtags = locale === "ja" ? "#映画コレクター重症度診断 #DiscOrDie" : "#DiscOrDie";
  return `${heading}\n\n${title}\n${clubText(locale, member.line)}\n\n${question} ${hashtags}`;
}
