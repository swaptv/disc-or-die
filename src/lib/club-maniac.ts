import { clubText, type ClubAnswer } from "./club.ts";
import type { Locale } from "./i18n.ts";

type Copy = readonly [ja: string, en: string];

/**
 * Maniac edition of the Film Collector Severity Check.
 * Twelve titles with their own illustrations, twelve base questions (one per title, shown in a mixed order),
 * then up to three tie-break questions. See docs/design/club-maniac.md for the scoring rules.
 */
export const maniacIds = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"] as const;
export type ManiacId = typeof maniacIds[number];
/** The titles that compete on points. 12 is decided by its own rule before ties are considered. */
export const maniacRegularIds = maniacIds.slice(0, 11) as readonly Exclude<ManiacId, "12">[];

export function isManiacId(value: string): value is ManiacId {
  return (maniacIds as readonly string[]).includes(value);
}

type Member = { art: string; title: Copy; line: Copy };
export const maniacMembers: Record<ManiacId, Member> = {
  "01": { art: "01-archive", title: ["私設映画保存協会会長", "President of the Private Film Preservation Society"],
    line: ["自分が買わなければ映画が失われると思っている。", "Believes the film will be lost unless they buy it."] },
  "02": { art: "02-rebuyer", title: ["永遠の買い直し職人", "Eternal Rebuying Artisan"],
    line: ["同じ映画を新しい規格が出るたびに購入する。", "Buys the same film again every time a new format comes out."] },
  "03": { art: "03-specs", title: ["仕様比較の鬼", "Relentless Spec Comparer"],
    line: ["字幕、音声、特典。一行違えば別商品です。", "Subtitles, audio, extras. One line differs, it's a different product."] },
  "04": { art: "04-rescue", title: ["絶版救助隊長", "Captain of the Out-of-Print Rescue Squad"],
    line: ["誰かが残さなきゃ。そう言って今日も私が買う。", "“Someone has to save it,” I say, and buy it again today."] },
  "05": { art: "05-stack", title: ["積みディスク建築家", "Architect of the Disc Stack"],
    line: ["鑑賞よりも積み上げることに才能がある。", "More gifted at stacking discs than watching them."] },
  "06": { art: "06-extras", title: ["特典映像原理主義者", "Bonus Features Fundamentalist"],
    line: ["本編120分、特典360分に幸福を感じる。", "A 120-minute film with 360 minutes of extras is pure bliss."] },
  "07": { art: "07-sale", title: ["セールの申し子", "Child of the Sale"],
    line: ["定価では買わないが、セールで10枚買う。", "Never pays full price, but buys ten in a sale."] },
  "08": { art: "08-imports", title: ["海外盤密輸王", "King of Import Discs"],
    line: ["世界中の販売サイトを巡回している。", "Patrols online shops all over the world."] },
  "09": { art: "09-steelbook", title: ["スチールブック貴族", "Steelbook Aristocrat"],
    line: ["同じ中身でも容器が違えば別商品。", "Same contents, different case: a different product."] },
  "10": { art: "10-inserts", title: ["封入特典捜査官", "Inserts & Extras Investigator"],
    line: ["中古を買う前に、まずは帯の生存確認。", "Before buying secondhand, confirm the obi strip survived."] },
  "11": { art: "11-selective", title: ["選び抜かれし一本主義者", "Devotee of the Chosen Few"],
    line: ["本当に好きな映画だけを手元に置く。", "Keeps only the films they truly love."] },
  "12": { art: "12-shelf", title: ["映画棚そのもの", "The Shelf Itself"],
    line: ["もはや棚があなたを所有しています。", "At this point, the shelf owns you."] },
};

export function maniacArtFile(id: ManiacId, judge: "cat" | "dog") {
  return `club/maniac/${maniacMembers[id].art}-${judge}.png`;
}

/**
 * Base questions in the order they are shown. `id` is the title the question mainly points at,
 * which is also the question's number in the design document.
 */
