import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { requestLocale } from "@/lib/locale-server";
import { analyticsConfig } from "@/lib/analytics";
import { BASE_PATH } from "@/lib/base-path";
export async function generateMetadata(): Promise<Metadata> {
  const locale = await requestLocale();
  return {
    title: "DISC OR DIE — Should you buy that disc?",
    description: locale === "en" ? "Blu-ray, 4K UHD, DVD. Buy, wait, watch first, or pass? Eight questions to settle your next disc purchase." : "Blu-ray、4K UHD、DVD。買うか、待つか、まず観るか、見送るか。8つの質問で、あなたの物理メディア欲に最終判定。",
  };
}
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const analytics = analyticsConfig();
  return (
    <html lang={await requestLocale()}>
      <body>
        {children}
        {analytics && <Script src={`${BASE_PATH}/pageview.js`} data-token={analytics.token} data-host={analytics.host} data-site="disc-or-die" data-ids="" />}
      </body>
    </html>
  );
}
