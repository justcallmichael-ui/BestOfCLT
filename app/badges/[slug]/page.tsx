import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteNav } from "@/components/NavBar";
import { CopyButton } from "@/components/share/CopyButton";
import { ImageCard } from "@/components/share/ImageCard";
import { placeBySlug } from "@/lib/places";
import { SITE } from "@/lib/site";
import { pizzaStandings } from "@/lib/standing";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = placeBySlug((await params).slug);
  if (!p) return { title: "Not found" };
  const title = `${p.name} Badge: Best Pizza in Charlotte 2026`;
  const image = `${SITE}/badges/${p.slug}/post.png`;
  // The restaurant's own page is the one search engines should show.
  return { title, robots: { index: false, follow: true }, openGraph: { title, images: [image] }, twitter: { card: "summary_large_image", title, images: [image] } };
}

const attr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

export default async function BadgePage({ params }: Props) {
  const p = placeBySlug((await params).slug);
  const did = p ? (await pizzaStandings()).get(p.slug) : null;
  if (!p || !did) notFound();
  const code = `<a href="${SITE}/restaurants/${p.slug}"><img src="${SITE}/badges/${p.slug}/website.png" alt="${attr(`${p.name}, ${did.text}, CLT Best Of 2026`)}" width="200" height="200"></a>`;
  return (
    <>
      <SiteNav />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8">
        <header className="flex flex-col gap-3">
          <h1 className="display text-4xl md:text-5xl">Congrats, {p.name}!</h1>
          <p className="text-lg">Here is your 2026 Best Pizza in Charlotte badge. It is free. Tag @cltbeat when you post it and we will see it.</p>
        </header>
        <div className="grid grid-cols-2 gap-4">
          <ImageCard src={`/badges/${p.slug}/post.png`} fileName={`${p.slug}-best-pizza-2026-post.png`} label="Instagram post" ratio={1080 / 1350} priority />
          <ImageCard src={`/badges/${p.slug}/story.png`} fileName={`${p.slug}-best-pizza-2026-story.png`} label="Instagram story" ratio={1080 / 1920} priority />
        </div>
        <section className="flex flex-col gap-3">
          <h2 className="display text-2xl">Put it on your website</h2>
          <p>Copy this and paste it into your website, or text it to whoever runs your website.</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/badges/${p.slug}/website.png`} alt={`${p.name} website badge`} width={200} height={200} />
          <code className="panel block break-all p-4 text-sm">{code}</code>
          <CopyButton text={code} label="Copy website badge" />
        </section>
        <Link href={`/restaurants/${p.slug}`} className="btn btn-ghost">See the {p.name} page</Link>
      </div>
    </>
  );
}
