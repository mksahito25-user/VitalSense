import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, fail, handleError, parseBody } from "@/lib/api-utils";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const createSchema = z.object({
  name: z.string().trim().min(1).max(120),
  dose: z.string().trim().max(80).optional(),
  times: z.array(z.string().regex(TIME)).min(1).max(6),
});

const updateSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(120).optional(),
  dose: z.string().trim().max(80).optional(),
  times: z.array(z.string().regex(TIME)).min(1).max(6).optional(),
  active: z.boolean().optional(),
});

function localDay(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const asked = new URL(req.url).searchParams.get("day");
    const today = asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : localDay();
    const meds = await db.medication.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      include: { logs: { where: { day: today } } },
    });
    // last 7 days of logs for the streak + adherence dots
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const logs = await db.medicationLog.findMany({
      where: { userId: user.id, day: { gte: localDay(weekAgo) } },
      orderBy: { loggedAt: "asc" },
    });
    return ok({ medications: meds, logs });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await parseBody(req, createSchema);
    const row = await db.medication.create({
      data: { userId: user.id, name: body.name, dose: body.dose ?? null, times: JSON.stringify(body.times) },
    });
    await audit({ userId: user.id, action: "medication.create", entityId: row.id });
    return ok({ medication: { ...row, times: body.times, logs: [] } });
  } catch (err) {
    return handleError(err);
  }
}

export async function PUT(req: Request) {
  try {
    const user = await requireUser();
    const body = await parseBody(req, updateSchema);
    const row = await db.medication.findFirst({ where: { id: body.id, userId: user.id } });
    if (!row) return fail(404, "Medicine not found.");
    const updated = await db.medication.update({
      where: { id: row.id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.dose !== undefined ? { dose: body.dose } : {}),
        ...(body.times !== undefined ? { times: JSON.stringify(body.times) } : {}),
        ...(body.active !== undefined ? { active: body.active } : {}),
      },
    });
    await audit({ userId: user.id, action: "medication.update", entityId: row.id });
    return ok({ medication: updated });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireUser();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) return fail(400, "Missing id.");
    const row = await db.medication.findFirst({ where: { id, userId: user.id } });
    if (!row) return fail(404, "Medicine not found.");
    await db.medication.delete({ where: { id } });
    await audit({ userId: user.id, action: "medication.delete", entityId: id });
    return ok({ deleted: true });
  } catch (err) {
    return handleError(err);
  }
}
