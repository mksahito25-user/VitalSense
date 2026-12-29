import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword, createSession, sessionCookieOptions, SESSION_COOKIE } from "@/lib/auth";
import { ok, fail, handleError, parseBody, clientIp } from "@/lib/api-utils";
import { rateLimit } from "@/lib/ratelimit";
import { audit } from "@/lib/audit";

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(80),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  // confirmPassword kept optional purely for backward compatibility with old clients
  confirmPassword: z.string().optional(),
  language: z.enum(["en", "ur", "sd"]).default("en"),
});

export async function POST(req: Request) {
  try {
    const ip = clientIp(req);
    const rl = rateLimit(`register:${ip}`, 8, 15 * 60 * 1000);
    if (!rl.ok) return fail(429, `Too many attempts. Please try again in ${rl.retryAfterSec}s.`);

    const body = await parseBody(req, schema);

    const existing = await db.user.findUnique({ where: { email: body.email } });
    if (existing) return fail(409, "An account with this email already exists. Please log in.");

    const user = await db.user.create({
      data: {
        email: body.email,
        name: body.name,
        passwordHash: hashPassword(body.password),
        profile: { create: { preferredLanguage: body.language } },
      },
    });

    const { token, expiresAt } = await createSession(user.id, req.headers.get("user-agent") ?? undefined);
    const res = ok({
      user: { id: user.id, name: user.name, email: user.email },
      next: "onboarding",
    });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));
    await audit({ userId: user.id, action: "auth.register", entity: "user", entityId: user.id, meta: { ip } });
    return res;
  } catch (err) {
    return handleError(err);
  }
}
