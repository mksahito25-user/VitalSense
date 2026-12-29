import { z } from "zod";
import { db } from "@/lib/db";
import { sha256, hashPassword } from "@/lib/auth";
import { ok, fail, handleError, parseBody, clientIp } from "@/lib/api-utils";
import { rateLimit } from "@/lib/ratelimit";
import { audit } from "@/lib/audit";

const schema = z.object({
  email: z.string().trim().toLowerCase().email(),
  code: z.string().trim().length(6, "Enter the 6-digit code"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export async function POST(req: Request) {
  try {
    const ip = clientIp(req);
    const rl = rateLimit(`reset:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.ok) return fail(429, `Too many attempts. Please try again in ${rl.retryAfterSec}s.`);

    const { email, code, password } = await parseBody(req, schema);
    // Also limit per account, so changing IP cannot be used to guess the code.
    const perAccount = rateLimit(`reset-account:${email}`, 5, 15 * 60 * 1000);
    if (!perAccount.ok) return fail(429, `Too many attempts. Please try again in ${perAccount.retryAfterSec}s.`);

    const user = await db.user.findUnique({ where: { email } });
    if (!user) return fail(400, "Invalid or expired reset code.");

    const reset = await db.passwordReset.findFirst({
      where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    });
    if (!reset || reset.codeHash !== sha256(code)) {
      return fail(400, "Invalid or expired reset code.");
    }

    await db.$transaction([
      db.passwordReset.update({ where: { id: reset.id }, data: { usedAt: new Date() } }),
      db.user.update({ where: { id: user.id }, data: { passwordHash: hashPassword(password) } }),
      db.session.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } }),
    ]);

    await audit({ userId: user.id, action: "auth.password_reset", meta: { ip } });
    return ok({ message: "Password updated. Please log in with your new password." });
  } catch (err) {
    return handleError(err);
  }
}
