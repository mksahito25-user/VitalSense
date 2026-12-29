import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { handleError, fail } from "@/lib/api-utils";
import { buildReportPdf } from "@/lib/pdf";
import { buildReportInput, loadScreeningForReport } from "@/lib/report-data";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const s = await loadScreeningForReport(id, user.id);

    if (!s.triageResults[0]) return fail(409, "Complete the screening first to generate a report.");

    const input = await buildReportInput(s, { ...user, profile: user.profile });
    const bytes = await buildReportPdf(input);

    // Register report so it appears in "My Reports"
    const existing = await db.report.findFirst({
      where: { userId: user.id, screeningId: s.id, type: "screening_report" },
    });
    if (!existing) {
      await db.report.create({
        data: { userId: user.id, screeningId: s.id, type: "screening_report", title: `Screening Report ${s.code}` },
      });
    } else {
      // keep updatedAt fresh
      await db.report.update({ where: { id: existing.id }, data: {} }).catch(() => {});
    }
    await audit({ userId: user.id, action: "report.download", entity: "screening", entityId: s.id });

    return new Response(Buffer.from(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="VitalSense-Report-${s.code}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return handleError(err);
  }
}
