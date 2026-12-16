import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { clubText } from "@/lib/club";
import { maniacArtFile, maniacMembers } from "@/lib/club-maniac";
import { readManiacShare, type ManiacShare } from "@/lib/club-maniac-share";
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
  const share = readManiacShare(params, "ja");
  if (!share) return fallback();
  try {
    return await renderCardImage(share, portrait);
  } catch (error) {
    console.error("Could not render the maniac card image", error);
    return fallback();
  }
}

const dataUrl = (image: Buffer) => `data:image/png;base64,${image.toString("base64")}`;

async function renderCardImage(share: ManiacShare, portrait: boolean) {
  const { locale, ids } = share;
  const judge = share.judge ?? "cat";
  const [fonts, paper, ...images] = await Promise.all([
    shareFonts(),
    readPublic("court/paper.png"),
    ...ids.map(id => readPublic(maniacArtFile(id, judge))),
  ]);
  const ja = locale === "ja";
  // Sits in the header next to the card's name, as on the result page.
  const label = <span style={{ display: "flex", alignItems: "center", gap: portrait ? 16 : 12 }}>
    {clubText(locale, ["映画収集家会員証", "FILM COLLECTORS CLUB"])}
    <span style={{ display: "flex", marginTop: portrait ? 4 : 0, padding: portrait ? "2px 12px" : "1px 8px", border: `${portrait ? 3 : 2}px solid #b52414`,
      color: "#b52414", fontSize: portrait ? 26 : 18, lineHeight: 1.3, fontWeight: 900 }}>
      {clubText(locale, ["マニアック版", "MANIAC EDITION"])}
    </span>
  </span>;
  const severity = (size: number, row = false) => share.score === undefined ? null
    : <div style={{ display: "flex", flexDirection: row ? "row" : "column", alignItems: row ? "baseline" : "flex-start", gap: row ? 14 : 0 }}>
      <span style={{ fontSize: Math.round(size * .26), fontWeight: 900 }}>{clubText(locale, ["重症度", "SEVERITY"])}</span>
      <span style={{ display: "flex", alignItems: "baseline", fontWeight: 900, letterSpacing: -Math.round(size / 26), fontSize: size, lineHeight: 1 }}>
        {share.score}<span style={{ fontSize: Math.round(size * .45), letterSpacing: -2 }}>%</span>
      </span>
    </div>;
  let body;
  if (ids.length === 1) {
    const member = maniacMembers[ids[0]];
    const art = portrait ? (share.score === undefined ? 620 : 560) : 420;
    body = <div style={{ display: "flex", flexGrow: 1, flexDirection: portrait ? "column" : "row",
      alignItems: "center", justifyContent: "center", gap: portrait ? 8 : 28 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={dataUrl(images[0])} alt="" width={art} height={art} />
        {portrait && severity(share.score === 100 ? 166 : 200)}
      </div>
      <div style={{ display: "flex", flexDirection: "column", width: portrait ? "100%" : 650, gap: portrait ? 20 : 12 }}>
        {!portrait && severity(110, true)}
        <div style={{ display: "flex", fontWeight: 900, lineHeight: 1.14, letterSpacing: portrait ? -4 : -2,
          fontSize: portrait ? (ja ? 84 : 66) : (ja ? 58 : 46) }}>{clubText(locale, member.title)}</div>
        <div style={{ display: "flex", fontSize: portrait ? 40 : 29, lineHeight: 1.4 }}>{clubText(locale, member.line)}</div>
      </div>
    </div>;
  } else {
    // Tied titles: side by side on the wide card, stacked on the tall card. Each keeps its picture next to its words.
    const content = portrait ? 960 : 1104;
    const gap = portrait ? 18 : 24;
    const column = portrait ? content : Math.floor((content - gap * (ids.length - 1)) / ids.length);
    const art = portrait ? Math.min(380, Math.floor(900 / ids.length) - 40) : Math.min(240, Math.floor(column * .42));
    const words = column - art - (portrait ? 28 : 14);
    body = <div style={{ display: "flex", flexGrow: 1, flexDirection: "column", justifyContent: "center", gap: portrait ? 18 : 14 }}>
      {severity(portrait ? 110 : 64, true)}
      <div style={{ display: "flex", flexDirection: portrait ? "column" : "row", gap }}>
        {ids.map((id, index) => {
          const member = maniacMembers[id];
          return <div key={id} style={{ display: "flex", flexDirection: portrait && index % 2 ? "row-reverse" : "row", alignItems: "center", width: column,
            gap: portrait ? 28 : 14, ...(index === 0 ? {} : portrait
              ? { borderTop: "2px dashed #111211", paddingTop: gap }
              : { borderLeft: "2px dashed #111211", paddingLeft: 10 }) }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={dataUrl(images[index])} alt="" width={art} height={art} />
            <div style={{ display: "flex", flexDirection: "column", width: words, gap: portrait ? 12 : 8 }}>
              <div style={{ display: "flex", fontWeight: 900, lineHeight: 1.15, letterSpacing: portrait ? -2 : -1,
                fontSize: portrait ? (ja ? 60 : 48) : (ja ? 34 : 30) }}>{clubText(locale, member.title)}</div>
              <div style={{ display: "flex", fontSize: portrait ? 34 : 23, lineHeight: 1.4 }}>{clubText(locale, member.line)}</div>
            </div>
          </div>;
        })}
      </div>
    </div>;
  }
  const response = new ImageResponse(
    <SharePaper portrait={portrait} paper={paper}
      label={label} serial={`No. ${ids.join(" × ")}`}>
      {body}
    </SharePaper>,
    { ...shareImageSize(portrait), fonts },
  );
  return new Response(await response.arrayBuffer(), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600, s-maxage=3600" },
  });
}
