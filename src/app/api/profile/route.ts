import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, handleError, parseBody } from "@/lib/api-utils";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const schema = z.object({
  dateOfBirth: z.string().optional().nullable(),
  age: z.number().int().min(0).max(120).optional().nullable(),
  gender: z.enum(["male", "female", "other", "prefer_not_to_say"]).optional().nullable(),
  city: z.string().max(60).optional().nullable(),
  preferredLanguage: z.enum(["en", "ur", "sd"]).optional(),
  phone: z.string().max(20).optional().nullable(),
  medicalHistory: z.string().max(2000).optional().nullable(),
  existingConditions: z.string().max(500).optional().nullable(),
  allergies: z.string().max(500).optional().nullable(),
  currentMedications: z.string().max(500).optional().nullable(),
  bloodGroup: z.string().max(5).optional().nullable(),
  reminderPreference: z.enum(["none", "daily", "weekly"]).optional(),
  onboardingCompleted: z.boolean().optional(),
});

export async function GET() {
  try {
    const user = await requireUser();
    return ok({ profile: user.profile });
  } catch (err) {
    return handleError(err);
  }
}

export async function PUT(req: Request) {
  try {
    const user = await requireUser();
    const body = await parseBody(req, schema);
    const data: Record<string, unknown> = { ...body };
    if (body.dateOfBirth) data.dateOfBirth = new Date(body.dateOfBirth);
    await db.patientProfile.upsert({
      where: { userId: user.id },
      create: { userId: user.id, ...data },
      update: data,
    });
    await audit({ userId: user.id, action: "profile.update" });
    const profile = await db.patientProfile.findUnique({ where: { userId: user.id } });
    return ok({ profile });
  } catch (err) {
    return handleError(err);
  }
}
