"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { courtLocation } from "@/lib/court-judge";
import { courtText, courtVerdicts, type Appeal, type CourtDialogue, type JudgePose, type VerdictId } from "@/lib/court";
import { courtImagePath, courtPost, courtShareFromMovie, courtShareParams, siteOrigin } from "@/lib/court-share";
import { BASE_PATH } from "@/lib/base-path";
import type { ShopConfig } from "@/lib/affiliate";
import type { MovieInfo } from "@/lib/types";
import { useLanguage } from "./language-provider";
import { CourtPaper, CourtSpeech } from "./court-paper";
import { useCourtJudge } from "./court-shell";
import { ShopLinks } from "./shop-links";

export type AfterVerdict = "closed" | "contempt" | null;

export function ImageShareButton({ imagePath, text, filename = "disc-or-die-verdict.png" }: { imagePath: string; text: string; filename?: string }) {
  const { locale } = useLanguage();
  const [image, setImage] = useState<File | null>(null);
  const [preparation, setPreparation] = useState<"loading" | "ready" | "unsupported" | "error">("loading");
  const [sharing, setSharing] = useState(false);
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function prepare() {
      if (!navigator.share || !navigator.canShare) {
        setPreparation("unsupported");
        return;
      }
      try {
        const response = await fetch(imagePath, { signal: controller.signal });
        if (!response.ok || !response.headers.get("Content-Type")?.startsWith("image/png")) throw new Error("Image unavailable");
        const file = new File([await response.blob()], filename, { type: "image/png" });
        if (controller.signal.aborted) return;
        if (!navigator.canShare({ files: [file] })) {
          setPreparation("unsupported");
          return;
        }
        setImage(file);
        setPreparation("ready");
      } catch {
        if (!controller.signal.aborted) setPreparation("error");
      }
    }
    void prepare();
    return () => controller.abort();
  }, [imagePath, filename, attempt]);

  async function shareImage() {
    if (!image || sharing) return;
    setSharing(true);
    setMessage("");
    try {
      await navigator.share({ files: [image], text });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setMessage(courtText(locale, ["共有できませんでした。もう一度試すか、画像を保存して投稿してください。", "Sharing failed. Try again or save the image and attach it to your post."]));
      }
    } finally {
      setSharing(false);
    }
  }

  return <div className="court-image-share">
    <button type="button" className="secondary" disabled={preparation !== "ready" || sharing} onClick={() => void shareImage()}>
      {courtText(locale, ["画像付きで投稿", "Post with image"])}
    </button>
    <p className="fine-print" role="status">
      {preparation === "loading" && courtText(locale, ["画像を準備しています…", "Preparing your image…"])}
      {preparation === "unsupported" && courtText(locale, ["このブラウザでは画像共有に対応していません。「画像を保存」から投稿に添付してください。", "This browser cannot share images. Save the image and attach it to your post."])}
      {preparation === "error" && courtText(locale, ["画像を準備できませんでした。", "The image could not be prepared."])}
      {message}
    </p>
    {preparation === "error" && <button type="button" className="back" onClick={() => {
      setPreparation("loading");
      setAttempt(value => value + 1);
    }}>{courtText(locale, ["もう一度準備する", "Retry preparing image"])}</button>}
  </div>;
}

function CourtShareDialog({ id, movie }: { id: VerdictId; movie: MovieInfo }) {
  const { locale } = useLanguage();
  const judge = useCourtJudge();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [named, setNamed] = useState(true);
  const [origin, setOrigin] = useState(siteOrigin);
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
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
      setOpen(true);
      dialog.current?.showModal();
    }}>{courtText(locale, ["判決を共有する", "Share this verdict"])} <span aria-hidden="true">↗</span></button>
    <dialog className="court-dialog" ref={dialog} aria-labelledby="court-share-title" onClose={() => { setOpen(false); trigger.current?.focus(); }}>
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
        <a href={courtImagePath(share, true)} className="secondary" download="disc-or-die-verdict.png" target="_blank" rel="noopener">{courtText(locale, ["画像を保存", "Save image"])}</a>
        <button type="button" className="secondary" onClick={() => void copy()}>{courtText(locale, ["リンクをコピー", "Copy link"])}</button>
        {open && <ImageShareButton key={courtImagePath(share, true)} imagePath={courtImagePath(share, true)} text={`${post}\n${publicUrl}`} />}
      </div>
      <label htmlFor="court-share-url">{courtText(locale, ["共有リンク", "Share link"])}</label>
      <input id="court-share-url" value={publicUrl} readOnly onFocus={event => event.currentTarget.select()} />
      <p role="status" className="fine-print">{copied && courtText(locale, ["リンクをコピーしました。", "Link copied."])}</p>
    </dialog>
  </>;
}

