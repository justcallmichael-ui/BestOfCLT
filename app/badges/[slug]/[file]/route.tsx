import { ImageResponse } from "next/og";
import { placeBySlug } from "@/lib/places";
import { BadgeArt, BADGE_FILES, type BadgeFile } from "@/lib/share/badge";
import { POPPINS_BOLD_BASE64 } from "@/lib/share/card-font";
import { notFoundJson } from "@/lib/share/og";
import { pizzaStandings } from "@/lib/standing";

export const dynamic = "force-dynamic";

/** GET /badges/portofinos/post.png, story.png or website.png */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string; file: string }> }) {
  const { slug, file } = await params;
  const place = placeBySlug(slug);
  if (!place || !Object.hasOwn(BADGE_FILES, file)) return notFoundJson("No badge at this address");
  const did = (await pizzaStandings()).get(slug);
  if (!did) return notFoundJson("No result for this place yet");
  const f = file as BadgeFile;
  return new ImageResponse(<BadgeArt name={place.name} handle={place.handle} result={did.text} rank={did.rank} file={f} />, {
    ...BADGE_FILES[f],
    fonts: [{ name: "Poppins", data: Buffer.from(POPPINS_BOLD_BASE64, "base64"), weight: 700 }],
    headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" },
  });
}
