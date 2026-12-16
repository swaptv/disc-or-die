import type { Metadata } from "next";
import { CourtDocketView } from "@/components/court-docket";
import { CourtShell } from "@/components/court-shell";
import { LanguageProvider } from "@/components/language-provider";
import { courtJudge } from "@/lib/court-judge";
import type { QueryParams } from "@/lib/court-share";
import { requestLocale } from "@/lib/locale-server";

type DocketProps = { searchParams: Promise<QueryParams> };

export async function generateMetadata({ searchParams }: DocketProps): Promise<Metadata> {
  const locale = await requestLocale((await searchParams).lang);
  return { title: locale === "ja" ? "みんなの判決 | DISC OR DIE" : "The Public Docket | DISC OR DIE" };
}

export default async function CourtDocketPage({ searchParams }: DocketProps) {
  const query = await searchParams;
  const locale = await requestLocale(query.lang);
  const judge = courtJudge(query.judge);
  return <LanguageProvider initialLocale={locale}>
    <CourtShell judge={judge}>
      <CourtDocketView judge={judge} />
    </CourtShell>
  </LanguageProvider>;
}
