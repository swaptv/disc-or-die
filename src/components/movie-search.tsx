"use client";
import { useLanguage } from "./language-provider";
import { useEffect, useRef, useState } from "react";
import { BASE_PATH } from "@/lib/base-path";
import type { ApiResponse, MovieMatch } from "@/lib/types";

type SearchState = { status: "idle" | "loading" } | { status: "ready"; movies: MovieMatch[] } | { status: "error"; message: string };
export function MovieSearch({ title, selected, onChange, onSelect, autofocus = true }: {
  title: string;
  selected?: MovieMatch;
  onChange: (title: string) => void;
  onSelect: (movie: MovieMatch) => void;
  autofocus?: boolean;
}) {
  const { t, locale } = useLanguage();
  const [state, setState] = useState<SearchState>({ status: "idle" });
  const pending = useRef<AbortController | null>(null);
  const resultsRef = useRef<HTMLUListElement | null>(null);
  const selectedRef = useRef<HTMLDivElement | null>(null);
  const scrollToSelected = useRef(false);
  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    if (state.status !== "ready") return;
    const frame = window.requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [state]);
  useEffect(() => {
    if (!selected || !scrollToSelected.current) return;
    scrollToSelected.current = false;
    const frame = window.requestAnimationFrame(() => {
      selectedRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [selected]);

  function cancel() { pending.current?.abort(); pending.current = null; }
  async function search() {
    cancel();
    if (!title.trim()) { setState({ status: "error", message: "検索する作品タイトルを入力してください。" }); return; }
    const controller = new AbortController();
    pending.current = controller;
    setState({ status: "loading" });
    try {
      const response = await fetch(`${BASE_PATH}/api/tmdb/search?${new URLSearchParams({ q: title.trim(), lang: locale })}`, { signal: controller.signal });
      const body: ApiResponse<MovieMatch[]> = await response.json();
      if (controller.signal.aborted || pending.current !== controller) return;
      if (!body.ok) setState({ status: "error", message: body.error.message });
      else if (!response.ok) throw new Error("Search failed");
      else if (body.data.length === 1) {
        cancel();
        scrollToSelected.current = true;
        onSelect(body.data[0]);
        setState({ status: "idle" });
      }
      else setState({ status: "ready", movies: body.data });
    } catch {
      if (!controller.signal.aborted && pending.current === controller) setState({ status: "error", message: "検索に接続できませんでした。再試行するか、入力したタイトルで診断を続けてください。" });
    }
  }

  return <div className="movie-search">
    <label htmlFor="movie-title">{t("作品タイトル ")}<span className="field-tag">REQUIRED</span></label>
    <div className="search-input-row">
      <input id="movie-title" value={title} onChange={e => { cancel(); setState({ status: "idle" }); onChange(e.target.value); }} onKeyDown={e => {
        if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); void search(); }
      }} placeholder={t("例：ヴィデオドローム")} required maxLength={200} autoFocus={autofocus} aria-describedby="movie-search-help" />
      <button className="secondary search-button" type="button" disabled={state.status === "loading"} onClick={() => void search()}>{state.status === "loading" ? t("検索中…") : t("作品を検索")}<span aria-hidden="true">↗</span></button>
    </div>
    <p className="fine-print" id="movie-search-help">{t("日本語・原題で映画を検索できます。見つからない作品は、手入力のまま進められます。")}</p>
    <div role="status" aria-live="polite">
      {state.status === "loading" && <p className="search-message">{t("TMDBから作品を探しています…")}</p>}
      {state.status === "error" && <p className="search-message">{t(state.message)}</p>}
      {state.status === "ready" && <p className="search-message">{state.movies.length ? (locale === "en" ? `Choose from ${state.movies.length} results.` : `${state.movies.length}件の候補から作品を選んでください。`) : t("作品が見つかりませんでした。原題で検索するか、手入力で続けてください。")}</p>}
    </div>
    {state.status === "ready" && state.movies.length > 0 && <ul ref={resultsRef} className="movie-matches" aria-label={t("作品の検索候補")}>{state.movies.map(movie => <li key={movie.id}>
      <button type="button" className="movie-match" onClick={() => { cancel(); onSelect(movie); setState({ status: "idle" }); }}>
        <MatchPoster path={movie.posterPath} /><span className="match-title"><strong>{movie.title}</strong><small>{movie.originalTitle}</small></span><span className="match-year">{movie.releaseYear ?? t("公開年不明")}<span aria-hidden="true"> +</span></span>
      </button>
    </li>)}</ul>}
    {selected && <div ref={selectedRef} className="selected-movie"><p><strong>{selected.title}</strong> <span>({selected.releaseYear ?? t("公開年不明")})</span></p><p className="fine-print">{selected.originalTitle}{locale === "ja" ? " · 日本の配信情報を審理中に確認できます。" : " · Check streaming availability in Japan during the hearing."}</p><div className="selected-actions"><a href={`https://www.themoviedb.org/movie/${selected.id}`} target="_blank" rel="noopener noreferrer">{t("作品詳細 ↗")}</a><button type="button" onClick={() => { cancel(); setState({ status: "idle" }); onChange(title); }}>{t("選択を解除して手入力にする")}</button></div></div>}
  </div>;
}

/** Small decorative poster for a search candidate; the title beside it names the film. */
function MatchPoster({ path }: { path?: string | null }) {
  const [failed, setFailed] = useState(false);
  if (!path || failed) return <span className="match-poster" aria-hidden="true" />;
  // eslint-disable-next-line @next/next/no-img-element -- a fixed TMDB thumbnail size needs no Next.js image processing.
  return <img className="match-poster" src={`https://image.tmdb.org/t/p/w92${path}`} alt="" width={40} height={60} loading="lazy" onError={() => setFailed(true)} />;
}
