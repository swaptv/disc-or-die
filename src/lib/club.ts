import type { Locale } from "./i18n.ts";

type Copy = readonly [ja: string, en: string];
export const clubText = (locale: Locale, copy: Copy) => copy[locale === "en" ? 1 : 0];

export const clubAxes = ["S", "P", "E", "B", "R"] as const;
export type ClubAxis = typeof clubAxes[number];
export type ClubPose = "hug" | "pile" | "inspect";
/** 0 = 当てはまらない, 1 = 少しわかる, 2 = まさに私 */
export type ClubAnswer = 0 | 1 | 2;
export const clubChoices: readonly { value: ClubAnswer; label: Copy }[] = [
  { value: 0, label: ["当てはまらない", "Not me"] },
  { value: 1, label: ["少しわかる", "I can relate"] },
  { value: 2, label: ["まさに私", "That's so me"] },
];

export const clubQuestions: readonly { axis: ClubAxis; title: Copy }[] = [
  { axis: "S", title: ["配信でいつでも観られる映画でも、好きなら手元に置きたい。", "Even if a film I love is always available to stream, I want my own copy."] },
  { axis: "P", title: ["届いた箱を開ける前に、次の一本を注文したくなる。", "Before I've even opened the box that just arrived, I feel like ordering the next one."] },
  { axis: "B", title: ["本編より先に、特典映像の収録時間を確認する。", "I check the running time of the bonus features before the film itself."] },
  { axis: "R", title: ["「残り一点」を見ると、急にその映画のことが気になりだす。", "When I see “only one left”, I suddenly can't stop thinking about that film."] },
  { axis: "E", title: ["好きな映画なら、ジャケットが違うだけで二枚目も欲しくなる。", "If I love a film, a different cover alone makes me want a second copy."] },
  { axis: "E", title: ["同じ映画の新版が出たら、まず旧版との違いを調べる。", "When a new edition of a film comes out, I first look up how it differs from the old one."] },
  { axis: "P", title: ["未開封の一本を見ると「これから初めて観られる」とうれしくなる。", "Seeing a sealed disc makes me happy that I still get to watch it for the first time."] },
  { axis: "B", title: ["普段は読まない解説冊子でも、付くならそちらを選びたい。", "I'd pick the edition with a booklet, even though I rarely read them."] },
  { axis: "R", title: ["廃盤と聞くと、買う予定のなかった作品まで探してしまう。", "Hearing a title is out of print makes me hunt for films I never meant to buy."] },
  { axis: "S", title: ["いつか誰かに観せるために、自分の棚に残しておきたい映画がある。", "There are films I want to keep on my shelf so I can show them to someone someday."] },
];

export const clubAxisNames: Record<ClubAxis, Copy> = {
  S: ["保存", "Keeping"], P: ["積み", "Stacking"], E: ["版違い", "Editions"], B: ["特典", "Extras"], R: ["確保", "Securing"],
};

export const clubAxisNotes: Record<ClubAxis, Copy> = {
  S: ["配信が終わる日のことまで考える人。", "You think ahead to the day the stream disappears."],
  P: ["未鑑賞の棚は未来の上映予定表。", "Your unwatched shelf is a schedule of future screenings."],
  E: ["同じ映画の小さな違いに目が利きます。", "You can spot the smallest differences between copies of the same film."],
  B: ["エンドロールの先にもお楽しみが。", "For you, the fun continues after the end credits."],
  R: ["売り場の変化を見逃しません。", "Nothing changes on the shop shelves without you noticing."],
};

/** Questions (0-based) whose answer breaks a tie between axes with the same score: S10, P7, E6, B8, R9. */
const tieBreakers: Record<ClubAxis, number> = { S: 9, P: 6, E: 5, B: 7, R: 8 };

