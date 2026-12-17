import type { Metadata } from "next";
import type { Metric, Metrics, ResultId } from "@/lib/types";
import { LanguageProvider } from "@/components/language-provider";
import { ShareView } from "@/components/share-view";
import { CourtShareView } from "@/components/court-share-view";
import { ClubShareView } from "@/components/club-share-view";
import { ClubManiacShareView } from "@/components/club-maniac-share-view";
import { clubMembers, clubText } from "@/lib/club";
import { clubImagePath, readClubShare } from "@/lib/club-share";
import { maniacMembers, maniacTitle } from "@/lib/club-maniac";
import { maniacImagePath, readManiacShare } from "@/lib/club-maniac-share";
import { courtText, courtVerdicts } from "@/lib/court";
import { resolveCourtTitle } from "@/lib/court-server";
import { anonymousFilm, courtFallbackImage, courtImagePath, readCourtShare, siteOrigin, toSearchParams } from "@/lib/court-share";
import { requestLocale } from "@/lib/locale-server";
import { SurvivalShareView } from "@/components/survival-share-view";
import { readSurvivalShare, survivalBrackets, survivalFilm, survivalImagePath, survivalText } from "@/lib/survival";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type ShareProps = { searchParams: SearchParams };
const results: ResultId[] = ["BUY IT", "WAIT", "WATCH FIRST", "PASS"];
const metricNames: Metric[] = ["LOVE", "FOMO", "RARITY", "VALUE"];

function readMetrics(params: Record<string, string | string[] | undefined>): Metrics | null {
  const entries = metricNames.map(name => [name, Number(params[name.toLowerCase()])] as const);
  if (entries.some(([, value]) => !Number.isInteger(value) || value < 0 || value > 100)) return null;
  return Object.fromEntries(entries) as Metrics;
}

function readShare(params: Record<string, string | string[] | undefined>) {
  const title = typeof params.title === "string" ? params.title.trim().slice(0, 200) : "";
  const result = typeof params.result === "string" && results.includes(params.result as ResultId) ? params.result as ResultId : null;
  const poster = typeof params.poster === "string" && /^\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/.test(params.poster) ? params.poster : null;
  return { title, result, poster, metrics: readMetrics(params) };
}

