import { mkdirSync } from "node:fs";
import path from "node:path";
import { migrations } from "./schema";
import { seed } from "./seed";

export type Row = Record<string, unknown>;
export interface Sql { query<T = Row>(text: string, params?: unknown[]): Promise<T[]> }
export interface Db extends Sql {
  tx<T>(fn: (sql: Sql) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

/** Valódi Postgres, ha van DATABASE_URL. */
export async function openPostgres(url: string): Promise<Db> {
  const { default: pg } = await import("pg");
  const pool = new pg.Pool({ connectionString: url, max: 5 });
  return {
    query: async <T,>(t: string, p: unknown[] = []) => (await pool.query(t, p)).rows as T[],
    async tx(fn) {
      const c = await pool.connect();
      try {
        await c.query("BEGIN");
        const out = await fn({ query: async <T,>(t: string, p: unknown[] = []) => (await c.query(t, p)).rows as T[] });
        await c.query("COMMIT");
        return out;
      } catch (e) {
        await c.query("ROLLBACK").catch(() => {});
        throw e;
      } finally { c.release(); }
    },
    close: () => pool.end(),
  };
}

/** Beépített Postgres (WASM) helyi futtatáshoz, telepítés és kulcs nélkül. */
export async function openLocal(dir?: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  if (dir) mkdirSync(path.dirname(dir), { recursive: true });
  const db = await PGlite.create(dir ? { dataDir: dir } : {});
  return {
    query: async <T,>(t: string, p: unknown[] = []) => (await db.query<T>(t, p as never[])).rows,
    tx: (fn) => db.transaction((t) => fn({ query: async <T,>(q: string, p: unknown[] = []) => (await t.query<T>(q, p as never[])).rows })) as never,
    close: () => db.close(),
  };
}

export async function migrate(db: Db) {
  await db.query("CREATE TABLE IF NOT EXISTS schema_version (id integer PRIMARY KEY, at timestamptz NOT NULL DEFAULT now())");
  await db.tx(async (sql) => {
    // Egyszerre csak egy példány frissítse a sémát.
    await sql.query("LOCK TABLE schema_version IN ACCESS EXCLUSIVE MODE");
    const done = new Set((await sql.query<{ id: number }>("SELECT id FROM schema_version")).map((r) => r.id));
    for (const m of migrations) {
      if (done.has(m.id)) continue;
      for (const stmt of split(m.sql)) await sql.query(stmt);
      await sql.query("INSERT INTO schema_version (id) VALUES ($1)", [m.id]);
    }
    await seed(sql);
  });
}

/** A PGlite paraméteres hívása egyszerre egy utasítást fogad. */
function split(sql: string): string[] {
  return sql.replace(/^\s*--.*$/gm, "").split(";").map((s) => s.trim()).filter(Boolean);
}

export const dataDir = () => path.resolve(/* turbopackIgnore: true */ process.env.DATA_DIR || ".data");

const g = globalThis as unknown as { __mvdb?: Promise<Db> };
export function db(): Promise<Db> {
  g.__mvdb ??= (async () => {
    const url = process.env.DATABASE_URL;
    const d = url ? await openPostgres(url) : await openLocal(path.join(dataDir(), "pg"));
    await migrate(d);
    return d;
  })().catch((e) => { g.__mvdb = undefined; throw e; });
  return g.__mvdb;
}
