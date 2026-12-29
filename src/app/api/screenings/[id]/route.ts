import { z } from "zod";
import { db } from "@/lib/db";
import { hasAiConsent } from "@/lib/consent";
import { requireUser, HttpError } from "@/lib/auth";
import { ok, fail, handleError, parseBody } from "@/lib/api-utils";
import { rateLimit } from "@/lib/ratelimit";
import { audit } from "@/lib/audit";
import { extractSymptoms, generateChatReply, explainOutcome, type Lang } from "@/lib/ai/pipeline";
import { runRedFlagRules } from "@/lib/clinical/redflags";
import { buildFollowUpPlan, QUESTION_BANK_VERSION, type Question } from "@/lib/clinical/questions";
import { triage, type TriageOutcome } from "@/lib/clinical/triage";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function getScreening(id: string, userId: string) {
  const s = await db.screening.findUnique({
    where: { id },
    include: { triageResults: { orderBy: { createdAt: "desc" }, take: 1 }, familyProfile: true },
  });
  if (!s || s.userId !== userId) throw new HttpError(404, "Screening not found.");
  return s;
}

function redFlagCheck(text: string | undefined, symptoms: string[], answers: Record<string, unknown>, age?: number | null, isPregnant?: boolean, conditions: string[] = []) {
  return runRedFlagRules({ text, symptoms, answers, age, isPregnant, hasConditions: conditions })
    .map((f) => ({ key: f.key, labelEn: f.labelEn, rationaleEn: f.rationaleEn }));
}

function publicQuestions(qs: Question[]) {
  return qs.map((q) => ({ id: q.id, type: q.type, en: q.en, ur: q.ur, sd: q.sd, options: q.options, min: q.min, max: max2(q.max), optional: q.optional }));
}
const max2 = (v?: number) => v;

const answerSchema = z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.array(z.string())]));

const bodySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("chat"),
    message: z.string().trim().min(1).max(4000),
  }),
  z.object({
    action: z.literal("answers"),
    answers: answerSchema,
  }),
  z.object({
    action: z.literal("complete"),
  }),
  z.object({
    action: z.literal("cancel"),
  }),
]);

