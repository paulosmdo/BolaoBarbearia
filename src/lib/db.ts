/**
 * Conexão com o banco. Dois drivers com a mesma interface mínima:
 *
 * - Postgres (Supabase, Neon, Vercel Postgres...) quando DATABASE_URL começa com postgres:// ou postgresql://
 * - SQLite embutido do Node (node:sqlite, Node >= 22.13) para desenvolvimento local:
 *   DATABASE_URL=file:./data/bolao.db (padrão se a variável não existir)
 *
 * O SQL do repositório usa placeholders "?" e só recursos comuns aos dois bancos.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";

export type Row = Record<string, unknown>;
export type QueryFn = (sql: string, params?: unknown[]) => Promise<Row[]>;

export interface Db {
  kind: "sqlite" | "postgres";
  query: QueryFn;
  transaction<T>(fn: (query: QueryFn) => Promise<T>): Promise<T>;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS pools (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT '',
    bet_date TEXT,
    my_shares INTEGER NOT NULL DEFAULT 1,
    total_shares INTEGER NOT NULL DEFAULT 1,
    share_label TEXT,
    paid_cents INTEGER NOT NULL DEFAULT 0,
    notes TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS games (
    id TEXT PRIMARY KEY,
    pool_id TEXT NOT NULL,
    label TEXT NOT NULL,
    numbers TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS games_pool_idx ON games (pool_id)`,
  `CREATE TABLE IF NOT EXISTS app_kv (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
];

function toPgPlaceholders(sql: string): string {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

async function createPostgres(url: string): Promise<Db> {
  const { default: postgres } = await import("postgres");
  // prepare:false é necessário em poolers (Supabase/PgBouncer em modo transação).
  const sql = postgres(url, { prepare: false, max: 3, idle_timeout: 20, onnotice: () => {} });
  const run = (client: typeof sql) => async (text: string, params: unknown[] = []) =>
    (await client.unsafe(toPgPlaceholders(text), params as never[])) as unknown as Row[];
  return {
    kind: "postgres",
    query: run(sql),
    transaction: (fn) =>
      sql.begin((tx) => fn(run(tx as unknown as typeof sql))) as Promise<Awaited<ReturnType<typeof fn>>>,
  };
}

async function createSqlite(url: string): Promise<Db> {
  const file = url.replace(/^file:/, "") || "./data/bolao.db";
  const resolved = path.resolve(/*turbopackIgnore: true*/ process.cwd(), file);
  mkdirSync(path.dirname(resolved), { recursive: true });
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(resolved);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
  const query: QueryFn = async (text, params = []) => {
    const args = params.map((p) => (p === undefined ? null : typeof p === "boolean" ? Number(p) : p));
    return db.prepare(text).all(...(args as (string | number | null)[])) as Row[];
  };
  return {
    kind: "sqlite",
    query,
    async transaction(fn) {
      db.exec("BEGIN");
      try {
        const out = await fn(query);
        db.exec("COMMIT");
        return out;
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
    },
  };
}

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL?.trim() || "file:./data/bolao.db";
  const db = /^postgres(ql)?:\/\//i.test(url) ? await createPostgres(url) : await createSqlite(url);
  for (const stmt of SCHEMA) {
    try {
      await db.query(stmt);
    } catch (err) {
      // Duas instâncias serverless criando a tabela ao mesmo tempo: tenta de novo uma vez.
      await new Promise((r) => setTimeout(r, 300));
      await db.query(stmt).catch(() => {
        throw err;
      });
    }
  }
  return db;
}

const globalForDb = globalThis as unknown as { __bolaoDb?: Promise<Db> };

/** Conexão única por processo (sobrevive ao hot reload do `next dev`). */
export function getDb(): Promise<Db> {
  if (!globalForDb.__bolaoDb) {
    globalForDb.__bolaoDb = connect().catch((err) => {
      globalForDb.__bolaoDb = undefined;
      throw err;
    });
  }
  return globalForDb.__bolaoDb;
}
