import { z } from "zod";
import { db } from "@/lib/db";
import { hasAiConsent } from "@/lib/consent";
import { requireUser } from "@/lib/auth";
import { ok, fail, handleError, parseBody } from "@/lib/api-utils";
import { rateLimit } from "@/lib/ratelimit";
import { audit } from "@/lib/audit";
import { extractSymptoms, generateChatReply, type Lang } from "@/lib/ai/pipeline";
import { runRedFlagRules } from "@/lib/clinical/redflags";
import { buildFollowUpPlan, type Question } from "@/lib/clinical/questions";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

const schema = z.object({
  method: z.enum(["voice", "text", "checklist"]),
  language: z.enum(["en", "ur", "sd"]).default("en"),
  message: z.string().trim().max(4000).optional(),
  transcript: z.string().trim().max(4000).optional(),
  selectedSymptoms: z.array(z.string()).max(20).optional(),
  bodyRegions: z.array(z.string()).max(10).optional(),
  familyProfileId: z.string().optional(),
  subjectName: z.string().max(80).optional(),
});

function redFlagCheck(text: string | undefined, symptoms: string[], answers: Record<string, unknown>, age?: number | null, isPregnant?: boolean, conditions: string[] = []) {
  const flags = runRedFlagRules({ text, symptoms, answers, age, isPregnant, hasConditions: conditions });
  return flags.map((f) => ({ key: f.key, labelEn: f.labelEn, rationaleEn: f.rationaleEn }));
}

function publicQuestions(qs: Question[]) {
  return qs.map((q) => ({ id: q.id, type: q.type, en: q.en, ur: q.ur, sd: q.sd, options: q.options, min: q.min, max: q.max, optional: q.optional }));
}

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const user = await requireUser();
    const allowAi = await hasAiConsent(user.id);
    const rl = rateLimit(`screening:create:${user.id}`, 20, 10 * 60 * 1000);
    if (!rl.ok) return fail(429, `Too many screenings started. Please wait ${rl.retryAfterSec}s.`);

    const body = await parseBody(req, schema);
    const initialText = body.message ?? body.transcript ?? "";

    // family subject handling
    let familyProfileId: string | undefined;
    let age: number | null = user.profile?.age ?? null;
    let gender: string | null = user.profile?.gender ?? null;
    if (body.familyProfileId) {
      const fp = await db.familyProfile.findFirst({ where: { id: body.familyProfileId, userId: user.id } });
      if (!fp) return fail(404, "Family profile not found.");
      familyProfileId = fp.id;
      age = fp.age;
      gender = fp.gender;
    }

    const code = `VS-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const extraction = initialText ? await extractSymptoms(initialText, body.language as Lang, allowAi) : null;

    const symptoms = Array.from(new Set([...(body.selectedSymptoms ?? []), ...(extraction?.symptoms ?? [])]));

    const screening = await db.screening.create({
      data: {
        code,
        userId: user.id,
        familyProfileId,
        subjectType: familyProfileId ? "family" : "self",
        subjectName: body.subjectName,
        method: body.method,
        language: body.language,
        transcript: body.transcript ?? (body.method === "text" ? initialText : undefined),
        messages: initialText ? JSON.stringify([{ role: "user", content: initialText, at: new Date().toISOString() }]) : undefined,
        extracted: extraction ? JSON.stringify(extraction) : undefined,
        selectedSymptoms: symptoms.length ? JSON.stringify(symptoms) : undefined,
        bodyRegions: body.bodyRegions?.length ? JSON.stringify(body.bodyRegions) : undefined,
      },
    });

    const emergency = redFlagCheck(initialText || undefined, symptoms, {}, age, undefined);

    const plan = buildFollowUpPlan(symptoms, {}, { age, gender });
    const nextBatch = plan.questions.slice(0, 3);

    let chatReply: string | null = null;
    if (body.method === "text") {
      const pendingEn = nextBatch[0]?.en ?? null;
      const reply = await generateChatReply(
        [{ role: "user", content: initialText }],
        pendingEn,
        body.language as Lang, allowAi);
      chatReply = reply.reply;
      await db.screening.update({
        where: { id: screening.id },
        data: { messages: JSON.stringify([
          { role: "user", content: initialText, at: new Date().toISOString() },
          { role: "assistant", content: reply.reply, at: new Date().toISOString() },
        ]) },
      });
    }

    await audit({ userId: user.id, action: "screening.create", entity: "screening", entityId: screening.id, meta: { method: body.method, emergency: emergency.length > 0 } });

    return ok({
      screening: { id: screening.id, code: screening.code, method: screening.method, language: screening.language, status: screening.status },
      extraction,
      emergency: { triggered: emergency.length > 0, flags: emergency },
      followUps: publicQuestions(nextBatch),
      remaining: plan.questions.length,
      totalPlanned: plan.questions.length,
      chatReply,
    });
  } catch (err) {
    return handleError(err);
  }
}
