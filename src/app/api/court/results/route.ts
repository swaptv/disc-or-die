import { clubStatsConfig } from "@/lib/club-stats-server";
import { readCourtSubmission, type CourtDocket } from "@/lib/court-results";
import { tmdbMovie } from "@/lib/tmdb-server";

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
    const response = await rpc(config, "get_disc_or_die_court_results", { film_limit: 50 });
    if (!response.ok) throw new Error(`Supabase HTTP ${response.status}`);
    const docket: CourtDocket = await response.json();
    return Response.json(docket, { headers: { "Cache-Control": "no-store" } });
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
  const submission = readCourtSubmission(await request.json().catch(() => null));
  if (!submission) return Response.json({ error: "invalid result" }, { status: 400 });

  // Only the id comes from the visitor: the published title and poster are TMDB's (cached for an hour).
  const id = String(submission.tmdbId);
  const [ja, en] = await Promise.all([tmdbMovie(id, "ja"), tmdbMovie(id, "en")]);
  if (!ja) return Response.json({ error: "unknown film" }, { status: 422 });

  try {
    const response = await rpc(config, "record_disc_or_die_court_result", {
      attempt: submission.attemptId,
      film: {
        tmdbId: ja.id, titleJa: ja.title, titleEn: en?.title ?? ja.originalTitle, originalTitle: ja.originalTitle,
        releaseYear: ja.releaseYear, posterPath: ja.posterPath ?? null,
      },
      result_verdict: submission.verdict,
      result_revision: submission.revision,
    });
    if (!response.ok) throw new Error(`Supabase HTTP ${response.status}`);
    return new Response(null, { status: 204 });
  } catch {
    return unavailable();
  }
}
