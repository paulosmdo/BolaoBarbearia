import { z } from "zod";
import { isAdminRequest, unauthorized } from "./auth";
import { zodMessage } from "./schemas";

export function jsonError(message: string, status = 400): Response {
  return Response.json({ error: message }, { status });
}

/** Lê e valida o corpo JSON. Retorna os dados ou uma Response de erro. */
export async function parseBody<S extends z.ZodType>(req: Request, schema: S): Promise<z.infer<S> | Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("JSON inválido");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError(zodMessage(parsed.error));
  return parsed.data;
}

/** Envolve um handler de escrita: exige sessão de admin e transforma exceções em 500. */
export function adminOnly<A extends unknown[]>(handler: (req: Request, ...rest: A) => Promise<Response>) {
  return async (req: Request, ...rest: A): Promise<Response> => {
    if (!(await isAdminRequest(req))) return unauthorized();
    try {
      return await handler(req, ...rest);
    } catch (err) {
      console.error(err);
      return jsonError(err instanceof Error ? err.message : "Erro interno", 500);
    }
  };
}
