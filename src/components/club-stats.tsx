"use client";

import { useEffect, useState } from "react";
import { BASE_PATH } from "@/lib/base-path";
import { clubMemberIds, clubMembers, clubText } from "@/lib/club";
import { maniacIds, maniacMembers } from "@/lib/club-maniac";
import { rankClubResults, type ClubMode, type ClubResults, type ClubSubmission } from "@/lib/club-results";
import { ClubArt } from "./club-card";
import { ManiacArt } from "./club-maniac-card";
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

function ClubEditionStats({ edition, results, selectedIds, embedded }: {
  edition: ClubMode; results: ClubResults[ClubMode]; selectedIds: readonly string[]; embedded: boolean;
}) {
  const { locale } = useLanguage();
  const formatCount = new Intl.NumberFormat(locale);
  const formatPercent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const { ids, members, title } = editions[edition];
  const { total, counts } = results;
  const entries = rankClubResults(ids, counts);
  const top = entries.slice(0, 3).filter(({ rank }) => rank !== null);
  const headingId = `club-stats-${edition}`;
  const Heading = embedded ? "h3" : "h2";
  const CardHeading = embedded ? "h4" : "h3";
  const rankLabel = (rank: number) => locale === "ja" ? `${rank}位` : `#${rank}`;
  const ownBadge = (id: string) => selectedIds.includes(id)
    && <span className="club-stat-own">{clubText(locale, ["あなたの結果", "Your result"])}</span>;

  function score(count: number) {
    const share = count / total;
    const formattedCount = formatCount.format(count);
    return <>
      <div className="club-stat-score">
        <strong>{formatPercent.format(share)}</strong>
        <span>{locale === "ja" ? `${formattedCount}件` : formattedCount}</span>
      </div>
      <div className="club-stat-track" aria-hidden="true"><span style={{ width: `${share * 100}%` }} /></div>
    </>;
  }

  function list(rows: typeof entries) {
    if (!rows.length) return null;
    return <ul className="club-stat-list">
      {rows.map(({ id, rank, count }) => <li key={id}>
        <span className="club-stat-rank">{rank === null ? "—" : rankLabel(rank)}</span>
        <span className="club-stat-list-title">{clubText(locale, members[id].title)} {ownBadge(id)}</span>
        {score(count)}
      </li>)}
    </ul>;
  }

  const more = entries.slice(6);
  return <section id="club-stats-distribution" aria-labelledby={headingId}>
    <div className="club-stats-edition-header">
      <Heading id={headingId}>{clubText(locale, title)}</Heading>
      {total > 0 && <p>{clubText(locale, [`全${formatCount.format(total)}件の診断`, `${formatCount.format(total)} completed checks`])}</p>}
    </div>
    {total > 0 ? <>
      <div className="club-stat-podium">
        {top.map(({ id, rank, count }, index) => <article key={id} className="club-stat-card" data-leader={index === 0}>
          <div className="club-stat-figure">
            {edition === "quick" ? <ClubArt pose={clubMembers[id].pose} /> : <ManiacArt id={id} />}
          </div>
          <div className="club-stat-copy">
            {rank !== null && <span className="club-stat-rank">{rankLabel(rank)} {ownBadge(id)}</span>}
            <CardHeading>{clubText(locale, members[id].title)}</CardHeading>
            <p>{clubText(locale, members[id].line)}</p>
            <div className="club-stat-card-score">{score(count)}</div>
          </div>
        </article>)}
      </div>
      {list(entries.slice(top.length, 6))}
      <details className="club-stat-more" open={more.some(({ id }) => selectedIds.includes(id)) || undefined}>
        <summary>{clubText(locale, ["残りの結果を見る", "See the remaining results"])}</summary>
        {list(more)}
      </details>
      {edition === "maniac" && <p className="fine-print">{clubText(locale, [
        "同点の場合は両方の称号に1件ずつ加算するため、割合の合計が100%を超えることがあります。",
        "Ties count once for each title, so the percentages can add up to more than 100%.",
      ])}</p>}
    </> : <p>{clubText(locale, ["まだ集計された結果がありません。", "No results recorded yet."])}</p>}
  </section>;
}

export function ClubStats({ selection }: { selection?: Selection }) {
  const { locale } = useLanguage();
  const submission = selection?.submission;
  const resumeSubmission = selection?.resumeSubmission;
  const [edition, setEdition] = useState<ClubMode>(selection?.mode ?? "maniac");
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

  const Heading = selection ? "h2" : "h1";

  return <section className="club-stats" aria-labelledby="club-stats-title">
    <Heading id="club-stats-title">{clubText(locale, ["みんなの診断結果", "Everyone’s results"])}</Heading>
    {results ? <>
      <div className="club-stats-modes" role="group" aria-label={clubText(locale, ["診断の種類", "Check type"])}>
        {modes.map(mode => <button key={mode} type="button" aria-controls="club-stats-distribution"
          aria-pressed={edition === mode} onClick={() => setEdition(mode)}>{clubText(locale, editions[mode].title)}</button>)}
      </div>
      <ClubEditionStats key={edition} edition={edition} results={results[edition]} embedded={!!selection}
        selectedIds={selection?.mode === edition ? selection.resultIds : []} />
    </> : <>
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
