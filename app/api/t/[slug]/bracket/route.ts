import { NextResponse } from "next/server";
import { cached } from "@/lib/cache";
import { getBracket, nextTransitionAt, scoresCacheControl } from "@/lib/services/bracket";

export const dynamic = "force-dynamic";

// CDN cacheable: never reads or sets cookies.
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const now = new Date();
  const data = await cached(`bracket:${slug}`, 10_000, async () => {
    const bracket = await getBracket(slug);
    if (!bracket) return null;
    return { bracket, next: await nextTransitionAt(slug, now), scoresAsOf: now.toISOString() };
  });
  if (!data) return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
  const { bracket, next, scoresAsOf } = data;
  return NextResponse.json(
    { ...bracket, scoresAsOf },
    { headers: { "Cache-Control": scoresCacheControl(next, now) } },
  );
}
