"use client";

import { useEffect, useState } from "react";
import { BASE_PATH } from "@/lib/base-path";
import { clubMemberIds, clubMembers, clubText } from "@/lib/club";
import { maniacIds, maniacMembers } from "@/lib/club-maniac";
import type { ClubMode, ClubResults, ClubSubmission } from "@/lib/club-results";
import { useLanguage } from "./language-provider";

const modes = ["quick", "maniac"] as const;
const editions = {
  quick: { title: ["簡易版", "Quick Edition"], ids: clubMemberIds, members: clubMembers },
  maniac: { title: ["マニアック版", "Maniac Edition"], ids: maniacIds, members: maniacMembers },
} as const;

type Selection = {
  mode: ClubMode; resultIds: readonly string[]; submission: ClubSubmission | null;
  resumeSubmission?: () => ClubSubmission | null;
};

export function ClubStats({ selection }: { selection?: Selection }) {
  const { locale } = useLanguage();
  const submission = selection?.submission;
  const resumeSubmission = selection?.resumeSubmission;
  const [results, setResults] = useState<ClubResults | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    async function save() {
      try {
        const current = submission ?? resumeSubmission?.();
        if (resumeSubmission && !current) throw new Error("Unable to resume result");
        const response = await fetch(`${BASE_PATH}/api/club/results`, current ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(current),
          keepalive: true,
        } : { cache: "no-store" });
        if (!response.ok) throw new Error("Unable to load results");
        const data: ClubResults = await response.json();
        if (!data.quick || !data.maniac) throw new Error("Incomplete results");
        if (active) setResults(data);
      } catch {
        if (active) setFailed(true);
      }
    }
    void save();
    return () => { active = false; };
  }, [submission, resumeSubmission, retry]);

  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const Heading = selection ? "h2" : "h1";
  const EditionHeading = selection ? "h3" : "h2";

  return <section className="club-habits club-stats" aria-labelledby="club-stats-title">
    <Heading id="club-stats-title">{clubText(locale, ["みんなの診断結果", "Everyone’s results"])}</Heading>
    {results ? <div className="club-stats-editions">
      {modes.map(edition => {
        const { total, counts } = results[edition];
        const { title, ids, members } = editions[edition];
        return <section key={edition} aria-labelledby={`club-stats-${edition}`}>
          <EditionHeading className="club-stats-edition-heading" id={`club-stats-${edition}`}>{clubText(locale, title)}</EditionHeading>
          <p>{total ? clubText(locale, [`全${number.format(total)}件の診断`, `${number.format(total)} completed checks`])
            : clubText(locale, ["まだ集計された結果がありません。", "No results recorded yet."])}</p>
          {total > 0 && <ul>
            {ids.map(id => {
              const own = selection?.mode === edition && selection.resultIds.includes(id);
              const count = counts[id] ?? 0;
              const share = count / total;
              return <li key={id} data-deciding={own}>
                <span className="club-habit-name">{clubText(locale, members[id].title)}
                  {own && <em>{clubText(locale, ["あなたの結果", "Your result"])}</em>}
                </span>
                <span className="club-stat-value">{clubText(locale, [`${number.format(count)}件`, number.format(count)])} · {percent.format(share)}</span>
                <span className="club-bar" aria-hidden="true"><span style={{ width: `${share * 100}%` }} /></span>
              </li>;
            })}
          </ul>}
          {edition === "maniac" && total > 0 && <p className="fine-print">{clubText(locale, [
            "同点の場合は両方の称号に1件ずつ加算するため、割合の合計が100%を超えることがあります。",
            "Ties count once for each title, so the percentages can add up to more than 100%.",
          ])}</p>}
        </section>;
      })}
    </div> : <>
      <p role="status">{failed
        ? submission || resumeSubmission
          ? clubText(locale, ["診断結果が集計に反映されたか確認できませんでした。", "We couldn’t confirm that your result was counted."])
          : clubText(locale, ["集計を取得できませんでした。", "The results are temporarily unavailable."])
        : clubText(locale, ["集計を読み込み中…", "Loading results…"])}</p>
      {failed && <button type="button" className="back" onClick={() => {
        setFailed(false);
        setRetry(value => value + 1);
      }}>{clubText(locale, ["再試行", "Try again"])}</button>}
    </>}
  </section>;
}
