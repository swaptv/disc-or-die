import { clubMemberIds, isClubMemberId } from "@/lib/club";
import { clubStatsConfig } from "@/lib/club-stats-server";

const attemptPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const config = clubStatsConfig();
  if (!config) return Response.json({ error: "unavailable" }, { status: 503 });

  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return Response.json({ error: "invalid content type" }, { status: 415 });
  }
  const input: unknown = await request.json().catch(() => null);
  if (!input || typeof input !== "object" || !("attemptId" in input) || !("resultId" in input) || !("revision" in input)
    || typeof input.attemptId !== "string" || !attemptPattern.test(input.attemptId)
    || typeof input.resultId !== "string" || !isClubMemberId(input.resultId)
    || typeof input.revision !== "number" || !Number.isInteger(input.revision) || input.revision < 1 || input.revision > 2_147_483_647) {
    return Response.json({ error: "invalid result" }, { status: 400 });
  }

  try {
    const response = await fetch(new URL("/rest/v1/rpc/record_disc_or_die_club_result", config.url), {
      method: "POST",
      headers: { apikey: config.secretKey, "Content-Type": "application/json" },
      body: JSON.stringify({ attempt: input.attemptId, member: input.resultId, result_revision: input.revision }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`Supabase HTTP ${response.status}`);
    const rows: { member_id: string; total: number }[] = await response.json();
    const totals = new Map(rows.map(row => [row.member_id, row.total]));
    return Response.json({ counts: clubMemberIds.map(id => ({ id, count: totals.get(id) ?? 0 })) });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
