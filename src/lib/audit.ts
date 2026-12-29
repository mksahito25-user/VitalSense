import { db } from "@/lib/db";

export async function audit(opts: {
  userId?: string | null;
  action: string;
  entity?: string;
  entityId?: string;
  meta?: Record<string, unknown>;
}) {
  try {
    await db.auditLog.create({
      data: {
        userId: opts.userId ?? undefined,
        action: opts.action,
        entity: opts.entity,
        entityId: opts.entityId,
        meta: opts.meta ? JSON.stringify(sanitize(opts.meta)) : undefined,
      },
    });
  } catch {
    // never break the request path because of audit failures
  }
}

function sanitize(value: unknown): unknown {
  const REDACTED = "[redacted]";
  if (typeof value === "string") {
    return /password|token|secret|codeHash/i.test(value) ? REDACTED : value.slice(0, 500);
  }
  if (Array.isArray(value)) return value.map(sanitize);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = /password|token|secret/i.test(k) ? REDACTED : sanitize(v);
    }
    return out;
  }
  return value;
}
