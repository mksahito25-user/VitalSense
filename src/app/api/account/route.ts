import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser, verifyPassword, SESSION_COOKIE } from "@/lib/auth";
import { ok, fail, handleError, parseBody } from "@/lib/api-utils";
import { rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

const schema = z.object({ password: z.string().min(1) });

// Permanently removes the account. Related records are deleted by cascade.
export async function DELETE(req: Request) {
  try {
    const user = await requireUser();
    const rl = rateLimit(`delete-account:${user.id}`, 5, 15 * 60 * 1000);
    if (!rl.ok) return fail(429, `Too many attempts. Please try again in ${rl.retryAfterSec}s.`);

    const { password } = await parseBody(req, schema);
    if (!verifyPassword(password, user.passwordHash)) return fail(401, "Password is incorrect.");

    await db.$transaction([
      db.auditLog.deleteMany({ where: { userId: user.id } }),
      db.user.delete({ where: { id: user.id } }),
    ]);
    const res = ok({ deleted: true });
    res.cookies.delete(SESSION_COOKIE);
    return res;
  } catch (err) {
    return handleError(err);
  }
}
