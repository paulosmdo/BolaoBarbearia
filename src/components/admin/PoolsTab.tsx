"use client";

import { Eraser, Loader2, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Ball } from "@/components/ui/Ball";
import { NumberPicker } from "@/components/ui/NumberPicker";
import { api } from "@/lib/client-api";
import { brlFromCents, isoToBr, moneyInput, parseMoney } from "@/lib/format";
import { MAX_GAME_NUMBERS, MIN_GAME_NUMBERS, parseNumbers, simpleBetsIn, validateNumbers } from "@/lib/lottery-math";
import type { Pool } from "@/lib/types";
import { MoneyField } from "./ResultTab";

interface GameDraft {
  key: string;
  label: string;
  numbers: number[];
}

interface PoolDraft {
  id: string | null;
  name: string;
  kind: string;
  betDate: string;
  myShares: string;
  totalShares: string;
  shareLabel: string;
  paid: string;
  notes: string;
  sortOrder: string;
  games: GameDraft[];
}

const newKey = () => Math.random().toString(36).slice(2);

function toDraft(pool: Pool | null, nextOrder: number): PoolDraft {
  if (!pool) {
    return {
      id: null,
      name: "",
      kind: "",
      betDate: "",
      myShares: "1",
      totalShares: "1",
      shareLabel: "",
      paid: "",
      notes: "",
      sortOrder: String(nextOrder),
      games: [{ key: newKey(), label: "Jogo 1", numbers: [] }],
    };
  }
  return {
    id: pool.id,
    name: pool.name,
    kind: pool.kind,
    betDate: pool.betDate ?? "",
    myShares: String(pool.myShares),
    totalShares: String(pool.totalShares),
    shareLabel: pool.shareLabel ?? "",
    paid: moneyInput(pool.paidCents / 100),
    notes: pool.notes ?? "",
    sortOrder: String(pool.sortOrder),
    games: pool.games.map((g) => ({ key: g.id, label: g.label, numbers: g.numbers })),
  };
}

