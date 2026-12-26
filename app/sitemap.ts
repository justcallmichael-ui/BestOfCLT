import type { MetadataRoute } from "next";
import { finishedContests } from "@/lib/services/contests";
import { AREAS, PLACES } from "@/lib/places";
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
    { url: `${SITE}/pizza`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE}/pizza/checklist`, changeFrequency: "monthly", priority: 0.6 },
    ...Object.keys(AREAS).map((a) => ({ url: `${SITE}/pizza/${a}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...PLACES.map((p) => ({ url: `${SITE}/restaurants/${p.slug}`, changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: `${SITE}/badges`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/winners`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE}/pizza-2026-voting`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${SITE}/sponsors`, changeFrequency: "monthly", priority: 0.4 },
  ];
}
