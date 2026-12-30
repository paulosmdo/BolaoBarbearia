"use client";

import { Loader2, LogOut, RadioTower, Settings2, Ticket } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { BarberPole } from "@/components/ui/BarberPole";
import { ApiError, api } from "@/lib/client-api";
import type { AppState } from "@/lib/types";
import { PoolsTab } from "./PoolsTab";
import { ResultTab } from "./ResultTab";
import { SettingsTab } from "./SettingsTab";

const TABS = [
  { id: "result", label: "Resultado & Sincronização", short: "Resultado", icon: RadioTower },
  { id: "pools", label: "Jogos e Bolões", short: "Bolões", icon: Ticket },
  { id: "settings", label: "Barbearia & Memes", short: "Config.", icon: Settings2 },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function AdminApp() {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("result");
  const [state, setState] = useState<AppState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    () =>
      api<AppState>("GET", "/api/state").then(
        (data) => {
          setState(data);
          setError(null);
        },
        (err: unknown) => {
          if (err instanceof ApiError && err.status === 401) router.replace("/admin/login");
          setError(err instanceof Error ? err.message : "Falha ao carregar");
        },
      ),
    [router],
  );

  useEffect(() => {
    load();
  }, [load]);

  const reload = useCallback(async () => {
    await load();
  }, [load]);

  const logout = async () => {
    await api("POST", "/api/auth/logout").catch(() => null);
    router.replace("/");
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16">
      <header className="flex flex-wrap items-center justify-between gap-3 py-5">
        <div className="flex items-center gap-3">
          <BarberPole className="h-10 w-2.5" />
          <div>
            <h1 className="font-display text-3xl leading-none">
              <span className="gold-text">Painel do Admin</span>
            </h1>
            <p className="text-xs text-zinc-400">{state?.settings.shopName ?? "Bolão da Barbearia"}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href="/" className="btn-ghost">
            Ver placar
          </Link>
          <button type="button" onClick={logout} className="btn-ghost">
            <LogOut className="size-4" /> Sair
          </button>
        </div>
      </header>

      <nav className="grid grid-cols-3 gap-1 rounded-2xl border border-graphite-700 bg-graphite-900 p-1" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-xs font-semibold transition sm:text-sm ${
              tab === t.id ? "bg-linear-to-b from-gold-300 to-gold-500 text-graphite-950" : "text-zinc-400 hover:text-zinc-100"
            }`}
          >
            <t.icon className="size-4 shrink-0" />
            <span className="sm:hidden">{t.short}</span>
            <span className="hidden sm:inline">{t.label}</span>
          </button>
        ))}
      </nav>

      <div className="mt-5">
        {error && <p className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
        {!state ? (
          <div className="flex justify-center py-20">
            <Loader2 className="size-8 animate-spin text-gold-400" />
          </div>
        ) : tab === "result" ? (
          <ResultTab state={state} onSaved={reload} />
        ) : tab === "pools" ? (
          <PoolsTab pools={state.pools} onSaved={reload} />
        ) : (
          <SettingsTab settings={state.settings} onSaved={reload} />
        )}
      </div>
    </div>
  );
}
