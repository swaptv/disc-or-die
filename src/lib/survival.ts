import { BASE_PATH } from "./base-path.ts";
import { readClubAttempt, type ClubAttempt } from "./club-results.ts";
import type { Locale } from "./i18n.ts";

type Copy = readonly [ja: string, en: string];

export const survivalText = (locale: Locale, [ja, en]: Copy) => locale === "ja" ? ja : en;

/** A film in a bracket. Titles and posters are fixed here (checked against TMDB) so the game works without TMDB. */
export type SurvivalFilm = { id: number; title: Copy; year: string; poster: Copy };

export type SurvivalBracket = {
  id: string;
  name: Copy;
  /** Seed order: films 0 and 1 meet in the first match, 2 and 3 in the second, and so on. Fixed for everyone. */
  films: readonly SurvivalFilm[];
};

const horror16: SurvivalBracket = {
  id: "horror-16",
  name: ["究極のホラー16本", "The Ultimate Horror 16"],
  films: [
    { id: 348, title: ["エイリアン", "Alien"], year: "1979", poster: ["/y860BWR69jphMYhA2gXbFlCsCDe.jpg", "/vfrQk5IPloGg1v9Rzbh2Eg3VGyM.jpg"] },
    { id: 1091, title: ["遊星からの物体X", "The Thing"], year: "1982", poster: ["/j1V5b2Db2nQ4QWIf7wd9gtgsBlt.jpg", "/tzGY49kseSE9QAKk47uuDGwnSCu.jpg"] },
    { id: 694, title: ["シャイニング", "The Shining"], year: "1980", poster: ["/njWo2LDTRPbb7Rt0lHkksrl0VOk.jpg", "/uAR0AWqhQL1hQa69UDEbb2rE5Wx.jpg"] },
    { id: 9552, title: ["エクソシスト", "The Exorcist"], year: "1973", poster: ["/n2VGwV9TGlKj8GUvfZVlrexK3VG.jpg", "/5x0CeVHJI8tcDx8tUUwYHQSNILq.jpg"] },
    { id: 948, title: ["ハロウィン", "Halloween"], year: "1978", poster: ["/uewjItQDpHMLQggY9G8S0ZlVI6T.jpg", "/wijlZ3HaYMvlDTPqJoTCWKFkCPU.jpg"] },
    { id: 30497, title: ["悪魔のいけにえ", "The Texas Chain Saw Massacre"], year: "1974", poster: ["/gcGxWfOGY3TTzL7TJfVWrnCBfFo.jpg", "/mpgkRPH1GNkMCgdPk2OMyHzAks7.jpg"] },
    { id: 539, title: ["サイコ", "Psycho"], year: "1960", poster: ["/r7Ass1MS3qJgqOg7BtCLNxFFMPY.jpg", "/yz4QVqPx3h1hD1DfqqQkCq3rmxW.jpg"] },
    { id: 805, title: ["ローズマリーの赤ちゃん", "Rosemary’s Baby"], year: "1968", poster: ["/qTva1kd7ogSafqKmaA9w7w56cP6.jpg", "/kKvQ0pyMnJweWVz2Pwbyeivq5Zk.jpg"] },
    { id: 10331, title: ["ナイト・オブ・ザ・リビング・デッド", "Night of the Living Dead"], year: "1968", poster: ["/guPEGZgQ5SA1gu799at1OQSIUfv.jpg", "/cnVAhFo8S8tVQL91RKmK53ZoXUD.jpg"] },
    { id: 923, title: ["ゾンビ", "Dawn of the Dead"], year: "1978", poster: ["/rjWHn3PwyiHSDh5t7pF3eXdtY1Z.jpg", "/70MY8H0bLMvXf8ED2SgVMPhDVVM.jpg"] },
    { id: 377, title: ["エルム街の悪夢", "A Nightmare on Elm Street"], year: "1984", poster: ["/ejRvLtv0qpoEDc7Xh9kRTRGOPBy.jpg", "/b9rMHAAKISRmIonaQd9Cccx0S4X.jpg"] },
    { id: 794, title: ["オーメン", "The Omen"], year: "1976", poster: ["/zycKFDg7bWx3kMQVYRU0eRMFJfl.jpg", "/kMBBlvqdfxnXkfEGugmMwvlBHnU.jpg"] },
    { id: 2671, title: ["リング", "Ring"], year: "1998", poster: ["/6KWX8jRZHtfXLGGViKAcUW41ZXs.jpg", "/1YINof6kN5yRdePEbcU5360ejoq.jpg"] },
    { id: 11906, title: ["サスペリア", "Suspiria"], year: "1977", poster: ["/x55c8ABNRzG2f2OjBTNHMcjvtXb.jpg", "/f4EJQrq5bKCqJK6I5moST9kur2p.jpg"] },
    { id: 493922, title: ["ヘレディタリー／継承", "Hereditary"], year: "2018", poster: ["/t0Lr3xOB88ifQgsVFC9iadmYVc2.jpg", "/4GFPuL14eXi66V96xBWY73Y9PfR.jpg"] },
    { id: 419430, title: ["ゲット・アウト", "Get Out"], year: "2017", poster: ["/lIiu916nD00DMbpOBxM9LE624YY.jpg", "/tFXcEccSQMf3lfhfXKSU9iRBpa3.jpg"] },
  ],
};

