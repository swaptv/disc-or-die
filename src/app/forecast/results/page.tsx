import type { Metadata } from "next";
import { ForecastTallyView } from "@/components/forecast-tally";
import { LanguageProvider } from "@/components/language-provider";
import { courtJudge } from "@/lib/court-judge";
import type { QueryParams } from "@/lib/court-share";
import { requestLocale } from "@/lib/locale-server";

type TallyProps = { searchParams: Promise<QueryParams> };

export async function generateMetadata({ searchParams }: TallyProps): Promise<Metadata> {
  const locale = await requestLocale((await searchParams).lang);
  return { title: locale === "ja" ? "みんなの積盤予報 | DISC OR DIE" : "Everyone’s Forecasts | DISC OR DIE" };
}

export default async function ForecastTallyPage({ searchParams }: TallyProps) {
  const query = await searchParams;
  const locale = await requestLocale(query.lang);
  return <LanguageProvider initialLocale={locale}><ForecastTallyView judge={courtJudge(query.judge)} /></LanguageProvider>;
}
