import { jsonWithVoter, resolveVoter } from "@/lib/voter";
import { nextMatchup } from "@/lib/services/voting";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const voter = await resolveVoter(req);
  const ids = (new URL(req.url).searchParams.get("exclude") ?? "")
    .split(",")
    .filter((x) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x))
    .slice(0, 100);
  const first = new URL(req.url).searchParams.get("first");
  const preferId = first && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(first) ? first : null;
  const r = await nextMatchup(slug, voter.voterId, new Date(), ids, preferId);
  if (r.kind === "not_found") return jsonWithVoter({ error: "not_found" }, { status: 404 }, voter);
  return jsonWithVoter({ matchup: r.matchup, remaining: r.remaining, nextOpensAt: r.nextOpensAt }, undefined, voter);
}
