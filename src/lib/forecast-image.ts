// Draws the 1080×1350 share card in the browser. Nothing here is sent to a server.
import { BASE_PATH } from "./base-path";
import type { CourtJudge } from "./court-judge";
import {
  forecastCopies, forecastImageSize, forecastLine, forecastTags, forecastText, formatNumber, formatYen,
  type ForecastPose, type ForecastPublic,
} from "./forecast";

export const forecastPenFamily = "Forecast Pen";
const INK = "#111211";
const PAPER = "#dfe3e8";
const RED = "#ff492e";
const GOTHIC = `"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", Meiryo, Arial, sans-serif`;
const IMPACT = `Impact, "Arial Black", Arial, sans-serif`;

export function forecastArtPath(judge: CourtJudge, pose: ForecastPose) {
  const folder = pose === "doubt" ? "court" : "club";
  return `${BASE_PATH}/${folder}/${judge === "dog" ? `dog-${pose}` : pose}.png`;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${src}`));
    image.src = src;
  });
}

function fitFont(ctx: CanvasRenderingContext2D, lines: string[], font: (size: number) => string, size: number, width: number, min: number) {
  let current = size;
  ctx.font = font(current);
  while (current > min && Math.max(...lines.map(line => ctx.measureText(line).width)) > width) {
    current -= 2;
    ctx.font = font(current);
  }
  return current;
}

/** Breaks text at spaces (English) or between characters (Japanese) to fit the width. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const words = /\s/.test(text) ? text.split(/(?<=\s)/) : Array.from(text);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (line && ctx.measureText((line + word).trimEnd()).width > width) {
      lines.push(line.trimEnd());
      line = word.trimStart();
    } else line += word;
  }
  if (line) lines.push(line.trimEnd());
  return lines;
}

function rule(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, thickness: number) {
  ctx.fillStyle = INK;
  ctx.fillRect(x, y, width, thickness);
}

export async function drawForecastCard(share: ForecastPublic, judge: CourtJudge): Promise<Blob> {
  const { width: W, height: H } = forecastImageSize;
  const { locale } = share;
  const copy = forecastCopies[share.copy];
  const quote = forecastLine(locale, share.copy);
  const penFont = (size: number) => locale === "ja" ? `${size}px "${forecastPenFamily}", ${GOTHIC}` : `bold ${size}px Arial, sans-serif`;

  const [art, paper] = await Promise.all([
    loadImage(forecastArtPath(judge, copy.pose)),
    loadImage(`${BASE_PATH}/court/paper.png`),
    locale === "ja" ? document.fonts.load(penFont(56), quote.join("")).catch(() => []) : Promise.resolve([]),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  const pattern = ctx.createPattern(paper, "repeat");
  if (pattern) {
    pattern.setTransform(new DOMMatrix().scale(1.23));
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, W, H);
  }
  const pad = 60;
  const inner = W - pad * 2;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = INK;

  // Masthead
  let y = 48;
  rule(ctx, pad, y, inner, 5);
  ctx.font = `900 43px Arial, sans-serif`;
  ctx.fillStyle = INK;
  ctx.fillText("DISC FORECAST", pad, y + 66);
  ctx.save();
  ctx.beginPath();
  ctx.rect(W - pad - 150, y + 32, 150, 32);
  ctx.clip();
  ctx.fillStyle = RED;
  for (let x = W - pad - 175; x < W - pad + 20; x += 19) {
    ctx.beginPath();
    ctx.moveTo(x, y + 64);
    ctx.lineTo(x + 11, y + 64);
    ctx.lineTo(x + 26, y + 32);
    ctx.lineTo(x + 15, y + 32);
    ctx.fill();
  }
  ctx.restore();
  y += 106;
  rule(ctx, pad, y, inner, 5);
  y += 18;

  // Scenario
  ctx.font = `bold 40px ${GOTHIC}`;
  ctx.fillStyle = INK;
  const kicker = share.count === null ? share.scenario : `${share.scenario} / ${forecastText(locale, ["10年後の未鑑賞", "Unwatched in 10 years"])}`;
  for (const line of wrap(ctx, kicker, inner)) {
    y += 50;
    ctx.fillText(line, pad, y);
  }

  // Count
  if (share.count !== null) {
    const number = formatNumber(share.count);
    const unit = locale === "ja" ? " 枚" : share.count === 1 ? " disc" : " discs";
    const unitFont = `bold 80px ${GOTHIC}`;
    ctx.font = unitFont;
    const unitWidth = ctx.measureText(unit).width;
    const size = fitFont(ctx, [number], s => `900 ${s}px ${IMPACT}`, 285, inner - unitWidth, 80);
    y += 18 + Math.round(size * 0.82);
    ctx.fillText(number, pad, y);
    const numberWidth = ctx.measureText(number).width;
    ctx.font = unitFont;
    ctx.fillText(unit, pad + numberWidth, y);
  }

  // Title
  y += 8;
  ctx.font = `900 102px ${GOTHIC}`;
  let titleLines = wrap(ctx, forecastText(locale, copy.title), inner);
  if (titleLines.length > 1) {
    ctx.font = `900 72px ${GOTHIC}`;
    titleLines = wrap(ctx, forecastText(locale, copy.title), inner);
  }
  const titleSize = parseInt(ctx.font.match(/(\d+)px/)?.[1] ?? "92", 10);
  for (const line of titleLines) {
    y += Math.round(titleSize * 1.1);
    ctx.fillText(line, pad, y);
  }

  // Footer tags, anchored to the bottom
  const tagsTop = H - 122;
  ctx.save();
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, tagsTop);
  ctx.lineTo(W - pad, tagsTop);
  ctx.stroke();
  ctx.restore();
  ctx.font = "900 29px Arial, sans-serif";
  ctx.fillText("DISC / OR DIE®", pad, tagsTop + 54);
  ctx.font = `bold 30px ${GOTHIC}`;
  ctx.textAlign = "right";
  ctx.fillText(forecastTags(locale), W - pad, tagsTop + 54);
  ctx.textAlign = "left";

  // Cost above the tags
  let bottom = tagsTop - 24;
  if (share.cost !== null) {
    const costText = `${forecastText(locale, ["10年間の購入費 ", "10 years of purchases "])}${formatYen(locale, share.cost)}`;
    fitFont(ctx, [costText], s => `bold ${s}px ${GOTHIC}`, 44, inner, 30);
    ctx.fillText(costText, pad, bottom);
    bottom -= 60;
  }

  // Judge and line, centered in the remaining space
  const artSize = Math.min(share.count === null ? 560 : 512, bottom - y - 18);
  const textWidth = inner - artSize - 18;
  const penSize = fitFont(ctx, [...quote], penFont, 52, textWidth, 30);
  const artTop = Math.round(y + Math.max(18, (bottom - y - artSize) / 2));
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.drawImage(art, pad - 6, artTop, artSize, artSize);
  ctx.restore();
  ctx.font = penFont(penSize);
  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  const quoteX = pad + artSize + 18;
  const lineHeight = Math.round(penSize * 1.4);
  let quoteY = artTop + artSize / 2 - (lineHeight * quote.length) / 2 + penSize;
  for (const line of quote) {
    if (locale === "ja") ctx.strokeText(line, quoteX, quoteY);
    ctx.fillText(line, quoteX, quoteY);
    quoteY += lineHeight;
  }

  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("PNG failed")), "image/png"));
}
