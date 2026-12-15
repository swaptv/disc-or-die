import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { courtText, courtVerdicts } from "@/lib/court";
import { anonymousFilm, readCourtShare, type CourtShare } from "@/lib/court-share";
import { resolveCourtTitle } from "@/lib/court-server";

export const runtime = "nodejs";

function readArt(filename: string) {
  return readFile(join(process.cwd(), "public/court", filename));
}

async function fallback() {
  return new Response(new Uint8Array(await readArt("preview.png")), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=300" },
  });
}

const artwork = {
  judge: "judge.png",
  doubt: "doubt.png",
  pleased: "pleased.png",
};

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
  const [title, font, image, paper] = await Promise.all([
    resolveCourtTitle(share),
    readFile(join(process.cwd(), "src/assets/court/ZenKurenaido-Regular.ttf")),
    readArt(artwork[verdict.pose]),
    readArt("paper.png"),
  ]);
  const film = title || anonymousFilm(locale);
  const stamp = courtText(locale, verdict.stamp);
  const longStamp = stamp.length > 12;
  const width = portrait ? 1080 : 1200;
  const height = portrait ? 1350 : 630;
  const response = new ImageResponse(
      <div style={{ display: "flex", width, height, color: "#111211", backgroundColor: "#dfe3e8",
        backgroundImage: `url(data:image/png;base64,${paper.toString("base64")})`,
        backgroundSize: "384px 384px", backgroundRepeat: "repeat",
        flexDirection: "column", padding: portrait ? "67px 74px" : "36px 54px", fontFamily: "Zen" }}>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0",
          borderTop: "3px solid #111211", borderBottom: "3px solid #111211", fontSize: portrait ? 34 : 26 }}>
          <span>{courtText(locale, ["映画購入裁判所", "THE DISC COURT"])}</span>
          <span>{courtText(locale, ["判決書", "VERDICT"])}</span>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: portrait ? "stretch" : "center",
          flexDirection: portrait ? "column" : "row", justifyContent: "center", gap: portrait ? 10 : 34 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center",
            width: portrait ? 456 : 365, alignSelf: "center" }}>
            {/* The local portrait is embedded as data for ImageResponse. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`data:image/png;base64,${image.toString("base64")}`} alt="" width={portrait ? 456 : 365} height={portrait ? 456 : 365} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", width: portrait ? "100%" : 660, gap: portrait ? 18 : 10 }}>
            <div style={{ display: "flex", alignSelf: "flex-start", color: "#b52414", border: "2px solid #b52414", padding: 3 }}>
              <span style={{ border: "1px solid #b52414", padding: "0 16px",
                fontSize: portrait ? (longStamp ? 58 : 80) : (longStamp ? 44 : 59), lineHeight: 1.14 }}>{stamp}</span>
            </div>
            <div style={{ display: "block", fontSize: portrait ? 40 : 34, lineHeight: 1.2, lineClamp: 2,
              overflow: "hidden", wordBreak: "break-all" }}>{film}</div>
            <div style={{ display: "flex", fontSize: portrait ? 54 : 45, lineHeight: 1.12 }}>{courtText(locale, verdict.order)}</div>
            <div style={{ display: "flex", fontSize: portrait ? 34 : 29, lineHeight: 1.25 }}>{courtText(locale, verdict.remark)}</div>
          </div>
        </div>
        <div style={{ display: "flex", borderTop: "2px dashed #111211", paddingTop: 12, fontSize: portrait ? 28 : 23 }}>DISC / OR DIE</div>
      </div>,
    { width, height, fonts: [{ name: "Zen", data: new Uint8Array(font).buffer, weight: 400, style: "normal" }] },
  );
  return new Response(await response.arrayBuffer(), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}
