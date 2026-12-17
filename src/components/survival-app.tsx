"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { trackResult } from "@/lib/analytics";
import { BASE_PATH } from "@/lib/base-path";
import { nextClubAttempt } from "@/lib/club-session";
import { readClubAttempt, type ClubAttempt } from "@/lib/club-results";
import { copyText } from "@/lib/copy-text";
import { courtLocation, type CourtJudge } from "@/lib/court-judge";
import { siteOrigin } from "@/lib/court-share";
import type { Locale } from "@/lib/i18n";
import {
  readSurvivalTally, survivalBrackets, survivalChampionRanking, survivalFilm, survivalImagePath, survivalLoser, survivalMatchCount,
  survivalMatches, survivalPost, survivalQuote, survivalShareFromRun, survivalSharePath, survivalShuffle, survivalText,
  survivalVerdict, survivalWaiting, survivalWinsText, survivalXUrl, isSurvivalOrder, type SurvivalBracket, type SurvivalFilm, type SurvivalSubmission, type SurvivalTally,
} from "@/lib/survival";
import { ClubSessionShell, useDropFreshParam } from "./club-session-shell";
import { ImageShareButton } from "./court-result";
import { useCourtJudge } from "./court-shell";
import { Film30Banner } from "./film30-banner";
import { useLanguage } from "./language-provider";

/* Posters */

export function SurvivalPoster({ film, locale, size = "w342", className = "survival-poster" }: {
  film: SurvivalFilm; locale: Locale; size?: "w92" | "w185" | "w342" | "w500"; className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const path = survivalText(locale, film.poster);
  if (failed) return <span className={`${className} survival-poster-blank`} aria-hidden="true">{survivalText(locale, film.title)}</span>;
  // eslint-disable-next-line @next/next/no-img-element -- a fixed TMDB poster size needs no Next.js image processing.
  return <img className={className} src={`https://image.tmdb.org/t/p/${size}${path}`} alt="" width={342} height={513}
    loading="lazy" onError={() => setFailed(true)} />;
}

/* The tally of everyone else's runs, loaded once per visit. */

type TallyState = { status: "loading" } | { status: "ready"; tally: SurvivalTally } | { status: "failed" };

export function useSurvivalTally(bracket: SurvivalBracket, enabled = true, retry = 0): TallyState {
  const [state, setState] = useState<TallyState>({ status: "loading" });
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetch(`${BASE_PATH}/api/survival/results?bracket=${encodeURIComponent(bracket.id)}`, { cache: "no-store" })
      .then(async response => {
        const tally = response.ok ? readSurvivalTally(await response.json()) : null;
        if (!tally) throw new Error("Tally unavailable");
        if (active) setState({ status: "ready", tally });
      })
      .catch(() => { if (active) setState({ status: "failed" }); });
    return () => { active = false; };
  }, [bracket.id, enabled, retry]);
  return enabled ? state : { status: "failed" };
}

/* Progress saved in this tab, so a reload keeps the run. */

const storageKey = (bracket: SurvivalBracket) => `disc-or-die:survival:${bracket.id}:v2`;
type SavedRun = { order: number[]; picks: number[]; attempt: ClubAttempt | null };

function readRun(bracket: SurvivalBracket): SavedRun | null {
  try {
    const data: unknown = JSON.parse(window.sessionStorage.getItem(storageKey(bracket)) ?? "null");
    if (!data || typeof data !== "object") return null;
    const { order, picks, attempt } = data as Record<string, unknown>;
    if (!isSurvivalOrder(bracket, order) || !Array.isArray(picks) || !picks.every(pick => typeof pick === "number")
      || !survivalMatches(bracket, order, picks)) return null;
    return { order, picks, attempt: readClubAttempt(attempt) };
  } catch {
    return null;
  }
}

function saveRun(bracket: SurvivalBracket, run: SavedRun | null) {
  try {
    if (run) window.sessionStorage.setItem(storageKey(bracket), JSON.stringify(run));
    else window.sessionStorage.removeItem(storageKey(bracket));
  } catch {
    // The run still works for this page view when storage is unavailable.
  }
}

/** How long a decided match stays on show before the next one comes on by itself. */
const survivalRevealMs = 2400;

/* Screens */