type Member = { pair: readonly [ClubAxis, ClubAxis] | null; title: Copy; line: Copy; pose: ClubPose };
export const clubMembers = {
  "01": { pair: ["S", "P"], title: ["私設映画保存協会会長", "President of the One-Person Film Archive"], line: ["配信が終わっても、うちにあります。開封はまだです。", "When the stream ends, I'll still have it. Still sealed, though."], pose: "hug" },
  "02": { pair: ["S", "E"], title: ["歴代パッケージ学芸員", "Curator of Packaging History"], line: ["右から公開順、左から発売順にご覧ください。", "Release order from the right, edition order from the left."], pose: "inspect" },
  "03": { pair: ["S", "B"], title: ["ひとり映画資料館", "A One-Person Film Museum"], line: ["メイキングまで残して、ようやく一本。", "It doesn't count until the making-of is archived too."], pose: "inspect" },
  "04": { pair: ["S", "R"], title: ["絶版救助隊長", "Captain of the Out-of-Print Rescue Squad"], line: ["誰かが残さなきゃ。そう言って今日も私が買う。", "“Someone has to save it,” I say, and buy it again today."], pose: "pile" },
  "05": { pair: ["P", "E"], title: ["積みディスク建築家", "Architect of the Disc Stack"], line: ["同じ映画を重ねると、妙に階高がそろいます。", "Stack the same film enough and the floors line up perfectly."], pose: "pile" },
  "06": { pair: ["P", "B"], title: ["特典先行上映館主", "Proprietor of the Extras-First Cinema"], line: ["本編は未見。監督の苦労はよく知っています。", "Haven't seen the film. I know all about the director's struggles, though."], pose: "hug" },
  "07": { pair: ["P", "R"], title: ["未来の自分の仕入れ係", "Chief Buyer for My Future Self"], line: ["観るのはいつか。確保は今日。", "Watch it someday. Secure it today."], pose: "pile" },
  "08": { pair: ["E", "B"], title: ["仕様比較の鬼", "Relentless Spec Comparer"], line: ["字幕、音声、特典。一行違えば別商品です。", "Subtitles, audio, extras. One line differs, it's a different product."], pose: "inspect" },
  "09": { pair: ["E", "R"], title: ["初回限定版ハンター", "First-Press Limited Edition Hunter"], line: ["「通常版も出ます」が何の慰めにもなりません。", "“A standard edition is coming too” is no comfort at all."], pose: "pile" },
  "10": { pair: ["B", "R"], title: ["封入特典捜査官", "Inserts & Extras Investigator"], line: ["中古を買う前に、まずは帯の生存確認。", "Before buying secondhand, confirm the obi strip survived."], pose: "inspect" },
  "11": { pair: null, title: ["一点入魂の選映家", "The Devoted Selector"], line: ["棚に余白あり。次の一本、じっくり選びます。", "There's room on the shelf. I'll choose the next one carefully."], pose: "hug" },
  "12": { pair: null, title: ["映画棚そのもの", "The Shelf Itself"], line: ["もはや棚があなたを所有しています。", "At this point, the shelf owns you."], pose: "pile" },
} as const satisfies Record<string, Member>;

export type ClubMemberId = keyof typeof clubMembers;
// Object.keys would move the integer-like "10"–"12" ahead of "01".
export const clubMemberIds = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"] as const satisfies readonly ClubMemberId[];
export function isClubMemberId(value: string): value is ClubMemberId {
  return Object.hasOwn(clubMembers, value);
}

export type ClubAnswers = readonly (ClubAnswer | undefined)[];
export type ClubResult = {
  id: ClubMemberId;
  score: number;
  axes: Record<ClubAxis, number>;
  /** The two deciding axes, in rank order. Empty for 11 and 12. */
  deciding: ClubAxis[];
};

function isAnswer(value: unknown): value is ClubAnswer {
  return value === 0 || value === 1 || value === 2;
}

