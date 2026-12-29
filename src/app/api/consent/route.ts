import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ok, handleError, parseBody, clientIp } from "@/lib/api-utils";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const schema = z.object({
  type: z.enum(["terms", "privacy", "health_data", "location", "ai_processing"]),
  granted: z.boolean(),
  version: z.string().default("1.0"),
});

export async function GET() {
  try {
    const user = await requireUser();
    const rows = await db.consentRecord.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
    const latest: Record<string, boolean> = {};
    for (const r of rows) if (!(r.type in latest)) latest[r.type] = r.granted;
    return ok({ latest, history: rows.slice(0, 20) });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await parseBody(req, schema);
    await db.consentRecord.create({
      data: { userId: user.id, type: body.type, granted: body.granted, version: body.version, ipAddress: clientIp(req) },
    });
    await audit({ userId: user.id, action: "consent.record", meta: { type: body.type, granted: body.granted } });
    return ok({ recorded: true });
  } catch (err) {
    return handleError(err);
  }
}
