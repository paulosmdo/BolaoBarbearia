"use client";

import { CheckCircle2, CloudDownload, Eraser, Loader2, Save, Trash2, XCircle } from "lucide-react";
import { useState } from "react";
import { Ball } from "@/components/ui/Ball";
import { NumberPicker } from "@/components/ui/NumberPicker";
import type { FetchedResult, SourceAttempt } from "@/lib/caixa";
import { api } from "@/lib/client-api";
import { moneyInput, parseMoney } from "@/lib/format";
import { parseNumbers, validateNumbers } from "@/lib/lottery-math";
import type { AppState } from "@/lib/types";

type Msg = { kind: "ok" | "error" | "info"; text: string } | null;

export function ResultTab({ state, onSaved }: { state: AppState; onSaved: () => Promise<void> }) {
  const { result, settings } = state;
  const [contest, setContest] = useState(String(result?.contest ?? settings.contest));
  const [numbers, setNumbers] = useState<number[]>(result?.numbers ?? []);
  const [paste, setPaste] = useState("");
  const [sena, setSena] = useState(result?.prizes.sena ? moneyInput(result.prizes.sena) : "");
  const [quina, setQuina] = useState(result?.prizes.quina ? moneyInput(result.prizes.quina) : "");
  const [quadra, setQuadra] = useState(result?.prizes.quadra ? moneyInput(result.prizes.quadra) : "");
  const [drawDate, setDrawDate] = useState(result?.drawDate ?? "");
  const [source, setSource] = useState<string | null>(result?.source ?? null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [attempts, setAttempts] = useState<SourceAttempt[]>([]);

  const contestNum = Number.parseInt(contest, 10);

  const fill = (r: FetchedResult) => {
    setContest(String(r.contest || contestNum));
    setNumbers(r.numbers);
    setSena(r.prizes.sena ? moneyInput(r.prizes.sena) : "");
    setQuina(r.prizes.quina ? moneyInput(r.prizes.quina) : "");
    setQuadra(r.prizes.quadra ? moneyInput(r.prizes.quadra) : "");
    setDrawDate(r.drawDate ?? "");
    setSource(r.source);
  };

  const sync = async (save: boolean) => {
    setBusy(save ? "sync-save" : "sync");
    setMsg(null);
    try {
      const data = await api<{ result: FetchedResult; attempts: SourceAttempt[] }>("POST", "/api/caixa/sync", {
        contest: Number.isInteger(contestNum) && contestNum > 0 ? contestNum : null,
        save,
      });
      fill(data.result);
      setAttempts(data.attempts);
      if (save) await onSaved();
      setMsg({
        kind: "ok",
        text: save
          ? `Resultado do concurso ${data.result.contest} salvo (fonte: ${data.result.source}).`
          : `Achei o concurso ${data.result.contest} em ${data.result.source}. Revise e clique em Salvar.`,
      });
    } catch (err) {
      const data = (err as { data?: { attempts?: SourceAttempt[] } }).data;
      setAttempts(data?.attempts ?? []);
      setMsg({ kind: "error", text: err instanceof Error ? err.message : "Falha ao buscar" });
    } finally {
      setBusy(null);
    }
  };

  const applyPaste = () => {
    const v = validateNumbers(parseNumbers(paste), { min: 1, max: 6 });
    if (!v.ok) {
      setMsg({ kind: "error", text: v.errors.join(" · ") });
      return;
    }
    setNumbers(v.numbers);
    setPaste("");
    setMsg(null);
  };

  const save = async () => {
    setBusy("save");
    setMsg(null);
    try {
      await api("PUT", "/api/result", {
        contest: contestNum,
        numbers,
        prizes: { sena: parseMoney(sena), quina: parseMoney(quina), quadra: parseMoney(quadra) },
        drawDate: drawDate || null,
        source: source ?? "manual",
      });
      await onSaved();
      setMsg({
        kind: "ok",
        text: numbers.length < 6 ? `Parcial salvo: ${numbers.length}/6 dezenas. O placar já atualiza para a galera.` : "Resultado salvo! O placar já está atualizado.",
      });
    } catch (err) {
      setMsg({ kind: "error", text: err instanceof Error ? err.message : "Falha ao salvar" });
    } finally {
      setBusy(null);
    }
  };

  const clear = async () => {
    if (!window.confirm("Limpar o resultado e voltar para 'Aguardando Sorteio'?")) return;
    setBusy("clear");
    try {
      await api("DELETE", "/api/result");
      setNumbers([]);
      setSena("");
      setQuina("");
      setQuadra("");
      setDrawDate("");
      setSource(null);
      await onSaved();
      setMsg({ kind: "info", text: "Resultado limpo. Placar voltou para 'Aguardando Sorteio'." });
    } catch (err) {
      setMsg({ kind: "error", text: err instanceof Error ? err.message : "Falha ao limpar" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      <section className="card p-4 sm:p-5">
        <h2 className="text-lg font-bold">Puxar resultado da internet</h2>
        <p className="mt-0.5 text-sm text-zinc-400">
          Busca na API oficial da Caixa e, se ela estiver congestionada, tenta os espelhos públicos automaticamente.
        </p>
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <div className="w-32">
            <label className="label" htmlFor="contest">
              Concurso
            </label>
            <input id="contest" className="input" inputMode="numeric" value={contest} onChange={(e) => setContest(e.target.value.replace(/\D/g, ""))} placeholder="3100" />
          </div>
          <button type="button" className="btn-gold" onClick={() => sync(false)} disabled={!!busy}>
            {busy === "sync" ? <Loader2 className="size-4 animate-spin" /> : <CloudDownload className="size-4" />} Puxar Resultado da Internet
          </button>
          <button type="button" className="btn-ghost" onClick={() => sync(true)} disabled={!!busy}>
            {busy === "sync-save" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Puxar e salvar direto
          </button>
        </div>
        <p className="mt-2 text-xs text-zinc-500">Deixe o concurso vazio para pegar o último sorteado.</p>
        {attempts.length > 0 && (
          <ul className="mt-3 space-y-1 text-xs">
            {attempts.map((a) => (
              <li key={a.url} className="flex items-start gap-1.5">
                {a.ok ? <CheckCircle2 className="mt-px size-3.5 shrink-0 text-mega-400" /> : <XCircle className="mt-px size-3.5 shrink-0 text-red-400" />}
                <span className={a.ok ? "text-mega-200" : "text-zinc-400"}>
                  {a.source}: {a.ok ? "ok" : a.error}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">Inserção / edição manual</h2>
            <p className="mt-0.5 text-sm text-zinc-400">
              Acompanhando na TV? Marque dezena por dezena e salve a cada bolinha — a página da galera atualiza sozinha.
            </p>
          </div>
          {source && <span className="rounded-full bg-graphite-700 px-2.5 py-1 text-[11px] text-zinc-300">Fonte: {source}</span>}
        </div>

        <div className="mt-4 flex min-h-12 flex-wrap items-center gap-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Ball key={`${i}-${numbers[i]}`} n={numbers[i] ?? null} size="md" variant={numbers[i] ? "drawn" : "pending"} />
          ))}
          <span className="ml-1 text-sm text-zinc-400">{numbers.length}/6</span>
        </div>

        <div className="mt-4">
          <NumberPicker selected={numbers} onChange={setNumbers} max={6} />
        </div>

        <div className="mt-3 flex gap-2">
          <input
            className="input"
            placeholder="Ou cole: 04 15 23 37 42 58"
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), applyPaste())}
          />
          <button type="button" className="btn-ghost shrink-0" onClick={applyPaste} disabled={!paste.trim()}>
            Aplicar
          </button>
          <button type="button" className="btn-ghost shrink-0" onClick={() => setNumbers([])} disabled={!numbers.length} title="Desmarcar todas">
            <Eraser className="size-4" />
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-4">
          <MoneyField id="sena" label="Prêmio Sena (R$)" value={sena} onChange={setSena} />
          <MoneyField id="quina" label="Prêmio Quina (R$)" value={quina} onChange={setQuina} />
          <MoneyField id="quadra" label="Prêmio Quadra (R$)" value={quadra} onChange={setQuadra} />
          <div>
            <label className="label" htmlFor="drawDate">
              Data do sorteio
            </label>
            <input id="drawDate" className="input" placeholder="31/12/2026" value={drawDate} onChange={(e) => setDrawDate(e.target.value)} />
          </div>
        </div>
        <p className="mt-2 text-xs text-zinc-500">
          Valor pago por ganhador em cada faixa. Em branco, o site usa os valores estimados da aba Configurações.
        </p>

        {msg && (
          <p
            className={`mt-4 rounded-xl border p-3 text-sm ${
              msg.kind === "ok" ? "border-mega-500/40 bg-mega-500/10 text-mega-200" : msg.kind === "error" ? "border-red-500/40 bg-red-500/10 text-red-200" : "border-zinc-500/40 bg-zinc-500/10 text-zinc-200"
            }`}
          >
            {msg.text}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn-gold" onClick={save} disabled={!!busy || !(contestNum > 0)}>
            {busy === "save" ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Salvar resultado
          </button>
          <button type="button" className="btn-danger" onClick={clear} disabled={!!busy || !result}>
            <Trash2 className="size-4" /> Limpar resultado
          </button>
        </div>
      </section>
    </div>
  );
}

export function MoneyField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="input tabular-nums"
        inputMode="decimal"
        placeholder="0,00"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))}
        onBlur={() => value && onChange(moneyInput(parseMoney(value)))}
      />
    </div>
  );
}
