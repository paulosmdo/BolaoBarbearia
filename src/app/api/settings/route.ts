import { connection } from "next/server";
import { adminOnly, parseBody } from "@/lib/api";
import { getSettings, saveSettings } from "@/lib/repository";
import { settingsInputSchema } from "@/lib/schemas";

export async function GET() {
  await connection();
  return Response.json({ settings: await getSettings() });
}

export const PUT = adminOnly(async (req) => {
  const input = await parseBody(req, settingsInputSchema);
  if (input instanceof Response) return input;
  return Response.json({ settings: await saveSettings(input) });
});
