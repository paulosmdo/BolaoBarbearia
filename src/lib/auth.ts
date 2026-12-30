/**
 * Autenticação simples do /admin: senha em ADMIN_PASSWORD + cookie httpOnly assinado (HMAC-SHA256).
 * Usa só Web Crypto, então roda tanto no proxy quanto nas rotas de API.
 */
export const ADMIN_COOKIE = "bolao_admin";
export const SESSION_SECONDS = 60 * 60 * 24 * 7; // 7 dias

const encoder = new TextEncoder();

function secret(): string | null {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return null;
  // AUTH_SECRET opcional: trocar invalida todas as sessões sem trocar a senha.
  return `${password}::${process.env.AUTH_SECRET ?? "bolao-barbearia"}`;
}

export function isAuthConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD);
}

function toBase64Url(buf: ArrayBuffer): string {
  let s = "";
  for (const b of new Uint8Array(buf)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(key: string, data: string): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey("raw", encoder.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toBase64Url(await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(data)));
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Compara a senha digitada com ADMIN_PASSWORD em tempo constante. */
export async function checkPassword(candidate: string): Promise<boolean> {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return false;
  const [a, b] = await Promise.all([hmac("pw-check", candidate), hmac("pw-check", password)]);
  return safeEqual(a, b);
}

export async function createSessionToken(): Promise<string> {
  const key = secret();
  if (!key) throw new Error("ADMIN_PASSWORD não configurada");
  const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  return `${exp}.${await hmac(key, `admin:${exp}`)}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<boolean> {
  const key = secret();
  if (!key || !token) return false;
  const [expStr, sig] = token.split(".");
  const exp = Number(expStr);
  if (!sig || !Number.isFinite(exp) || exp < Date.now() / 1000) return false;
  return safeEqual(sig, await hmac(key, `admin:${exp}`));
}

/** Para Route Handlers: lê o cookie da requisição. */
export async function isAdminRequest(req: Request & { cookies?: { get(name: string): { value: string } | undefined } }): Promise<boolean> {
  const fromCookieStore = req.cookies?.get(ADMIN_COOKIE)?.value;
  if (fromCookieStore) return verifySessionToken(fromCookieStore);
  const header = req.headers.get("cookie") ?? "";
  const match = header.split(/;\s*/).find((c) => c.startsWith(`${ADMIN_COOKIE}=`));
  return verifySessionToken(match ? decodeURIComponent(match.slice(ADMIN_COOKIE.length + 1)) : null);
}

export function unauthorized(): Response {
  return Response.json({ error: "Acesso negado. Faça login no /admin." }, { status: 401 });
}
