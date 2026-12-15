import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { clubMembers, clubText } from "@/lib/club";
import { readClubShare, type ClubShare } from "@/lib/club-share";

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
  const [font, image, paper] = await Promise.all([
    readFile(join(process.cwd(), "src/assets/court/ZenKurenaido-Regular.ttf")),
    readPublic(`club/${share.judge === "dog" ? "dog-" : ""}${member.pose}.png`),
    readPublic("court/paper.png"),
  ]);
  const title = clubText(locale, member.title);
  const longTitle = Array.from(title).length > (locale === "ja" ? 9 : 28);
  const width = portrait ? 1080 : 1200;
  const height = portrait ? 1350 : 630;
  const art = portrait ? 440 : 380;
  const score = <div style={{ display: "flex", flexDirection: "column" }}>
    <span style={{ fontSize: portrait ? 34 : 28 }}>{clubText(locale, ["重症度", "SEVERITY"])}</span>
    <span style={{ display: "flex", alignItems: "baseline", fontSize: portrait ? 150 : 108, lineHeight: 1 }}>
      {share.score}<span style={{ fontSize: portrait ? 80 : 58 }}>%</span>
    </span>
  </div>;
  const response = new ImageResponse(
      <div style={{ display: "flex", width, height, color: "#111211", backgroundColor: "#dfe3e8",
        backgroundImage: `url(data:image/png;base64,${paper.toString("base64")})`,
        backgroundSize: "384px 384px", backgroundRepeat: "repeat",
        flexDirection: "column", padding: portrait ? "67px 74px" : "36px 54px", fontFamily: "Zen" }}>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0",
          borderTop: "3px solid #111211", borderBottom: "3px solid #111211", fontSize: portrait ? 34 : 26 }}>
          <span>{clubText(locale, ["映画収集家会員証", "FILM COLLECTORS CLUB"])}</span>
          <span>No. {share.id} / 12</span>
        </div>
        <div style={{ display: "flex", flex: 1, flexDirection: portrait ? "column" : "row", alignItems: portrait ? "stretch" : "center",
          justifyContent: "center", gap: portrait ? 18 : 34 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: portrait ? "space-around" : "center", width: portrait ? "100%" : 380 }}>
            {/* The local illustration is embedded as data for ImageResponse. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`data:image/png;base64,${image.toString("base64")}`} alt="" width={art} height={art} />
            {portrait && score}
          </div>
          <div style={{ display: "flex", flexDirection: "column", width: portrait ? "100%" : 680, gap: portrait ? 20 : 12 }}>
            {!portrait && score}
            <div style={{ display: "flex", fontSize: portrait ? (longTitle ? 62 : 76) : (longTitle ? 44 : 56), lineHeight: 1.15 }}>{title}</div>
            <div style={{ display: "flex", fontSize: portrait ? 38 : 30, lineHeight: 1.35 }}>{clubText(locale, member.line)}</div>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", borderTop: "2px dashed #111211", paddingTop: 12, fontSize: portrait ? 28 : 23 }}>
          <span>DISC / OR DIE</span>
          <span>{clubText(locale, ["#映画コレクター重症度診断", "#DiscOrDie"])}</span>
        </div>
      </div>,
    { width, height, fonts: [{ name: "Zen", data: new Uint8Array(font).buffer, weight: 400, style: "normal" }] },
  );
  return new Response(await response.arrayBuffer(), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}
