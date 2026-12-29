import { randomInt } from "crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { sha256 } from "@/lib/auth";
import { ok, fail, handleError, parseBody, clientIp } from "@/lib/api-utils";
import { rateLimit } from "@/lib/ratelimit";
import { audit } from "@/lib/audit";
import { emailConfigured, sendResetCode } from "@/lib/email";

const schema = z.object({ email: z.string().trim().toLowerCase().email() });

export async function POST(req: Request) {
  try {
    const ip = clientIp(req);
    const rl = rateLimit(`forgot:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.ok) return fail(429, `Too many attempts. Please try again in ${rl.retryAfterSec}s.`);

    if (!emailConfigured()) return fail(503, "Password reset by email is not set up on this server.");

    const { email } = await parseBody(req, schema);
    const user = await db.user.findUnique({ where: { email } });

    if (user) {
      const code = String(randomInt(100000, 1000000));
      await db.passwordReset.create({
        data: { userId: user.id, codeHash: sha256(code), expiresAt: new Date(Date.now() + 30 * 60 * 1000) },
      });
      await audit({ userId: user.id, action: "auth.forgot_requested", meta: { ip } });
      if (!(await sendResetCode(email, code))) console.error("[email] reset code could not be sent");
    }
    // Uniform response — never reveal whether the account exists.
    return ok({
      message: "If an account exists for this email, a reset code has been sent.",
    });
  } catch (err) {
    return handleError(err);
  }
}
