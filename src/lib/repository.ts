/**
 * Camada de repositório: única porta de entrada para ler/gravar dados.
 * Na primeira conexão cria as tabelas e insere os bolões do Concurso 3100 (seed idempotente).
 */
import { getDb, type QueryFn, type Row } from "./db";
import { DEFAULT_SETTINGS, SEED_POOLS } from "./seed";
import type { PoolInput, ResultInput } from "./schemas";
import type { AppState, DrawResult, Game, Pool, Settings } from "./types";

const now = () => new Date().toISOString();

let seeding: Promise<void> | null = null;

async function ensureSeeded(): Promise<QueryFn> {
  const db = await getDb();
  if (!seeding) {
    seeding = (async () => {
      const flag = await db.query("SELECT value FROM app_kv WHERE key = ?", ["seeded"]);
      if (flag.length) return;
      await db.transaction(async (q) => {
        for (const pool of SEED_POOLS) await insertPool(q, pool.id, pool, true);
        await q(
          "INSERT INTO app_kv (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT (key) DO NOTHING",
          ["seeded", JSON.stringify({ at: now(), version: 1 }), now()],
        );
      });
    })().catch((err) => {
      seeding = null;
      throw err;
    });
  }
  await seeding;
  return db.query;
}

async function insertPool(q: QueryFn, id: string, p: PoolInput | Pool, ignoreConflict = false) {
  const conflict = ignoreConflict ? " ON CONFLICT (id) DO NOTHING" : "";
  await q(
    `INSERT INTO pools (id, name, kind, bet_date, my_shares, total_shares, share_label, paid_cents, notes, sort_order, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)${conflict}`,
    [id, p.name, p.kind, p.betDate, p.myShares, p.totalShares, p.shareLabel, p.paidCents, p.notes, p.sortOrder, now()],
  );
  await insertGames(q, id, p.games, ignoreConflict);
}

async function insertGames(q: QueryFn, poolId: string, games: (Game | PoolInput["games"][number])[], ignoreConflict = false) {
  const conflict = ignoreConflict ? " ON CONFLICT (id) DO NOTHING" : "";
  for (const [i, g] of games.entries()) {
    const id = ignoreConflict && g.id ? g.id : crypto.randomUUID();
    await q(`INSERT INTO games (id, pool_id, label, numbers, sort_order) VALUES (?, ?, ?, ?, ?)${conflict}`, [
      id,
      poolId,
      g.label,
      JSON.stringify([...g.numbers].sort((a, b) => a - b)),
      i,
    ]);
  }
}

const str = (v: unknown) => (v === null || v === undefined ? null : String(v));

function rowToPool(r: Row, games: Game[]): Pool {
  return {
    id: String(r.id),
    name: String(r.name),
    kind: String(r.kind ?? ""),
    betDate: str(r.bet_date),
    myShares: Number(r.my_shares),
    totalShares: Number(r.total_shares),
    shareLabel: str(r.share_label),
    paidCents: Number(r.paid_cents),
    notes: str(r.notes),
    sortOrder: Number(r.sort_order),
    games,
  };
}

export async function listPools(): Promise<Pool[]> {
  const q = await ensureSeeded();
  const [poolRows, gameRows] = await Promise.all([
    q("SELECT * FROM pools ORDER BY sort_order, created_at"),
    q("SELECT * FROM games ORDER BY sort_order, label"),
  ]);
  const byPool = new Map<string, Game[]>();
  for (const g of gameRows) {
    const list = byPool.get(String(g.pool_id)) ?? [];
    list.push({ id: String(g.id), label: String(g.label), numbers: JSON.parse(String(g.numbers)) as number[] });
    byPool.set(String(g.pool_id), list);
  }
  return poolRows.map((r) => rowToPool(r, byPool.get(String(r.id)) ?? []));
}

export async function createPool(input: PoolInput): Promise<string> {
  await ensureSeeded();
  const db = await getDb();
  const id = crypto.randomUUID();
  await db.transaction((q) => insertPool(q, id, input));
  return id;
}

export async function updatePool(id: string, input: PoolInput): Promise<boolean> {
  await ensureSeeded();
  const db = await getDb();
  return db.transaction(async (q) => {
    const exists = await q("SELECT id FROM pools WHERE id = ?", [id]);
    if (!exists.length) return false;
    await q(
      `UPDATE pools SET name = ?, kind = ?, bet_date = ?, my_shares = ?, total_shares = ?, share_label = ?,
       paid_cents = ?, notes = ?, sort_order = ? WHERE id = ?`,
      [input.name, input.kind, input.betDate, input.myShares, input.totalShares, input.shareLabel, input.paidCents, input.notes, input.sortOrder, id],
    );
    await q("DELETE FROM games WHERE pool_id = ?", [id]);
    await insertGames(q, id, input.games);
    return true;
  });
}

export async function deletePool(id: string): Promise<boolean> {
  await ensureSeeded();
  const db = await getDb();
  return db.transaction(async (q) => {
    const exists = await q("SELECT id FROM pools WHERE id = ?", [id]);
    if (!exists.length) return false;
    await q("DELETE FROM games WHERE pool_id = ?", [id]);
    await q("DELETE FROM pools WHERE id = ?", [id]);
    return true;
  });
}

async function getKv<T>(key: string): Promise<T | null> {
  const q = await ensureSeeded();
  const rows = await q("SELECT value FROM app_kv WHERE key = ?", [key]);
  return rows.length ? (JSON.parse(String(rows[0].value)) as T) : null;
}

async function setKv(key: string, value: unknown): Promise<void> {
  const q = await ensureSeeded();
  await q(
    "INSERT INTO app_kv (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
    [key, JSON.stringify(value), now()],
  );
}

export async function getResult(): Promise<DrawResult | null> {
  return getKv<DrawResult>("result");
}

export async function saveResult(input: ResultInput): Promise<DrawResult> {
  const result: DrawResult = { ...input, updatedAt: now() };
  await setKv("result", result);
  return result;
}

export async function clearResult(): Promise<void> {
  const q = await ensureSeeded();
  await q("DELETE FROM app_kv WHERE key = ?", ["result"]);
}

export async function getSettings(): Promise<Settings> {
  const stored = (await getKv<Partial<Settings>>("settings")) ?? {};
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    estimatedPrizes: { ...DEFAULT_SETTINGS.estimatedPrizes, ...stored.estimatedPrizes },
    memes: { ...DEFAULT_SETTINGS.memes, ...stored.memes },
  };
}

export async function saveSettings(settings: Settings): Promise<Settings> {
  await setKv("settings", settings);
  return getSettings();
}

export async function getAppState(): Promise<AppState> {
  const [pools, result, settings] = await Promise.all([listPools(), getResult(), getSettings()]);
  return { pools, result, settings };
}
