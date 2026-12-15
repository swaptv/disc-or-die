import type { Metadata } from "next";
import "./globals.css";
import "./court.css";
import { requestLocale } from "@/lib/locale-server";
export async function generateMetadata(): Promise<Metadata> {
  const locale = await requestLocale();
  return {
    title: locale === "en" ? "The Disc Court | DISC OR DIE" : "映画購入裁判 | DISC OR DIE",
    description: locale === "en" ? "Put your next Blu-ray, 4K UHD or DVD purchase on trial. Give your testimony and share your verdict." : "その一本、買う理由を述べよ。Blu-ray、4K UHD、DVDの購入を6つの質問で審理。判決書をシェアできます。",
  };
}
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang={await requestLocale()}><body>{children}</body></html>;
}