export async function GET(req: Request, ctx: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await ctx.params;
    const s = await getScreening(id, user.id);

    const messages = s.messages ? JSON.parse(s.messages) : [];
    const selectedSymptoms = s.selectedSymptoms ? JSON.parse(s.selectedSymptoms) : [];
    const answers = s.answers ? JSON.parse(s.answers) : {};

    let outcome: TriageOutcome | null = null;
    let explanation: { summary: string; reasoning: string; source: string } | null = null;
    if (s.triageResults[0]) {
      const t = s.triageResults[0];
      const flags = JSON.parse(t.redFlags) as TriageOutcome["matchedRedFlags"] | { emergency?: TriageOutcome["matchedRedFlags"]; urgent?: TriageOutcome["matchedUrgent"] };
      const emergencyFlags = Array.isArray(flags) ? flags : (flags.emergency ?? []);
      const urgentFlags = Array.isArray(flags) ? [] : (flags.urgent ?? []);
      outcome = {
        urgency: t.urgency as TriageOutcome["urgency"],
        engine: t.engine as TriageOutcome["engine"],
        matchedRedFlags: emergencyFlags,
        matchedUrgent: urgentFlags,
        reasoningTrace: [t.reasoning],
        possibleExplanations: JSON.parse(t.possibleExplanations),
        recommendedSteps: JSON.parse(t.recommendedSteps),
        whenEmergencyEn: t.emergencyGuidance ?? "",
        missingInfo: [],
        protocolVersion: t.protocolVersion,
      };
      explanation = { summary: t.summary, reasoning: t.reasoning, source: t.llmExplained ? "llm" : "template" };
    }

    return ok({
      screening: {
        id: s.id, code: s.code, method: s.method, language: s.language, status: s.status,
        transcript: s.transcript, subjectName: s.subjectName, subjectType: s.subjectType,
        selectedSymptoms, answers, bodyRegions: s.bodyRegions ? JSON.parse(s.bodyRegions) : [],
        createdAt: s.createdAt, completedAt: s.completedAt,
      },
      messages,
      outcome,
      explanation,
    });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request, ctx: Ctx) {
  try {
    const user = await requireUser();
    const allowAi = await hasAiConsent(user.id);
    const { id } = await ctx.params;
    const s = await getScreening(id, user.id);
    const body = await parseBody(req, bodySchema);
    // Age and gender must describe the patient, which may be a family member.
    const isFamily = s.subjectType === "family";
    const age = isFamily ? (s.familyProfile?.age ?? null) : (user.profile?.age ?? null);
    const gender = isFamily ? (s.familyProfile?.gender ?? null) : (user.profile?.gender ?? null);
    const who = { age, gender };
    if (s.status === "completed" && body.action !== "cancel") {
      return fail(409, "This screening is already completed. Use Follow-up to continue tracking.");
    }
    const messages: { role: string; content: string; at: string }[] = s.messages ? JSON.parse(s.messages) : [];
    const answers: Record<string, unknown> = s.answers ? JSON.parse(s.answers) : {};
    const symptoms: string[] = s.selectedSymptoms ? JSON.parse(s.selectedSymptoms) : [];
    const rl = rateLimit(`screening:input:${user.id}`, 40, 10 * 60 * 1000);
    if (!rl.ok) return fail(429, `Please slow down. Try again in ${rl.retryAfterSec}s.`);

    if (body.action === "cancel") {
      await db.screening.update({ where: { id: s.id }, data: { status: "cancelled" } });
      return ok({ cancelled: true });
    }

    if (body.action === "chat") {
      const text = body.message;
      const extraction = await extractSymptoms(text, s.language as Lang, allowAi);
      for (const sid of extraction.symptoms) if (!symptoms.includes(sid)) symptoms.push(sid);

      const emergency = redFlagCheck(text, symptoms, answers, age, answers["ctx_pregnant"] === true || answers["ctx_pregnant"] === "yes");
      messages.push({ role: "user", content: text, at: new Date().toISOString() });

      const plan = buildFollowUpPlan(symptoms, answers, who);
      const pending = plan.questions.filter((q) => !(q.id in answers)).slice(0, 3);
      const pendingEn = pending[0]?.en ?? null;
      const reply = await generateChatReply(messages.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })), pendingEn, s.language as Lang, allowAi);
      messages.push({ role: "assistant", content: reply.reply, at: new Date().toISOString() });

      await db.screening.update({
        where: { id: s.id },
        data: {
          messages: JSON.stringify(messages),
          extracted: JSON.stringify(extraction),
          selectedSymptoms: JSON.stringify(symptoms),
        },
      });
      await audit({ userId: user.id, action: "screening.chat", entityId: s.id, meta: { emergency: emergency.length > 0 } });

      return ok({
        messages,
        extraction,
        emergency: { triggered: emergency.length > 0, flags: emergency },
        followUps: publicQuestions(pending),
        remaining: plan.questions.filter((q) => !(q.id in answers)).length,
        chatReply: reply.reply,
        readyToComplete: pending.length === 0,
      });
    }

    if (body.action === "answers") {
      const incoming = body.answers;
      const answerRows = Object.entries(incoming).map(([qid, value]) => ({
        screeningId: s.id,
        questionId: qid,
        questionEn: qid,
        answerValue: JSON.stringify(value),
      }));
      await db.$transaction([
        db.screeningAnswer.createMany({ data: answerRows }),
        db.screening.update({ where: { id: s.id }, data: { answers: JSON.stringify({ ...answers, ...incoming }) } }),
      ]);
      Object.assign(answers, incoming);

      // Safety check with new answers
      const emergency = redFlagCheck(undefined, symptoms, answers, age, answers["ctx_pregnant"] === true || answers["ctx_pregnant"] === "yes");

      const plan = buildFollowUpPlan(symptoms, answers, who);
      const pending = plan.questions.filter((q) => !(q.id in answers)).slice(0, 3);

      await audit({ userId: user.id, action: "screening.answers", entityId: s.id, meta: { count: Object.keys(incoming).length, emergency: emergency.length > 0 } });

      return ok({
        emergency: { triggered: emergency.length > 0, flags: emergency },
        followUps: publicQuestions(pending),
        remaining: plan.questions.filter((q) => !(q.id in answers)).length,
        readyToComplete: pending.length === 0,
      });
    }

    // ── complete → run deterministic triage + best-effort LLM explanation ──
    if (body.action === "complete") {
      if (s.triageResults[0]) {
        return ok({ alreadyCompleted: true, screeningId: s.id });
      }
      // Everything the patient typed, including later chat messages.
      const transcript = Array.from(
        new Set([s.transcript ?? "", ...messages.filter((m) => m.role === "user").map((m) => m.content)]),
      ).filter(Boolean).join("\n");
      const profileConditions: string[] = !isFamily && user.profile?.existingConditions
        ? (() => { try { return JSON.parse(user.profile.existingConditions as string); } catch { return []; } })()
        : [];
      const ctxAnswers = (answers["ctx_conditions"] && Array.isArray(answers["ctx_conditions"]))
        ? [...profileConditions, ...(answers["ctx_conditions"] as string[])]
        : profileConditions;

      const outcome = triage({
        text: transcript || undefined,
        symptoms,
        answers,
        age,
        isPregnant: answers["ctx_pregnant"] === true || answers["ctx_pregnant"] === "yes",
        hasConditions: ctxAnswers,
      });

      const explanation = await explainOutcome(outcome, { age, language: s.language as Lang, allowAi });

      const saved = await db.triageResult.create({
        data: {
          screeningId: s.id,
          urgency: outcome.urgency,
          protocolVersion: outcome.protocolVersion,
          engine: outcome.matchedRedFlags.length > 0 ? "rule_engine" : outcome.engine,
          summary: explanation.summary,
          reasoning: explanation.reasoning,
          possibleExplanations: JSON.stringify(outcome.possibleExplanations),
          redFlags: JSON.stringify({ emergency: outcome.matchedRedFlags, urgent: outcome.matchedUrgent }),
          recommendedSteps: JSON.stringify(outcome.recommendedSteps),
          emergencyGuidance: outcome.whenEmergencyEn,
          llmExplained: explanation.source === "llm",
        },
      });
      await db.screening.update({ where: { id: s.id }, data: { status: "completed", completedAt: new Date() } });
      await audit({ userId: user.id, action: "screening.complete", entityId: s.id, meta: { urgency: outcome.urgency } });

      return ok({
        outcome,
        explanation: { summary: saved.summary, reasoning: saved.reasoning, source: explanation.source },
        questionBankVersion: QUESTION_BANK_VERSION,
      });
    }

    return fail(400, "Unknown action.");
  } catch (err) {
    return handleError(err);
  }
}
