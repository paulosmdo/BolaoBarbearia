import { connection } from "next/server";
import { getAppState } from "@/lib/repository";

export async function GET() {
  await connection();
  const state = await getAppState();
  return Response.json(state, { headers: { "Cache-Control": "no-store" } });
}
