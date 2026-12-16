import type { Metadata } from "next";
import { ClubModes } from "@/components/club-card";
import { ClubStats } from "@/components/club-stats";
import { CourtShell } from "@/components/court-shell";
import { LanguageProvider } from "@/components/language-provider";
import { courtJudge } from "@/lib/court-judge";
import type { QueryParams } from "@/lib/court-share";
import { requestLocale } from "@/lib/locale-server";

type ResultsProps = { searchParams: Promise<QueryParams> };

export async function generateMetadata({ searchParams }: ResultsProps): Promise<Metadata> {
  const locale = await requestLocale((await searchParams).lang);
  return { title: locale === "ja" ? "みんなの診断結果 | DISC OR DIE" : "Everyone’s results | DISC OR DIE" };
}

export default async function ClubResultsPage({ searchParams }: ResultsProps) {
  const query = await searchParams;
  const locale = await requestLocale(query.lang);
  return <LanguageProvider initialLocale={locale}>
    <CourtShell judge={courtJudge(query.judge)}>
      <div className="court-flow club-stats-page">
        <ClubModes current="results" locale={locale} />
        <ClubStats />
      </div>
    </CourtShell>
  </LanguageProvider>;
}
