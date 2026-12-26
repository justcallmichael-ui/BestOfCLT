import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/NavBar";
import { PlaceLink } from "@/components/PlaceLink";
import { isNoIg } from "@/lib/handles";
import { placeByHandle } from "@/lib/places";
import { SITE } from "@/lib/site";
import { finishedContests, finishOrder } from "@/lib/services/contests";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

const find = async (slug: string) => (await finishedContests()).find((c) => c.slug === slug) ?? null;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await find((await params).slug);
  if (!c) return { title: "Winners" };
  const cat = c.category.toLowerCase();
  const title = `Best ${c.category} in Charlotte ${c.year}: The Top ${c.places}, Voted by You`;
  const description = `Who has the best ${cat} in Charlotte, NC? Voters picked ${c.champion.name} number 1 for ${c.year}. See all ${c.places} local ${cat} spots in the bracket and where to find them.`;
  const url = `${SITE}/winners/${encodeURIComponent(c.slug)}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "article", publishedTime: c.closedAt },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ContestWinnersPage({ params }: Props) {
  const { slug } = await params;
  const c = await find(slug);
  if (!c) notFound();
  const groups = await finishOrder(slug);
  const cat = c.category.toLowerCase();
  const url = `${SITE}/winners/${encodeURIComponent(slug)}`;
  const all = groups.flatMap((g) => g.places);
  const finalFour = groups[2]?.places ?? [];
  // Tells search engines this is a ranked list of local restaurants.
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ItemList",
        name: `Best ${c.category} in Charlotte ${c.year}`,
        url,
        numberOfItems: all.length,
        itemListOrder: "https://schema.org/ItemListOrderAscending",
        itemListElement: all.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": "Restaurant",
            name: p.name,
            ...(placeByHandle(p.igHandle) ? { url: `${SITE}/restaurants/${placeByHandle(p.igHandle)!.slug}` } : {}),
            ...(isNoIg(p.igHandle) ? {} : { sameAs: `https://www.instagram.com/${p.igHandle}/` }),
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "CLT Best Of", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Winners", item: `${SITE}/winners` },
          { "@type": "ListItem", position: 3, name: `Best ${c.category} ${c.year}`, item: url },
        ],
      },
    ],
  };
  return (
    <>
      <SiteNav />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-7 px-4 py-8">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <div className="flex flex-col gap-3">
          <h1 className="display text-4xl md:text-5xl">The Best {c.category} in Charlotte, {c.year}</h1>
          <p className="max-w-3xl text-lg">
            <strong>{c.champion.name} was voted the best {cat} in Charlotte for {c.year}.</strong>{" "}
            {c.places} local {cat} spots from the Charlotte area went head to head in a bracket, and the public picked the
            winner of every matchup.
            {c.runnerUp ? ` ${c.runnerUp.name} finished second.` : ""}
            {finalFour.length === 2 ? ` ${finalFour[0].name} and ${finalFour[1].name} also made the Final Four.` : ""}
          </p>
          <p className="text-lg text-muted">These are all {c.places} places in the bracket. Tap any place for directions, hours and how it did.</p>
          {slug === "pizza" ? (
            <Link href="/pizza" className="btn btn-primary sm:w-fit">Find pizza near you</Link>
          ) : null}
        </div>
        {groups.map((g, i) => (
          <section key={g.label} className="flex flex-col gap-3">
            <h2 className="display text-2xl">
              {i < 2 ? <>{g.label} <span className="text-lg text-accent">{g.note}</span></> : g.note}
            </h2>
            <ul className={`grid gap-3 ${i < 2 ? "" : "grid-cols-2 lg:grid-cols-4"}`}>
              {g.places.map((p) => (
                <li key={p.igHandle} className="flex min-w-0">
                  <PlaceLink
                    place={p}
                    className={`panel display flex w-full min-w-0 flex-col justify-between p-4 ${i === 0 ? "border-4! border-[#E5B11C]! text-center text-5xl" : i === 1 ? "text-center text-3xl" : "text-lg"}`}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section className="flex max-w-3xl flex-col gap-3 text-lg">
          <h2 className="display text-2xl">How the best {cat} in Charlotte was picked</h2>
          <p>
            Anyone could nominate a local {cat} spot, and national chains were not allowed. The {c.places} places with the
            most support made the bracket. Every round lasted 24 hours, and the place with the most votes moved on until one
            was left.
          </p>
          <p>
            This is a public vote, not a critic&apos;s list. Places that reached the same round are listed in ABC order.
          </p>
        </section>
        {slug === "pizza" ? (
          <Link href="/pizza-2026-voting" className="btn btn-ghost">How the voting went</Link>
        ) : null}
        <Link href={`/t/${encodeURIComponent(slug)}/bracket`} className="btn btn-ghost">See the full bracket</Link>
      </div>
    </>
  );
}
