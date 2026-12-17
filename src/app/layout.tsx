import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import "./court.css";
import "./club.css";
import "./forecast.css";
import "./survival.css";
import { requestLocale } from "@/lib/locale-server";
import { analyticsConfig } from "@/lib/analytics";
import { BASE_PATH } from "@/lib/base-path";
export async function generateMetadata(): Promise<Metadata> {
  const locale = await requestLocale();
  return {
    title: locale === "en" ? "The Disc Court | DISC OR DIE" : "円盤購入裁判 | DISC OR DIE",
    description: locale === "en" ? "Put your next Blu-ray, 4K UHD or DVD purchase on trial. Give your testimony and share your verdict." : "その一本、買う理由を述べよ。Blu-ray、4K UHD、DVDの購入を6つの質問で審理。判決書をシェアできます。",
  };
}
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const analytics = analyticsConfig();
  return (
    <html lang={await requestLocale()}>
      <body>
        {children}
        {analytics && <Script src={`${BASE_PATH}/pageview.js`} data-token={analytics.token} data-host={analytics.host} data-site="disc-or-die" data-ids="" data-clicks=".court-cover, .court-cover-cta" />}
      </body>
    </html>
  );
}
