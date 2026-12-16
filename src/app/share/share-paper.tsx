import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";

const ink = "#111211";

export function shareImageSize(portrait: boolean) {
  return portrait ? { width: 1080, height: 1350 } : { width: 1200, height: 630 };
}

export async function shareFonts(includeFilmTitle = false) {
  const directory = join(process.cwd(), "src/assets/court");
  // The Noto Sans JP subsets cover the fixed card copy. Film titles can contain any character, so they use the full
  // Noto Sans JP Bold (FilmTitle-700.ttf, cut from the same 2.004 variable font), the same sans as the result page.
  const [bold, black, film] = await Promise.all([
    readFile(join(directory, "ShareSans-700.ttf")),
    readFile(join(directory, "ShareSans-900.ttf")),
    includeFilmTitle ? readFile(join(directory, "FilmTitle-700.ttf")) : null,
  ]);
  return [
    { name: "Share Sans", data: bold, weight: 700 as const },
    { name: "Share Sans", data: black, weight: 900 as const },
    ...(film ? [{ name: "Film Title", data: film, weight: 700 as const }] : []),
  ];
}

export function SharePaper({ portrait, paper, label, serial, children }: {
  portrait: boolean;
  paper: Buffer;
  label: ReactNode;
  serial: string;
  children: ReactNode;
}) {
  return <div style={{ display: "flex", ...shareImageSize(portrait), flexDirection: "column",
    padding: portrait ? "48px 60px 40px" : "32px 48px 24px", color: ink, backgroundColor: "#dfe3e8",
    backgroundImage: `url(data:image/png;base64,${paper.toString("base64")})`,
    backgroundSize: "472px 472px", fontFamily: "Share Sans", fontWeight: 700 }}>
    <div style={{ display: "flex", flexShrink: 0, height: portrait ? 106 : 60,
      // Japanese glyphs sit a little low in their line box; the bottom padding centers the ink between the rules.
      alignItems: "center", justifyContent: "space-between", paddingBottom: portrait ? 5 : 2,
      borderTop: `4px solid ${ink}`, borderBottom: `4px solid ${ink}` }}>
      <span style={{ display: "flex", fontSize: portrait ? 39 : 26, fontWeight: 900 }}>{label}</span>
      <span style={{ fontSize: portrait ? 29 : 21, letterSpacing: 2 }}>{serial}</span>
    </div>
    {children}
    <div style={{ display: "flex", flexShrink: 0, height: portrait ? 82 : 46,
      alignItems: "center", justifyContent: "space-between", borderTop: `2px dashed ${ink}`,
      fontSize: portrait ? 29 : 21, fontWeight: 900, letterSpacing: 2 }}>
      <span>DISC / OR DIE®</span>
      <svg viewBox="0 0 152 36" width={portrait ? 152 : 92} height={portrait ? 36 : 22} aria-hidden="true">
        <path fill={ink} d="M0 0h4v36H0zM7 0h1v36H7zM11 0h3v36h-3zM17 0h5v36h-5zM25 0h2v36h-2zM31 0h3v36h-3zM38 0h1v36h-1zM42 0h5v36h-5zM51 0h3v36h-3zM57 0h2v36h-2zM62 0h4v36h-4zM69 0h1v36h-1zM75 0h5v36h-5zM83 0h2v36h-2zM88 0h3v36h-3zM94 0h2v36h-2zM100 0h4v36h-4zM108 0h1v36h-1zM112 0h4v36h-4zM119 0h2v36h-2zM125 0h5v36h-5zM133 0h3v36h-3zM140 0h2v36h-2zM146 0h6v36h-6z"/>
      </svg>
    </div>
  </div>;
}
