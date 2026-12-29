/** Returns the transcript, "" for silence, or null when the service is not configured or fails. */
export async function transcribeAudio(audioBase64: string, language: string): Promise<string | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");

  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(Buffer.from(audioBase64, "base64"))], { type: "audio/webm" }), "speech.webm");
  form.append("model", process.env.OPENAI_TRANSCRIBE_MODEL || "whisper-1");
  form.append("language", language);

  try {
    const res = await fetch(`${base}/audio/transcriptions`, {
      method: "POST",
      headers: { authorization: `Bearer ${key}` },
      body: form,
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { text?: string };
    return (data.text ?? "").trim();
  } catch {
    return null;
  }
}
