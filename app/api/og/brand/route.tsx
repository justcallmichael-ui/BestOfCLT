import { BrandArt, SIZES } from "@/lib/share/art";
import { png } from "@/lib/share/og";

/** GET /api/og/brand  ->  1080x1920 story PNG for the whole site, no single pizza place. */
export async function GET() {
  return png(<BrandArt />, SIZES.story.width, SIZES.story.height);
}
