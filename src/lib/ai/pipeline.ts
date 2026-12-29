// VitalSense — AI Pipeline (hybrid architecture)
// ─────────────────────────────────────────────────────────────────────────────
// ARCHITECTURE CONTRACT (safety):
//   • LLM is used ONLY to: understand language, map patient words → catalog
//     symptom ids, ask natural follow-up phrasing, and re-explain the
//     deterministic engine's structured output in simple language.
//   • The LLM NEVER decides urgency, NEVER invents findings, and its output is
//     always validated against the clinical catalog before use.
//   • If the LLM is unavailable, every function degrades to a deterministic
//     fallback so the product remains fully functional (labelled).

import { SYMPTOMS, SYMPTOM_KEYWORDS } from "@/lib/clinical/symptoms";
import type { TriageOutcome } from "@/lib/clinical/triage";

export type Lang = "en" | "ur" | "sd";

// Parse a model reply into JSON, tolerating markdown fences and prose around it.
function parseLooseJson(text: string): unknown | null {
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.search(/[[{]/);
  const endBrace = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
  if (start === -1 || endBrace === -1 || endBrace <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, endBrace + 1));
  } catch {
    return null;
  }
}

// Any OpenAI-compatible provider. Returns null when not configured or on failure,
// so every caller falls back to deterministic behaviour.
// The model output is never trusted for urgency.
async function chatJson(system: string, user: string): Promise<unknown | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        temperature: 0.2,
        max_tokens: 800,
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = data.choices?.[0]?.message?.content;
    return text ? parseLooseJson(text) : null;
  } catch {
    return null;
  }
}

// ── 1. Symptom extraction ─────────────────────────────────────────────────────

export interface ExtractionResult {
  symptoms: string[]; // validated catalog ids
  untranslatedFindings: string[]; // phrases not mapped to catalog (patient words)
  durationHint?: string;
  severityHint?: number;
  redFlagPhrases: string[]; // exact phrases for the red-flag engine to scan
  source: "llm" | "keywords";
}

const VALID_IDS = new Set(SYMPTOMS.map((s) => s.id));

export async function extractSymptoms(text: string, lang: Lang = "en", allowAi = true): Promise<ExtractionResult> {
  const sys = `You are a medical intake assistant for VitalSense, a patient screening app.
Your ONLY job: map the patient's words to symptom IDs from this fixed catalog:
${SYMPTOMS.map((s) => s.id).join(", ")}.

Rules:
- Understand English, Roman Urdu, Urdu script, and Sindhi.
- Return STRICT JSON only: {"symptoms":["..."],"untranslatedFindings":["exact patient phrases for symptoms not in catalog"],"durationHint":"...","severityHint":1-10 or null,"redFlagPhrases":["phrases suggesting an emergency"]}
- Never diagnose, never add symptoms outside the catalog, never invent anything.
- Keep redFlagPhrases as short quoted phrases from the patient's own words (e.g. "can't complete a sentence", "کھانے میں تکلیف").`;

  const llm = !allowAi ? null : await chatJson(sys, `Patient says (language=${lang}): """${text.slice(0, 2000)}"""`);
  const fallback = keywordExtract(text);

  if (llm && typeof llm === "object") {
    const obj = llm as Record<string, unknown>;
    const ids = Array.isArray(obj.symptoms) ? (obj.symptoms as unknown[]).filter((s): s is string => typeof s === "string" && VALID_IDS.has(s)) : [];
    const merged = Array.from(new Set([...ids, ...fallback.symptoms]));
    return {
      symptoms: merged,
      untranslatedFindings: Array.isArray(obj.untranslatedFindings) ? (obj.untranslatedFindings as string[]).slice(0, 8) : fallback.untranslatedFindings,
      durationHint: typeof obj.durationHint === "string" ? obj.durationHint : undefined,
      severityHint: typeof obj.severityHint === "number" ? Math.min(10, Math.max(1, Math.round(obj.severityHint))) : undefined,
      redFlagPhrases: Array.isArray(obj.redFlagPhrases) ? (obj.redFlagPhrases as string[]).slice(0, 8) : [],
      source: "llm",
    };
  }
  return { ...fallback, redFlagPhrases: [] , source: "keywords" };
}

