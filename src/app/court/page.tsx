import { CourtApp } from "@/components/court-app";
import { clubStatsConfig } from "@/lib/club-stats-server";
import { LanguageProvider } from "@/components/language-provider";
import { resolveCourtEntry } from "@/lib/court-server";
import type { QueryParams } from "@/lib/court-share";
import { requestLocale } from "@/lib/locale-server";

export default async function CourtPage({ searchParams }: { searchParams: Promise<QueryParams> }) {
  const query = await searchParams;
  const locale = await requestLocale(query.lang);
  const entry = await resolveCourtEntry(query, locale);
  return <LanguageProvider initialLocale={locale}><CourtApp {...entry} recordEnabled={clubStatsConfig() !== null} /></LanguageProvider>;
}