export function PoolsTab({ pools, onSaved }: { pools: Pool[]; onSaved: () => Promise<void> }) {
  const [draft, setDraft] = useState<PoolDraft | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const nextOrder = pools.reduce((m, p) => Math.max(m, p.sortOrder), 0) + 1;

  const remove = async (pool: Pool) => {
    if (!window.confirm(`Excluir "${pool.name}" e todos os seus jogos?`)) return;
    setDeleting(pool.id);
    setError(null);
    try {
      await api("DELETE", `/api/pools/${pool.id}`);
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao excluir");
    } finally {
      setDeleting(null);
    }
  };

  if (draft) {
    return (
      <PoolForm
        draft={draft}
        onCancel={() => setDraft(null)}
        onSaved={async () => {
          await onSaved();
          setDraft(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-zinc-400">
          {pools.length} bolões · {pools.reduce((a, p) => a + p.games.length, 0)} jogos
        </p>
        <button type="button" className="btn-gold" onClick={() => setDraft(toDraft(null, nextOrder))}>
          <Plus className="size-4" /> Novo jogo / bolão
        </button>
      </div>
      {error && <p className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
      {pools.map((p) => (
        <div key={p.id} className="card p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-bold text-zinc-100">{p.name}</p>
              <p className="text-xs text-zinc-400">
                {p.kind || "Bolão"} · cota {p.myShares}/{p.totalShares}
                {p.shareLabel ? ` (${p.shareLabel})` : ""} · {brlFromCents(p.paidCents)} · aposta {isoToBr(p.betDate)}
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn-ghost px-3" onClick={() => setDraft(toDraft(p, nextOrder))} aria-label={`Editar ${p.name}`}>
                <Pencil className="size-4" /> Editar
              </button>
              <button type="button" className="btn-danger px-3" onClick={() => remove(p)} disabled={deleting === p.id} aria-label={`Excluir ${p.name}`}>
                {deleting === p.id ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
              </button>
            </div>
          </div>
          <div className="mt-3 space-y-2">
            {p.games.map((g) => (
              <div key={g.id} className="flex flex-wrap items-center gap-1">
                <span className="mr-1 w-16 text-xs font-semibold text-zinc-400">{g.label}</span>
                {g.numbers.map((n) => (
                  <Ball key={n} n={n} size="xs" />
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function PoolForm({ draft: initial, onCancel, onSaved }: { draft: PoolDraft; onCancel: () => void; onSaved: () => Promise<void> }) {
  const [d, setD] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof PoolDraft>(k: K, v: PoolDraft[K]) => setD((prev) => ({ ...prev, [k]: v }));
  const setGame = (key: string, patch: Partial<GameDraft>) =>
    setD((prev) => ({ ...prev, games: prev.games.map((g) => (g.key === key ? { ...g, ...patch } : g)) }));

  const my = Number.parseInt(d.myShares, 10);
  const total = Number.parseInt(d.totalShares, 10);
  const gamesValid = d.games.every((g) => g.numbers.length >= MIN_GAME_NUMBERS && g.numbers.length <= MAX_GAME_NUMBERS && g.label.trim());
  const sharesValid = my >= 1 && total >= 1 && my <= total;
  const canSave = d.name.trim() && gamesValid && sharesValid && d.games.length > 0;

  const save = async () => {
    setSaving(true);
    setError(null);
    const body = {
      name: d.name,
      kind: d.kind,
      betDate: d.betDate || null,
      myShares: my,
      totalShares: total,
      shareLabel: d.shareLabel.trim() || null,
      paidCents: Math.round(parseMoney(d.paid) * 100),
      notes: d.notes.trim() || null,
      sortOrder: Number.parseInt(d.sortOrder, 10) || 0,
      games: d.games.map((g) => ({ label: g.label, numbers: g.numbers })),
    };
    try {
      if (d.id) await api("PUT", `/api/pools/${d.id}`, body);
      else await api("POST", "/api/pools", body);
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao salvar");
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="card p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{d.id ? "Editar bolão" : "Novo jogo / bolão"}</h2>
          <button type="button" className="btn-ghost px-3" onClick={onCancel}>
            <X className="size-4" /> Cancelar
          </button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Nome / descrição do bolão" className="sm:col-span-2">
            <input className="input" value={d.name} onChange={(e) => set("name", e.target.value)} placeholder="Bolão Extra da Barbearia" />
          </Field>
          <Field label="Tipo">
            <input className="input" value={d.kind} onChange={(e) => set("kind", e.target.value)} placeholder="Bolão 20 dezenas / Jogo individual" />
          </Field>
          <Field label="Data da aposta">
            <input type="date" className="input" value={d.betDate} onChange={(e) => set("betDate", e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Cotas compradas">
              <input className="input" inputMode="numeric" value={d.myShares} onChange={(e) => set("myShares", e.target.value.replace(/\D/g, ""))} />
            </Field>
            <Field label="Total de cotas">
              <input className="input" inputMode="numeric" value={d.totalShares} onChange={(e) => set("totalShares", e.target.value.replace(/\D/g, ""))} />
            </Field>
          </div>
          <Field label="Identificação da cota (opcional)">
            <input className="input" value={d.shareLabel} onChange={(e) => set("shareLabel", e.target.value)} placeholder="Cota 86/100" />
          </Field>
          <MoneyField id="paid" label="Valor pago (R$)" value={d.paid} onChange={(v) => set("paid", v)} />
          <Field label="Ordem de exibição">
            <input className="input" inputMode="numeric" value={d.sortOrder} onChange={(e) => set("sortOrder", e.target.value.replace(/[^\d-]/g, ""))} />
          </Field>
          <Field label="Observações (opcional)" className="sm:col-span-2">
            <input className="input" value={d.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Valor da cota + tarifa..." />
          </Field>
        </div>
        {!sharesValid && <p className="mt-2 text-xs text-red-300">Cotas compradas devem ser entre 1 e o total de cotas.</p>}
      </div>

      {d.games.map((g, i) => (
        <GameEditor
          key={g.key}
          game={g}
          index={i}
          canRemove={d.games.length > 1}
          onChange={(patch) => setGame(g.key, patch)}
          onRemove={() => set("games", d.games.filter((x) => x.key !== g.key))}
        />
      ))}

      <button
        type="button"
        className="btn-ghost w-full border-dashed"
        onClick={() => set("games", [...d.games, { key: newKey(), label: `Jogo ${String.fromCharCode(65 + d.games.length)}`, numbers: [] }])}
      >
        <Plus className="size-4" /> Adicionar outro jogo neste bolão
      </button>

      {error && <p className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
      <div className="sticky bottom-3 z-10 flex gap-2 rounded-2xl border border-graphite-700 bg-graphite-900/95 p-2 backdrop-blur">
        <button type="button" className="btn-gold flex-1" onClick={save} disabled={!canSave || saving}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Salvar bolão
        </button>
        <button type="button" className="btn-ghost" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

function GameEditor({
  game,
  index,
  canRemove,
  onChange,
  onRemove,
}: {
  game: GameDraft;
  index: number;
  canRemove: boolean;
  onChange: (patch: Partial<GameDraft>) => void;
  onRemove: () => void;
}) {
  const [paste, setPaste] = useState("");
  const [pasteError, setPasteError] = useState<string | null>(null);
  const n = game.numbers.length;
  const ok = n >= MIN_GAME_NUMBERS && n <= MAX_GAME_NUMBERS;

  const applyPaste = () => {
    const v = validateNumbers(parseNumbers(paste));
    if (!v.ok) {
      setPasteError(v.errors.join(" · "));
      return;
    }
    onChange({ numbers: v.numbers });
    setPaste("");
    setPasteError(null);
  };

  return (
    <div className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <input className="input w-40" value={game.label} onChange={(e) => onChange({ label: e.target.value })} aria-label={`Nome do jogo ${index + 1}`} />
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${ok ? "bg-mega-500/20 text-mega-300" : "bg-gold-500/15 text-gold-300"}`}>
          {n}/{MAX_GAME_NUMBERS} dezenas {n > 0 && n < MIN_GAME_NUMBERS ? `(mín. ${MIN_GAME_NUMBERS})` : ""}
        </span>
        {ok && <span className="text-xs text-zinc-500">{simpleBetsIn(n).toLocaleString("pt-BR")} jogos simples</span>}
        <div className="ml-auto flex gap-2">
          <button type="button" className="btn-ghost px-3" onClick={() => onChange({ numbers: [] })} disabled={!n} title="Desmarcar todas">
            <Eraser className="size-4" />
          </button>
          {canRemove && (
            <button type="button" className="btn-danger px-3" onClick={onRemove} aria-label="Remover jogo">
              <Trash2 className="size-4" />
            </button>
          )}
        </div>
      </div>
      <div className="mt-3">
        <NumberPicker selected={game.numbers} onChange={(numbers) => onChange({ numbers })} max={MAX_GAME_NUMBERS} />
      </div>
      <div className="mt-3 flex gap-2">
        <input
          className="input"
          placeholder="Ou cole: 02 04 06 10 15 17"
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), applyPaste())}
        />
        <button type="button" className="btn-ghost shrink-0" onClick={applyPaste} disabled={!paste.trim()}>
          Aplicar
        </button>
      </div>
      {pasteError && <p className="mt-2 text-xs text-red-300">{pasteError}</p>}
    </div>
  );
}

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}
