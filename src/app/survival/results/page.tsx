import type { Metadata } from "next";
import { LanguageProvider } from "@/components/language-provider";
import { SurvivalTallyView } from "@/components/survival-tally";
import { courtJudge } from "@/lib/court-judge";
import type { QueryParams } from "@/lib/court-share";
import { requestLocale } from "@/lib/locale-server";
import { currentSurvivalBracket } from "@/lib/survival";

type TallyProps = { searchParams: Promise<QueryParams> };

export async function generateMetadata({ searchParams }: TallyProps): Promise<Metadata> {
  const locale = await requestLocale((await searchParams).lang);
  return { title: locale === "ja" ? "みんなの結果 映画二択サバイバル | DISC OR DIE" : "Everyone’s Results: Film Survival | DISC OR DIE" };
}

export default async function SurvivalTallyPage({ searchParams }: TallyProps) {
  const query = await searchParams;
  const locale = await requestLocale(query.lang);
  return <LanguageProvider initialLocale={locale}>
    <SurvivalTallyView bracketId={currentSurvivalBracket.id} judge={courtJudge(query.judge)} />
  </LanguageProvider>;
}
