import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/api/og/"], disallow: ["/admin", "/api/", "/t/practice"] },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
