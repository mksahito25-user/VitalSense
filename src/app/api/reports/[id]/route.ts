import { db } from "@/lib/db";
import { requireUser, HttpError } from "@/lib/auth";
import { ok, handleError } from "@/lib/api-utils";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// Patients may delete their own records (data management right).
export async function DELETE(req: Request, ctx: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const report = await db.report.findFirst({ where: { id, userId: user.id } });
    if (!report) throw new HttpError(404, "Report not found.");
    await db.shareLink.updateMany({ where: { reportId: report.id }, data: { revokedAt: new Date() } });
    await db.report.delete({ where: { id: report.id } });
    await audit({ userId: user.id, action: "report.delete", entityId: id });
    return ok({ deleted: true });
  } catch (err) {
    return handleError(err);
  }
}

// Revoke all active share links for this report.
export async function POST(req: Request, ctx: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const report = await db.report.findFirst({ where: { id, userId: user.id } });
    if (!report) throw new HttpError(404, "Report not found.");
    await db.shareLink.updateMany({ where: { reportId: report.id, revokedAt: null }, data: { revokedAt: new Date() } });
    await audit({ userId: user.id, action: "share.revoke_all", entityId: id });
    return ok({ revoked: true });
  } catch (err) {
    return handleError(err);
  }
}
