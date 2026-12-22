import postgres from "postgres";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  tx<T>(fn: (db: Db) => Promise<T>): Promise<T>;
}

let testDb: Db | null = null;
let prodDb: Db | null = null;

type Runner = {
  unsafe: (text: string, params?: never[]) => PromiseLike<unknown>;
};

function wrapTx(sql: Runner): Db {
  const db: Db = {
    async query<T>(text: string, params: unknown[] = []) {
      return (await sql.unsafe(text, params as never[])) as unknown as T[];
    },
    // Already inside a transaction: run on the same one.
    tx: (fn) => fn(db),
  };
  return db;
}

// One line, so the database's own words survive in the Worker logs.
function logDbError(e: unknown, willRetry: boolean): void {
  const err = e as { code?: unknown; message?: unknown };
  const msg = String(err?.message ?? e).replace(/\s+/g, " ");
  console.error(`db error code=${String(err?.code ?? "none")} retry=${willRetry} ${msg}`);
}

const pause = () => new Promise((r) => setTimeout(r, 150 + Math.random() * 350));

/** Runs again once, but only when canRetry says running twice cannot write anything twice. */
export async function retryOnce<T>(run: () => PromiseLike<T>, canRetry: () => boolean): Promise<T> {
  try {
    return await run();
  } catch (e) {
    const again = canRetry();
    logDbError(e, again);
    if (!again) throw e;
    await pause();
    return await run();
  }
}

function createProdDb(url: string): Db {
  const sql = postgres(url, { prepare: false, max: 2, fetch_types: false });
  return {
    async query<T>(text: string, params: unknown[] = []) {
      const isRead = /^\s*select\b/i.test(text);
      const rows = await retryOnce(() => sql.unsafe(text, params as never[]), () => isRead);
      return rows as unknown as T[];
    },
    tx<T>(fn: (db: Db) => Promise<T>) {
      // Safe to retry only if the transaction never got as far as running its body.
      let started = false;
      return retryOnce(
        () =>
          sql.begin((t) => {
            started = true;
            return fn(wrapTx(t as unknown as Runner));
          }) as Promise<T>,
        () => !started,
      );
    },
  };
}

// Workers cannot reuse a connection across requests, so on Cloudflare each request
// gets its own client (Hyperdrive pools the real connections). Elsewhere one is shared.
const perRequest = new WeakMap<object, Db>();

function cloudflareDb(): Db | null {
  try {
    const { env, ctx } = getCloudflareContext();
    const url = (env as { HYPERDRIVE?: { connectionString: string } }).HYPERDRIVE?.connectionString;
    if (!url) return null;
    let db = perRequest.get(ctx);
    if (!db) {
      db = createProdDb(url);
      perRequest.set(ctx, db);
    }
    return db;
  } catch {
    return null;
  }
}

export function getDb(): Db {
  if (testDb) return testDb;
  const cf = cloudflareDb();
  if (cf) return cf;
  if (prodDb) return prodDb;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set and no test database was provided (see setDbForTests)");
  }
  prodDb = createProdDb(url);
  return prodDb;
}

export function setDbForTests(db: Db | null): void {
  testDb = db;
}
