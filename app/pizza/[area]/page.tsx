import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/NavBar";
import { AREAS, mapsUrl, placesIn, type AreaSlug } from "@/lib/places";
import { SITE } from "@/lib/site";
import { pizzaStandings } from "@/lib/standing";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ area: string }> };
const known = (a: string): a is AreaSlug => Object.hasOwn(AREAS, a);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { area } = await params;
  if (!known(area)) return { title: "Not found" };
  const n = placesIn(area).length;
  const title = `Best Pizza in ${AREAS[area].title}: ${n} Local Spots`;
  const description = `${n} local pizza spots in ${AREAS[area].title}, picked by voters in the 2026 Best Pizza in Charlotte contest: ${placesIn(area).slice(0, 5).map((p) => p.name).join(", ")}${n > 5 ? " and more" : ""}.`;
  const url = `${SITE}/pizza/${area}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url }, twitter: { card: "summary_large_image", title, description } };
}

export default async function AreaPage({ params }: Props) {
  const { area } = await params;
  if (!known(area)) notFound();
  const standings = await pizzaStandings();
  const places = placesIn(area).sort((a, b) => (standings.get(a.slug)?.rank ?? 9) - (standings.get(b.slug)?.rank ?? 9) || a.name.localeCompare(b.name));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Best Pizza in ${AREAS[area].title}`,
    numberOfItems: places.length,
    itemListElement: places.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: `${SITE}/restaurants/${p.slug}` })),
  };
  return (
    <>
      <SiteNav />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-7 px-4 py-8">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <header className="flex flex-col gap-3">
          <h1 className="display text-4xl md:text-5xl">The best pizza in {AREAS[area].title}</h1>
          <p className="text-lg">{places.length} local spots here were voted into the 2026 Best Pizza in Charlotte bracket. The ones that went furthest are first.</p>
        </header>
        <ul className="flex flex-col gap-3">
          {places.map((p) => (
            <li key={p.slug} className="panel flex flex-col gap-3 p-5">
              <div>
                <h2 className="display text-2xl"><Link href={`/restaurants/${p.slug}`}>{p.name}</Link></h2>
                {standings.get(p.slug) ? <p className="font-bold text-accent">{standings.get(p.slug)!.text}, Best Pizza 2026</p> : null}
              </div>
              <div className="flex flex-wrap gap-x-5 font-bold">
                {p.spots.filter((s) => s.area === area).map((s) => (
                  <a key={s.placeId} href={mapsUrl(p, s)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">Directions: {s.label}</a>
                ))}
                <Link href={`/restaurants/${p.slug}`} className="inline-flex min-h-11 items-center underline underline-offset-4">See more</Link>
              </div>
            </li>
          ))}
        </ul>
        <Link href="/pizza" className="btn btn-primary">See every neighborhood</Link>
      </div>
    </>
  );
}
