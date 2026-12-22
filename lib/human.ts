import { COOKIE_NAME, hmac, secret, verifyCookieValue } from "@/lib/cookie";

// "Are you human" pass (Cloudflare Turnstile). The pass is tied to the voter cookie, so a
// script that throws its cookie away to vote again has to pass the check again.
// Enforced only when TURNSTILE_SECRET is set, so local development and tests run without it.

export const HUMAN_COOKIE = "h";
const MAX_AGE = 60 * 60 * 24;
export const TURNSTILE_ACTION = "vote";

export function humanRequired(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET);
}

export function readCookie(req: Request, name: string): string | null {
  for (const part of (req.headers.get("cookie") ?? "").split(";")) {
    const eq = part.indexOf("=");
    if (eq >= 0 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return null;
}

function sign(voterCookieId: string, exp: number): string {
  return hmac(secret("COOKIE_SECRET"), `human:${voterCookieId}:${exp}`).toString("base64url");
}

export function humanSetCookie(voterCookieId: string, now = Date.now()): string {
  const exp = Math.floor(now / 1000) + MAX_AGE;
  const parts = [`${HUMAN_COOKIE}=${exp}.${sign(voterCookieId, exp)}`, "Path=/", `Max-Age=${MAX_AGE}`, "HttpOnly", "SameSite=Lax"];
  if (process.env.NODE_ENV === "production") parts.push("Secure");
  return parts.join("; ");
}

export function hasHumanPass(req: Request, now = Date.now()): boolean {
  const voterCookieId = verifyCookieValue(readCookie(req, COOKIE_NAME));
  if (!voterCookieId) return false;
  const [expRaw, sig] = (readCookie(req, HUMAN_COOKIE) ?? "").split(".");
  const exp = Number(expRaw);
  return Boolean(sig) && exp > now / 1000 && sig === sign(voterCookieId, exp);
}

/** Asks Cloudflare whether the token is real. Any failure counts as not human. */
export async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const hosts = (process.env.TURNSTILE_HOSTNAMES || "cltbestof.com,www.cltbestof.com").split(",").map((h) => h.trim());
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET ?? "", response: token, remoteip: ip }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return false;
    const r = (await res.json()) as { success?: boolean; action?: string; hostname?: string };
    return r.success === true && r.action === TURNSTILE_ACTION && hosts.includes(r.hostname ?? "");
  } catch {
    return false;
  }
}
