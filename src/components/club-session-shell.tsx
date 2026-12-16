"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { courtNewHearingParam, type CourtJudge } from "@/lib/court-judge";
import { CourtShell } from "./court-shell";

const subscribe = () => () => {};
const browserReady = () => true;
const serverReady = () => false;

export function ClubSessionShell({ judge, children }: { judge: CourtJudge; children: ReactNode }) {
  const ready = useSyncExternalStore(subscribe, browserReady, serverReady);
  return <CourtShell judge={judge}>{ready && children}</CourtShell>;
}

/** Drop the start-afresh flag from the address, so that reloading a finished check shows its result again. */
export function useDropFreshParam(fresh: boolean) {
  useEffect(() => {
    if (!fresh) return;
    const url = new URL(window.location.href);
    url.searchParams.delete(courtNewHearingParam);
    window.history.replaceState(window.history.state, "", url);
  }, [fresh]);
}
