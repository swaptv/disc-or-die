import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { courtText, courtVerdicts } from "@/lib/court";
import { anonymousFilm, readCourtShare, type CourtShare } from "@/lib/court-share";
import { resolveCourtTitle } from "@/lib/court-server";
import { courtJudgeFile } from "@/lib/court-judge";
import { SharePaper, shareFonts, shareImageSize } from "../share-paper";

export const runtime = "nodejs";

function readArt(filename: string) {
  return readFile(join(process.cwd(), "public/court", filename));
}

async function fallback() {
  return new Response(new Uint8Array(await readArt("preview.png")), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=300" },
  });
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const format = params.getAll("format");
  if (format.length > 1 || (format.length && format[0] !== "portrait")) return fallback();
  const portrait = format[0] === "portrait";
  params.delete("format");
  const share = readCourtShare(params, "ja");
  if (!share) return fallback();
  try {
    return await renderVerdictImage(share, portrait);
  } catch (error) {
    console.error("Could not render the court verdict image", error);
    return fallback();
  }
}

async function renderVerdictImage(share: CourtShare, portrait: boolean) {
  const { locale } = share;
  const verdict = courtVerdicts[share.id];
  const [title, fonts, image, paper] = await Promise.all([
    resolveCourtTitle(share),
    shareFonts(true),
    readArt(courtJudgeFile(share.judge ?? "cat", verdict.pose)),
    readArt("paper.png"),
  ]);
  // Named films are quoted as in the post: 『…』 in Japanese, “…” in English.
  const film = title ? (locale === "ja" ? `『${title}』` : `“${title}”`) : anonymousFilm(locale);
  const stamp = courtText(locale, verdict.stamp);
  const art = portrait ? 535 : 414;
  const seal = <div style={{ display: "flex", alignSelf: portrait ? "center" : "flex-start",
    color: "#b52414", border: "4px solid #b52414", padding: 4, ...(portrait && { transform: "rotate(-7deg)" }) }}>
    <div style={{ display: "block", textAlign: "center", border: "2px solid #b52414",
      padding: portrait ? "4px 23px" : "1px 16px", ...(portrait && stamp.length > 12 && { width: 365 }),
      fontWeight: 900, fontSize: portrait ? (stamp.length > 12 ? 48 : stamp.length > 3 ? 76 : 104)
        : (stamp.length > 12 ? 38 : 55), lineHeight: 1.14 }}>{stamp}</div>
  </div>;
  const response = new ImageResponse(
    <SharePaper portrait={portrait} paper={paper}
      label={courtText(locale, ["円盤購入裁判所", "THE DISC COURT"])}
      serial={courtText(locale, ["判決書", "VERDICT"])}>
      <div style={{ display: "flex", flex: 1, flexDirection: portrait ? "column" : "row",
        alignItems: portrait ? "stretch" : "center", justifyContent: "center", gap: portrait ? 4 : 30 }}>
        <div style={{ display: "flex", alignItems: "center", width: portrait ? "100%" : art, flexShrink: 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`data:image/png;base64,${image.toString("base64")}`} alt="" width={art} height={art} />
          {portrait && seal}
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: portrait ? "100%" : 650, gap: portrait ? 17 : 11 }}>
          {!portrait && seal}
          <div style={{ display: "block", fontFamily: "Share Sans, Film Title", fontWeight: 700, fontSize: portrait ? 47 : 31,
            lineHeight: 1.25, lineClamp: 2, overflow: "hidden", wordBreak: "break-all" }}>{film}</div>
          <div style={{ display: "block", fontWeight: 900, letterSpacing: -2, fontSize: portrait ? 73 : 47,
            lineHeight: 1.15 }}>{courtText(locale, verdict.order)}</div>
          <div style={{ display: "block", fontSize: portrait ? 43 : 29, lineHeight: 1.38 }}>{courtText(locale, verdict.remark)}</div>
        </div>
      </div>
    </SharePaper>,
    { ...shareImageSize(portrait), fonts },
  );
  return new Response(await response.arrayBuffer(), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}