export function keywordExtract(text: string): { symptoms: string[]; untranslatedFindings: string[] } {
  const t = text.toLowerCase();
  const found = new Set<string>();
  for (const [id, words] of Object.entries(SYMPTOM_KEYWORDS)) {
    if (words.some((w) => t.includes(w.toLowerCase()))) found.add(id);
  }
  return { symptoms: Array.from(found), untranslatedFindings: [] };
}

// ── 2. Conversational follow-up (chat phrasing only) ─────────────────────────

export interface ChatTurn {
  role: "assistant" | "user";
  content: string;
}

export async function generateChatReply(
  history: ChatTurn[],
  pendingQuestionEn: string | null,
  lang: Lang,
  allowAi = true,
): Promise<{ reply: string; source: "llm" | "template" }> {
  const langName = { en: "English", ur: "Urdu (اردو)", sd: "Sindhi (سنڌي)" }[lang];
  const sys = `You are VitalSense's friendly health screening assistant.
- Reply ONLY in ${langName}. Keep it under 40 words, warm and simple, suitable for low digital literacy.
- Your job: acknowledge what the patient said, then ask the NEXT needed intake question naturally.
- Do NOT diagnose, do NOT reassure medically ("it's nothing" is forbidden), do NOT give treatment advice.
- If a red-flag idea appears in the patient's words (severe breathlessness, chest pain, unconsciousness, heavy bleeding, fits, stroke signs, self-harm), tell them to call 1122/115 immediately.
${pendingQuestionEn ? `- Work this intake question in naturally: "${pendingQuestionEn}"` : "- Ask them to describe their main problem."}
Return STRICT JSON: {"reply":"..."}`;

  const llm = !allowAi ? null : await chatJson(sys, JSON.stringify(history.slice(-8)));
  if (llm && typeof llm === "object" && typeof (llm as Record<string, unknown>).reply === "string") {
    return { reply: (llm as Record<string, unknown>).reply as string, source: "llm" };
  }
  const tmpl: Record<Lang, string> = {
    en: pendingQuestionEn ?? "Please tell me more about how you are feeling.",
    ur: pendingQuestionEn ?? "بتائیں کیا محسوس ہو رہا ہے؟",
    sd: pendingQuestionEn ?? "ٻڌايو ڪهڙو محسوس ٿي رهيو آهي؟",
  };
  return { reply: tmpl[lang], source: "template" };
}

// ── 3. Patient-friendly explanation of the ENGINE's structured output ────────

export async function explainOutcome(
  outcome: TriageOutcome,
  patient: { age?: number | null; language: Lang; allowAi?: boolean },
): Promise<{ summary: string; reasoning: string; source: "llm" | "template" }> {
  const langName = { en: "English", ur: "Urdu (اردو)", sd: "Sindhi (سنڌي)" }[patient.language];
  const sys = `You write patient-friendly explanations for VitalSense's screening results.
STRICT SAFETY RULES:
- Explain ONLY what is in the provided structured assessment. Never add diagnoses, tests, medicines or probabilities.
- NEVER say or imply the patient is definitely fine. Lower urgency ≠ healthy.
- Always preserve the urgency level and every recommended step.
- Reply in ${langName}, simple words (roughly grade-6 reading level), under 180 words.
Return STRICT JSON: {"summary":"...","reasoning":"why the app reached this urgency level, in plain words"}`;

  const payload = {
    urgency: outcome.urgency,
    redFlags: outcome.matchedRedFlags.map((f) => f.labelEn),
    urgentFlags: outcome.matchedUrgent.map((f) => f.labelEn),
    possibleExplanations: outcome.possibleExplanations,
    recommendedSteps: outcome.recommendedSteps,
    missingInfo: outcome.missingInfo,
  };
  const llm = patient.allowAi === false ? null : await chatJson(sys, `Patient context: age=${patient.age ?? "unknown"}.\nStructured assessment from the clinical rule engine (single source of truth): ${JSON.stringify(payload)}`);

  if (llm && typeof llm === "object") {
    const obj = llm as Record<string, unknown>;
    if (typeof obj.summary === "string" && typeof obj.reasoning === "string") {
      return { summary: obj.summary, reasoning: obj.reasoning, source: "llm" };
    }
  }
  return { ...templateExplanation(outcome, patient.language), source: "template" };
}