export const maniacQuestions: readonly { id: ManiacId; title: Copy }[] = [
  { id: "07", title: ["セールでは、一本あたりが安くなるほど買う本数が増える。", "In a sale, the cheaper each disc gets, the more discs I buy."] },
  { id: "01", title: ["配信で観られる作品でも、「来年もここにあるとは限らない」と考えることがある。", "Even when a film is streaming, I sometimes think, “It might not be here next year.”"] },
  { id: "09", title: ["棚に並べた姿を想像して、値段が高くてもより見栄えが良い盤を選ぶ。", "Picturing it on my shelf, I choose the better-looking edition even if it costs more."] },
  { id: "03", title: ["同じ映画の盤を選ぶとき、字幕や音声、収録内容の違いを調べているうちに時間が過ぎる。", "Choosing between editions of the same film, I lose track of time comparing subtitles, audio and contents."] },
  { id: "05", title: ["「次の休みに観よう」と思って置いた場所に、次の荷物が届く。", "The spot where I put a disc “to watch on my next day off” gets buried by the next delivery."] },
  { id: "11", title: ["まとめて何本か買うより、これだと思う一本に予算を使いたい。", "I'd rather spend my budget on the one film that feels right than on several at once."] },
  { id: "08", title: ["商品代金を見ても、円に換算して送料を足すまでは喜ばない。", "I don't celebrate a price until I've converted the currency and added shipping."] },
  { id: "02", title: ["持っている映画の新版が出ると、「今の盤でも十分」と自分を説得し始める。", "When a new edition of a film I own comes out, I start convincing myself that my copy is good enough."] },
  { id: "10", title: ["中古盤を買うとき、帯や封入冊子が揃っているか、商品写真と説明文を何度も確認する。", "Buying secondhand, I check the photos and description again and again to make sure the obi and booklet are there."] },
  { id: "04", title: ["店の片隅で見つけた古い一本を置いて帰ると、取り残してきたような気持ちになる。", "If I leave behind an old disc I found in a corner of the shop, I feel like I abandoned it."] },
  { id: "06", title: ["映画を観終えたあと、出演者やスタッフの話を聞いていたら、もう一本観る時間がなくなる。", "After a film, I listen to the cast and crew talk until there's no time left for another film."] },
  { id: "12", title: ["欲しい盤を満喫するためなら、プレーヤーの買い替えや棚の増設もいとわない。", "To fully enjoy the discs I want, I don't mind replacing my player or adding shelves."] },
];
export const maniacQuestionCount = maniacQuestions.length;

/**
 * Points per title: twice its own question plus one point from each of two related questions, so every regular title
 * ranges from 0 to 8. 11 takes the second point from restraint: 2 minus the answer to the sale question 07. That
 * restraint point counts only once the 11 question itself gets at least “I can relate”, so 11 is never given
 * for answering “Not me” to everything.
 */
export const maniacWeights: Record<Exclude<ManiacId, "12">, { related: readonly ManiacId[]; restraint?: readonly ManiacId[] }> = {
  "01": { related: ["04", "05"] },
  "02": { related: ["03", "12"] },
  "03": { related: ["10", "11"] },
  "04": { related: ["01", "10"] },
  "05": { related: ["04", "07"] },
  "06": { related: ["03", "08"] },
  "07": { related: ["05", "08"] },
  "08": { related: ["01", "09"] },
  "09": { related: ["02", "12"] },
  "10": { related: ["06", "09"] },
  "11": { related: ["09"], restraint: ["07"] },
};
/** 12 needs “That's so me” on its own question and at least this many points across the other eleven (of 22). */
export const maniacShelfThreshold = 18;

export type ManiacAnswers = readonly (ClubAnswer | undefined)[];
type Sheet = Record<ManiacId, ClubAnswer>;

function isAnswer(value: unknown): value is ClubAnswer {
  return value === 0 || value === 1 || value === 2;
}

/** Answers keyed by title, or null while any base answer is missing or invalid. */
function readSheet(answers: ManiacAnswers): Sheet | null {
  if (answers.length !== maniacQuestionCount) return null;
  const sheet = {} as Sheet;
  for (let index = 0; index < maniacQuestionCount; index++) {
    const value = answers[index];
    if (!isAnswer(value)) return null;
    sheet[maniacQuestions[index].id] = value;
  }
  return sheet;
}

export type ManiacScores = Record<Exclude<ManiacId, "12">, number>;
export type ManiacBase =
  | { kind: "shelf"; scores: ManiacScores }
  | { kind: "ranked"; scores: ManiacScores; top: number; candidates: ManiacId[] };

