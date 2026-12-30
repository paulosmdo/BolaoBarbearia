import { ADMIN_COOKIE, SESSION_SECONDS, checkPassword, createSessionToken, isAuthConfigured } from "@/lib/auth";
import { jsonError } from "@/lib/api";

export async function POST(req: Request) {
  if (!isAuthConfigured()) {
    return jsonError("ADMIN_PASSWORD não está configurada no servidor. Veja o README.", 503);
  }
  const body = (await req.json().catch(() => ({}))) as { password?: unknown };
  const password = typeof body.password === "string" ? body.password : "";
  if (!(await checkPassword(password))) {
    // Freio simples contra força bruta.
    await new Promise((r) => setTimeout(r, 800));
    return jsonError("Senha errada, parceiro. Volta pra cadeira! 💈", 401);
  }
  const res = Response.json({ ok: true });
  const cookie = [
    `${ADMIN_COOKIE}=${encodeURIComponent(await createSessionToken())}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_SECONDS}`,
    process.env.NODE_ENV === "production" ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
  res.headers.append("Set-Cookie", cookie);
  return res;
}
