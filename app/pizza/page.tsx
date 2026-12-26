import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/NavBar";
import { PizzaPicker } from "@/components/PizzaPicker";
import { AREAS, mapsUrl, PLACES, placesIn, type AreaSlug } from "@/lib/places";
import { SITE } from "@/lib/site";
import { pizzaStandings } from "@/lib/standing";

export const dynamic = "force-dynamic";
const title = "Charlotte Pizza Near You: Local Spots by Neighborhood";
const description = "Find local pizza in Uptown, NoDa, South End, Ballantyne, Matthews, Lake Norman, Fort Mill and more. Every place made the 2026 Best Pizza in Charlotte bracket.";
export const metadata: Metadata = {
  title, description, alternates: { canonical: `${SITE}/pizza` },
  openGraph: { title, description, url: `${SITE}/pizza` }, twitter: { card: "summary_large_image", title, description },
};

export default async function PizzaPage() {
  const standings = await pizzaStandings();
  const areas = (Object.keys(AREAS) as AreaSlug[]).map((slug) => ({ slug, name: AREAS[slug].name, count: placesIn(slug).length }));
  const spots = PLACES.flatMap((p) => p.spots.map((s) => {
    const did = standings.get(p.slug)?.text;
    return { slug: p.slug, name: p.name, label: s.label, area: s.area, note: did ? `${did}, 2026` : "Voted in by Charlotte", map: mapsUrl(p, s) };
  }));
  return (
    <>
      <SiteNav />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8">
        <header className="flex flex-col gap-3">
          <h1 className="display text-4xl md:text-5xl">Find pizza near you in Charlotte</h1>
          <p className="text-lg">Local pizza spots only. Every one was voted into the 2026 Best Pizza in Charlotte bracket.</p>
        </header>
        <PizzaPicker spots={spots} areas={areas} />
        <section className="flex flex-col gap-3">
          <h2 className="display text-3xl">Pizza by neighborhood</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {areas.map((a) => (
              <li key={a.slug}>
                <Link href={`/pizza/${a.slug}`} className="panel display block h-full p-4 text-lg">
                  {a.name}
                  <span className="block text-sm font-semibold text-accent">{a.count} pizza spots</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel flex flex-col items-center justify-between gap-4 p-6 text-center md:flex-row md:text-left">
          <div>
            <h2 className="display text-3xl">How many have you tried?</h2>
            <p className="text-muted">Check off every pizza spot you have been to and share your score.</p>
          </div>
          <Link href="/pizza/checklist" className="btn btn-primary shrink-0">Start my checklist</Link>
        </section>
        <Link href="/winners/pizza" className="btn btn-ghost">See who won Best Pizza 2026</Link>
      </div>
    </>
  );
}
