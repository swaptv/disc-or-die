"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import type { CourtJudge } from "@/lib/court-judge";
import { CourtShell } from "./court-shell";

const subscribe = () => () => {};
const browserReady = () => true;
const serverReady = () => false;

export function ClubSessionShell({ judge, children }: { judge: CourtJudge; children: ReactNode }) {
  const ready = useSyncExternalStore(subscribe, browserReady, serverReady);
  return <CourtShell judge={judge}>{ready && children}</CourtShell>;
}
