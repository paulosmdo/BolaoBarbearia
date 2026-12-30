import { adminOnly, jsonError, parseBody } from "@/lib/api";
import { deletePool, updatePool } from "@/lib/repository";
import { poolInputSchema } from "@/lib/schemas";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = adminOnly(async (req, ctx: Ctx) => {
  const { id } = await ctx.params;
  const input = await parseBody(req, poolInputSchema);
  if (input instanceof Response) return input;
  if (!(await updatePool(id, input))) return jsonError("Bolão não encontrado", 404);
  return Response.json({ id });
});

export const DELETE = adminOnly(async (_req, ctx: Ctx) => {
  const { id } = await ctx.params;
  if (!(await deletePool(id))) return jsonError("Bolão não encontrado", 404);
  return Response.json({ ok: true });
});
