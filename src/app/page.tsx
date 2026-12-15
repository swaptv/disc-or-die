import { randomInt } from "node:crypto";
import { CourtApp } from "@/components/court-app";
import { CourtHome } from "@/components/court-home";
import { LanguageProvider } from "@/components/language-provider";
import { resolveCourtEntry } from "@/lib/court-server";
import type { QueryParams } from "@/lib/court-share";
import { requestLocale } from "@/lib/locale-server";
import { courtJudge } from "@/lib/court-judge";

export default async function Page({ searchParams }: { searchParams: Promise<QueryParams> }) {
  const query = await searchParams;
  const locale = await requestLocale(query.lang);
  return <LanguageProvider initialLocale={locale}>
    {query.tmdb !== undefined
      ? <CourtApp {...await resolveCourtEntry(query, locale)} />
      : <CourtHome initialJudge={query.judge === undefined && randomInt(2) === 0 ? "dog" : courtJudge(query.judge)} />}
  </LanguageProvider>;
}
