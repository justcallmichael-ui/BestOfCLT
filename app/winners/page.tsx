import type { Metadata } from "next";
import { SiteNav } from "@/components/NavBar";
import { SITE } from "@/lib/site";
import { WinnerCards } from "@/components/WinnerCards";
import { finishedContests } from "@/lib/services/contests";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  alternates: { canonical: `${SITE}/winners` },
  title: "Winners",
  description: "Every CLT Best Of champion, voted on by Charlotte, with how every place finished.",
};

export default async function WinnersPage() {
  const contests = await finishedContests();
  return (
    <>
      <SiteNav />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-8">
        <div>
          <h1 className="display text-4xl md:text-5xl">Winners</h1>
          <p className="text-lg text-muted">Tap a contest to see how every place finished.</p>
        </div>
        {contests.length ? <WinnerCards contests={contests} /> : <p className="text-lg text-muted">The first champion will show up here.</p>}
      </div>
    </>
  );
}
