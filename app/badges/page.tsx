import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/NavBar";
import { PLACES } from "@/lib/places";
import { SITE } from "@/lib/site";
import { pizzaStandings } from "@/lib/standing";

export const dynamic = "force-dynamic";
const title = "Best Pizza in Charlotte 2026 Badges for Every Restaurant";
const description = "Free badges for every restaurant in the 2026 Best Pizza in Charlotte bracket. Download yours for Instagram or your website.";
export const metadata: Metadata = {
  title, description, alternates: { canonical: `${SITE}/badges` },
  openGraph: { title, description, url: `${SITE}/badges` }, twitter: { card: "summary_large_image", title, description },
};

export default async function BadgesPage() {
  const standings = await pizzaStandings();
  const places = PLACES.filter((p) => standings.has(p.slug)).sort((a, b) => standings.get(a.slug)!.rank - standings.get(b.slug)!.rank || a.name.localeCompare(b.name));
  return (
    <>
      <SiteNav />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-7 px-4 py-8">
        <header className="flex flex-col gap-3">
          <h1 className="display text-4xl md:text-5xl">Get your badge</h1>
          <p className="text-lg">Every restaurant in the 2026 Best Pizza in Charlotte bracket has one. Find yours, download it and post it. They are free.</p>
        </header>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {places.map((p) => (
            <li key={p.slug} id={p.slug} className="panel flex min-w-0 gap-4 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/badges/${p.slug}/website.png`} alt={`${p.name} badge: ${standings.get(p.slug)!.text}, Best Pizza in Charlotte 2026`} width={104} height={104} loading="lazy" className="size-26 shrink-0 rounded-xl" />
              <div className="min-w-0">
                <h2 className="display text-xl"><Link href={`/badges/${p.slug}`}>{p.name}</Link></h2>
                <p className="text-sm font-bold text-accent">{standings.get(p.slug)!.text}</p>
                <a href={`https://www.instagram.com/${p.handle}/`} target="_blank" rel="noopener noreferrer" className="block truncate text-sm text-muted">@{p.handle}</a>
                <div className="flex flex-wrap gap-x-4 text-sm font-bold">
                  <a href={`/badges/${p.slug}/post.png`} className="inline-flex min-h-11 items-center underline underline-offset-4">Post image</a>
                  <a href={`/badges/${p.slug}/story.png`} className="inline-flex min-h-11 items-center underline underline-offset-4">Story image</a>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
