import { db } from "@/lib/db";
import { ok, fail, handleError } from "@/lib/api-utils";
import { symptomById } from "@/lib/clinical/symptoms";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ token: string }> };

// Public, tokenised view of a doctor-ready summary. No login needed — the
// link itself is the consent artefact. Expired/revoked tokens are rejected.
export async function GET(req: Request, ctx: Ctx) {
  try {
    await ensureSeeded();
    const { token } = await ctx.params;
    const link = await db.shareLink.findUnique({
      where: { token },
      include: {
        report: { include: { screening: { include: { triageResults: { orderBy: { createdAt: "desc" }, take: 1 }, familyProfile: true } } } },
        user: { include: { profile: true } },
      },
    });
    if (!link || link.revokedAt || link.expiresAt < new Date()) {
      return fail(410, "This share link has expired or was revoked by the patient.");
    }

    const s = link.report.screening;
    const t = s?.triageResults[0];
    if (!s || !t) return fail(404, "Summary content is no longer available.");

    await db.shareLink.update({ where: { id: link.id }, data: { viewCount: { increment: 1 } } });

    const isFamily = s.subjectType === "family";
    const own = isFamily ? null : link.user.profile;

    const symptomIds: string[] = s.selectedSymptoms ? JSON.parse(s.selectedSymptoms) : [];
    const flags = JSON.parse(t.redFlags) as { emergency: { labelEn: string }[]; urgent: { labelEn: string }[] };

    return ok({
      summary: {
        preparedBy: link.user.name,
        subjectName: s.subjectName ?? link.user.name,
        screeningCode: s.code,
        screeningDate: s.completedAt ?? s.createdAt,
        urgency: t.urgency,
        protocolVersion: t.protocolVersion,
        symptoms: symptomIds.map((id) => symptomById(id)?.nameEn ?? id),
        transcript: s.transcript,
        redFlags: flags.emergency.map((f) => f.labelEn),
        urgentFlags: flags.urgent.map((f) => f.labelEn),
        summaryText: t.summary,
        reasoning: t.reasoning,
        explanations: JSON.parse(t.possibleExplanations),
        recommendedSteps: JSON.parse(t.recommendedSteps),
        patient: {
          age: (isFamily ? s.familyProfile?.age : own?.age) ?? null,
          gender: (isFamily ? s.familyProfile?.gender : own?.gender) ?? null,
          allergies: own?.allergies ?? null,
          medications: own?.currentMedications ?? null,
          conditions: own?.existingConditions ?? null,
        },
      },
      note: "Patient-prepared, patient-reported information via VitalSense. Not a diagnosis or medical certificate.",
    });
  } catch (err) {
    return handleError(err);
  }
}
