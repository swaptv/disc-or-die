import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { readSurvivalShare, survivalBrackets, survivalFilm, survivalText, survivalWinsText, type SurvivalFilm, type SurvivalShare } from "@/lib/survival";
import type { Locale } from "@/lib/i18n";
import { SharePaper, shareFonts, shareImageSize } from "../share-paper";

export const runtime = "nodejs";

const ink = "#111211";
const red = "#b52414";

function readArt(filename: string) {
  return readFile(join(process.cwd(), "public/court", filename));
}

async function fallback() {
  return new Response(new Uint8Array(await readArt("preview.png")), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=300" },
  });
}

/** The poster as a data URL, or null when TMDB cannot be reached in time: the card then shows a titled blank. */
async function posterData(film: SurvivalFilm, locale: Locale) {
  try {
    const response = await fetch(`https://image.tmdb.org/t/p/w342${survivalText(locale, film.poster)}`, {
      signal: AbortSignal.timeout(4000), next: { revalidate: 86400 },
    } as RequestInit);
    const type = response.headers.get("Content-Type") ?? "";
    if (!response.ok || !/^image\/(jpeg|png|webp)$/.test(type)) return null;
    return `data:${type};base64,${Buffer.from(await response.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

function Poster({ src, width, title, gone }: { src: string | null; width: number; title: string; gone?: boolean }) {
  const height = Math.round(width * 1.5);
  return <div style={{ display: "flex", position: "relative", width, height, flexShrink: 0, border: `3px solid ${ink}`, backgroundColor: "#2a2b27" }}>
    {src
      // eslint-disable-next-line @next/next/no-img-element
      ? <img src={src} alt="" width={width - 6} height={height - 6} style={{ objectFit: "cover", ...(gone && { filter: "grayscale(1)", opacity: 0.55 }) }} />
      : <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", padding: 12, color: "#dfe3e8",
        fontFamily: "Share Sans, Film Title", fontSize: 22, textAlign: "center" }}>{title}</div>}
    {gone && <div style={{ display: "flex", position: "absolute", left: 8, right: 8, top: height / 2 - 34, justifyContent: "center",
      color: red, border: `4px solid ${red}`, backgroundColor: "rgba(223,227,232,.88)", fontWeight: 900, fontSize: 40,
      transform: "rotate(-12deg)" }}>GONE</div>}
  </div>;
}

export async function GET(request: Request) {
  const share = readSurvivalShare(new URL(request.url).searchParams, "ja");
  if (!share) return fallback();
  try {
    return await renderSurvivalImage(share);
  } catch (error) {
    console.error("Could not render the survival image", error);
    return fallback();
  }
}

async function renderSurvivalImage(share: SurvivalShare) {
  const { locale } = share;
  const bracket = survivalBrackets[share.bracket];
  const champion = survivalFilm(bracket, share.champion)!;
  const runnerUp = survivalFilm(bracket, share.runnerUp)!;
  const championTitle = survivalText(locale, champion.title);
  const runnerUpTitle = survivalText(locale, runnerUp.title);
  const [fonts, paper, championPoster, runnerUpPoster] = await Promise.all([
    shareFonts(true), readArt("paper.png"), posterData(champion, locale), posterData(runnerUp, locale),
  ]);
  const quote = (title: string) => locale === "ja" ? `『${title}』` : `“${title}”`;
  const response = new ImageResponse(
    <SharePaper portrait={false} paper={paper}
      label={survivalText(locale, ["映画二択サバイバル", "FILM SURVIVAL"])} serial={survivalText(locale, bracket.name)}>
      <div style={{ display: "flex", flex: 1, alignItems: "center", gap: 36, padding: "14px 6px" }}>
        <Poster src={championPoster} width={252} title={championTitle} />
        <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 12 }}>
          <div style={{ display: "flex", fontSize: 28, fontWeight: 900, color: red }}>
            {survivalText(locale, ["最後に残った1本", "THE LAST FILM STANDING"])}</div>
          <div style={{ display: "block", fontFamily: "Share Sans, Film Title", fontWeight: 700, fontSize: championTitle.length > 16 ? 40 : championTitle.length > 7 ? 48 : 62,
            lineHeight: 1.15, lineClamp: 2, overflow: "hidden", wordBreak: "break-all" }}>{quote(championTitle)}</div>
          <div style={{ display: "block", fontFamily: "Share Sans, Film Title", fontSize: 27, lineHeight: 1.4 }}>
            {survivalText(locale, [`${survivalWinsText(locale, share.wins)}で生き残った。最後に${quote(runnerUpTitle)}を消した。`,
              `Survived with ${survivalWinsText(locale, share.wins)}. The last one let go: ${quote(runnerUpTitle)}.`])}</div>
          <div style={{ display: "flex", fontSize: 25, fontWeight: 900, marginTop: 6 }}>
            {survivalText(locale, ["あなたはどれを残す？", "Which one would you keep?"])}</div>
        </div>
        <Poster src={runnerUpPoster} width={150} title={runnerUpTitle} gone />
      </div>
    </SharePaper>,
    { ...shareImageSize(false), fonts },
  );
  return new Response(await response.arrayBuffer(), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600, s-maxage=86400" },
  });
}
