import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { assertUuid, requireAdminPage } from "@/components/admin/guard";
import { AdminError } from "@/lib/admin-auth";
import { getTournament } from "@/lib/services/admin";
import { getMovers, type Mover } from "@/lib/services/movers";

export const dynamic = "force-dynamic";

const WINDOWS = [6, 12, 24, 48];

export default async function MoversPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ hours?: string }>;
}) {
  await requireAdminPage();
  const id = assertUuid((await params).id);
  const sp = await searchParams;
  const hours = WINDOWS.find((h) => String(h) === sp.hours) ?? 24;
  const t = await getTournament(id).catch((e) => (e instanceof AdminError ? null : Promise.reject(e)));
  if (!t) notFound();

  const all = await getMovers(id, hours);
  const climbers = all.filter((m) => (m.change ?? 0) > 0).sort((a, b) => b.change! - a.change! || b.gained - a.gained).slice(0, 10);
  const gainers = all.filter((m) => m.gained > 0).sort((a, b) => b.gained - a.gained || a.rankNow - b.rankNow).slice(0, 10);
  const fallers = all.filter((m) => (m.change ?? 0) < 0).sort((a, b) => a.change! - b.change! || a.rankNow - b.rankNow).slice(0, 10);
  const newcomers = all.filter((m) => m.change === null);
  const totalGained = all.reduce((s, m) => s + m.gained, 0);

  const copy = [
    `BIGGEST MOVERS (last ${hours} hours)`,
    "",
    "CLIMBED THE MOST SPOTS",
    ...climbers.map((m) => `${m.name}: up ${m.change} (#${m.rankBefore} to #${m.rankNow}), +${m.gained} votes`),
    "",
    "MOST VOTES GAINED",
    ...gainers.map((m) => `${m.name}: +${m.gained} votes, now #${m.rankNow}`),
    "",
    "DROPPED THE MOST",
    ...fallers.map((m) => `${m.name}: down ${-m.change!} (#${m.rankBefore} to #${m.rankNow})`),
    ...(newcomers.length ? ["", "NEW THIS WINDOW", ...newcomers.map((m) => `${m.name}: debuted at #${m.rankNow}`)] : []),
  ].join("\n");

  const chip = (active: boolean) => `rounded-full px-3 py-2 text-sm font-medium ${active ? "bg-neutral-900 text-white" : "bg-neutral-200"}`;

  return (
    <>
      <AdminNav tournamentId={id} />
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <h1 className="text-2xl font-bold">{t.name}: biggest movers</h1>
        <div className="flex flex-wrap gap-2">
          {WINDOWS.map((h) => (
            <Link key={h} className={chip(h === hours)} href={`/admin/t/${id}/movers?hours=${h}`}>
              Last {h}h
            </Link>
          ))}
        </div>
        <p className="text-sm text-neutral-600">
          {totalGained} upvotes in the last {hours} hours across {all.length} places.
        </p>

        <Section title="Climbed the most spots" rows={climbers} render={(m) => `up ${m.change} · #${m.rankBefore} → #${m.rankNow} · +${m.gained}`} />
        <Section title="Most votes gained" rows={gainers} render={(m) => `+${m.gained} · now #${m.rankNow}`} />
        <Section title="Dropped the most" rows={fallers} render={(m) => `down ${-m.change!} · #${m.rankBefore} → #${m.rankNow}`} />
        {newcomers.length ? (
          <Section title="New this window" rows={newcomers} render={(m) => `debuted at #${m.rankNow} · ${m.upvotes}`} />
        ) : null}

        <section className="space-y-2">
          <h2 className="text-lg font-bold">Copy for ChatGPT</h2>
          <textarea readOnly value={copy} rows={14} className="w-full rounded-xl border border-neutral-300 bg-white p-3 font-mono text-sm" />
        </section>
      </main>
    </>
  );
}

function Section({ title, rows, render }: { title: string; rows: Mover[]; render: (m: Mover) => string }) {
  return (
    <section className="rounded-xl border border-neutral-300 bg-white p-4">
      <h2 className="mb-2 text-lg font-bold">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-neutral-600">Nobody yet.</p>
      ) : (
        <ol className="space-y-1">
          {rows.map((m) => (
            <li key={m.id} className="flex justify-between gap-3 text-sm">
              <span className="font-semibold">{m.name}</span>
              <span className="text-right text-neutral-700">{render(m)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
