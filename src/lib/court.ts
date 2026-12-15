import type { Locale } from "./i18n.ts";

type Copy = readonly [ja: string, en: string];
export type CourtDialogue = readonly [ja: readonly string[], en: string];
export const courtText = (locale: Locale, copy: Copy) => copy[locale === "en" ? 1 : 0];

export const courtChoices = ["A", "B", "C", "D"] as const;
export type CourtChoice = typeof courtChoices[number];
export type CourtQuestion = "own" | "why" | "pile" | "when" | "stock" | "price";
export type CourtAnswers = Partial<Record<CourtQuestion, CourtChoice>>;
export type Appeal = "screening" | "cat";
export type JudgePose = "judge" | "doubt" | "pleased";

export const courtQuestions: { id: CourtQuestion; title: Copy; options: readonly Copy[] }[] = [
  { id: "own", title: ["この映画とは、どんなご関係で？", "What is your relationship to this film?"], options: [
    ["まだ観ていません", "I haven't seen it yet"], ["観たけど持っていません", "I've seen it but don't own it"],
    ["すでに持っています", "I already own it"], ["所有枚数は黙秘します", "I decline to say how many copies I own"],
  ] },
  { id: "why", title: ["今回、買いたい一番の理由は？", "What is your main reason for buying this copy?"], options: [
    ["本編を手元に置きたい", "I want to keep the film"], ["この版の特典・画質", "This edition's extras or picture quality"],
    ["ジャケットに惚れました", "I fell for the cover art"], ["なくなりそうで怖い", "I'm afraid it'll disappear"],
  ] },
  { id: "pile", title: ["被告人、未鑑賞のディスクは何枚ありますか？", "How many unwatched discs do you have?"], options: [
    ["ありません", "None"], ["1〜10枚", "1–10"], ["11枚以上", "11 or more"], ["黙秘します", "I plead the fifth"],
  ] },
  { id: "when", title: ["届いたら、いつ再生しますか？", "When will you watch it after it arrives?"], options: [
    ["その日です", "The same day"], ["今月中には", "This month"], ["予定はありません", "I have no plans"], ["飾ります", "It's for display"],
  ] },
  { id: "stock", title: ["今、この版は手に入りそうですか？", "How easy is this edition to find right now?"], options: [
    ["普通に買えます", "Easy to find"], ["品薄・廃盤のようです", "It looks scarce or out of print"], ["調べていません", "I haven't checked"],
  ] },
  { id: "price", title: ["この一本、今の価格で納得できますか？", "Are you happy with the current price?"], options: [
    ["予算内で納得", "It fits my budget"], ["値下がりを待ちたい", "I'd wait for a price drop"],
    ["予算を超えます", "It's over budget"], ["まだ価格がわかりません", "I don't know the price yet"],
  ] },
];

type Verdict = { stamp: Copy; order: Copy; remark: Copy; pose: JudgePose; allowed: boolean };
export const courtVerdicts = {
  budget: {
    stamp: ["差し戻し", "REMANDED"], order: ["予算内で再審を。", "Reopen the case within budget."],
    remark: ["財布から異議が出ました。本日はここまで。", "Your wallet has raised an objection. Court is adjourned."], pose: "judge", allowed: false,
  },
  silence: {
    stamp: ["審理不能", "MISTRIAL"], order: ["棚を証人として召喚する。", "Summon the shelf as a witness."],
    remark: ["二度の黙秘。背表紙だけが真実を知っています。", "Two refusals to testify. Only the spines know the truth."], pose: "doubt", allowed: false,
  },
  watch: {
    stamp: ["証拠不十分", "INSUFFICIENT EVIDENCE"], order: ["まず一本、観てから。", "Watch it first."],
    remark: ["予告編は証人になれません。本編を呼んでください。", "The trailer can't testify. Call the feature film to the stand."], pose: "judge", allowed: false,
  },
  cover: {
    stamp: ["有罪", "GUILTY"], order: ["まず、棚から一本観よ。", "Watch one from your shelf first."],
    remark: ["ジャケットの魅力は認めます。ところで、本編を観る予定はどこへ？", "The cover is lovely. Whatever happened to watching the film?"], pose: "doubt", allowed: false,
  },
  pile: {
    stamp: ["有罪", "GUILTY"], order: ["未鑑賞を一本減らすこと。", "Watch one of your unwatched discs."],
    remark: ["新人の入棚前に、先輩の初上映をお願いします。", "Give a senior disc its premiere before the new recruit arrives."], pose: "doubt", allowed: false,
  },
  wait: {
    stamp: ["執行猶予", "DEFERRED"], order: ["値札をもう一度見よ。", "Check the price tag again."],
    remark: ["ほしいものリストにも、立派な指定席があります。", "Your wishlist has a perfectly good seat reserved."], pose: "judge", allowed: false,
  },
  edition: {
    stamp: ["特赦", "PARDONED"], order: ["版違いを別件と認める。", "A different edition counts as a separate case."],
    remark: ["同じ映画でも、特典まで同じとは限りません。", "Same film, potentially different bonus features."], pose: "pleased", allowed: true,
  },
  rescue: {
    stamp: ["確保許可", "APPROVED"], order: ["在庫を確かめ、棚へ。", "Check stock and make room on the shelf."],
    remark: ["届いた後の上映予定まである。見事な弁論です。", "You even have a screening planned. Excellent argument."], pose: "pleased", allowed: true,
  },
  hold: {
    stamp: ["執行猶予", "DEFERRED"], order: ["一晩寝て再審を。", "Sleep on it, then reconsider."],
    remark: ["明日のあなたも欲しければ、またお会いしましょう。", "If tomorrow's you still wants it, we'll see you then."], pose: "judge", allowed: false,
  },
  clear: {
    stamp: ["無罪", "NOT GUILTY"], order: ["堂々と棚に迎えよ。", "Welcome it to the shelf with pride."],
    remark: ["再生予定あり、予算内。これ以上何を疑えましょう。", "A screening planned and a price within budget. What more could we ask?"], pose: "pleased", allowed: true,
  },
} satisfies Record<string, Verdict>;