export function scoreManiac(answers: ManiacAnswers): ManiacBase | null {
  const sheet = readSheet(answers);
  if (!sheet) return null;
  const scores = {} as ManiacScores;
  for (const id of maniacRegularIds) {
    const { related, restraint = [] } = maniacWeights[id];
    const relatedPoints = related.reduce((sum, other) => sum + sheet[other], 0);
    const restraintPoints = sheet[id] === 0 ? 0 : restraint.reduce((sum, other) => sum + 2 - sheet[other], 0);
    scores[id] = sheet[id] * 2 + relatedPoints + restraintPoints;
  }
  const others = maniacIds.reduce((sum, id) => id === "12" ? sum : sum + sheet[id], 0);
  if (sheet["12"] === 2 && others >= maniacShelfThreshold) return { kind: "shelf", scores };
  const top = Math.max(...maniacRegularIds.map(id => scores[id]));
  return { kind: "ranked", scores, top, candidates: maniacRegularIds.filter(id => scores[id] === top) };
}

/** Tie-break questions. Each option sends the titles listed with it through to the next round. */
type TieOption = { text: Copy; ids: readonly ManiacId[] };
export type ManiacTieQuestion = { key: string; title: Copy; options: readonly TieOption[] };
export const maniacTieQuestions: readonly ManiacTieQuestion[] = [
  { key: "unbox", title: ["届いたばかりの盤。最初にすることに近いのは？", "A disc has just arrived. What do you do first?"], options: [
    { text: ["すぐに再生して、本編や特典を確かめる。", "Play it right away and check the film and extras."], ids: ["02", "03", "06", "08", "11"] },
    { text: ["ケースや付属品を眺めて、棚のどこに置くか考える。", "Admire the case and contents, then decide where it goes on the shelf."], ids: ["01", "04", "05", "07", "09", "10"] },
  ] },
  { key: "budget", title: ["同じ予算で、どちらか一つを選ぶなら？", "Same budget, one choice. Which do you take?"], options: [
    { text: ["欲しかった一本の、いちばん良い版。", "The best edition of the one film you wanted."], ids: ["02", "03", "06", "08", "09", "10", "11"] },
    { text: ["気になっていた作品を何本か。", "Several films you've been curious about."], ids: ["01", "04", "05", "07"] },
  ] },
  { key: "aisle", title: ["お店に入って、最初に向かう棚は？", "You walk into a shop. Which shelf do you head to first?"], options: [
    { text: ["新作や新しい版が並ぶ棚。", "New releases and new editions."], ids: ["02", "03", "05", "06", "08", "09", "11"] },
    { text: ["中古やワゴンセールの棚。", "The secondhand racks and bargain bins."], ids: ["01", "04", "07", "10"] },
  ] },
  { key: "back", title: ["パッケージの裏で、つい何度も読み返すのは？", "What on the back of the case do you keep rereading?"], options: [
    { text: ["映像、音声、字幕の表記。", "The picture, audio and subtitle specs."], ids: ["02", "03", "08", "11"] },
    { text: ["特典映像や封入物の一覧。", "The list of bonus features and inserts."], ids: ["06", "09", "10"] },
    { text: ["ほとんど読まずに、まず棚に入れる。", "Hardly anything. It goes straight onto the shelf."], ids: ["01", "04", "05", "07"] },
  ] },
  { key: "upgrade", title: ["持っている映画の新版が発売。仕様を調べた結果、違いはごくわずかでした。今の気持ちに近いのは？",
    "A new edition of a film you own is out. You've checked the specs, and the differences are tiny. How do you feel?"], options: [
    { text: ["少しでも良くなっているなら、新版が欲しい。", "If it's even slightly better, I want the new one."], ids: ["02"] },
    { text: ["違いを確認できたので、今の盤で満足。", "I've confirmed the differences, so I'm happy with mine."], ids: ["03"] },
  ] },
  { key: "last-chance", title: ["同じ予算で、どちらか一本だけ買うなら？", "Same budget, just one disc. Which do you buy?"], options: [
    { text: ["配信が終了する、自分の好きな映画。", "A film you love that's about to leave streaming."], ids: ["01"] },
    { text: ["今後の再発売が難しそうな、まだ観ていない映画。", "A film you haven't seen yet that's unlikely to be reissued."], ids: ["04"] },
  ] },
  { key: "import", title: ["海外の販売サイトで、国内盤より特典の多い版を見つけました。日本語字幕はありません。",
    "An overseas shop has an edition with more extras than your local one. It has no subtitles in your language."], options: [
    { text: ["字幕がなくても注文する。", "Order it anyway."], ids: ["06", "08"] },
    { text: ["字幕のある版が出るのを待つ。", "Wait for an edition with subtitles."], ids: ["02", "03", "11"] },
  ] },
  { key: "deluxe", title: ["大好きな一本の、豪華な限定版が発表されました。手元には通常版があります。",
    "A deluxe limited edition of a film you adore has been announced. You already own the standard edition."], options: [
    { text: ["予約する。箱も中身も、新しい方で揃えたい。", "Preorder it. I want the newer box and everything in it."], ids: ["02", "08", "09"] },
    { text: ["まず通常版との違いを一つずつ確かめる。", "First check, item by item, how it differs from the standard one."], ids: ["03", "06", "10"] },
    { text: ["今の一本で満足。その分は次の一本に。", "I'm happy with mine. That money goes to the next film."], ids: ["11"] },
  ] },
  { key: "bargain-bin", title: ["ワゴンセールで、知らない古い作品が一枚だけ残っていました。", "One unfamiliar old film is left in the bargain bin."], options: [
    { text: ["安いので、ほかの作品と一緒にまとめて買う。", "It's cheap, so it goes in the basket with the others."], ids: ["05", "07"] },
    { text: ["誰も買わないなら、私が連れて帰る。", "If nobody else will take it home, I will."], ids: ["01", "04"] },
    { text: ["観たことがないので見送る。", "I haven't seen it, so I'll pass."], ids: ["11"] },
  ] },
];
export const maniacTieLimit = 3;

