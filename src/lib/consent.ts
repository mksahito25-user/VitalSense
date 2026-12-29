import { db } from "@/lib/db";

/** AI processing is opt-in: without a recorded consent, patient text never leaves the server. */
export async function hasAiConsent(userId: string): Promise<boolean> {
  const latest = await db.consentRecord.findFirst({
    where: { userId, type: "ai_processing" },
    orderBy: { createdAt: "desc" },
  });
  return latest?.granted === true;
}
