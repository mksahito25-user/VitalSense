import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser, HttpError } from "@/lib/auth";
import { ok, handleError, parseBody } from "@/lib/api-utils";
import { followUpSafety } from "@/lib/clinical/triage";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const schema = z.object({
  status: z.enum(["improving", "unchanged", "worsening", "tired", "new_symptoms"]),
  newSymptoms: z.array(z.string()).max(10).default([]),
  severityScore: z.number().int().min(1).max(10).optional(),
  notes: z.string().max(1000).optional(),
});

export async function POST(req: Request, ctx: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const s = await db.screening.findFirst({ where: { id, userId: user.id } });
    if (!s) throw new HttpError(404, "Screening not found.");

    const body = await parseBody(req, schema);
    const safety = followUpSafety(body.status, body.newSymptoms, body.severityScore ?? null);

    const fu = await db.followUp.create({
      data: {
        screeningId: s.id,
        userId: user.id,
        status: body.status,
        newSymptoms: body.newSymptoms.length ? JSON.stringify(body.newSymptoms) : undefined,
        severityScore: body.severityScore,
        notes: body.notes,
        autoAssessment: JSON.stringify({ escalate: safety.escalate, notes: safety.notes }),
      },
    });
    await audit({ userId: user.id, action: "followup.create", entityId: fu.id, meta: { status: body.status } });

    return ok({
      followUp: { id: fu.id, status: fu.status, createdAt: fu.createdAt },
      safety,
      safetyNote:
        "Follow-up tracking supports monitoring only. It can never replace urgent medical assessment. If symptoms are severe or worsening fast, seek care now.",
    });
  } catch (err) {
    return handleError(err);
  }
}

export async function GET(req: Request, ctx: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const s = await db.screening.findFirst({ where: { id, userId: user.id } });
    if (!s) throw new HttpError(404, "Screening not found.");
    const rows = await db.followUp.findMany({ where: { screeningId: s.id }, orderBy: { createdAt: "asc" } });
    return ok({
      followUps: rows.map((f) => ({
        id: f.id, status: f.status, severityScore: f.severityScore, notes: f.notes,
        newSymptoms: f.newSymptoms ? JSON.parse(f.newSymptoms) : [],
        autoAssessment: f.autoAssessment ? JSON.parse(f.autoAssessment) : null,
        createdAt: f.createdAt,
      })),
    });
  } catch (err) {
    return handleError(err);
  }
}
