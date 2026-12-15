import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { clubMembers, clubText } from "@/lib/club";
import { readClubShare, type ClubShare } from "@/lib/club-share";
import { SharePaper, shareFonts, shareImageSize } from "../share-paper";

export const runtime = "nodejs";

function readPublic(path: string) {
  return readFile(join(process.cwd(), "public", path));
}

async function fallback() {
  return new Response(new Uint8Array(await readPublic("court/preview.png")), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=300" },
  });
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const format = params.getAll("format");
  if (format.length > 1 || (format.length && format[0] !== "portrait")) return fallback();
  const portrait = format[0] === "portrait";
  params.delete("format");
  const share = readClubShare(params, "ja");
  if (!share) return fallback();
  try {
    return await renderCardImage(share, portrait);
  } catch (error) {
    console.error("Could not render the club card image", error);
    return fallback();
  }
}

async function renderCardImage(share: ClubShare, portrait: boolean) {
  const { locale } = share;
  const member = clubMembers[share.id];
  const [fonts, image, paper] = await Promise.all([
    shareFonts(),
    readPublic(`club/${share.judge === "dog" ? "dog-" : ""}${member.pose}.png`),
    readPublic("court/paper.png"),
  ]);
  const title = clubText(locale, member.title);
  const line = clubText(locale, member.line);
  const archiveCard = portrait && locale === "ja" && share.id === "01";
  const titleLines = archiveCard ? [title.slice(0, 6), title.slice(6)] : [title];
  const remarkLines = archiveCard ? line.split(/(?<=。)/u) : [line];
  const art = portrait ? 554 : 425;
  const score = <div style={{ display: "flex", flexDirection: "column", paddingBottom: 18 }}>
    <span style={{ fontSize: portrait ? 40 : 24, fontWeight: 900 }}>{clubText(locale, ["重症度", "SEVERITY"])}</span>
    <span style={{ display: "flex", alignItems: "baseline", fontWeight: 900, letterSpacing: -8,
      fontSize: portrait ? (share.score === 100 ? 166 : 212) : 120, lineHeight: 1 }}>
      {share.score}<span style={{ fontSize: portrait ? 94 : 55, letterSpacing: -2 }}>%</span>
    </span>
  </div>;
  const response = new ImageResponse(
    <SharePaper portrait={portrait} paper={paper}
      label={clubText(locale, ["映画収集家会員証", "FILM COLLECTORS CLUB"])} serial={`No. ${share.id} / 12`}>
      <div style={{ display: "flex", flex: 1, flexDirection: portrait ? "column" : "row",
        alignItems: portrait ? "stretch" : "center", justifyContent: "center", gap: portrait ? 0 : 28 }}>
        <div style={{ display: "flex", alignItems: "center", width: portrait ? "100%" : art, flexShrink: 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`data:image/png;base64,${image.toString("base64")}`} alt="" width={art} height={art} />
          {portrait && score}
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: portrait ? "100%" : 650, gap: portrait ? 20 : 9 }}>
          {!portrait && score}
          <div style={{ display: "flex", flexDirection: "column", fontWeight: 900, lineHeight: 1.14,
            fontSize: portrait ? (locale === "ja" ? 89 : 72) : (locale === "ja" ? 55 : 48),
            letterSpacing: portrait ? -4 : -2 }}>
            {titleLines.map(text => <div key={text}>{text}</div>)}
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: portrait ? 43 : 29, lineHeight: 1.4 }}>
            {remarkLines.map(text => <div key={text}>{text}</div>)}
          </div>
        </div>
      </div>
    </SharePaper>,
    { ...shareImageSize(portrait), fonts },
  );
  return new Response(await response.arrayBuffer(), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}
