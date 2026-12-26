import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/NavBar";
import { AREAS, mapsUrl, placeByHandle, placeBySlug, placesIn, type AreaSlug, type PlaceInfo } from "@/lib/places";
import { runOf } from "@/lib/services/contests";
import { SITE } from "@/lib/site";
import { PIZZA, pizzaStandings } from "@/lib/standing";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

const list = (l: string[]) => (l.length < 2 ? (l[0] ?? "") : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`);
const where = (p: PlaceInfo) => list(p.spots.map((s) => s.label));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = placeBySlug((await params).slug);
  if (!p) return { title: "Not found" };
  const did = (await pizzaStandings()).get(p.slug);
  const title = p.spots.length > 1 ? `${p.name}: All ${p.spots.length} Locations and Pizza Contest Results` : `${p.name}${p.spots[0] ? ` in ${p.spots[0].label}` : ""}: Location and Pizza Contest Results`;
  const description = `${p.name}${p.spots.length ? ` (${where(p)})` : ""} ${did && did.rank < 2 ? `was the ${did.text.toLowerCase()}` : `made the ${did?.text ?? "Top 64"}`} in the 2026 Best Pizza in Charlotte vote. Get directions, hours, Instagram and nearby pizza spots.`;
  const url = `${SITE}/restaurants/${p.slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url }, twitter: { card: "summary_large_image", title, description } };
}

export default async function RestaurantPage({ params }: Props) {
  const p = placeBySlug((await params).slug);
  if (!p) notFound();
  const [standings, games] = await Promise.all([pizzaStandings(), runOf(PIZZA, p.handle)]);
  const did = standings.get(p.slug);
  const areas = [...new Set(p.spots.map((s) => s.area))] as AreaSlug[];
  const near = [...new Set(areas.flatMap((a) => placesIn(a)))]
    .filter((x) => x.slug !== p.slug)
    .sort((a, b) => (standings.get(a.slug)?.rank ?? 9) - (standings.get(b.slug)?.rank ?? 9) || a.name.localeCompare(b.name))
    .slice(0, 6);
  const wins = games.filter((g) => g.won).length;
  const url = `${SITE}/restaurants/${p.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      ...(p.spots.length ? p.spots : [null]).map((s) => ({
        "@type": "Restaurant",
        name: s && p.spots.length > 1 ? `${p.name} ${s.label}` : p.name,
        servesCuisine: "Pizza",
        url,
        ...(s ? { hasMap: mapsUrl(p, s) } : {}),
        sameAs: `https://www.instagram.com/${p.handle}/`,
      })),
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "CLT Best Of", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Charlotte pizza", item: `${SITE}/pizza` },
          { "@type": "ListItem", position: 3, name: p.name, item: url },
        ],
      },
    ],
  };
  return (
    <>
      <SiteNav />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <header className="flex flex-col gap-3">
          <h1 className="display text-5xl md:text-6xl">{p.name}</h1>
          {did ? (
            <p className={`display w-fit rounded-full px-4 py-1.5 text-base ${did.rank === 0 ? "bg-chalk text-[#E5B11C]" : "bg-accent text-white"}`}>
              {did.rank === 0 ? "Best Pizza in Charlotte 2026" : did.rank === 1 ? "Runner up, Best Pizza 2026" : `${did.text}, Best Pizza 2026`}
            </p>
          ) : null}
          <p className="text-lg">
            {p.name} is a local pizza spot{p.spots.length === 1 ? ` in ${p.spots[0].label}` : p.spots.length ? ` with places in ${where(p)}` : " in the Charlotte area"}.
            {did ? ` It was voted into the 2026 Best Pizza in Charlotte bracket${wins ? ` and won ${wins} ${wins === 1 ? "matchup" : "matchups"}` : ""}.` : ""}
          </p>
        </header>

        <section className="flex flex-col gap-3">
          <h2 className="display text-2xl">{p.spots.length > 1 ? "Pick a location" : "Location"}</h2>
          <p className="text-muted">Opens Google with directions, hours, phone and reviews.</p>
          {(p.spots.length ? p.spots : [undefined]).map((s) => (
            <a key={s?.placeId ?? "search"} href={mapsUrl(p, s)} target="_blank" rel="noopener noreferrer" className="panel flex items-center justify-between gap-3 p-4">
              <span className="display text-xl">{s ? s.label : `Find ${p.name}`}</span>
              <span className="shrink-0 font-bold text-accent">Open in Google</span>
            </a>
          ))}
          <a href={`https://www.instagram.com/${p.handle}/`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
            See @{p.handle} on Instagram
          </a>
        </section>

        {games.length ? (
          <section className="flex flex-col gap-3">
            <h2 className="display text-2xl">How {p.name} did in 2026</h2>
            <ul className="flex flex-col gap-2">
              {games.map((g) => {
                const other = placeByHandle(g.opponent.igHandle);
                return (
                  <li key={g.round} className="panel flex flex-wrap items-center justify-between gap-x-3 p-4">
                    <span className="font-semibold text-muted">{g.round.replace("Round of", "Top")}</span>
                    <span className="font-bold">
                      {g.won ? "Beat " : "Lost to "}
                      {other ? <Link href={`/restaurants/${other.slug}`} className="text-accent underline underline-offset-4">{g.opponent.name}</Link> : g.opponent.name}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {near.length ? (
          <section className="flex flex-col gap-3">
            <h2 className="display text-2xl">More pizza nearby</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {near.map((x) => (
                <li key={x.slug}>
                  <Link href={`/restaurants/${x.slug}`} className="panel display block p-4 text-lg">
                    {x.name}
                    <span className="block text-sm font-semibold text-accent">{standings.get(x.slug)?.text}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {areas.map((a) => (
              <Link key={a} href={`/pizza/${a}`} className="btn btn-ghost">All pizza in {AREAS[a].name}</Link>
            ))}
          </section>
        ) : null}
        <Link href={`/winners/${PIZZA}`} className="btn btn-primary">See the full Top 64</Link>
        <section className="panel flex flex-col items-center gap-3 p-6 text-center">
          <h2 className="display text-2xl">Is this your restaurant?</h2>
          {did ? <Link href={`/badges/${p.slug}`} className="btn btn-primary">Get your free badge</Link> : null}
          <Link href="/sponsors" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Tell us what to fix or add</Link>
        </section>
      </div>
    </>
  );
}
