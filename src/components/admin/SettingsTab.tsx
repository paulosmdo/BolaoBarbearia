"use client";

import { Loader2, RotateCcw, Save } from "lucide-react";
import { useState, type ReactNode } from "react";
import { DancerFallback, DollarFallback, MagnataFallback, Nota200Fallback } from "@/components/celebration/fallbacks";
import { MemeImage } from "@/components/ui/MemeImage";
import { api } from "@/lib/client-api";
import { moneyInput, parseMoney } from "@/lib/format";
import { DEFAULT_SETTINGS } from "@/lib/seed";
import type { MemeAssets, Settings } from "@/lib/types";
import { MoneyField } from "./ResultTab";

const BRT_OFFSET_MS = 3 * 3600 * 1000; // Brasília = UTC−3 (sem horário de verão)

/** ISO → valor para <input type="datetime-local"> no horário de Brasília */
function toBrtInput(iso: string): string {
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? "" : new Date(ms - BRT_OFFSET_MS).toISOString().slice(0, 16);
}
const fromBrtInput = (v: string) => `${v}:00-03:00`;

const MEME_FIELDS: { key: keyof MemeAssets; label: string; file: string; preview: ReactNode }[] = [
  { key: "vorcaro", label: "Imagem do Vorcaro (recorte PNG)", file: "/public/memes/vorcaro.png", preview: <MagnataFallback className="h-full w-full" /> },
  { key: "danca1", label: "GIF dançarina 1 (canto esquerdo)", file: "/public/memes/danca-1.gif", preview: <DancerFallback hue={320} className="h-full w-full" /> },
  { key: "danca2", label: "GIF dançarina 2 (canto direito)", file: "/public/memes/danca-2.gif", preview: <DancerFallback hue={190} mirror className="h-full w-full" /> },
  { key: "nota200", label: "Nota de R$ 200", file: "/public/memes/nota-200.png", preview: <Nota200Fallback className="w-full" /> },
  { key: "dolar", label: "Nota de dólar", file: "/public/memes/dolar.png", preview: <DollarFallback className="w-full" /> },
];

