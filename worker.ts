// Wraps the OpenNext worker so the daily Cloudflare cron can call the same
// route Vercel cron used. CRON_SECRET must be set as a Worker secret.
import openNext from "./.open-next/worker.js";

type Env = { CRON_SECRET?: string; NEXT_PUBLIC_SITE_URL?: string; ASSETS: unknown };

export default {
  fetch: openNext.fetch,
  async scheduled(_event: unknown, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) {
    const base = env.NEXT_PUBLIC_SITE_URL || "https://cltbestof.com";
    const req = new Request(`${base}/api/cron/advance`, {
      headers: { authorization: `Bearer ${env.CRON_SECRET ?? ""}` },
    });
    ctx.waitUntil(openNext.fetch(req, env, ctx).then((r: Response) => r.text()));
  },
};
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";
