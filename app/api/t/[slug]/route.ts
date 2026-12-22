import { NextResponse } from "next/server";
import { cached } from "@/lib/cache";
import { advanceDueRounds, getTournamentState, nextTransitionAt, scoresCacheControl } from "@/lib/services/bracket";
import { totalVotesCast } from "@/lib/services/stats";

export const dynamic = "force-dynamic";

// CDN cacheable: never reads or sets cookies.
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const now = new Date();
  await cached("advance", 10_000, async () => {
    try {
      await advanceDueRounds(now);
    } catch (e) {
      console.error("advanceDueRounds failed", e);
    }
    return true;
  });
  const data = await cached(`state:${slug}`, 10_000, async () => {
    const state = await getTournamentState(slug, now);
    if (!state) return null;
    const next = await nextTransitionAt(slug, now);
    const totalVotes = await totalVotesCast(slug).catch(() => 0);
    return { state, next, totalVotes, scoresAsOf: now.toISOString() };
  });
  if (!data) return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
  const { state, next, totalVotes, scoresAsOf } = data;
  return NextResponse.json(
    { ...state, totalVotes, scoresAsOf },
    { headers: { "Cache-Control": scoresCacheControl(next, now) } },
  );
}
