"use client";
import { useLanguage } from "./language-provider";
import Image from "next/image";
import { BASE_PATH } from "@/lib/base-path";
import type { ShopConfig } from "@/lib/affiliate";

export function Credits({ shops }: { shops?: ShopConfig }) {
  const { t } = useLanguage();
  return <section className="credits" aria-label={t("データ提供・クレジット")}>
    <p className="creator-credit">{t("制作者：")}<a href="https://x.com/swaptv" target="_blank" rel="noopener noreferrer" aria-label={t("制作者 @swaptv のXプロフィール（別タブで開きます）")}>@swaptv <span aria-hidden="true">↗</span></a><span>on X</span></p>
    <p className="eyebrow muted">DATA & CREDITS</p>
    <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer" aria-label="The Movie Database (TMDB)">
      <Image src={`${BASE_PATH}/tmdb-logo.svg`} alt="TMDB" width={74} height={53} unoptimized className="tmdb-logo" />
    </a>
    <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
    <p>{t("配信情報提供：")}<a href="https://www.justwatch.com/jp" target="_blank" rel="noopener noreferrer">JustWatch</a>{t("（via TMDB） · ")}<a href={`${BASE_PATH}/tmdb-logo-license.txt`} target="_blank" rel="noopener noreferrer">Logo credits</a></p>
    {shops?.amazonTag && <p>{t("Amazonのアソシエイトとして、DISC OR DIEは適格販売により収入を得ています。")}</p>}
    {shops?.rakutenId && <p>{t("DISC OR DIEは楽天アフィリエイトに参加しています。")}</p>}
  </section>;
}

export function SiteFooter() {
  return <footer className="site-footer">
    <span>© 2026 DISC OR DIE</span>
    <a className="site-footer-link" href="https://swaptv.tokyo" target="_blank" rel="noopener noreferrer">swaptv.tokyo <span aria-hidden="true">↗</span></a>
  </footer>;
}
