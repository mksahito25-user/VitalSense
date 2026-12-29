import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, fail, handleError, parseBody } from "@/lib/api-utils";
import { randomBytes } from "crypto";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const schema = z.object({
  revoke: z.boolean().optional(),
  token: z.string().max(64).optional(),
  hours: z.number().int().min(1).max(168).default(72),
});

// Create (or revoke) a time-limited, tokenised share link for the doctor-ready
// summary. Sharing is always explicit patient action = explicit consent.
export async function POST(req: Request, ctx: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const body = await parseBody(req, schema);

    const s = await db.screening.findFirst({
      where: { id, userId: user.id },
      include: { triageResults: { take: 1 } },
    });
    if (!s) return fail(404, "Screening not found.");
    if (!s.triageResults[0]) return fail(409, "Complete the screening first.");

    let report = await db.report.findFirst({ where: { userId: user.id, screeningId: s.id, type: "doctor_summary" } });
    if (!report) {
      report = await db.report.create({
        data: { userId: user.id, screeningId: s.id, type: "doctor_summary", title: `Doctor Summary ${s.code}` },
      });
    }

    if (body.revoke) {
      const { token } = body;
      await db.shareLink.updateMany({
        where: token ? { token, userId: user.id } : { reportId: report.id, userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await audit({ userId: user.id, action: "share.revoke", entity: "report", entityId: report.id });
      return ok({ revoked: true });
    }

    const token = randomBytes(16).toString("hex");
    const expiresAt = new Date(Date.now() + body.hours * 60 * 60 * 1000);
    const link = await db.shareLink.create({
      data: { token, reportId: report.id, userId: user.id, kind: "doctor_summary", expiresAt },
    });
    await audit({ userId: user.id, action: "share.create", entity: "report", entityId: report.id, meta: { hours: body.hours } });

    return ok({
      share: { token: link.token, expiresAt, url: `/#/share/${link.token}` },
      note: "Anyone with this link can view the summary until it expires. Revoke it anytime from My Reports.",
    });
  } catch (err) {
    return handleError(err);
  }
}
