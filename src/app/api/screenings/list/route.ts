import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, handleError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const q = url.searchParams.get("q")?.trim() ?? "";
    const limit = Math.min(100, Number(url.searchParams.get("limit") ?? 50));

    const screenings = await db.screening.findMany({
      where: {
        userId: user.id,
        ...(q ? { OR: [{ code: { contains: q, mode: "insensitive" as const } }, { transcript: { contains: q, mode: "insensitive" as const } }, { subjectName: { contains: q, mode: "insensitive" as const } }] } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        triageResults: { orderBy: { createdAt: "desc" }, take: 1 },
        followUps: { orderBy: { createdAt: "desc" }, take: 1 },
        reports: { select: { id: true, type: true, title: true, createdAt: true } },
      },
    });

    return ok({
      screenings: screenings.map((s) => ({
        id: s.id,
        code: s.code,
        method: s.method,
        status: s.status,
        subjectName: s.subjectName,
        subjectType: s.subjectType,
        createdAt: s.createdAt,
        completedAt: s.completedAt,
        selectedSymptoms: s.selectedSymptoms ? JSON.parse(s.selectedSymptoms) : [],
        urgency: s.triageResults[0]?.urgency ?? null,
        lastFollowUp: s.followUps[0] ? { status: s.followUps[0].status, createdAt: s.followUps[0].createdAt } : null,
        reports: s.reports,
      })),
    });
  } catch (err) {
    return handleError(err);
  }
}
