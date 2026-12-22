import { randomUUID } from "node:crypto";
import { z } from "zod";
import { COOKIE_NAME, buildSetCookie, verifyCookieValue } from "@/lib/cookie";
import { hasHumanPass, humanRequired, humanSetCookie, readCookie, verifyTurnstile } from "@/lib/human";
import { clientIp } from "@/lib/ip";
import { maskedConnection } from "@/lib/masked";

const body = z.object({ token: z.string().min(1).max(2048) });

export async function GET(req: Request) {
  return Response.json(
    { passed: !humanRequired() || hasHumanPass(req), masked: maskedConnection() },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad_request" }, { status: 400 });
  if (!(await verifyTurnstile(parsed.data.token, clientIp(req)))) {
    return Response.json({ error: "human_check" }, { status: 403 });
  }
  const headers = new Headers();
  let id = verifyCookieValue(readCookie(req, COOKIE_NAME));
  if (!id) {
    id = randomUUID();
    headers.append("Set-Cookie", buildSetCookie(id));
  }
  headers.append("Set-Cookie", humanSetCookie(id));
  return Response.json({ passed: true }, { headers });
}