function SurvivalIntro({ bracket, onStart }: { bracket: SurvivalBracket; onStart: () => void }) {
  const { locale } = useLanguage();
  const judge = useCourtJudge();
  return <section className="survival-flow survival-intro">
    <p className="survival-kicker">DOD — 004 <span>FILM SURVIVAL</span></p>
    <h1 data-survival-focus tabIndex={-1}>{survivalText(locale, ["映画二択サバイバル", "Film Survival"])}</h1>
    <p className="survival-topic">{survivalText(locale, bracket.name)}</p>
    <p className="survival-lead">{survivalText(locale, [
      "画面に映画が2本並びます。残せるのは片方だけ。選ばなかった一本は、二度と観られなくなります。",
      "Two films, side by side. You can keep only one. The other is gone for good, and you can never watch it again.",
    ])}</p>
    <ul className="survival-lineup" aria-label={survivalText(locale, ["出場する16本", "The 16 films"])}>
      {bracket.films.map(film => <li key={film.id}>
        <SurvivalPoster film={film} locale={locale} size="w185" />
        <span className="sr-only">{survivalText(locale, film.title)}</span>
      </li>)}
    </ul>
    <p className="survival-rules">{survivalText(locale, [
      `残した1本はその場に残り、次の挑戦者を迎えます。登場順は毎回ランダム。全${survivalMatchCount(bracket)}試合で最後の1本を決めます。選んだら取り消せません。`,
      `The film you keep stays on and faces the next challenger. The order is random every time. ${survivalMatchCount(bracket)} matches, one film left standing. Every choice is final.`,
    ])}</p>
    <button type="button" className="primary survival-wide" onClick={onStart}>
      {survivalText(locale, ["はじめる", "Start"])}<span aria-hidden="true">→</span></button>
    <Link className="back" href={courtLocation("/survival/results", locale, judge)}>
      {survivalText(locale, ["みんなの結果を見る", "See everyone’s results"])} ↗</Link>
  </section>;
}

function OthersLine({ tally, winner, loser }: { tally: TallyState; winner: SurvivalFilm; loser: SurvivalFilm }) {
  const { locale } = useLanguage();
  if (tally.status === "loading") return <p className="survival-others" role="status">{survivalText(locale, ["集計を読み込み中…", "Loading everyone’s picks…"])}</p>;
  if (tally.status === "failed") return <p className="survival-others" role="status">{survivalText(locale, ["他の参加者の集計は、いまは表示できません。", "Everyone’s picks are unavailable right now."])}</p>;
  const verdict = survivalVerdict(tally.tally, winner.id, loser.id);
  const keep = survivalQuote(locale, survivalText(locale, winner.title));
  const other = survivalQuote(locale, survivalText(locale, loser.title));
  let text: string;
  if (verdict.kind === "pair") {
    text = verdict.agree
      ? survivalText(locale, [`他の参加者の${verdict.percent}%も${keep}を残しています（${verdict.votes}人中）。`,
        `${verdict.percent}% of other players also kept ${keep} (${verdict.votes} ${verdict.votes === 1 ? "player" : "players"}).`])
      : survivalText(locale, [`他の参加者の${verdict.percent}%は${other}を残しています（${verdict.votes}人中）。`,
        `${verdict.percent}% of other players kept ${other} instead (${verdict.votes} ${verdict.votes === 1 ? "player" : "players"}).`]);
  } else if (verdict.kind === "film") {
    text = survivalText(locale, [
      `この組み合わせを選んだのはあなたが最初です。${keep}は、これまでの対戦の${verdict.percent}%で残っています（${verdict.votes}試合）。`,
      `You are the first to meet this pair. ${keep} has survived ${verdict.percent}% of its matches so far (${verdict.votes}).`,
    ]);
  } else {
    text = survivalText(locale, [`${keep}を選んだ記録は、あなたが最初です。`, `You are the first on record to face ${keep}.`]);
  }
  const percent = verdict.kind === "pair" ? (verdict.agree ? verdict.percent : 100 - verdict.percent) : null;
  return <div className="survival-others" role="status">
    <p>{text}</p>
    {percent !== null && <div className="survival-split" aria-hidden="true">
      <span style={{ width: `${percent}%` }}>{percent}%</span>
      <span style={{ width: `${100 - percent}%` }}>{100 - percent}%</span>
    </div>}
  </div>;
}