/** Options of `question` that still hold a candidate, with their original option index. */
export function maniacTieOptions(question: ManiacTieQuestion, candidates: readonly ManiacId[]) {
  return question.options
    .map((option, index) => ({ ...option, index, ids: candidates.filter(id => option.ids.includes(id)) }))
    .filter(option => option.ids.length > 0);
}

/**
 * Picks the next tie-break question, or null when none applies. A question qualifies when every candidate appears
 * in one of its options and at least two options still hold a candidate. Among those, the one that is sure to drop
 * the most candidates wins; then the one that names the fewest titles (so a pair gets its own question); then bank order.
 */
export function nextManiacTieQuestion(candidates: readonly ManiacId[], asked: readonly string[]) {
  let best: { question: ManiacTieQuestion; drop: number; size: number } | null = null;
  for (const question of maniacTieQuestions) {
    if (asked.includes(question.key)) continue;
    const covered = question.options.flatMap(option => option.ids);
    if (!candidates.every(id => covered.includes(id))) continue;
    const options = maniacTieOptions(question, candidates);
    if (options.length < 2) continue;
    const drop = candidates.length - Math.max(...options.map(option => option.ids.length));
    const size = covered.length;
    if (!best || drop > best.drop || (drop === best.drop && size < best.size)) best = { question, drop, size };
  }
  return best?.question ?? null;
}

export type ManiacStep = { question: ManiacTieQuestion; candidates: ManiacId[]; answer?: number };
export type ManiacProgress =
  | { done: false; steps: ManiacStep[]; current: ManiacStep }
  | { done: true; steps: ManiacStep[]; ids: ManiacId[] };

/**
 * Replays the tie-break answers on top of the base answers. `tieAnswers[k]` is the option index chosen for the k-th
 * tie question. Answers past the point where a single title is decided are ignored, and an answer that does not name
 * a remaining option stops the replay there so the question is asked again.
 */
export function maniacProgress(answers: ManiacAnswers, tieAnswers: readonly number[] = []): ManiacProgress | null {
  const base = scoreManiac(answers);
  if (!base) return null;
  if (base.kind === "shelf") return { done: true, steps: [], ids: ["12"] };
  let candidates = base.candidates;
  const steps: ManiacStep[] = [];
  while (candidates.length > 1 && steps.length < maniacTieLimit) {
    const question = nextManiacTieQuestion(candidates, steps.map(step => step.question.key));
    if (!question) break;
    const answer = tieAnswers[steps.length];
    const option = maniacTieOptions(question, candidates).find(choice => choice.index === answer);
    if (!option) {
      const current = { question, candidates };
      return { done: false, steps: [...steps, current], current };
    }
    steps.push({ question, candidates, answer });
    candidates = option.ids;
  }
  return { done: true, steps, ids: candidates };
}

/** Points per regular title as 11 digits (01 to 11), e.g. "40213000800". */
export function maniacPointsCode(scores: ManiacScores) {
  return maniacRegularIds.map(id => scores[id]).join("");
}

/**
 * Reads a points code and checks it against the result: every title shown must hold the top score, since only titles
 * level on points go on to the tie-breakers. 12 is decided by its own rule, so any points can come with it.
 */