export const survivalBrackets: Record<string, SurvivalBracket> = { [horror16.id]: horror16 };
export const currentSurvivalBracket = horror16;

export const isSurvivalBracketId = (value: unknown): value is string =>
  typeof value === "string" && Object.hasOwn(survivalBrackets, value);

export function survivalFilm(bracket: SurvivalBracket, id: number) {
  return bracket.films.find(film => film.id === id) ?? null;
}

/** Number of choices in a full bracket: every film but the last one standing is eliminated once. */
export const survivalMatchCount = (bracket: SurvivalBracket) => bracket.films.length - 1;

export type SurvivalMatch = { index: number; round: number; a: number; b: number };

/**
 * The matches a run has reached so far: every match decided by `picks`, plus the next one to decide.
 * Returns null when a pick is not one of its match's two films.
 */
export function survivalMatches(bracket: SurvivalBracket, picks: readonly number[]): SurvivalMatch[] | null {
  const total = survivalMatchCount(bracket);
  if (picks.length > total) return null;
  const matches: SurvivalMatch[] = [];
  let field = bracket.films.map(film => film.id);
  let round = 0;
  while (field.length > 1) {
    const next: number[] = [];
    for (let slot = 0; slot < field.length; slot += 2) {
      const index = matches.length;
      const match = { index, round, a: field[slot], b: field[slot + 1] };
      matches.push(match);
      if (index === picks.length) return matches;
      const pick = picks[index];
      if (pick !== match.a && pick !== match.b) return null;
      next.push(pick);
    }
    field = next;
    round += 1;
  }
  return matches;
}

export const survivalLoser = (match: SurvivalMatch, winner: number) => winner === match.a ? match.b : match.a;

const roundNames: Record<number, Copy> = {
  1: ["決勝", "Final"],
  2: ["準決勝", "Semifinal"],
  4: ["準々決勝", "Quarterfinal"],
};

/** "1回戦", "準々決勝" … named from the number of matches in the round, so a 32-film bracket reads the same way. */
export function survivalRoundName(bracket: SurvivalBracket, round: number): Copy {
  const matchesInRound = bracket.films.length / 2 ** (round + 1);
  return roundNames[matchesInRound] ?? [`${round + 1}回戦`, `Round ${round + 1}`];
}

/** A finished run sent to the public tally. Only TMDB ids of the bracket are accepted. */
export type SurvivalSubmission = ClubAttempt & { bracket: string; picks: number[] };

export function readSurvivalSubmission(value: unknown): SurvivalSubmission | null {
  const attempt = readClubAttempt(value);
  if (!attempt || !value || typeof value !== "object") return null;
  const { bracket: bracketId, picks } = value as Record<string, unknown>;
  if (!isSurvivalBracketId(bracketId) || !Array.isArray(picks)) return null;
  const bracket = survivalBrackets[bracketId];
  if (picks.length !== survivalMatchCount(bracket) || !picks.every(pick => typeof pick === "number")) return null;
  return survivalMatches(bracket, picks) ? { ...attempt, bracket: bracketId, picks: [...picks] } : null;
}

/** Every decided match of a finished run as winner and loser, for the server to record. */
export function survivalResults(bracket: SurvivalBracket, picks: readonly number[]) {
  const matches = survivalMatches(bracket, picks);
  if (!matches || picks.length !== survivalMatchCount(bracket)) return null;
  return matches.map(match => ({ match: match.index, winner: picks[match.index], loser: survivalLoser(match, picks[match.index]) }));
}

/** The public tally as the server returns it: finished runs, champions, and every head-to-head result. */
export type SurvivalTally = {
  total: number;
  champions: Record<string, number>;
  results: { winner: number; loser: number; count: number }[];
};

export function readSurvivalTally(value: unknown): SurvivalTally | null {
  if (!value || typeof value !== "object") return null;
  const { total, champions, results } = value as Record<string, unknown>;
  if (typeof total !== "number" || !champions || typeof champions !== "object" || !Array.isArray(results)) return null;
  return { total, champions: champions as Record<string, number>, results: results.filter(row =>
    row && typeof row.winner === "number" && typeof row.loser === "number" && typeof row.count === "number") };
}

/** Below this many votes a share is too noisy to show. */
export const survivalMinVotes = 10;

export type SurvivalVerdict =
  | { kind: "pair"; percent: number; agree: boolean; votes: number }
  | { kind: "film"; percent: number; votes: number }
  | { kind: "few"; votes: number };

/**
 * How others decided the same choice: the head-to-head share when enough people met this pair,
 * otherwise how often the picked film survives any match, otherwise too few votes to say.
 */
