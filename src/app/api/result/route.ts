import { connection } from "next/server";
import { adminOnly, parseBody } from "@/lib/api";
import { clearResult, getResult, saveResult } from "@/lib/repository";
import { resultInputSchema } from "@/lib/schemas";

export async function GET() {
  await connection();
  return Response.json({ result: await getResult() });
}

export const PUT = adminOnly(async (req) => {
  const input = await parseBody(req, resultInputSchema);
  if (input instanceof Response) return input;
  return Response.json({ result: await saveResult(input) });
});

export const DELETE = adminOnly(async () => {
  await clearResult();
  return Response.json({ ok: true });
});
