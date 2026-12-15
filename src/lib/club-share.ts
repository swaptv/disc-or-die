import { BASE_PATH } from "./base-path.ts";
import { clubAxes, clubAxesCode, clubMembers, isClubAxesCode, isClubMemberId, isClubScore, type ClubMemberId, type ClubResult } from "./club.ts";
import type { CourtJudge } from "./court-judge.ts";
import { isLocale, type Locale } from "./i18n.ts";

export type ClubShare = { id: ClubMemberId; score: number; locale: Locale; judge?: CourtJudge; axes?: ClubResult["axes"] };

export function readClubShare(params: URLSearchParams, fallbackLocale: Locale): ClubShare | null {
  const allowed = ["v", "game", "id", "score", "lang", "judge", "axes"];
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
  const share: ClubShare = { id, score, locale: lang ?? fallbackLocale, ...(judge === "dog" ? { judge } : {}) };
  const axesCode = params.get("axes");
  if (axesCode === null) return share;
  if (!/^[0-4]{5}$/.test(axesCode)) return null;
  const values = Array.from(axesCode, Number);
  if (values.reduce((sum, value) => sum + value, 0) * 5 !== score || !isClubAxesCode(id, axesCode)) return null;
  const axes = Object.fromEntries(clubAxes.map((axis, index) => [axis, values[index]])) as ClubResult["axes"];
  return { ...share, axes };
}

export function clubShareParams(share: ClubShare) {
  const params = new URLSearchParams({ v: "2", game: "club", id: share.id, score: String(share.score), lang: share.locale });
  if (share.judge === "dog") params.set("judge", share.judge);
  if (share.axes) params.set("axes", clubAxesCode(share.axes));
  return params;
}

export function clubImagePath(share: ClubShare, portrait = false) {
  const params = clubShareParams(share);
  params.delete("axes");
  if (portrait) params.set("format", "portrait");
  return `${BASE_PATH}/share/club-image?${params}`;
}

export const clubGameName: readonly [string, string] = ["映画コレクター重症度診断", "Film Collector Severity Check"];

export function clubPost(share: ClubShare) {
  const { id, locale, score } = share;
  const member = clubMembers[id];
  if (locale === "ja") {
    return `「${member.title[0]}」\n私の映画コレクター重症度は ${score}% です\n\n${member.line[0]}\n\nあなたは何タイプ？\n#映画コレクター重症度診断 #DiscOrDie`;
  }
  return `My film collector severity is ${score}%.\n\n${member.title[1]}\n${member.line[1]}\n\nWhat type is your shelf? #DiscOrDie`;
}
