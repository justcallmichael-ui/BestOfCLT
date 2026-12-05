import { z } from "zod";
import { clientIpHash, isJsonRequest } from "@/lib/admin-auth";
import { subscribe } from "@/lib/services/subscribers";

const body = z.object({ email: z.string().max(300), source: z.string().max(40).optional() });

export async function POST(req: Request): Promise<Response> {
  if (!isJsonRequest(req)) return Response.json({ error: "bad_request" }, { status: 415 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  const r = await subscribe(parsed.data.email, parsed.data.source ?? "site", clientIpHash(req));
  if (r === "bad_email") return Response.json({ error: "bad_email" }, { status: 400 });
  if (r === "rate_limited") return Response.json({ error: "rate_limited" }, { status: 429 });
  return Response.json({ ok: true });
}