function SurvivalMatchView({ bracket, order, picks, revealed, tally, onPick, onNext }: {
  bracket: SurvivalBracket; order: number[]; picks: number[]; revealed: boolean; tally: TallyState;
  onPick: (id: number) => void; onNext: () => void;
}) {
  const { locale } = useLanguage();
  const matches = survivalMatches(bracket, order, picks)!;
  const total = survivalMatchCount(bracket);
  // While a decided match is on show, it is the last decided one; otherwise the next one to decide.
  const match = revealed ? matches[picks.length - 1] : matches[picks.length];
  const winnerId = revealed ? picks[picks.length - 1] : null;
  const films = [survivalFilm(bracket, match.holder)!, survivalFilm(bracket, match.challenger)!];
  const waiting = survivalWaiting(bracket, match);
  const last = match.index === total - 1;
  // The holder's streak counts the match just decided once it is on show.
  const streak = revealed && winnerId === match.holder ? match.streak + 1 : match.streak;
  return <section className="survival-flow survival-match">
    <div className="survival-progress">
      <span>{survivalText(locale, [`第${match.index + 1}試合`, `Match ${match.index + 1}`])}</span>
      <span>{String(match.index + 1).padStart(2, "0")} / {total}</span>
    </div>
    <div className="survival-track" role="progressbar" aria-label={survivalText(locale, ["進行", "Progress"])} aria-valuemin={1} aria-valuemax={total}
      aria-valuenow={match.index + 1} aria-valuetext={survivalText(locale, [`全${total}試合中${match.index + 1}試合目`, `Match ${match.index + 1} of ${total}`])}>
      <span style={{ width: `${(100 * (picks.length)) / total}%` }} />
    </div>
    <h1 data-survival-focus tabIndex={-1}>{revealed
      ? survivalText(locale, ["一本が消えました。", "One film is gone."])
      : survivalText(locale, ["どちらを残す？", "Which one stays?"])}</h1>
    {/* One slot above the posters, so everyone's picks show on small screens without scrolling and nothing jumps. */}
    <div className="survival-slot">
      {revealed && winnerId !== null ? <>
        <OthersLine tally={tally} winner={survivalFilm(bracket, winnerId)!} loser={survivalFilm(bracket, survivalLoser(match, winnerId))!} />
        {/* Moves on by itself after survivalRevealMs; the bar shows the wait and the button skips it. */}
        <div className="survival-slot-foot">
          <div className="survival-countdown" aria-hidden="true"><span style={{ animationDuration: `${survivalRevealMs}ms` }} /></div>
          <button type="button" className="survival-skip" onClick={onNext} data-survival-next>
            {last ? survivalText(locale, ["最後の一本へ", "To the last film standing"]) : survivalText(locale, ["次の試合へ", "Next match"])}
            <span aria-hidden="true"> ›</span></button>
        </div>
      </> : <p className="survival-note">{survivalText(locale, ["選ばなかった一本は、二度と観られなくなります。", "The one you don’t pick can never be watched again."])}</p>}
    </div>
    <div className="survival-pair" data-revealed={revealed || undefined}>
      {films.map((film, side) => {
        const state = winnerId === null ? undefined : winnerId === film.id ? "kept" : "gone";
        const title = survivalText(locale, film.title);
        return <button type="button" key={film.id} className="survival-choice" data-state={state} disabled={revealed}
          aria-label={survivalText(locale, [`『${title}』を残す`, `Keep ${title}`])} onClick={() => onPick(film.id)}>
          <span className="survival-badge" data-role={side === 0 ? "holder" : "challenger"}>{side === 0
            ? (streak ? survivalText(locale, [`${streak}連勝中`, `${streak} in a row`]) : survivalText(locale, ["先攻", "First up"]))
            : survivalText(locale, ["挑戦者", "Challenger"])}</span>
          <span className="survival-choice-art">
            <SurvivalPoster film={film} locale={locale} />
            {state === "gone" && <span className="survival-stamp">{survivalText(locale, ["消滅", "GONE"])}</span>}
            {state === "kept" && <span className="survival-stamp survival-stamp-kept">{survivalText(locale, ["残す", "KEPT"])}</span>}
            {side === 0 && <span className="survival-vs" aria-hidden="true">VS</span>}
          </span>
          <span className="survival-choice-title">{title}</span>
          <span className="survival-choice-year">{film.year}</span>
        </button>;
      })}
    </div>
    <p className="survival-waiting">{waiting
      ? survivalText(locale, [`控えの挑戦者 あと${waiting}本`, `${waiting} ${waiting === 1 ? "challenger" : "challengers"} still waiting`])
      : survivalText(locale, ["これが最後の挑戦者です。", "This is the last challenger."])}</p>
  </section>;
}

