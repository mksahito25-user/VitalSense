import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { HttpError } from "@/lib/auth";

export function ok<T>(data: T, init?: number) {
  return NextResponse.json({ ok: true, ...(data as object) }, { status: init ?? 200 });
}

export function fail(status: number, message: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

export function handleError(err: unknown) {
  if (err instanceof HttpError) return fail(err.status, err.message);
  if (err instanceof ZodError) {
    const first = err.issues[0];
    return fail(400, first ? `${first.path.join(".") || "input"}: ${first.message}` : "Invalid input.");
  }
  console.error("[api:error]", err);
  // Secure error handling: never leak internals to the client.
  return fail(500, "Something went wrong on our side. Please try again.");
}

export async function parseBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, "Request body must be valid JSON.");
  }
  return schema.parse(raw);
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return "local";
}
