/**
 * The visitor's address. cf-connecting-ip is set by Cloudflare and cannot be faked by the
 * visitor; x-forwarded-for can be, so it is only a fallback for other hosts and tests.
 */
export function clientIp(req: Request): string {
  return (
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}