export async function generateMetadata({ searchParams }: ShareProps): Promise<Metadata> {
  const params = await searchParams;
  const locale = await requestLocale(params.lang);
  if (params.v !== undefined && params.game === "survival") {
    const share = readSurvivalShare(toSearchParams(params), locale);
    const bracket = share ? survivalBrackets[share.bracket] : null;
    const champion = share && bracket ? survivalFilm(bracket, share.champion) : null;
    const heading = champion && bracket
      ? `${survivalText(locale, champion.title)} — ${survivalText(locale, bracket.name)} | DISC OR DIE`
      : "DISC OR DIE";
    const description = survivalText(locale, ["映画が2本。残せるのは片方だけ。あなたはどちらを残す？", "Two films, keep only one. Which one would you keep?"]);
    const image = new URL(share ? survivalImagePath(share) : courtFallbackImage, siteOrigin).href;
    return {
      title: heading,
      description,
      robots: { index: false },
      openGraph: { title: heading, description, images: [{ url: image, alt: heading, width: 1200, height: 630 }] },
      twitter: { card: "summary_large_image", title: heading, description, images: [image] },
    };
  }
  if (params.v !== undefined && params.game === "maniac") {
    const share = readManiacShare(toSearchParams(params), locale);
    const heading = share ? `${maniacTitle(share.ids, locale)}${share.score === undefined ? "" : ` ${share.score}%`} | DISC OR DIE` : "DISC OR DIE";
    const description = share
      ? share.ids.map(id => clubText(locale, maniacMembers[id].line)).join(" ")
      : clubText(locale, ["映画コレクター重症度診断 マニアック版", "Film Collector Severity Check: Maniac Edition"]);
    const image = new URL(share ? maniacImagePath(share) : courtFallbackImage, siteOrigin).href;
    return {
      title: heading,
      description,
      robots: { index: false },
      openGraph: { title: heading, description, images: [{ url: image, alt: heading, width: 1200, height: 630 }] },
      twitter: { card: "summary_large_image", title: heading, description, images: [image] },
    };
  }
  if (params.v !== undefined && params.game === "club") {
    const share = readClubShare(toSearchParams(params), locale);
    const member = share ? clubMembers[share.id] : null;
    const heading = share && member ? `${clubText(locale, member.title)} ${share.score}% | DISC OR DIE` : "DISC OR DIE";
    const description = member ? clubText(locale, member.line) : clubText(locale, ["映画コレクター重症度診断", "Film Collector Severity Check"]);
    const image = new URL(share ? clubImagePath(share) : courtFallbackImage, siteOrigin).href;
    return {
      title: heading,
      description,
      robots: { index: false },
      openGraph: { title: heading, description, images: [{ url: image, alt: description, width: 1200, height: 630 }] },
      twitter: { card: "summary_large_image", title: heading, description, images: [image] },
    };
  }
  if (params.v !== undefined) {
    const share = readCourtShare(toSearchParams(params), locale);
    const title = share ? await resolveCourtTitle(share) : null;
    const verdict = share ? courtVerdicts[share.id] : null;
    const heading = verdict ? `${title ?? anonymousFilm(locale)} — ${courtText(locale, verdict.stamp)} | DISC OR DIE` : "DISC OR DIE";
    const description = verdict ? courtText(locale, verdict.order) : courtText(locale, ["円盤購入裁判", "The Disc Court"]);
    const image = new URL(share ? courtImagePath(share) : courtFallbackImage, siteOrigin).href;
    return {
      title: heading,
      description,
      robots: { index: false },
      openGraph: { title: heading, description, images: [{ url: image, alt: description, width: 1200, height: 630 }] },
      twitter: { card: "summary_large_image", title: heading, description, images: [image] },
    };
  }
  const { title, result, poster } = readShare(params);
  if (!title || !result) return { title: "DISC OR DIE" };
  const heading = `${title} — ${result} | DISC OR DIE`;
  const description = locale === "en" ? `Disc purchase verdict for ${title}: ${result}` : `${title}のディスク購入診断結果：${result}`;
  const alt = locale === "en" ? `${title} poster` : `${title}のポスター`;
  const image = poster ? `https://image.tmdb.org/t/p/w500${poster}` : undefined;
  return {
    title: heading,
    description,
    openGraph: { title: heading, description, ...(image ? { images: [{ url: image, alt }] } : {}) },
    twitter: { card: "summary", title: heading, description, ...(image ? { images: [{ url: image, alt }] } : {}) },
  };
}

export default async function SharePage({ searchParams }: ShareProps) {
  const params = await searchParams;
  const locale = await requestLocale(params.lang);
  if (params.v !== undefined && params.game === "survival") {
    return <LanguageProvider initialLocale={locale}><SurvivalShareView share={readSurvivalShare(toSearchParams(params), locale)} /></LanguageProvider>;
  }
  if (params.v !== undefined && params.game === "maniac") {
    return <LanguageProvider initialLocale={locale}><ClubManiacShareView share={readManiacShare(toSearchParams(params), locale)} /></LanguageProvider>;
  }
  if (params.v !== undefined && params.game === "club") {
    return <LanguageProvider initialLocale={locale}><ClubShareView share={readClubShare(toSearchParams(params), locale)} /></LanguageProvider>;
  }
  if (params.v !== undefined) {
    const share = readCourtShare(toSearchParams(params), locale);
    const title = share ? await resolveCourtTitle(share) : null;
    return <LanguageProvider initialLocale={locale}><CourtShareView share={share} title={title} /></LanguageProvider>;
  }
  return <LanguageProvider initialLocale={locale}><ShareView {...readShare(params)} /></LanguageProvider>;
}
