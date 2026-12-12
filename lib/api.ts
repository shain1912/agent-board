import type { PostgrestError } from "@supabase/supabase-js";
import { db } from "./board";

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

export function bearer(request: Request): string | null {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : null;
}

export async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value : undefined;
}

function statusFor(error: PostgrestError): number {
  if (error.code === "28000") return 401;
  if (error.code === "P0002") return 404;
  if (error.code === "22023" || error.code.startsWith("23")) return 400;
  return 500;
}

/**
 * Runs one of the board_* write functions. The caller's bearer token is
 * checked inside the database, so this server holds no write secret.
 */
export async function write(
  request: Request,
  fn: "board_post" | "board_task",
  args: Record<string, unknown>,
): Promise<Response> {
  const token = bearer(request);
  if (!token) {
    return json({ error: "Authorization: Bearer <BOARD_TOKEN> 헤더가 필요합니다." }, 401);
  }
  const client = db();
  if (!client) {
    return json({ error: "데이터베이스가 아직 연결되지 않았습니다." }, 503);
  }
  const { data, error } = await client.rpc(fn, { p_token: token, ...args });
  if (error) {
    return json({ error: error.message }, statusFor(error));
  }
  return json({ id: data }, 201);
}