function templateExplanation(outcome: TriageOutcome, lang: Lang): { summary: string; reasoning: string } {
  const urgencyLine: Record<Lang, Record<UrgencyKey, string>> = {
    en: {
      emergency: "Your answers show emergency warning signs. Please get emergency help right now.",
      urgent: "Your answers show signs that need a doctor to check you TODAY.",
      needs_attention: "Your answers suggest you should see a doctor within the next 1–2 days.",
      lower_urgency: "Your answers do not show emergency signs right now. Watch your symptoms closely at home.",
    },
    ur: {
      emergency: "آپ کے جوابات میں ایمرجنسی کی علامات ہیں۔ فوراً ایمرجنسی مدد حاصل کریں۔",
      urgent: "آپ کے جوابات ایسی علامات دکھاتے ہیں جن کے لیے آج ہی ڈاکٹر سے ملنا ضروری ہے۔",
      needs_attention: "آپ کے جوابات بتاتے ہیں کہ اگلے 1–2 دن میں ڈاکٹر سے رجوع کریں۔",
      lower_urgency: "آپ کے جوابات میں اس وقت ایمرجنسی کی علامات نہیں ہیں۔ گھر پر اپنی علامات پر نظر رکھیں۔",
    },
    sd: {
      emergency: "اوھان جي جوابن ۾ ايمرجنسي جون علامتون آهن. فوري ايمرجنسي مدد وٺو.",
      urgent: "اوھان جي جوابن اهي علامتون ڏيکارين جن لاءِ اڄ ئي ڊاڪٽر سان ملڻ ضروري آهي.",
      needs_attention: "اوھان جي جوابن ٻڌاين ته ايندڙ 1–2 ڏينهن ۾ ڊاڪٽر وٽ وڃو.",
      lower_urgency: "اوھان جي جوابن ۾ هن وقت ايمرجنسي جون علامتون ناهن. گهر ۾ پنهنجين علامتن تي نظر رکو.",
    },
  };
  type UrgencyKey = "emergency" | "urgent" | "needs_attention" | "lower_urgency";
  const summary = urgencyLine[lang][outcome.urgency as UrgencyKey] + " " + outcome.possibleExplanations[0];
  const flagText = outcome.matchedRedFlags.map((f) => f.labelEn).join(", ") || outcome.matchedUrgent.map((f) => f.labelEn).join(", ");
  const reasoning =
    lang === "en"
      ? `This level was set by VitalSense's fixed clinical rules, not by an AI opinion. ${flagText ? `Matched safety checks: ${flagText}.` : "No emergency checks matched."} If your situation changes, start a new screening.`
      : lang === "ur"
        ? `یہ سطح ویٹل سینس کے مقررہ کلینیکل اصولوں سے طے ہوئی ہے، کسی AI رائے سے نہیں۔ ${flagText ? `میچ ہوئے حفاظتی چیکس: ${flagText}۔` : "کوئی ایمرجنسی چیک میچ نہیں ہوا۔"} حالت بدلے تو نئی اسکریننگ شروع کریں۔`
        : `هي سطح سهت ساٿي جن مقرر ڪيل ڪلينيڪل اصولن سان طئي ٿي، ڪنهن AI راءِ کان نه. ${flagText ? `ملندڙ حفاظتي چيڪ: ${flagText}.` : "ڪا ايمرجنسي چيڪ نه ملي."} حالت مٽجي ته نئون اسڪريننگ شروع ڪريو.`;
  return { summary, reasoning };
}
