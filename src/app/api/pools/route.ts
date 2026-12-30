import { connection } from "next/server";
import { adminOnly, parseBody } from "@/lib/api";
import { createPool, listPools } from "@/lib/repository";
import { poolInputSchema } from "@/lib/schemas";

export async function GET() {
  await connection();
  return Response.json({ pools: await listPools() });
}

export const POST = adminOnly(async (req) => {
  const input = await parseBody(req, poolInputSchema);
  if (input instanceof Response) return input;
  const id = await createPool(input);
  return Response.json({ id }, { status: 201 });
});
