"use client";

import { KeyRound, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BarberPole } from "@/components/ui/BarberPole";
import { api } from "@/lib/client-api";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api("POST", "/api/auth/login", { password });
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha no login");
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <form onSubmit={submit} className="card w-full max-w-sm p-6">
        <div className="flex items-center gap-3">
          <BarberPole className="h-12 w-3" />
          <div>
            <h1 className="font-display text-3xl leading-none">
              <span className="gold-text">Área do Admin</span>
            </h1>
            <p className="text-xs text-zinc-400">Só quem segura a navalha entra.</p>
          </div>
        </div>
        <label className="label mt-6" htmlFor="pw">
          Senha / PIN
        </label>
        <input
          id="pw"
          type="password"
          autoComplete="current-password"
          autoFocus
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="mt-2 text-sm text-red-300">{error}</p>}
        <button type="submit" className="btn-gold mt-4 w-full" disabled={loading || !password}>
          {loading ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />} Entrar
        </button>
        <Link href="/" className="mt-4 block text-center text-xs text-zinc-500 hover:text-gold-300">
          ← Voltar pro placar
        </Link>
      </form>
    </main>
  );
}
