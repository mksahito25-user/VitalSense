import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, fail, handleError, parseBody } from "@/lib/api-utils";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  relationship: z.enum(["spouse", "child", "parent", "sibling", "other"]),
  age: z.number().int().min(0).max(120).optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  notes: z.string().max(500).optional(),
  accessLevel: z.enum(["owner_only", "shared_with_consent"]).default("owner_only"),
});

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db.familyProfile.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } });
    return ok({ familyProfiles: rows });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await parseBody(req, createSchema);
    const row = await db.familyProfile.create({ data: { userId: user.id, ...body } });
    await audit({ userId: user.id, action: "family_profile.create", entityId: row.id });
    return ok({ familyProfile: row });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireUser();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) return fail(400, "Missing id.");
    const row = await db.familyProfile.findFirst({ where: { id, userId: user.id } });
    if (!row) return fail(404, "Family profile not found.");
    await db.familyProfile.delete({ where: { id } });
    await audit({ userId: user.id, action: "family_profile.delete", entityId: id });
    return ok({ deleted: true });
  } catch (err) {
    return handleError(err);
  }
}
