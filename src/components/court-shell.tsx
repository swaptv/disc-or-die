"use client";

import Link from "next/link";
import { Credits } from "./credits";
import { LanguageSwitch, useLanguage } from "./language-provider";
import type { ShopConfig } from "@/lib/affiliate";

export function CourtShell({ children, shops }: { children: React.ReactNode; shops?: ShopConfig }) {
  const { locale } = useLanguage();
  return <div className="app-shell court-shell">
    <header className="site-header">
      <Link href={`/?lang=${locale}`} className="wordmark">DISC<span className="red"> / </span>OR DIE<span className="brand-dot">®</span></Link>
      <LanguageSwitch />
    </header>
    <main>{children}</main>
    <Credits shops={shops} />
    <footer className="site-footer"><span>© 2026 DISC OR DIE</span></footer>
  </div>;
}