export function evaluateClub(answers: ClubAnswers): ClubResult | null {
  if (answers.length !== clubQuestions.length) return null;
  const values: ClubAnswer[] = [];
  for (let index = 0; index < clubQuestions.length; index++) {
    const value = answers[index];
    if (!isAnswer(value)) return null;
    values.push(value);
  }
  const axes = { S: 0, P: 0, E: 0, B: 0, R: 0 } satisfies Record<ClubAxis, number>;
  clubQuestions.forEach(({ axis }, index) => { axes[axis] += values[index]; });
  const total = values.reduce<number>((sum, value) => sum + value, 0);
  const score = total * 5;
  const scored = clubAxes.filter(axis => axes[axis] > 0);
  if (total <= 3 || (total === 4 && scored.length === 1)) return { id: "11", score, axes, deciding: [] };
  if (total === 20) return { id: "12", score, axes, deciding: [] };

  const ranked = [...clubAxes].sort((a, b) =>
    axes[b] - axes[a] || values[tieBreakers[b]] - values[tieBreakers[a]] || clubAxes.indexOf(a) - clubAxes.indexOf(b));
  const deciding = ranked.slice(0, 2);
  const id = clubMemberIds.find(member => {
    const pair: readonly ClubAxis[] | null = clubMembers[member].pair;
    return pair !== null && deciding.every(axis => pair.includes(axis));
  });
  if (!id) throw new Error(`No member type for ${deciding.join("")}`);
  return { id, score, axes, deciding };
}

export function clubNote(result: ClubResult, locale: Locale) {
  if (!result.deciding.length) return clubText(locale, clubMembers[result.id].line);
  return result.deciding.map(axis => clubText(locale, clubAxisNotes[axis])).join(locale === "ja" ? "" : " ");
}

export function clubReaction(step: number, answers: ClubAnswers): { text: Copy; pose: ClubPose } {
  if (step <= 2) return { text: ["まずは、棚の前で深呼吸。", "First, take a deep breath in front of your shelf."], pose: "hug" };
  if (step <= 4) {
    const opening = (answers[0] ?? 0) + (answers[1] ?? 0) + (answers[2] ?? 0);
    return opening >= 4
      ? { text: ["もう棚を一段、増やしますか？", "Shall we add another shelf already?"], pose: "pile" }
      : { text: ["ここから売り場に移動します。", "Now let's head to the shop floor."], pose: "pile" };
  }
  if (step === 5) return { text: ["お次は、新旧の盤を見比べてみましょう。", "Next, let's compare the old and new discs."], pose: "inspect" };
  if (step <= 8) {
    return answers[5] === 2
      ? { text: ["違いがわかる目ですね。", "You have an eye for the differences."], pose: "inspect" }
      : { text: ["棚の奥も見てみましょう。", "Let's look at the back of the shelf, too."], pose: "inspect" };
  }
  return { text: ["最後に、その一本を思い浮かべて。", "Finally, picture that one special film."], pose: "hug" };
}

export function clubAxesCode(axes: ClubResult["axes"]) {
  return clubAxes.map(axis => axes[axis]).join("");
}

type ClubReachability = {
  scores: Map<ClubMemberId, Set<number>>;
  axes: Map<ClubMemberId, Set<string>>;
};

let reachable: ClubReachability | undefined;
/** Every score and graph each card can appear with. Built once from all 3^10 answer sheets. */
function clubReachability() {
  if (reachable) return reachable;
  const scores = new Map(clubMemberIds.map(id => [id, new Set<number>()]));
  const axes = new Map(clubMemberIds.map(id => [id, new Set<string>()]));
  const sheet: ClubAnswer[] = new Array(clubQuestions.length).fill(0);
  for (let n = 0; n < 3 ** clubQuestions.length; n++) {
    let rest = n;
    for (let index = 0; index < sheet.length; index++) { sheet[index] = (rest % 3) as ClubAnswer; rest = Math.floor(rest / 3); }
    const result = evaluateClub(sheet);
    if (result) {
      scores.get(result.id)!.add(result.score);
      axes.get(result.id)!.add(clubAxesCode(result.axes));
    }
  }
  reachable = { scores, axes };
  return reachable;
}

export function clubReachableScores() {
  return clubReachability().scores;
}

export function isClubAxesCode(id: ClubMemberId, code: string) {
  return clubReachability().axes.get(id)!.has(code);
}

export function isClubScore(id: ClubMemberId, score: number) {
  return Number.isInteger(score) && score >= 0 && score <= 100 && score % 5 === 0 && clubReachableScores().get(id)!.has(score);
}
