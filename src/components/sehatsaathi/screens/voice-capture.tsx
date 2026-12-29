"use client";
// Voice screening: record → ASR → editable transcript → confirm → flow continues
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square, RefreshCw, Check, Pencil } from "lucide-react";
import { Banner, ErrorNote } from "../shared/ui";
import { AiOrb } from "../shared/ai-orb";
import { useI18n } from "../lib/i18n";
import { api, ApiError } from "../lib/api";

export function VoiceCapture({ onConfirmed }: { onConfirmed: (transcript: string) => void }) {
  const { t, lang } = useI18n();
  const [permission, setPermission] = useState<"unknown" | "granted" | "denied">("unknown");
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimer = () => { if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; } };

  useEffect(() => () => { stopTimer(); mediaRef.current?.stream.getTracks().forEach((tr) => tr.stop()); }, []);

  const transcribe = useCallback(
    async (blob: Blob) => {
      setBusy(true); setError("");
      try {
        const b64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result).split(",")[1] ?? "");
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        const res = await api.post<{ transcript: string }>("/api/ai/transcribe", { audioBase64: b64, language: lang });
        setTranscript(res.transcript);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : t("error_generic"));
      } finally {
        setBusy(false);
      }
    },
    [lang, t],
  );

  const start = async () => {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setPermission("granted");
      const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "";
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        if (blob.size > 1000) transcribe(blob);
        else setError("Recording was too short. Please try again.");
      };
      mediaRef.current = rec;
      rec.start();
      setRecording(true);
      setSeconds(0);
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      setPermission("denied");
      setError("Microphone permission is needed for voice screening. You can also use text or the checklist.");
    }
  };

  const stop = () => {
    setRecording(false);
    stopTimer();
    mediaRef.current?.stop();
  };

  const mmss = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <div className="space-y-4">
      {permission === "denied" && (
        <Banner kind="warning" title={lang === "en" ? "Microphone blocked" : "مائیکروفون بند ہے"}>
          {lang === "en" ? "Allow microphone access in your browser settings, or switch to text/checklist screening." : "براؤزر سیٹنگز میں اجازت دیں، یا ٹیکسٹ/چیک لسٹ استعمال کریں۔"}
        </Banner>
      )}

      {/* Recorder */}
      {!transcript && (
        <div className="ss-glass rounded-3xl p-8 flex flex-col items-center gap-5 ss-fade-up">
          <div className="relative grid place-items-center">
            <AiOrb size={128} listening={recording || busy} />
            <button
              onClick={recording ? stop : start}
              disabled={busy}
              aria-label={recording ? t("stop") : t("record")}
              className="absolute grid place-items-center size-16 rounded-full text-white shadow-xl transition-all active:scale-95 bg-navy/85 backdrop-blur hover:bg-navy"
            >
              {recording ? <Square className="size-6" /> : <Mic className="size-7" />}
            </button>
          </div>
          {recording ? (
            <div className="text-center">
              <div className="flex items-center gap-2 justify-center text-destructive font-bold">
                <span className="ss-rec-dot size-2.5 rounded-full bg-destructive inline-block" />
                {t("recording")} <span className="font-mono">{mmss}</span>
              </div>
              <div className="ss-wave-glass flex items-center justify-center gap-1.5 h-11 mt-3" aria-hidden>
                <span /><span /><span /><span /><span /><span /><span />
              </div>
              <p className="text-xs text-muted-foreground mt-2 max-w-xs">
                {lang === "en" ? "Example: \"I have had a fever for three days, headache and weakness.\"" : "مثال: \"مجھے تین دن سے بخار ہے، سر درد اور کمزوری بھی۔\""}
              </p>
            </div>
          ) : (
            <div className="text-center">
              <div className="font-bold text-lg">{busy ? t("transcribing") : t("record")}</div>
              <p className="text-xs text-muted-foreground mt-1">{lang === "en" ? "Speak freely in English, Urdu or Sindhi." : "انگریزی، اردو یا سندھی میں آزادی سے بولیں۔"}</p>
            </div>
          )}
          {busy && <div className="ss-wave-glass flex items-center gap-1.5 h-11" aria-hidden><span /><span /><span /><span /><span /><span /><span /></div>}
        </div>
      )}

      {error && <ErrorNote message={error} onRetry={start} />}

      {/* Transcript confirm */}
      {transcript && (
        <div className="ss-card p-5 space-y-4 ss-fade-up">
          <Banner kind="info" title={t("confirm_what_heard")}>
            {lang === "en" ? "Check the text below. Your assessment is based on it." : "نیچے دیا ٹیکسٹ چیک کریں۔ اسی کی بنیاد پر جائزہ ہوگا۔"}
          </Banner>
          <div>
            <label className="text-xs font-semibold text-slatebody mb-1.5 block">{t("transcript_label")}</label>
            {editing ? (
              <textarea
                rows={4}
                autoFocus
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                className="w-full rounded-xl border-2 border-border focus:border-primary outline-none p-3.5 bg-background text-[15px] leading-relaxed"
              />
            ) : (
              <p className="rounded-xl bg-muted/60 border border-border/70 p-3.5 text-[15px] leading-relaxed">{transcript}</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button onClick={() => onConfirmed(transcript)} className="flex-1 min-w-40 ss-hero-gradient text-white rounded-xl py-3.5 font-bold inline-flex items-center justify-center gap-2">
              <Check className="size-4.5" /> {t("yes_correct")}
            </button>
            <button onClick={() => setEditing(!editing)} className="rounded-xl border-2 border-border px-5 py-3.5 font-semibold inline-flex items-center gap-2">
              {editing ? <Check className="size-4" /> : <Pencil className="size-4" />} {editing ? t("save") : t("edit_text")}
            </button>
            <button
              onClick={() => { setTranscript(""); setEditing(false); }}
              className="rounded-xl border-2 border-border px-5 py-3.5 font-semibold inline-flex items-center gap-2"
            >
              <RefreshCw className="size-4" /> {lang === "en" ? "Record again" : "دوبارہ ریکارڈ"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
