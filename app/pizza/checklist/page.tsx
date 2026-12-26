import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/NavBar";
import { PizzaChecklist } from "@/components/PizzaChecklist";
import { PLACES } from "@/lib/places";
import { SITE } from "@/lib/site";

const title = "Charlotte Pizza Checklist: How Many Have You Tried?";
const description = "Check off the local Charlotte pizza spots you have tried and share your score with your friends.";
export const metadata: Metadata = {
  title, description, alternates: { canonical: `${SITE}/pizza/checklist` },
  openGraph: { title, description, url: `${SITE}/pizza/checklist` }, twitter: { card: "summary_large_image", title, description },
};
const places = [...PLACES].sort((a, b) => a.name.localeCompare(b.name)).map((p) => ({ slug: p.slug, name: p.name, where: p.spots.map((s) => s.label).join(", ") || "Charlotte area" }));

export default function ChecklistPage() {
  return (
    <>
      <SiteNav />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-8">
        <h1 className="display text-4xl md:text-5xl">How many Charlotte pizza spots have you tried?</h1>
        <p className="text-lg">Check off every place you have been. Your list stays saved on this phone or computer.</p>
        <PizzaChecklist places={places} />
        <Link href="/pizza" className="btn btn-ghost">Find pizza near you</Link>
      </div>
    </>
  );
}
