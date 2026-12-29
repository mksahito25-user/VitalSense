import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { ok, fail, handleError, parseBody } from "@/lib/api-utils";
import { rateLimit } from "@/lib/ratelimit";
import { hasAiConsent } from "@/lib/consent";
import { transcribeAudio } from "@/lib/ai/transcribe";

export const dynamic = "force-dynamic";

const schema = z.object({
  audioBase64: z.string().min(100).max(20 * 1024 * 1024), // up to ~20MB
  language: z.enum(["en", "ur", "sd"]).default("en"),
});

// Server-side speech-to-text for voice screening.
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const rl = rateLimit(`asr:${user.id}`, 20, 10 * 60 * 1000);
    if (!rl.ok) return fail(429, `Too many transcriptions. Please wait ${rl.retryAfterSec}s.`);

    if (!(await hasAiConsent(user.id))) return fail(403, "Turn on AI help in Settings to use voice transcription, or type your symptoms.");
    const { audioBase64, language } = await parseBody(req, schema);

    const text = await transcribeAudio(audioBase64, language);
    if (text === null) return fail(503, "Speech service is unavailable right now. Please type your symptoms instead.");
    if (!text) return fail(422, "Could not hear any speech clearly. Please try again or type instead.");
    return ok({ transcript: text, source: "asr_provider" });
  } catch (err) {
    return handleError(err);
  }
}
