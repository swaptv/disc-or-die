import type { Metadata } from "next";
import { ClubApp } from "@/components/club-app";
import { LanguageProvider } from "@/components/language-provider";
import type { QueryParams } from "@/lib/court-share";
import { clubStatsConfig } from "@/lib/club-stats-server";
import { courtJudge, courtNewHearingParam } from "@/lib/court-judge";
import { requestLocale } from "@/lib/locale-server";

type ClubProps = { searchParams: Promise<QueryParams> };

export async function generateMetadata({ searchParams }: ClubProps): Promise<Metadata> {
  const locale = await requestLocale((await searchParams).lang);
  return locale === "en"
    ? { title: "Film Collector Severity Check | DISC OR DIE", description: "Watch first, or fill the shelf first? Ten questions to issue your film collector membership card." }
    : { title: "映画コレクター重症度診断 | DISC OR DIE", description: "観るのが先か、棚が埋まるのが先か。全10問で、棚のクセが伝わる会員証を発行します。" };
}

export default async function ClubPage({ searchParams }: ClubProps) {
  const query = await searchParams;
  const locale = await requestLocale(query.lang);
  return <LanguageProvider initialLocale={locale}><ClubApp judge={courtJudge(query.judge)} statsEnabled={clubStatsConfig() !== null}
    fresh={query[courtNewHearingParam] === "1"} /></LanguageProvider>;
}
