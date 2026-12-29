import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, fail, handleError, parseBody } from "@/lib/api-utils";
import { audit } from "@/lib/audit";
import { plausible, readingAdvice, type VitalKind } from "@/lib/clinical/vitals";

export const dynamic = "force-dynamic";

const KINDS = ["bp", "sugar", "weight", "temp", "pulse"] as const;

const addSchema = z.object({
  kind: z.enum(KINDS),
  sys: z.number().min(60).max(260).optional(),
  dia: z.number().min(30).max(180).optional(),
  value: z.number().min(0).max(10000).optional(),
  state: z.enum(["fasting", "random", "post_meal"]).optional(),
  note: z.string().max(300).optional(),
  takenAt: z.string().datetime().optional(),
});

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const kind = url.searchParams.get("kind");
    const limit = Math.min(Number(url.searchParams.get("limit") ?? 60) || 60, 200);
    const rows = await db.vitalReading.findMany({
      where: { userId: user.id, ...(kind ? { kind } : {}) },
      orderBy: { takenAt: "desc" },
      take: limit,
    });
    return ok({ readings: rows });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await parseBody(req, addSchema);
    const kind = body.kind as VitalKind;

    if (kind === "bp" && (body.sys === undefined || body.dia === undefined)) {
      return fail(400, "Blood pressure needs both numbers.");
    }
    if (kind !== "bp" && body.value === undefined) {
      return fail(400, "A reading value is required.");
    }

    const input = { kind, sys: body.sys, dia: body.dia, value: body.value, state: body.state };
    if (!plausible(input)) return fail(400, "That reading looks unlikely. Please double check.");

    const { zone, advice } = readingAdvice(input);
    const row = await db.vitalReading.create({
      data: {
        userId: user.id,
        kind,
        sys: body.sys ?? null,
        dia: body.dia ?? null,
        value: body.value ?? null,
        state: body.state ?? null,
        stage: zone.key,
        note: body.note ?? null,
        ...(body.takenAt ? { takenAt: new Date(body.takenAt) } : {}),
      },
    });
    await audit({ userId: user.id, action: "vital.create", entityId: row.id });
    return ok({ reading: row, zone, advice });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireUser();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) return fail(400, "Missing id.");
    const row = await db.vitalReading.findFirst({ where: { id, userId: user.id } });
    if (!row) return fail(404, "Reading not found.");
    await db.vitalReading.delete({ where: { id } });
    await audit({ userId: user.id, action: "vital.delete", entityId: id });
    return ok({ deleted: true });
  } catch (err) {
    return handleError(err);
  }
}
