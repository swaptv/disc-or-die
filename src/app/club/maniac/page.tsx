import type { Metadata } from "next";
import { ClubManiacApp } from "@/components/club-maniac-app";
import { LanguageProvider } from "@/components/language-provider";
import type { QueryParams } from "@/lib/court-share";
import { courtJudge, courtNewHearingParam } from "@/lib/court-judge";
import { clubStatsConfig } from "@/lib/club-stats-server";
import { requestLocale } from "@/lib/locale-server";

type ManiacProps = { searchParams: Promise<QueryParams> };

export async function generateMetadata({ searchParams }: ManiacProps): Promise<Metadata> {
  const locale = await requestLocale((await searchParams).lang);
  return locale === "en"
    ? { title: "Film Collector Severity Check: Maniac Edition | DISC OR DIE", description: "Twelve questions about what you do in front of the shelf. Find which of twelve collector titles is yours." }
    : { title: "映画コレクター重症度診断 マニアック版 | DISC OR DIE", description: "売り場や棚の前での行動から、全12種の称号のどれに当たるかを診断します。" };
}

export default async function ClubManiacPage({ searchParams }: ManiacProps) {
  const query = await searchParams;
  const locale = await requestLocale(query.lang);
  return <LanguageProvider initialLocale={locale}><ClubManiacApp judge={courtJudge(query.judge)} statsEnabled={clubStatsConfig() !== null}
    fresh={query[courtNewHearingParam] === "1"} /></LanguageProvider>;
}