export function readManiacPoints(code: string, ids: readonly ManiacId[]): ManiacScores | null {
  if (!/^[0-8]{11}$/.test(code)) return null;
  const scores = Object.fromEntries(maniacRegularIds.map((id, index) => [id, Number(code[index])])) as ManiacScores;
  if (ids.includes("12")) return scores;
  const top = Math.max(...maniacRegularIds.map(id => scores[id]));
  return ids.every(id => id !== "12" && scores[id] === top) ? scores : null;
}

export type ManiacRank = { id: Exclude<ManiacId, "12">; score: number; chosen: boolean; tied: boolean };
/**
 * The titles closest to the result, for the “Closest titles” chart: the result first, then by points, then by number.
 * `tied` marks titles that were level on points with the result but lost in the tie-breakers.
 */
export function maniacRanking(scores: ManiacScores, ids: readonly ManiacId[], limit = 5): ManiacRank[] {
  const top = Math.max(...maniacRegularIds.map(id => scores[id]));
  const shelf = ids.includes("12");
  return maniacRegularIds
    .map(id => ({ id, score: scores[id], chosen: ids.includes(id), tied: !shelf && !ids.includes(id) && scores[id] === top }))
    .sort((a, b) => Number(b.chosen) - Number(a.chosen) || b.score - a.score || maniacIds.indexOf(a.id) - maniacIds.indexOf(b.id))
    .slice(0, limit);
}

export function maniacTitle(ids: readonly ManiacId[], locale: Locale) {
  return ids.map(id => clubText(locale, maniacMembers[id].title)).join(" × ");
}

export function maniacReaction(step: number): { text: Copy; pose: "hug" | "pile" | "inspect" } {
  if (step <= 2) return { text: ["売り場の空気を思い出してください。", "Picture yourself on the shop floor."], pose: "hug" };
  if (step <= 5) return { text: ["棚の前で、手が止まるのはどこでしょう。", "Where does your hand stop in front of the shelf?"], pose: "pile" };
  if (step <= 8) return { text: ["説明文は、もう一度だけ読みましょう。", "Read the description just one more time."], pose: "inspect" };
  return { text: ["あと少し。最後の棚まで来ました。", "Almost there. This is the last shelf."], pose: "hug" };
}

/** Severity: the twelve base answers out of 24 points, as a whole percentage. Tie-break answers do not count. */
export function maniacSeverity(answers: ManiacAnswers) {
  const sheet = readSheet(answers);
  if (!sheet) return null;
  return maniacPercent(maniacIds.reduce((sum, id) => sum + sheet[id], 0));
}

export function maniacPercent(points: number) {
  return Math.round(points * 100 / (maniacQuestionCount * 2));
}

/**
 * Every result some set of answers can produce, with the lowest and highest base total (0–24) it appears with:
 * the single titles, and the titles still tied after three tie-break questions.
 * tests/club-maniac.test.ts rebuilds this table from all 3^12 base answer sheets and every tie-break path.
 */
export const maniacResults: readonly { ids: readonly ManiacId[]; points: readonly [number, number] }[] = [
  { ids: ["01"], points: [0, 23] },
  { ids: ["02"], points: [0, 20] },
  { ids: ["03"], points: [0, 23] },
  { ids: ["04"], points: [0, 23] },
  { ids: ["05"], points: [0, 23] },
  { ids: ["06"], points: [0, 23] },
  { ids: ["07"], points: [0, 23] },
  { ids: ["08"], points: [0, 23] },
  { ids: ["09"], points: [0, 20] },
  { ids: ["10"], points: [0, 23] },
  { ids: ["11"], points: [0, 21] },
  { ids: ["12"], points: [20, 24] },
  { ids: ["01", "04"], points: [14, 15] },
  { ids: ["02", "08"], points: [10, 10] },
];

function findResult(ids: readonly ManiacId[]) {
  const key = ids.join("-");
  return maniacResults.find(result => result.ids.join("-") === key);
}

export function isManiacResultSet(ids: readonly ManiacId[]) {
  return findResult(ids) !== undefined;
}

/** Whether `severity` (%) can appear with this result. */
export function isManiacSeverity(ids: readonly ManiacId[], severity: number) {
  const result = findResult(ids);
  if (!result || !Number.isInteger(severity)) return false;
  for (let points = result.points[0]; points <= result.points[1]; points++) if (maniacPercent(points) === severity) return true;
  return false;
}
