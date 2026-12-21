import { ImageResponse } from "next/og";
import { POPPINS_BOLD_BASE64 } from "@/lib/share/card-font";
import { OG_CACHE, badRequest, isUuid, notFoundJson } from "@/lib/share/og";
import { getMatchupShare } from "@/lib/share/posts";
import { RoundCardArt } from "@/lib/share/round-card";

/** GET /api/og/card?m=<id>[,<id>]  ->  1080x1920 round story PNG with one or two matchups. */
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("m") ?? "").split(",");
  if (ids.length > 2 || !ids.every((id) => isUuid(id))) return badRequest("m must be one or two matchup uuids");
  const found = [];
  for (const id of ids) {
    const f = await getMatchupShare(id);
    if (!f) return notFoundJson("Matchup not found");
    found.push(f.matchup);
  }
  const font = Buffer.from(POPPINS_BOLD_BASE64, "base64");
  return new ImageResponse(<RoundCardArt matchups={found} />, {
    width: 1080,
    height: 1920,
    fonts: [{ name: "Poppins", data: font, weight: 700, style: "normal" }],
    headers: { "Cache-Control": OG_CACHE },
  });
}
