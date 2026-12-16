import type { Metadata } from "next";
import { ForecastApp } from "@/components/forecast-app";
import { clubStatsConfig } from "@/lib/club-stats-server";
import { LanguageProvider } from "@/components/language-provider";
import { courtJudge } from "@/lib/court-judge";
import { courtFallbackImage, siteOrigin, type QueryParams } from "@/lib/court-share";
import { requestLocale } from "@/lib/locale-server";

type ForecastProps = { searchParams: Promise<QueryParams> };

export async function generateMetadata({ searchParams }: ForecastProps): Promise<Metadata> {
  const locale = await requestLocale((await searchParams).lang);
  const copy = locale === "en"
    ? { title: "Disc Forecast | DISC OR DIE", description: "How big will your pile be in 10 years? Three numbers forecast your unwatched discs." }
    : { title: "積盤予報 | DISC OR DIE", description: "その山、10年後は何枚？ 3つの数字で、未鑑賞ディスクの10年後を予報します。" };
  const images = [new URL(courtFallbackImage, siteOrigin).href];
  return { ...copy, openGraph: { ...copy, images }, twitter: { card: "summary_large_image", ...copy, images } };
}

export default async function ForecastPage({ searchParams }: ForecastProps) {
  const query = await searchParams;
  const locale = await requestLocale(query.lang);
  return <LanguageProvider initialLocale={locale}><ForecastApp judge={courtJudge(query.judge)} recordEnabled={clubStatsConfig() !== null} /></LanguageProvider>;
}