export type VerdictId = keyof typeof courtVerdicts;
export function isVerdictId(value: string): value is VerdictId {
  return Object.hasOwn(courtVerdicts, value);
}

export function evaluateCourt(answers: CourtAnswers, appeal?: Appeal): VerdictId | null {
  if (courtQuestions.some(({ id, options }) => {
    const choice = answers[id];
    return !choice || !courtChoices.slice(0, options.length).includes(choice);
  })) return null;

  const { own, why, pile, when, stock, price } = answers;
  const soon = when === "A" || when === "B" || appeal === "screening";
  if (price === "C") return "budget";
  if (own === "D" && pile === "D") return "silence";
  if (own === "A") return "watch";
  if (why === "C" && !soon) return "cover";
  if (pile === "C" && !soon) return "pile";
  if (price === "B" || price === "D") return "wait";
  if (own === "C" && why === "B") return "edition";
  if (stock === "B" && soon && why === "A") return "rescue";
  if (why === "D" || !soon) return "hold";
  return "clear";
}

export function courtReaction(id: CourtQuestion, a: CourtAnswers): { text: CourtDialogue; pose: JudgePose } {
  const normal = (text: CourtDialogue) => ({ text, pose: "judge" as const });
  const doubt = (text: CourtDialogue) => ({ text, pose: "doubt" as const });
  switch (id) {
    case "own": return normal([["被告人、", "棚に手を", "置いてください。"], "Defendant, place one hand on your shelf."]);
    case "why":
      if (a.own === "C") return doubt([["では、", "二枚目以降の", "審理ですね。"], "So we're here for copy number two. At least."]);
      if (a.own === "D") return doubt([["枚数は", "聞いていませんよ。"], "We didn't ask how many."]);
      return normal([["購入の動機を", "伺います。"], "The court will now hear your motive."]);
    case "pile":
      if (a.why === "C") return doubt(a.own === "C"
        ? [["本編は同じでも、", "背表紙は違うと……。"], "Same film, different spine. I see."]
        : [["表紙も", "作品の一部ですね。"], "The cover is part of the experience, I suppose."]);
      return normal([["ここで、", "棚の現状を", "確認します。"], "Let's examine the state of your shelf."]);
    case "when":
      if (a.pile === "D") return doubt([["速記官、", "空欄で。"], "Court reporter, leave that blank."]);
      if (a.pile === "C") return doubt([["棚にも", "証人席が", "必要ですね。"], "We'll need a witness stand for the shelf."]);
      return normal([["次に、", "上映予定を。"], "Next, the screening schedule."]);
    case "stock":
      return a.when === "D" ? doubt([["上映場所は", "壁ですね。"], "A screening on the wall, then."])
        : normal([["売り場の様子も", "伺いましょう。"], "Let's hear what's happening at the shops."]);
    case "price":
      if (a.stock === "B") return { text: [["焦る気持ちは", "よくわかります。"], "I understand the urge to hurry."], pose: "pleased" };
      return normal([["最後に、", "お財布のご意見を。"], "Finally, let's hear from your wallet."]);
  }
}
