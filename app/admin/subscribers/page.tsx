import { AdminNav } from "@/components/admin/AdminNav";
import { fmtDate } from "@/components/admin/format";
import { requireAdminPage } from "@/components/admin/guard";
import { listSubscribers } from "@/lib/services/subscribers";

export const dynamic = "force-dynamic";

export default async function SubscribersPage() {
  await requireAdminPage();
  const rows = await listSubscribers();
  return (
    <>
      <AdminNav />
      <main className="mx-auto max-w-2xl space-y-3 px-4 py-6">
        <h1 className="text-2xl font-bold">Email list</h1>
        <p className="text-sm text-neutral-600">
          {rows.length} signups. <a className="font-semibold underline" href="/api/admin/subscribers">Download as CSV</a>
        </p>
        {rows.map((r) => (
          <div key={r.email} className="rounded-lg border border-neutral-300 bg-white p-3 text-sm">
            <p className="font-semibold">{r.email}</p>
            <p className="text-neutral-500">{r.source}, {fmtDate(r.created_at)}</p>
          </div>
        ))}
      </main>
    </>
  );
}
