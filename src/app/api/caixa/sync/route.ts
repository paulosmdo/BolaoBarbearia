import { adminOnly } from "@/lib/api";
import { fetchMegaSena } from "@/lib/caixa";
import { saveResult } from "@/lib/repository";

/**
 * POST { contest?: number | null, save?: boolean }
 * Busca o resultado no servidor (sem CORS), com fallback entre as APIs.
 * Com save=true já grava; senão só devolve para revisão no /admin.
 */
export const POST = adminOnly(async (req) => {
  const body = (await req.json().catch(() => ({}))) as { contest?: unknown; save?: unknown };
  const contest = Number.isInteger(body.contest) && (body.contest as number) > 0 ? (body.contest as number) : null;
  const { result, attempts } = await fetchMegaSena(contest);
  if (!result) {
    return Response.json(
      { error: "Nenhuma fonte retornou o resultado. A Caixa pode estar congestionada ou o sorteio ainda não aconteceu.", attempts },
      { status: 502 },
    );
  }
  let saved = null;
  if (body.save === true) {
    saved = await saveResult({
      contest: result.contest || contest || 0,
      numbers: result.numbers,
      prizes: result.prizes,
      drawDate: result.drawDate,
      source: result.source,
    });
  }
  return Response.json({ result, saved, attempts });
});
