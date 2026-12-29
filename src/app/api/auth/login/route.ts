import { z } from "zod";
import { db } from "@/lib/db";
import { verifyPassword, createSession, sessionCookieOptions, SESSION_COOKIE } from "@/lib/auth";
import { ok, fail, handleError, parseBody, clientIp } from "@/lib/api-utils";
import { rateLimit } from "@/lib/ratelimit";
import { audit } from "@/lib/audit";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address"),
  password: z.string().min(1, "Please enter your password"),
});

export async function POST(req: Request) {
  try {
    const ip = clientIp(req);
    const rl = rateLimit(`login:${ip}`, 12, 15 * 60 * 1000);
    if (!rl.ok) return fail(429, `Too many attempts. Please try again in ${rl.retryAfterSec}s.`);

    const body = await parseBody(req, schema);
    const user = await db.user.findUnique({ where: { email: body.email }, include: { profile: true } });

    // Uniform error message — do not reveal whether the email exists.
    if (!user || !verifyPassword(body.password, user.passwordHash)) {
      await audit({ action: "auth.login_failed", meta: { ip, email: body.email } });
      return fail(401, "Email or password is incorrect.");
    }
    if (!user.isActive) return fail(403, "This account has been deactivated. Please contact support.");

    const { token, expiresAt } = await createSession(user.id, req.headers.get("user-agent") ?? undefined);
    await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    const res = ok({
      user: { id: user.id, name: user.name, email: user.email },
      onboardingCompleted: user.profile?.onboardingCompleted ?? false,
      next: user.profile?.onboardingCompleted ? "dashboard" : "onboarding",
    });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));
    await audit({ userId: user.id, action: "auth.login", meta: { ip } });
    return res;
  } catch (err) {
    return handleError(err);
  }
}
