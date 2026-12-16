import { clubStatsConfig } from "@/lib/club-stats-server";
import { docketPosterPaths, type CourtDocket } from "@/lib/court-results";

// Posters of the most-heard films, for the 30 FILM CHALLENGE banner on every result screen.
// The list changes slowly, so it is kept for ten minutes here and at the edge.
const ttl = 10 * 60 * 1000;
let cached: { posters: string[]; at: number } | null = null;

const reply = (posters: string[]) => Response.json({ posters }, {
  headers: { "Cache-Control": "public, max-age=600, s-maxage=600, stale-while-revalidate=3600" },
});

export async function GET() {
  if (cached && Date.now() - cached.at < ttl) return reply(cached.posters);
  const config = clubStatsConfig();
  if (!config) return reply([]);
  try {
    const response = await fetch(new URL("/rest/v1/rpc/get_disc_or_die_court_results", config.url), {
      method: "POST",
      headers: { apikey: config.secretKey, "Content-Type": "application/json" },
      body: JSON.stringify({ film_limit: 12 }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`Supabase HTTP ${response.status}`);
    const docket: CourtDocket = await response.json();
    cached = { posters: docketPosterPaths(docket, 3), at: Date.now() };
    return reply(cached.posters);
  } catch {
    // An old list is better than none; with nothing at all the banner shows its numbered tiles.
    return Response.json({ posters: cached?.posters ?? [] }, { headers: { "Cache-Control": "no-store" } });
  }
}