function SurvivalShareActions({ bracket, order, picks }: { bracket: SurvivalBracket; order: number[]; picks: number[] }) {
  const { locale } = useLanguage();
  const [copied, setCopied] = useState<"done" | "failed" | null>(null);
  const share = survivalShareFromRun(bracket, order, picks, locale)!;
  const origin = typeof window === "undefined" ? siteOrigin : window.location.origin;
  const url = new URL(survivalSharePath(share), origin).href;
  const post = survivalPost(share);
  return <div className="survival-share">
    <a className="primary" href={survivalXUrl(share, origin)} target="_blank" rel="noopener noreferrer">
      {survivalText(locale, ["Xで投稿", "Post on X"])}<span aria-hidden="true">↗</span></a>
    <div className="survival-share-row">
      <button type="button" className="secondary" onClick={async () => setCopied(await copyText(url) ? "done" : "failed")}>
        {survivalText(locale, ["リンクをコピー", "Copy link"])}</button>
      <a className="secondary" href={survivalImagePath(share)} download="disc-or-die-survival.png" target="_blank" rel="noopener">
        {survivalText(locale, ["画像を保存", "Save image"])}</a>
    </div>
    <ImageShareButton imagePath={survivalImagePath(share)} filename="disc-or-die-survival.png" text={`${post}\n${url}`} />
    <p role="status" className="fine-print">{copied && survivalText(locale, copied === "done"
      ? ["リンクをコピーしました。", "Link copied."]
      : ["コピーできませんでした。「Xで投稿」をお使いください。", "The link could not be copied. Use “Post on X” instead."])}</p>
  </div>;
}

function SurvivalResult({ bracket, order, picks, tally, recorded, onRestart }: {
  bracket: SurvivalBracket; order: number[]; picks: number[]; tally: TallyState; recorded: boolean; onRestart: () => void;
}) {
  const { locale } = useLanguage();
  const judge = useCourtJudge();
  const matches = survivalMatches(bracket, order, picks)!;
  const champion = survivalFilm(bracket, picks.at(-1)!)!;
  const wins = picks.filter(pick => pick === champion.id).length;
  const final = matches.at(-1)!;
  const runnerUp = survivalFilm(bracket, survivalLoser(final, champion.id))!;
  const gone = matches.map(match => ({ match, film: survivalFilm(bracket, survivalLoser(match, picks[match.index]))! })).reverse();
  const ranking = tally.status === "ready" ? survivalChampionRanking(bracket, tally.tally) : null;
  const championCount = ranking?.find(entry => entry.film.id === champion.id)?.count ?? 0;
  const others = tally.status === "ready" ? tally.tally.total : 0;
  const title = survivalText(locale, champion.title);
  return <section className="survival-flow survival-result">
    <p className="survival-kicker">{survivalText(locale, bracket.name)}</p>
    <div className="survival-champion">
      <SurvivalPoster film={champion} locale={locale} size="w500" />
      <div>
        <p className="survival-label">{survivalText(locale, ["最後に残った1本", "The last film standing"])}</p>
        <h1 data-survival-focus tabIndex={-1}>{title}</h1>
        <p className="survival-choice-year">{champion.year}</p>
        <p className="survival-streak">{survivalText(locale, [`${survivalWinsText(locale, wins)}で生き残りました`, `Survived with ${survivalWinsText(locale, wins)}`])}</p>
        <p className="survival-final">{survivalText(locale, [
          `最後に『${survivalText(locale, runnerUp.title)}』を消しました。`,
          `The last one you let go: “${survivalText(locale, runnerUp.title)}”.`,
        ])}</p>
        {others > 0 && <p className="survival-final">{championCount
          ? survivalText(locale, [
            `他の参加者${others}人のうち${Math.round((100 * championCount) / others)}%が、『${title}』を最後に残しています。`,
            `${Math.round((100 * championCount) / others)}% of ${others} other players also ended with “${title}”.`,
          ])
          : survivalText(locale, [
            `他の参加者${others}人の中に、『${title}』を最後に残した人はまだいません。`,
            `None of the ${others} other players ended with “${title}” yet.`,
          ])}</p>}
      </div>
    </div>
    <SurvivalShareActions bracket={bracket} order={order} picks={picks} />
    <h2 className="survival-subhead">{survivalText(locale, [`あなたが消した${gone.length}本`, `The ${gone.length} films you let go`])}</h2>
    <ol className="survival-graveyard">
      {gone.map(({ match, film }) => <li key={film.id}>
        <SurvivalPoster film={film} locale={locale} size="w185" />
        <span className="survival-grave-title">{survivalText(locale, film.title)}</span>
        <span className="survival-grave-round">{survivalText(locale, [`第${match.index + 1}試合`, `Match ${match.index + 1}`])}</span>
      </li>)}
    </ol>
    {recorded && <p className="fine-print">{survivalText(locale, [
      "各試合で残した作品は、匿名で「みんなの結果」に集計されます。",
      "Your picks are added anonymously to everyone’s results.",
    ])}</p>}
    <Link className="primary survival-wide" href={courtLocation("/survival/results", locale, judge)}>
      {survivalText(locale, ["みんなの結果を見る", "See everyone’s results"])}<span aria-hidden="true">↗</span></Link>
    <button type="button" className="back" onClick={onRestart}>{survivalText(locale, ["もう一度選ぶ", "Play again"])} ↻</button>
    <Film30Banner locale={locale} />
  </section>;
}

