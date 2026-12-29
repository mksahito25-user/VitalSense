import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, handleError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const type = url.searchParams.get("type");
    const rows = await db.report.findMany({
      where: { userId: user.id, ...(type ? { type } : {}) },
      orderBy: { createdAt: "desc" },
      include: {
        screening: { select: { code: true, id: true } },
        shareLinks: { where: { revokedAt: null, expiresAt: { gt: new Date() } }, select: { token: true, expiresAt: true, kind: true } },
      },
    });
    return ok({
      reports: rows.map((r) => ({
        id: r.id,
        type: r.type,
        title: r.title,
        screeningId: r.screeningId,
        screeningCode: r.screening?.code ?? null,
        createdAt: r.createdAt,
        activeShares: r.shareLinks.map((s) => ({ token: s.token, expiresAt: s.expiresAt, url: `/#/share/${s.token}` })),
      })),
    });
  } catch (err) {
    return handleError(err);
  }
}
