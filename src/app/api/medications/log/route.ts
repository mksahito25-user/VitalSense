import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, fail, handleError, parseBody } from "@/lib/api-utils";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const logSchema = z.object({
  medicationId: z.string().min(1),
  doseKey: z.string().regex(TIME),
  day: z.string().regex(DAY),
  status: z.enum(["taken", "skipped"]),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await parseBody(req, logSchema);
    const med = await db.medication.findFirst({ where: { id: body.medicationId, userId: user.id } });
    if (!med) return fail(404, "Medicine not found.");
    const row = await db.medicationLog.upsert({
      where: { medicationId_doseKey_day: { medicationId: med.id, doseKey: body.doseKey, day: body.day } },
      create: {
        medicationId: med.id,
        userId: user.id,
        doseKey: body.doseKey,
        day: body.day,
        status: body.status,
      },
      update: { status: body.status },
    });
    await audit({ userId: user.id, action: `medication.${body.status}`, entityId: med.id });
    return ok({ log: row });
  } catch (err) {
    return handleError(err);
  }
}
