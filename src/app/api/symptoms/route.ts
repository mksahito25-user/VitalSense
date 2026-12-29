import { ok, handleError } from "@/lib/api-utils";
import { ensureSeeded } from "@/lib/seed";
import { SYMPTOMS, SYMPTOM_CATALOG_VERSION } from "@/lib/clinical/symptoms";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSeeded();
    return ok({ symptoms: SYMPTOMS, catalogVersion: SYMPTOM_CATALOG_VERSION });
  } catch (err) {
    return handleError(err);
  }
}