export function survivalVerdict(tally: SurvivalTally, winner: number, loser: number): SurvivalVerdict {
  let same = 0;
  let other = 0;
  let filmWins = 0;
  let filmMatches = 0;
  for (const row of tally.results) {
    if (row.winner === winner && row.loser === loser) same += row.count;
    if (row.winner === loser && row.loser === winner) other += row.count;
    if (row.winner === winner) { filmWins += row.count; filmMatches += row.count; }
    if (row.loser === winner) filmMatches += row.count;
  }
  const votes = same + other;
  if (votes >= survivalMinVotes) {
    const percent = Math.round((100 * same) / votes);
    return percent >= 50 ? { kind: "pair", percent, agree: true, votes } : { kind: "pair", percent: 100 - percent, agree: false, votes };
  }
  if (filmMatches >= survivalMinVotes) return { kind: "film", percent: Math.round((100 * filmWins) / filmMatches), votes: filmMatches };
  return { kind: "few", votes };
}

/** Champions of the bracket, most-chosen first, with every film listed. */
export function survivalChampionRanking(bracket: SurvivalBracket, tally: SurvivalTally) {
  return bracket.films
    .map((film, seed) => ({ film, seed, count: Number(tally.champions[String(film.id)]) || 0 }))
    .sort((a, b) => b.count - a.count || a.seed - b.seed);
}

/** First-round pairings with how many people kept each side. Everyone meets these, so they compare fairly. */
export function survivalOpeningMatches(bracket: SurvivalBracket, tally: SurvivalTally) {
  const count = (winner: number, loser: number) =>
    tally.results.filter(row => row.winner === winner && row.loser === loser).reduce((sum, row) => sum + row.count, 0);
  const opening: { a: SurvivalFilm; b: SurvivalFilm; aCount: number; bCount: number }[] = [];
  for (let slot = 0; slot < bracket.films.length; slot += 2) {
    const a = bracket.films[slot];
    const b = bracket.films[slot + 1];
    opening.push({ a, b, aCount: count(a.id, b.id), bCount: count(b.id, a.id) });
  }
  return opening;
}

/* Sharing a result: the bracket, the champion and the film it beat in the final. */

export type SurvivalShare = { bracket: string; champion: number; runnerUp: number; locale: Locale };

export function readSurvivalShare(params: URLSearchParams, fallbackLocale: Locale): SurvivalShare | null {
  const allowed = ["v", "game", "bracket", "champion", "final", "lang"];
  const keys = [...params.keys()];
  if (keys.some(key => !allowed.includes(key)) || new Set(keys).size !== keys.length) return null;
  if (params.get("v") !== "1" || params.get("game") !== "survival") return null;
  const bracketId = params.get("bracket");
  const lang = params.get("lang");
  if (!isSurvivalBracketId(bracketId) || (lang !== null && lang !== "ja" && lang !== "en")) return null;
  const bracket = survivalBrackets[bracketId];
  const champion = Number(params.get("champion"));
  const runnerUp = Number(params.get("final"));
  if (champion === runnerUp || !survivalFilm(bracket, champion) || !survivalFilm(bracket, runnerUp)) return null;
  return { bracket: bracketId, champion, runnerUp, locale: lang ?? fallbackLocale };
}

export function survivalShareFromPicks(bracket: SurvivalBracket, picks: readonly number[], locale: Locale): SurvivalShare | null {
  const results = survivalResults(bracket, picks);
  const final = results?.at(-1);
  return final ? { bracket: bracket.id, champion: final.winner, runnerUp: final.loser, locale } : null;
}

export function survivalShareParams(share: SurvivalShare) {
  return new URLSearchParams({
    v: "1", game: "survival", bracket: share.bracket, champion: String(share.champion), final: String(share.runnerUp), lang: share.locale,
  });
}

export const survivalSharePath = (share: SurvivalShare) => `${BASE_PATH}/share?${survivalShareParams(share)}`;
export const survivalImagePath = (share: SurvivalShare) => `${BASE_PATH}/share/survival-image?${survivalShareParams(share)}`;

export const survivalQuote = (locale: Locale, title: string) => locale === "ja" ? `『${title}』` : `“${title}”`;

export function survivalPost(share: SurvivalShare) {
  const bracket = survivalBrackets[share.bracket];
  const { locale } = share;
  const champion = survivalText(locale, survivalFilm(bracket, share.champion)!.title);
  const runnerUp = survivalText(locale, survivalFilm(bracket, share.runnerUp)!.title);
  const name = survivalText(locale, bracket.name);
  return locale === "ja"
    ? `映画二択サバイバル「${name}」\n最後に残したのは『${champion}』。\n決勝で『${runnerUp}』を消しました。\nあなたはどちらを残す？\n#映画二択サバイバル #DiscOrDie`
    : `Film Survival: ${name}\nThe last film standing: “${champion}”.\nI let “${runnerUp}” go in the final.\nWhich one would you keep?\n#DiscOrDie`;
}

export function survivalXUrl(share: SurvivalShare, origin: string) {
  return `https://twitter.com/intent/tweet?${new URLSearchParams({ text: survivalPost(share), url: new URL(survivalSharePath(share), origin).href })}`;
}
