"use client";

import { useEffect, useState } from "react";
import { BASE_PATH } from "@/lib/base-path";
import { clubMembers, clubText, type ClubMemberId } from "@/lib/club";
import { useLanguage } from "./language-provider";

export type ClubSubmission = { attemptId: string; resultId: ClubMemberId; revision: number };
type Counts = { id: ClubMemberId; count: number }[];

export function ClubStats({ submission }: { submission: ClubSubmission }) {
  const { locale } = useLanguage();
  const [counts, setCounts] = useState<Counts | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    async function save() {
      try {
        const response = await fetch(`${BASE_PATH}/api/club/results`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(submission),
          keepalive: true,
        });
        if (!response.ok) throw new Error("Unable to load results");
        const data: { counts: Counts } = await response.json();
        if (active) setCounts(data.counts);
      } catch {
        if (active) setFailed(true);
      }
    }
    void save();
    return () => { active = false; };
  }, [submission, retry]);

  const total = counts?.reduce((sum, row) => sum + row.count, 0) ?? 0;
  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });

  return <section className="club-habits club-stats" aria-labelledby="club-stats-title">
    <h2 id="club-stats-title">{clubText(locale, ["みんなの診断結果", "Everyone’s results"])}</h2>
    {counts ? <>
      <p role="status">{clubText(locale, [`全${number.format(total)}件の診断`, `${number.format(total)} completed checks`])}</p>
      <ul>
        {counts.map(({ id, count }) => {
          const own = id === submission.resultId;
          const share = total ? count / total : 0;
          return <li key={id} data-deciding={own}>
            <span className="club-habit-name">{clubText(locale, clubMembers[id].title)}
              {own && <em>{clubText(locale, ["あなたの会員証", "Your card"])}</em>}
            </span>
            <span className="club-stat-value">{clubText(locale, [`${number.format(count)}件`, number.format(count)])} · {percent.format(share)}</span>
            <span className="club-bar" aria-hidden="true"><span style={{ width: `${share * 100}%` }} /></span>
          </li>;
        })}
      </ul>
    </> : <>
      <p role="status">{failed
        ? clubText(locale, ["集計を取得できませんでした。", "The results are temporarily unavailable."])
        : clubText(locale, ["集計を読み込み中…", "Loading results…"])}</p>
      {failed && <button type="button" className="back" onClick={() => {
        setFailed(false);
        setRetry(value => value + 1);
      }}>{clubText(locale, ["再試行", "Try again"])}</button>}
    </>}
  </section>;
}
