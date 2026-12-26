import type { MetadataRoute } from "next";
import { finishedContests } from "@/lib/services/contests";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Every page search engines should know about. Finished contests add themselves. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const contests = await finishedContests();
  return [
    { url: `${SITE}/`, changeFrequency: "daily", priority: 1 },
    ...contests.map((c) => ({
      url: `${SITE}/winners/${encodeURIComponent(c.slug)}`, lastModified: c.closedAt, changeFrequency: "monthly" as const, priority: 0.9,
    })),
    { url: `${SITE}/winners`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE}/pizza-2026-voting`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${SITE}/sponsors`, changeFrequency: "monthly", priority: 0.4 },
  ];
}
