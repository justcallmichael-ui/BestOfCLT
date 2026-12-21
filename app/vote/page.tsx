import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

/** cltbestof.com/vote: straight to the live contest, or a list when more than one is running. */
export default async function VotePage() {
  const live = await getDb().query<{ slug: string; name: string }>(
    "select slug, name from tournaments where status = 'bracket' order by created_at desc",
  );
  if (live.length === 0) redirect("/");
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
