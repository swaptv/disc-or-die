"use client";

import { useRef, useState } from "react";
import { courtText, courtVerdicts, type Appeal, type VerdictId } from "@/lib/court";
import { courtImagePath, courtPost, courtShareFromMovie, courtShareParams, siteOrigin } from "@/lib/court-share";
import { BASE_PATH } from "@/lib/base-path";
import type { ShopConfig } from "@/lib/affiliate";
import type { MovieInfo } from "@/lib/types";
import { useLanguage } from "./language-provider";
import { CourtPaper, CourtSpeech } from "./court-paper";
import { useCourtJudge } from "./court-shell";
import { ShopLinks } from "./shop-links";

export type AfterVerdict = "closed" | "contempt" | null;

function CourtShareDialog({ id, movie }: { id: VerdictId; movie: MovieInfo }) {
  const { locale } = useLanguage();
  const judge = useCourtJudge();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [named, setNamed] = useState(true);
  const [origin, setOrigin] = useState(siteOrigin);
  const [copied, setCopied] = useState(false);
  const share = courtShareFromMovie(id, movie, named, locale, judge);
  const publicUrl = `${origin}${BASE_PATH}/share?${courtShareParams(share)}`;
  const post = courtPost(share, named ? movie.title : null);
  const xUrl = `https://twitter.com/intent/tweet?${new URLSearchParams({ text: post, url: publicUrl })}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
    } catch {
      const input = dialog.current?.querySelector("input[readonly]");
      if (input instanceof HTMLInputElement) { input.focus(); input.select(); }
    }
  }

  return <>
    <button type="button" className="primary court-wide" ref={trigger} onClick={() => {
      setOrigin(window.location.origin);
      setCopied(false);
      dialog.current?.showModal();
    }}>{courtText(locale, ["判決を共有する", "Share this verdict"])} <span aria-hidden="true">↗</span></button>
    <dialog className="court-dialog" ref={dialog} aria-labelledby="court-share-title" onClose={() => trigger.current?.focus()}>
      <form method="dialog">
        <button type="submit" className="court-dialog-close">{courtText(locale, ["閉じる", "Close"])}</button>
      </form>
      <h2 id="court-share-title">{courtText(locale, ["共有する判決書", "Your verdict to share"])}</h2>
      <label className="court-share-option">
        <input type="checkbox" checked={named} onChange={event => { setNamed(event.target.checked); setCopied(false); }} />
        {courtText(locale, ["作品名を載せる", "Include the film title"])}
      </label>
      {named && !movie.tmdb && <p className="fine-print">{courtText(locale, ["手入力した作品名は共有リンクと画像で公開されます。", "The title you entered appears in the public link and image."])}</p>}
      <CourtPaper id={id} title={named ? movie.title : null} locale={locale} />
      <p className="court-post">{post}</p>
      <div className="court-share-actions">
        <a href={xUrl} className="primary" target="_blank" rel="noopener noreferrer">{courtText(locale, ["Xで投稿", "Post on X"])} ↗</a>
        <a href={courtImagePath(share, true)} className="secondary" download="disc-or-die-verdict.png">{courtText(locale, ["画像を保存", "Save image"])}</a>
        <button type="button" className="secondary" onClick={() => void copy()}>{courtText(locale, ["リンクをコピー", "Copy link"])}</button>
        <a href={courtImagePath(share, true)} target="_blank" rel="noopener noreferrer" className="secondary">{courtText(locale, ["画像を開く", "Open image"])} ↗</a>
      </div>
      <label htmlFor="court-share-url">{courtText(locale, ["共有リンク", "Share link"])}</label>
      <input id="court-share-url" value={publicUrl} readOnly onFocus={event => event.currentTarget.select()} />
      <p role="status" className="fine-print">{copied && courtText(locale, ["リンクをコピーしました。", "Link copied."])}</p>
    </dialog>
  </>;
}

export function CourtResult({
  original, id, appeal, movie, shops, after, onAppeal, onAfter, onReview, onRestart,
}: {
  original: VerdictId; id: VerdictId; appeal?: Appeal; movie: MovieInfo; shops: ShopConfig; after: AfterVerdict;
  onAppeal: (appeal: Appeal) => void; onAfter: (mode: AfterVerdict) => void; onReview: () => void; onRestart: () => void;
}) {
  const { locale } = useLanguage();
  const appealDialog = useRef<HTMLDialogElement>(null);
  const appealButton = useRef<HTMLButtonElement>(null);
  const allowed = courtVerdicts[id].allowed;

  function lodgeAppeal(choice: Appeal) {
    appealDialog.current?.close();
    onAppeal(choice);
  }

  const appealMessage = appeal === "cat"
    ? courtText(locale, ["当裁判長を巻き込まないでください。", "Please leave this judge out of it."])
    : courtText(locale, ["原判決を支持します。", "The original verdict stands."]);

  return <section className="court-flow court-result">
    <CourtPaper key={`paper-${id}`} id={id} title={movie.title} locale={locale} heading animate />
    {appeal && <div className="court-notice" role="status">
      {original === id ? appealMessage : <>
        {courtText(locale, ["原判決", "Original verdict"])} {courtText(locale, courtVerdicts[original].stamp)}
        {" → "}
        {courtText(locale, ["再審", "On appeal"])} {courtText(locale, courtVerdicts[id].stamp)}
      </>}
    </div>}
    <CourtShareDialog key={`share-${id}`} id={id} movie={movie} />
    <div className="court-result-actions">
      <button type="button" className="secondary" onClick={() => onAfter("closed")}>{courtText(locale, ["判決に従う", "Accept the verdict"])}</button>
      {!allowed && !appeal && <button type="button" className="secondary" ref={appealButton} onClick={() => appealDialog.current?.showModal()}>{courtText(locale, ["控訴する", "Appeal"])}</button>}
      {!allowed && <button type="button" className="secondary" onClick={() => onAfter("contempt")}>{courtText(locale, ["判決を無視して買う", "Buy it anyway"])}</button>}
    </div>
    {after === "contempt" && <CourtSpeech contempt pose="doubt" locale={locale}
      text={[["法廷侮辱罪が", "追加されました。"], "A contempt of court charge has been added."]} />}
    {after === "closed" && <p className="court-notice" role="status">{courtText(locale, ["閉廷。次の一本でまたお会いしましょう。", "Court is adjourned. See you at the next hearing."])}</p>}
    {(after === "contempt" || (after === "closed" && allowed)) && <ShopLinks title={movie.title} shops={shops} amazonFallback
      hint="「{title}」のDVD・Blu-rayを別タブで検索します。" />}
    <div className="court-result-actions">
      <button type="button" className="back" onClick={onReview}>{courtText(locale, ["← 回答を見直す", "← Review answers"])}</button>
      <button type="button" className={after === "closed" ? "primary" : "back"} onClick={onRestart}>{courtText(locale, ["別の一本", "Try another film"])} ↗</button>
    </div>
    <dialog className="court-dialog" ref={appealDialog} aria-labelledby="court-appeal-title" onClose={() => appealButton.current?.focus()}>
      <h2 id="court-appeal-title">{courtText(locale, ["最後に一つだけ、追加の証拠は？", "One last piece of evidence?"])}</h2>
      <div className="answers court-answers">
        <button type="button" className="answer" onClick={() => lodgeAppeal("screening")}>{courtText(locale, ["今週の上映日を決めました", "I've picked a screening date this week"])}</button>
        <button type="button" className="answer" onClick={() => lodgeAppeal("cat")}>{courtText(locale, ["猫も欲しがっています", "The cat wants it, too"])}</button>
      </div>
      <form method="dialog"><button type="submit" className="back">{courtText(locale, ["キャンセル", "Cancel"])}</button></form>
    </dialog>
  </section>;
}