/* The app */

type SurvivalAppProps = { judge: CourtJudge; bracketId: string; recordEnabled: boolean; fresh?: boolean };

export function SurvivalApp(props: SurvivalAppProps) {
  return <ClubSessionShell judge={props.judge}><SurvivalFlow {...props} /></ClubSessionShell>;
}

function restorableRun(bracket: SurvivalBracket, fresh: boolean) {
  if (!fresh) return readRun(bracket);
  saveRun(bracket, null);
  return null;
}

function SurvivalFlow({ bracketId, recordEnabled, fresh = false }: SurvivalAppProps) {
  const bracket = survivalBrackets[bracketId];
  const [saved] = useState(() => restorableRun(bracket, fresh));
  useDropFreshParam(fresh);
  const total = survivalMatchCount(bracket);
  const [started, setStarted] = useState(saved !== null);
  const [order, setOrder] = useState<number[]>(() => saved?.order ?? survivalShuffle(bracket));
  const [picks, setPicks] = useState<number[]>(saved?.picks ?? []);
  const [revealed, setRevealed] = useState(false);
  const [attempt, setAttempt] = useState<ClubAttempt | null>(saved?.attempt ?? null);
  const tally = useSurvivalTally(bracket, recordEnabled);
  const finished = picks.length === total && !revealed;
  const nextAt = useRef(-Infinity);
  const root = useRef<HTMLDivElement>(null);
  const screen = !started ? "intro" : finished ? "result" : `match-${picks.length}-${revealed}`;

  useLayoutEffect(() => {
    // After a pick, focus the button that moves on; on a new screen, its heading.
    const target = root.current?.querySelector<HTMLElement>("[data-survival-next]") ?? root.current?.querySelector<HTMLElement>("[data-survival-focus]");
    target?.focus({ preventScroll: true });
    if (!screen.endsWith("true")) window.scrollTo({ top: 0, behavior: "instant" });
  }, [screen]);

  function advance() {
    nextAt.current = performance.now();
    setRevealed(false);
  }

  // A decided match stays on show briefly (the stamp and everyone's picks), then the next match comes on by itself.
  useEffect(() => {
    if (!revealed) return;
    const timer = window.setTimeout(advance, survivalRevealMs);
    return () => window.clearTimeout(timer);
  }, [revealed, picks.length]);

  function record(finalPicks: number[]) {
    const next = nextClubAttempt(attempt);
    setAttempt(next);
    saveRun(bracket, { order, picks: finalPicks, attempt: next });
    trackResult("survival");
    if (!recordEnabled || !next) return;
    const submission: SurvivalSubmission = { ...next, bracket: bracket.id, order, picks: finalPicks };
    void fetch(`${BASE_PATH}/api/survival/results`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(submission), keepalive: true,
    }).catch(() => undefined);
  }

  function pick(id: number) {
    // A double tap on "next match" must not also decide the match that replaces it.
    if (revealed || performance.now() - nextAt.current < 300) return;
    const next = [...picks, id];
    if (!survivalMatches(bracket, order, next)) return;
    setPicks(next);
    setRevealed(true);
    if (next.length === total) record(next);
    else saveRun(bracket, { order, picks: next, attempt });
  }

  function restart() {
    saveRun(bracket, null);
    setOrder(survivalShuffle(bracket));
    setPicks([]);
    setAttempt(null);
    setRevealed(false);
    setStarted(true);
  }

  return <div ref={root} className="survival">
    {!started
      ? <SurvivalIntro bracket={bracket} onStart={() => setStarted(true)} />
      : finished
        ? <SurvivalResult bracket={bracket} order={order} picks={picks} tally={tally} recorded={recordEnabled} onRestart={restart} />
        : <SurvivalMatchView key={`${picks.length}-${revealed}`} bracket={bracket} order={order} picks={picks} revealed={revealed} tally={tally}
          onPick={pick} onNext={advance} />}
  </div>;
}