export function CourtResult({
  original, id, appeal, recorded = false, movie, shops, after, onAppeal, onAfter, onReview, onRestart,
}: {
  original: VerdictId; id: VerdictId; appeal?: Appeal; recorded?: boolean; movie: MovieInfo; shops: ShopConfig; after: AfterVerdict;
  onAppeal: (appeal: Appeal) => void; onAfter: (mode: AfterVerdict) => void; onReview: () => void; onRestart: () => void;
}) {
  const { locale } = useLanguage();
  const judge = useCourtJudge();
  const appealDialog = useRef<HTMLDialogElement>(null);
  const appealButton = useRef<HTMLButtonElement>(null);
  const replies = useRef<HTMLDivElement>(null);
  const shownAppeal = useRef(appeal);
  const allowed = courtVerdicts[id].allowed;
  // The judge answers in one place: only the reply to the button pressed last is shown.
  const [answered, setAnswered] = useState({ appeal, after, last: (after ? "after" : "appeal") as "appeal" | "after" });
  if (answered.appeal !== appeal || answered.after !== after) {
    setAnswered({ appeal, after, last: answered.after !== after && after ? "after" : appeal ? "appeal" : "after" });
  }
  const reply = answered.last === "after" && after ? after : appeal ? "appeal" : after;

  // The page returns to the new verdict after an appeal; bring the judge's reply into view as well.
  // A reply restored after a reload stays where it is.
  useEffect(() => {
    if (!appeal || shownAppeal.current === appeal) return;
    shownAppeal.current = appeal;
    replies.current?.lastElementChild?.scrollIntoView({ block: "nearest" });
  }, [appeal]);

  function lodgeAppeal(choice: Appeal) {
    appealDialog.current?.close();
    onAppeal(choice);
  }

  // The judge answers an appeal in person, like the remarks during the hearing.
  const [before, now] = [courtVerdicts[original].stamp, courtVerdicts[id].stamp];
  const appealReply: { text: CourtDialogue; pose: JudgePose } = original !== id
    ? { text: [[`原判決「${before[0]}」を`, "破棄し、", `「${now[0]}」とします。`], `The original verdict, ${before[1]}, is overturned. The court now finds: ${now[1]}.`], pose: "pleased" }
    : appeal === "cat"
      ? { text: [["当裁判長を", "巻き込まないでください。"], "Please leave this judge out of it."], pose: "doubt" }
      : { text: [["原判決を", "支持します。"], "The original verdict stands."], pose: "judge" };

  return <section className="court-flow court-result">
    <CourtPaper key={`paper-${id}`} id={id} title={movie.title} locale={locale} heading animate />
    <CourtShareDialog key={`share-${id}`} id={id} movie={movie} />
    <div className="court-result-actions">
      <button type="button" className="secondary" onClick={() => onAfter("closed")}>{courtText(locale, ["判決に従う", "Accept the verdict"])}</button>
      {!allowed && !appeal && <button type="button" className="secondary" ref={appealButton} onClick={() => appealDialog.current?.showModal()}>{courtText(locale, ["控訴する", "Appeal"])}</button>}
      {!allowed && <button type="button" className="secondary" onClick={() => onAfter("contempt")}>{courtText(locale, ["判決を無視して買う", "Buy it anyway"])}</button>}
    </div>
    {/* The judge's latest reply to the buttons above replaces the previous one in this spot. */}
    <div className="court-replies" ref={replies}>
      {reply === "appeal" && <CourtSpeech key="appeal" {...appealReply} locale={locale} live />}
      {reply === "contempt" && <CourtSpeech key="contempt" contempt pose="doubt" locale={locale}
        text={[["法廷侮辱罪が", "追加されました。"], "A contempt of court charge has been added."]} />}
      {reply === "closed" && <CourtSpeech key="closed" pose="pleased" locale={locale} live
        text={[["閉廷。", "次の一本で", "またお会いしましょう。"], "Court is adjourned. See you at the next hearing."]} />}
    </div>
    {(after === "contempt" || (after === "closed" && allowed)) && <ShopLinks title={movie.title} shops={shops} amazonFallback
      hint="「{title}」のDVD・Blu-rayを別タブで検索します。" />}
    <div className="court-result-actions">
      <button type="button" className="back" onClick={onReview}>{courtText(locale, ["← 回答を見直す", "← Review answers"])}</button>
      <button type="button" className={after === "closed" ? "primary" : "back"} onClick={onRestart}>{courtText(locale, ["別の一本", "Try another film"])} ↗</button>
    </div>
    <Link className="court-docket-link" href={courtLocation("/court/results", locale, judge)}>
      {courtText(locale, ["みんなの判決を見る", "See the public docket"])}<span aria-hidden="true">↗</span>
    </Link>
    {recorded && <p className="fine-print">{courtText(locale, [
      "検索して選んだ作品の判決は、匿名で「みんなの判決」に記録されます。",
      "Verdicts for films picked from search are recorded anonymously in the public docket.",
    ])}</p>}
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
