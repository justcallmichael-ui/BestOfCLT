import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteNav } from "@/components/NavBar";
import { NextContest } from "@/components/NextContest";
import { getDb } from "@/lib/db";
import { NEXT_OPTIONS } from "@/lib/services/next-contest";

export const dynamic = "force-dynamic";

/** cltbestof.com/vote: straight to the live contest, a list when more than one is running, or the pick for the next contest. */
export default async function VotePage() {
  const live = await getDb().query<{ slug: string; name: string }>(
    "select slug, name from tournaments where status = 'bracket' order by created_at desc",
  );
  if (live.length === 0) {
    return (
      <>
        <SiteNav />
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-8">
          <div>
            <h1 className="display text-4xl">What should we vote on next?</h1>
            <p className="text-lg text-muted">Tap your pick. The one with the most votes is the next contest.</p>
          </div>
          <NextContest options={NEXT_OPTIONS} />
        </div>
      </>
    );
  }
  if (live.length === 1) redirect(`/t/${encodeURIComponent(live[0].slug)}/vote`);
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-10">
      <h1 className="display text-4xl">Pick a contest</h1>
      {live.map((t) => (
        <Link key={t.slug} href={`/t/${encodeURIComponent(t.slug)}/vote`} className="btn btn-primary">
          {t.name}
        </Link>
      ))}
    </main>
  );
}
