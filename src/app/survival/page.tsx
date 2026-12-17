import type { Metadata } from "next";
import { LanguageProvider } from "@/components/language-provider";
import { SurvivalApp } from "@/components/survival-app";
import { clubStatsConfig } from "@/lib/club-stats-server";
import { courtJudge, courtNewHearingParam } from "@/lib/court-judge";
import { courtFallbackImage, siteOrigin, type QueryParams } from "@/lib/court-share";
import { requestLocale } from "@/lib/locale-server";
import { currentSurvivalBracket } from "@/lib/survival";

type SurvivalProps = { searchParams: Promise<QueryParams> };

export async function generateMetadata({ searchParams }: SurvivalProps): Promise<Metadata> {
  const locale = await requestLocale((await searchParams).lang);
  const copy = locale === "en"
    ? { title: "Film Survival: The Ultimate Horror 16 | DISC OR DIE", description: "Two films, keep only one. The other can never be watched again. Pick the last horror film standing." }
    : { title: "映画二択サバイバル 究極のホラー16本 | DISC OR DIE", description: "映画が2本。残せるのは片方だけ。選ばなかった一本は二度と観られません。16本から最後の1本を決めます。" };
  const images = [new URL(courtFallbackImage, siteOrigin).href];
  return { ...copy, openGraph: { ...copy, images }, twitter: { card: "summary_large_image", ...copy, images } };
}

export default async function SurvivalPage({ searchParams }: SurvivalProps) {
  const query = await searchParams;
  const locale = await requestLocale(query.lang);
  return <LanguageProvider initialLocale={locale}>
    <SurvivalApp judge={courtJudge(query.judge)} bracketId={currentSurvivalBracket.id} recordEnabled={clubStatsConfig() !== null}
      fresh={query[courtNewHearingParam] === "1"} />
  </LanguageProvider>;
}
