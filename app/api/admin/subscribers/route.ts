import { requireAdmin } from "@/lib/admin-auth";
import { listSubscribers } from "@/lib/services/subscribers";

export const dynamic = "force-dynamic";

/** CSV download of the email list, for importing into a newsletter tool. */
export async function GET(req: Request): Promise<Response> {
  const denied = requireAdmin(req);
  if (denied) return denied;
  const rows = await listSubscribers();
  const csv = ["email,source,signed_up", ...rows.map((r) => `${r.email},${r.source},${new Date(r.created_at).toISOString()}`)].join("\n");
  return new Response(csv, {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="cltbeat-emails.csv"', "cache-control": "no-store" },
  });
}