export function SettingsTab({ settings, onSaved }: { settings: Settings; onSaved: () => Promise<void> }) {
  const [shopName, setShopName] = useState(settings.shopName);
  const [participants, setParticipants] = useState(String(settings.participants));
  const [contest, setContest] = useState(String(settings.contest));
  const [drawAt, setDrawAt] = useState(toBrtInput(settings.drawDateTime));
  const [sena, setSena] = useState(moneyInput(settings.estimatedPrizes.sena));
  const [quina, setQuina] = useState(moneyInput(settings.estimatedPrizes.quina));
  const [quadra, setQuadra] = useState(moneyInput(settings.estimatedPrizes.quadra));
  const [memes, setMemes] = useState<MemeAssets>(settings.memes);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await api("PUT", "/api/settings", {
        shopName,
        participants: Number.parseInt(participants, 10) || 1,
        contest: Number.parseInt(contest, 10) || DEFAULT_SETTINGS.contest,
        drawDateTime: drawAt ? fromBrtInput(drawAt) : DEFAULT_SETTINGS.drawDateTime,
        estimatedPrizes: { sena: parseMoney(sena), quina: parseMoney(quina), quadra: parseMoney(quadra) },
        memes,
      });
      await onSaved();
      setMsg({ ok: true, text: "Configurações salvas!" });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Falha ao salvar" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="card p-4 sm:p-5">
        <h2 className="text-lg font-bold">Barbearia</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="label">Nome da barbearia</span>
            <input className="input" value={shopName} onChange={(e) => setShopName(e.target.value)} />
          </label>
          <label className="block">
            <span className="label">Participantes na divisão</span>
            <input className="input" inputMode="numeric" value={participants} onChange={(e) => setParticipants(e.target.value.replace(/\D/g, ""))} />
            <span className="mt-1 block text-xs text-zinc-500">Usado para mostrar o valor por cabeça.</span>
          </label>
          <label className="block">
            <span className="label">Concurso</span>
            <input className="input" inputMode="numeric" value={contest} onChange={(e) => setContest(e.target.value.replace(/\D/g, ""))} />
          </label>
          <label className="block sm:col-span-2">
            <span className="label">Data e hora do sorteio (horário de Brasília)</span>
            <input type="datetime-local" className="input" value={drawAt} onChange={(e) => setDrawAt(e.target.value)} />
            <span className="mt-1 block text-xs text-zinc-500">Usada na contagem regressiva da página inicial.</span>
          </label>
        </div>
      </section>

      <section className="card p-4 sm:p-5">
        <h2 className="text-lg font-bold">Valores estimados de prêmio</h2>
        <p className="mt-0.5 text-sm text-zinc-400">Usados no simulador e enquanto o rateio oficial não for informado.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <MoneyField id="est-sena" label="Sena (R$)" value={sena} onChange={setSena} />
          <MoneyField id="est-quina" label="Quina (R$)" value={quina} onChange={setQuina} />
          <MoneyField id="est-quadra" label="Quadra (R$)" value={quadra} onChange={setQuadra} />
        </div>
      </section>

      <section className="card p-4 sm:p-5">
        <h2 className="text-lg font-bold">Memes da animação</h2>
        <p className="mt-0.5 text-sm text-zinc-400">
          Coloque os arquivos em <code className="text-gold-300">/public/memes/</code> ou cole uma URL. Sem arquivo, entra a arte reserva.
        </p>
        <div className="mt-4 space-y-4">
          {MEME_FIELDS.map((f) => (
            <div key={f.key} className="flex gap-3">
              <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-graphite-600 bg-graphite-850 p-1">
                <MemeImage key={memes[f.key]} src={memes[f.key]} alt="" className="max-h-full max-w-full object-contain" fallback={f.preview} />
              </div>
              <label className="block flex-1">
                <span className="label">{f.label}</span>
                <div className="flex gap-2">
                  <input className="input" value={memes[f.key]} onChange={(e) => setMemes({ ...memes, [f.key]: e.target.value })} placeholder={f.file.replace("/public", "")} />
                  <button
                    type="button"
                    className="btn-ghost shrink-0 px-3"
                    title="Restaurar padrão"
                    onClick={() => setMemes({ ...memes, [f.key]: DEFAULT_SETTINGS.memes[f.key] })}
                  >
                    <RotateCcw className="size-4" />
                  </button>
                </div>
                <span className="mt-1 block text-xs text-zinc-500">Arquivo padrão: {f.file}</span>
              </label>
            </div>
          ))}
          <label className="block">
            <span className="label">Som de caixa registradora (cha-ching)</span>
            <input className="input" value={memes.chaChing} onChange={(e) => setMemes({ ...memes, chaChing: e.target.value })} placeholder="/sounds/caixa-registradora.mp3" />
            <span className="mt-1 block text-xs text-zinc-500">Toca uma vez quando a festa abre. Sem arquivo, usa o cha-ching sintetizado.</span>
          </label>
          <label className="block">
            <span className="label">Som da festa (MP3 opcional)</span>
            <input className="input" value={memes.sound} onChange={(e) => setMemes({ ...memes, sound: e.target.value })} placeholder="/sounds/celebracao.mp3" />
            <span className="mt-1 block text-xs text-zinc-500">Sem arquivo, toca o batidão sintetizado (caixa registradora + fanfarra + grave).</span>
          </label>
        </div>
      </section>

      {msg && (
        <p className={`rounded-xl border p-3 text-sm ${msg.ok ? "border-mega-500/40 bg-mega-500/10 text-mega-200" : "border-red-500/40 bg-red-500/10 text-red-200"}`}>{msg.text}</p>
      )}
      <button type="button" className="btn-gold w-full sm:w-auto" onClick={save} disabled={saving || !shopName.trim()}>
        {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Salvar configurações
      </button>
    </div>
  );
}
