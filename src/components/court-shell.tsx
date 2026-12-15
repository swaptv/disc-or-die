"use client";

import Link from "next/link";
import { createContext, useContext } from "react";
import { Credits } from "./credits";
import { LanguageSwitch, useLanguage } from "./language-provider";
import type { ShopConfig } from "@/lib/affiliate";
import { courtLocation, type CourtJudge } from "@/lib/court-judge";

const CourtJudgeContext = createContext<CourtJudge>("cat");
export const useCourtJudge = () => useContext(CourtJudgeContext);

export function CourtShell({ children, shops, judge }: { children: React.ReactNode; shops?: ShopConfig; judge: CourtJudge }) {
  const { locale } = useLanguage();
  return <div className="app-shell court-shell">
    <header className="site-header">
      <Link href={courtLocation("/", locale, judge)} className="wordmark">DISC<span className="red"> / </span>OR DIE<span className="brand-dot">®</span></Link>
      <LanguageSwitch />
    </header>
    <main><CourtJudgeContext.Provider value={judge}>{children}</CourtJudgeContext.Provider></main>
    <Credits shops={shops} />
    <footer className="site-footer"><span>© 2026 DISC OR DIE</span></footer>
  </div>;
}
