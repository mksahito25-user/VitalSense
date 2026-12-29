import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, handleError, parseBody } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

const schema = z.object({
  contacts: z.array(z.object({
    name: z.string().trim().min(2).max(80),
    phone: z.string().trim().min(4).max(20),
    relationship: z.string().max(40).optional(),
    isPrimary: z.boolean().default(false),
  })).max(5),
});

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db.emergencyContact.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } });
    return ok({ contacts: rows });
  } catch (err) {
    return handleError(err);
  }
}

export async function PUT(req: Request) {
  try {
    const user = await requireUser();
    const body = await parseBody(req, schema);
    await db.$transaction([
      db.emergencyContact.deleteMany({ where: { userId: user.id } }),
      db.emergencyContact.createMany({ data: body.contacts.map((c) => ({ ...c, userId: user.id })) }),
    ]);
    const rows = await db.emergencyContact.findMany({ where: { userId: user.id } });
    return ok({ contacts: rows });
  } catch (err) {
    return handleError(err);
  }
}
