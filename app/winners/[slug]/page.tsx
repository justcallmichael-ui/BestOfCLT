import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/NavBar";
import { PlaceLink } from "@/components/PlaceLink";
import { finishedContests, finishOrder } from "@/lib/services/contests";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

const find = async (slug: string) => (await finishedContests()).find((c) => c.slug === slug) ?? null;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await find((await params).slug);
  if (!c) return { title: "Winners" };
  const title = `Best ${c.category} in Charlotte ${c.year}: all ${c.places} places ranked`;
  const description = `Charlotte voted ${c.champion.name} the best ${c.category.toLowerCase()} of ${c.year}. See how all ${c.places} places finished.`;
  return { title, description, openGraph: { title, description } };
}

export default async function ContestWinnersPage({ params }: Props) {
  const { slug } = await params;
  const c = await find(slug);
  if (!c) notFound();
  const groups = await finishOrder(slug);
  return (
    <>
      <SiteNav />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-7 px-4 py-8">
        <div>
          <h1 className="display text-4xl md:text-5xl">Charlotte&apos;s Best {c.category} {c.year}</h1>
          <p className="text-lg text-muted">How all {c.places} places finished. Tap any place to open its Instagram.</p>
        </div>
        {groups.map((g, i) => (
          <section key={g.label} className="flex flex-col gap-3">
            <h2 className="display text-2xl">
              {g.label} <span className="text-lg text-accent">{g.note}</span>
            </h2>
            <ul className={`grid gap-3 ${i < 2 ? "" : "sm:grid-cols-2 lg:grid-cols-4"}`}>
              {g.places.map((p) => (
                <li key={p.igHandle} className="min-w-0">
                  <PlaceLink
                    place={p}
                    className={`panel display block min-w-0 p-4 ${i === 0 ? "border-4! border-[#E5B11C]! text-center text-5xl" : i === 1 ? "text-center text-3xl" : "text-lg"}`}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
        {slug === "pizza" ? (
          <Link href="/pizza-2026-voting" className="btn btn-ghost">How the voting went</Link>
        ) : null}
        <Link href={`/t/${encodeURIComponent(slug)}/bracket`} className="btn btn-ghost">See the full bracket</Link>
      </div>
    </>
  );
}
