import { clubStatsConfig } from "@/lib/club-stats-server";
import { isSurvivalBracketId, readSurvivalSubmission, readSurvivalTally, survivalBrackets, survivalResults } from "@/lib/survival";

const unavailable = () => Response.json({ error: "unavailable" }, { status: 503 });
type Config = NonNullable<ReturnType<typeof clubStatsConfig>>;

function rpc(config: Config, name: string, body: object) {
  return fetch(new URL(`/rest/v1/rpc/${name}`, config.url), {
    method: "POST",
    headers: { apikey: config.secretKey, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
}

export async function GET(request: Request) {
  const bracket = new URL(request.url).searchParams.get("bracket");
  if (!isSurvivalBracketId(bracket)) return Response.json({ error: "unknown bracket" }, { status: 400 });
  const config = clubStatsConfig();
  if (!config) return unavailable();
  try {
    const response = await rpc(config, "get_disc_or_die_survival_results", { bracket_id: bracket });
    if (!response.ok) throw new Error(`Supabase HTTP ${response.status}`);
    const tally = readSurvivalTally(await response.json());
    if (!tally) throw new Error("Malformed tally");
    return Response.json(tally, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return unavailable();
  }
}

export async function POST(request: Request) {
  const config = clubStatsConfig();
  if (!config) return unavailable();
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return Response.json({ error: "invalid content type" }, { status: 415 });
  }
  const submission = readSurvivalSubmission(await request.json().catch(() => null));
  if (!submission) return Response.json({ error: "invalid result" }, { status: 400 });
  // Winners and losers are worked out here from the bracket, never taken from the browser.
  const results = survivalResults(survivalBrackets[submission.bracket], submission.order, submission.picks)!;
  try {
    const response = await rpc(config, "record_disc_or_die_survival_result", {
      attempt: submission.attemptId,
      bracket_id: submission.bracket,
      result_champion: results.at(-1)!.winner,
      match_results: results,
      result_revision: submission.revision,
    });
    if (!response.ok) throw new Error(`Supabase HTTP ${response.status}`);
    return new Response(null, { status: 204 });
  } catch {
    return unavailable();
  }
}
