import { clubMemberIds } from "@/lib/club";
import { readClubSubmission, type ClubResults, type ClubSubmission } from "@/lib/club-results";
import { clubStatsConfig } from "@/lib/club-stats-server";

const unavailable = () => Response.json({ error: "unavailable" }, { status: 503 });

export async function GET() {
  const config = clubStatsConfig();
  return config ? clubResults(config) : unavailable();
}

export async function POST(request: Request) {
  const config = clubStatsConfig();
  if (!config) return unavailable();

  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return Response.json({ error: "invalid content type" }, { status: 415 });
  }
  const input: unknown = await request.json().catch(() => null);
  const submission = readClubSubmission(input);
  if (!submission) return Response.json({ error: "invalid result" }, { status: 400 });
  const legacy = !!input && typeof input === "object" && !("mode" in input);
  return clubResults(config, submission, legacy);
}

async function clubResults(config: NonNullable<ReturnType<typeof clubStatsConfig>>, submission?: ClubSubmission, legacy = false) {
  try {
    const rpc = submission ? "record_disc_or_die_collector_result" : "get_disc_or_die_collector_results";
    const response = await fetch(new URL(`/rest/v1/rpc/${rpc}`, config.url), {
      method: "POST",
      headers: { apikey: config.secretKey, "Content-Type": "application/json" },
      body: JSON.stringify(submission ? {
        edition: submission.mode,
        attempt: submission.attemptId,
        titles: submission.mode === "quick" ? [submission.resultId] : submission.resultIds,
        result_revision: submission.revision,
      } : {}),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`Supabase HTTP ${response.status}`);
    const results: ClubResults = await response.json();
    const data = legacy ? { counts: clubMemberIds.map(id => ({ id, count: results.quick.counts[id] ?? 0 })) } : results;
    return Response.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return unavailable();
  }
}
