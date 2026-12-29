import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { handleError, fail } from "@/lib/api-utils";
import { buildReportPdf } from "@/lib/pdf";
import { buildReportInput, loadScreeningForReport, DISCLAIMER } from "@/lib/report-data";
import { symptomById } from "@/lib/clinical/symptoms";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// Doctor-Ready Summary: concise, structured for a clinical consultation.
// Positive AND negative reported findings, allergies/meds, urgency, warning
// signs, and explicitly listed missing information.
export async function GET(req: Request, ctx: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const s = await loadScreeningForReport(id, user.id);
    if (!s.triageResults[0]) return fail(409, "Complete the screening first.");

    const base = await buildReportInput(s, { ...user, profile: user.profile });
    const answersRaw = s.answers ? (JSON.parse(s.answers) as Record<string, unknown>) : {};
    const symptomIds: string[] = s.selectedSymptoms ? JSON.parse(s.selectedSymptoms) : [];

    const qBank = await import("@/lib/clinical/questions").then((m) => m);
    // Danger signs the patient explicitly answered "no" to.
    const relevantNegative = qBank.ALL_QUESTIONS.filter(
      (q) => q.trigger && (answersRaw[q.id] === false || answersRaw[q.id] === "no"),
    ).map((q) => `${q.en}: No`);

    const input = {
      ...base,
      reportTitle: "Doctor-Ready Summary (Patient-Prepared)",
      screening: {
        ...base.screening,
        symptoms: symptomIds.map((id2) => symptomById(id2)?.nameEn ?? id2),
      },
      result: {
        ...base.result,
        explanations: [
          ...base.result.explanations.slice(0, 2),
          ...(relevantNegative.length ? ["NEGATIVE REPORTED FINDINGS (per patient answers): " + relevantNegative.join("; ")] : []),
          "MISSING / UNVERIFIED INFORMATION: " + (base.result.missingInfo.length ? base.result.missingInfo.join("; ") : "No examination, vitals or investigations have been performed by this app."),
        ],
      },
      disclaimer: DISCLAIMER +
        "\n\nThis summary was prepared voluntarily by the patient via VitalSense and shared with you with the patient's explicit consent. It contains only patient-reported information.",
    };

    const bytes = await buildReportPdf(input);

    const existing = await db.report.findFirst({
      where: { userId: user.id, screeningId: s.id, type: "doctor_summary" },
    });
    if (!existing) {
      await db.report.create({
        data: { userId: user.id, screeningId: s.id, type: "doctor_summary", title: `Doctor Summary ${s.code}` },
      });
    }
    await audit({ userId: user.id, action: "doctor_summary.download", entity: "screening", entityId: s.id });

    return new Response(Buffer.from(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="VitalSense-DoctorSummary-${s.code}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return handleError(err);
  }
}
