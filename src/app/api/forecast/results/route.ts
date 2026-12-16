import { clubStatsConfig } from "@/lib/club-stats-server";
import { readForecastSubmission, type ForecastTally } from "@/lib/forecast-results";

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

export async function GET() {
  const config = clubStatsConfig();
  if (!config) return unavailable();
  try {
    const response = await rpc(config, "get_disc_or_die_forecast_results", {});
    if (!response.ok) throw new Error(`Supabase HTTP ${response.status}`);
    const tally: ForecastTally = await response.json();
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
  const submission = readForecastSubmission(await request.json().catch(() => null));
  if (!submission) return Response.json({ error: "invalid forecast" }, { status: 400 });
  try {
    const response = await rpc(config, "record_disc_or_die_forecast_result", {
      attempt: submission.attemptId, pile: submission.stock, monthly_buy: submission.buy, monthly_watch: submission.watch,
      result_revision: submission.revision,
    });
    if (!response.ok) throw new Error(`Supabase HTTP ${response.status}`);
    return new Response(null, { status: 204 });
  } catch {
    return unavailable();
  }
}
