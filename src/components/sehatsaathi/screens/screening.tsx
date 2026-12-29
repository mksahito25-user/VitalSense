"use client";
// Screening flow: method → capture (voice/text/checklist) → AI follow-ups →
// review & confirm → complete (deterministic triage) → result screen.
import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Mic, MessageSquareText, ListChecks, Send, ArrowRight, ClipboardCheck, Check, LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";
import { Banner, QuestionCard, ErrorNote, Spinner } from "../shared/ui";
import { AiOrb, AiBadge, AiThinking, AiAvatar } from "../shared/ai-orb";
import { useI18n, pick } from "../lib/i18n";
import { navigate } from "../lib/router";
import { api, ApiError } from "../lib/api";
import { useApp } from "../lib/store";
import { symptomById } from "@/lib/clinical/symptoms";
import { ALL_QUESTIONS } from "@/lib/clinical/questions";
import { VoiceCapture } from "./voice-capture";
import { SymptomPicker } from "./checklist-capture";
import { EmergencyInterrupt } from "./emergency-modal";
import { ResultView } from "./result";
import { FollowUpView } from "./followup";
import type { PublicQuestion, EmergencyInfo, ChatMessage } from "../types";

type Method = "voice" | "text" | "checklist";
type Step = "hub" | "capture" | "questions" | "review";

interface FlowState {
  method: Method;
  screeningId?: string;
  screeningCode?: string;
  symptoms: string[];
  questions: PublicQuestion[];
  remaining: number;
  answers: Record<string, unknown>;
  messages: ChatMessage[];
  chatReply?: string | null;
}

export function ScreeningScreen({ route }: { route: { segments: string[]; query: URLSearchParams } }) {
  const sub = route.segments[1];
  if (sub === "result") return <ResultScreen screeningId={route.segments[2]} />;
  if (sub === "followup") return <FollowUpScreen screeningId={route.segments[2]} />;
  if (sub === "review" && route.segments[2]) return <ResultScreen screeningId={route.segments[2]} />;
  return <FlowRoot initialMethod={(sub as Method) || undefined} />;
}

function MethodCard({ icon: Icon, title, sub, onClick, tint }: { icon: typeof Mic; title: string; sub: string; onClick: () => void; tint: string }) {
  return (
    <motion.button
      onClick={onClick}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.98 }}
      className="ss-glass w-full p-4 sm:p-5 text-start flex items-center gap-4 rounded-3xl"
    >
      <span className={cn("grid place-items-center size-13 h-13 w-13 rounded-2xl bg-gradient-to-br shrink-0 shadow-sm", tint)}>
        <Icon className="size-6" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block font-bold text-[15px]">{title}</span>
        <span className="block text-[13px] text-muted-foreground mt-0.5 leading-snug">{sub}</span>
      </span>
      <ArrowRight className="size-5 text-muted-foreground rtl:rotate-180 shrink-0" />
    </motion.button>
  );
}

function FlowRoot({ initialMethod }: { initialMethod?: Method }) {
  const { t, lang, rtl } = useI18n();
  const { me } = useApp();
  const [step, setStep] = useState<Step>(initialMethod ? "capture" : "hub");
  const [method, setMethod] = useState<Method | null>(initialMethod ?? null);
  const [flow, setFlow] = useState<FlowState | null>(null);
  const [emergency, setEmergency] = useState<EmergencyInfo | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reviewNote, setReviewNote] = useState("");
  const [roundsDone, setRoundsDone] = useState(0);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [flow?.messages.length, flow?.questions.length]);

  const startWith = async (payload: Record<string, unknown>, m: Method) => {
    setBusy(true); setError("");
    try {
      const res = await api.post<{
        screening: { id: string; code: string };
        emergency: EmergencyInfo;
        followUps: PublicQuestion[];
        remaining: number;
        chatReply: string | null;
      }>("/api/screenings", { method: m, language: lang, ...payload });
      setFlow({
        method: m,
        screeningId: res.screening.id,
        screeningCode: res.screening.code,
        symptoms: (payload.selectedSymptoms as string[]) ?? [],
        questions: res.followUps,
        remaining: res.remaining,
        answers: {},
        messages: m === "text" ? [{ role: "user", content: String(payload.message ?? ""), at: new Date().toISOString() }, ...(res.chatReply ? [{ role: "assistant" as const, content: res.chatReply, at: new Date().toISOString() }] : [])] : [],
        chatReply: res.chatReply,
      });
      if (res.emergency.triggered) setEmergency(res.emergency);
      setStep("questions");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
    } finally {
      setBusy(false);
    }
  };

  const submitAnswers = async (answers: Record<string, unknown>) => {
    if (!flow?.screeningId) return;
    setBusy(true); setError("");
    try {
      const res = await api.post<{ emergency: EmergencyInfo; followUps: PublicQuestion[]; remaining: number; readyToComplete: boolean; messages?: ChatMessage[]; chatReply?: string }>(
        `/api/screenings/${flow.screeningId}`,
        { action: "answers", answers },
      );
      setFlow((f) => f ? { ...f, answers: { ...f.answers, ...answers }, questions: res.followUps, remaining: res.remaining } : f);
      setRoundsDone((r) => r + 1);
      if (res.emergency.triggered) { setEmergency(res.emergency); setBusy(false); return; }
      if (res.readyToComplete || res.followUps.length === 0) setStep("review");
      setBusy(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
      setBusy(false);
    }
  };

  const sendChat = async (message: string) => {
    if (!flow?.screeningId || !message.trim()) return;
    setFlow((f) => (f ? { ...f, messages: [...f.messages, { role: "user", content: message, at: new Date().toISOString() }] } : f));
    setBusy(true); setError("");
    try {
      const res = await api.post<{ messages: ChatMessage[]; emergency: EmergencyInfo; followUps: PublicQuestion[]; remaining: number; readyToComplete: boolean; chatReply: string }>(
        `/api/screenings/${flow.screeningId}`,
        { action: "chat", message },
      );
      setFlow((f) => (f ? { ...f, messages: res.messages, chatReply: res.chatReply, questions: res.followUps, remaining: res.remaining, symptoms: f.symptoms } : f));
      if (res.emergency.triggered) setEmergency(res.emergency);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
    } finally {
      setBusy(false);
    }
  };

  const complete = async () => {
    if (!flow?.screeningId) return;
    setBusy(true); setError("");
    try {
      await api.post(`/api/screenings/${flow.screeningId}`, { action: "complete" });
      navigate(`screening/result/${flow.screeningId}`, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
      setBusy(false);
    }
  };

  // ── Step content (wrapped below with the emergency interrupt) ──
  const content = (() => {
  // ── Hub ────────────────────────────────────────────────────────────────────
  if (step === "hub" || !method) {
    return (
      <div className="space-y-5 max-w-2xl">
        <div className="flex items-center gap-4 ss-fade-up">
          <AiOrb size={74} />
          <div className="min-w-0">
            <AiBadge />
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">{t("screening_title")}</h1>
            <p className="text-[14px] sm:text-[15px] text-slatebody">{t("screening_sub")}</p>
          </div>
        </div>
        <div className="space-y-2.5">
          <MethodCard icon={LayoutGrid} tint="from-fuchsia-100 to-white text-fuchsia-600" title={pick(lang, "Choose from list", "فہرست سے چنیں", "فهرست مان چونڊيو")} sub={pick(lang, "Head, chest, stomach — clear categories", "سر، سینہ، پیٹ — واضح زمرے", "سر، ککڙ، پيٽ — واضح ڪيٽيگريون")} onClick={() => navigate("symptoms")} />
          <MethodCard icon={Mic} tint="from-teal-100 to-white text-[#087F8C]" title={t("method_voice")} sub={t("method_voice_sub")} onClick={() => { setMethod("voice"); setStep("capture"); }} />
          <MethodCard icon={MessageSquareText} tint="from-sky-100 to-white text-[#2563A6]" title={t("method_text")} sub={t("method_text_sub")} onClick={() => { setMethod("text"); setStep("capture"); }} />
          <MethodCard icon={ListChecks} tint="from-violet-100 to-white text-violet-600" title={t("method_checklist")} sub={t("method_checklist_sub")} onClick={() => { setMethod("checklist"); setStep("capture"); }} />
        </div>
      </div>
    );
  }

  // ── Capture ────────────────────────────────────────────────────────────────
  if (step === "capture") {
    return (
      <div className="space-y-5 max-w-2xl">
        <ScreenHeader title={method === "voice" ? t("method_voice") : method === "text" ? t("method_text") : t("method_checklist")} onBack={() => { setMethod(null); setStep("hub"); }} />
        {error && <ErrorNote message={error} />}

        {method === "voice" && (
          <VoiceCapture onConfirmed={(transcript) => startWith({ message: transcript, transcript }, "voice")} />
        )}

        {method === "checklist" && (
          <ChecklistStart busy={busy} onReady={(symptoms, regions) => startWith({ selectedSymptoms: symptoms, bodyRegions: regions }, "checklist")} />
        )}

        {method === "text" && (
          <TextStart busy={busy} onSend={(msg) => startWith({ message: msg }, "text")} />
        )}
      </div>
    );
  }

  // ── Questions ──────────────────────────────────────────────────────────────
  if (step === "questions" && flow) {
    const total = roundsDone + flow.remaining + flow.questions.length;
    const done = Math.min(roundsDone * 2, Math.max(total - 1, 1));
    const pct = Math.max(6, Math.min(96, Math.round((done / Math.max(total, 1)) * 100)));
    return (
      <div className="max-w-2xl space-y-4">
        <FlowStepper current="questions" />
        <div className="flex items-center justify-between gap-3">
          <ScreenHeader title={t("a_few_questions")} onBack={() => setStep("capture")} />
          {flow.screeningCode && <span className="text-[11px] text-muted-foreground shrink-0">{flow.screeningCode}</span>}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <motion.div className="h-full rounded-full ss-hero-gradient" initial={{ width: "8%" }} animate={{ width: `${pct}%` }} transition={{ type: "spring", stiffness: 120, damping: 22 }} />
          </div>
          <span className="text-[11px] font-bold text-primary whitespace-nowrap">
            {flow.remaining > 0 ? `${flow.remaining} ${t("prog_questions")}` : t("prog_almost")}
          </span>
        </div>

        {method === "text" ? (
          <div className="space-y-3">
            <ChatThread messages={flow.messages} busy={busy} endRef={chatEndRef} />
            {flow.questions.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wide">
                  <ClipboardCheck className="size-4" /> {t("a_few_questions")}
                </div>
                <QuestionBatch key={flow.questions.map((q) => q.id).join(",")} questions={flow.questions} busy={busy} onSubmit={submitAnswers} />
                <ChatInput onSend={sendChat} busy={busy} />
              </div>
            )}
            <button onClick={() => setStep("review")} className="w-full rounded-2xl border-2 border-primary bg-secondary py-3.5 font-bold text-secondary-foreground">
              {t("get_assessment")}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {flow.questions.length === 0 ? (
              <Spinner label={lang === "en" ? "Preparing your review…" : "جائزہ تیار ہو رہا ہے…"} />
            ) : (
              <QuestionBatch key={flow.questions.map((q) => q.id).join(",")} questions={flow.questions} busy={busy} onSubmit={submitAnswers} />
            )}
            <div className="pt-1">
              <button onClick={() => setStep("review")} className="w-full rounded-2xl border-2 border-border bg-card py-3.5 font-semibold text-slatebody">
                {t("get_assessment")} · {t("review_title")}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Review ─────────────────────────────────────────────────────────────────
  if (step === "review" && flow) {
    return (
      <div className="max-w-2xl space-y-4">
        <FlowStepper current="review" />
        <ScreenHeader title={t("review_title")} onBack={() => setStep("questions")} />
        <Banner kind="success" title={t("review_sub")} />
        <div className="ss-card p-5 space-y-4">
          <div>
            <div className="text-xs font-bold text-slatebody uppercase tracking-wide mb-2">{t("review_symptoms")}</div>
            <div className="flex flex-wrap gap-1.5">
              {flow.symptoms.length === 0 && <span className="text-sm text-muted-foreground">{t("none")}</span>}
              {flow.symptoms.map((id) => {
                const s = symptomById(id);
                return <span key={id} className="rounded-full bg-secondary text-secondary-foreground text-xs font-semibold px-3 py-1.5">{pick(lang, s?.nameEn, s?.nameUr, s?.nameSd) ?? id}</span>;
              })}
            </div>
          </div>
          <div>
            <div className="text-xs font-bold text-slatebody uppercase tracking-wide mb-2">{t("review_answers")}</div>
            <AnswerList answers={flow.answers} />
          </div>
          <div>
            <label className="text-xs font-bold text-slatebody uppercase tracking-wide mb-1.5 block">{t("add_note")}</label>
            <textarea rows={2} value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} className="w-full rounded-xl border-2 border-border focus:border-primary outline-none p-3 bg-background resize-none" />
          </div>
        </div>
        {error && <ErrorNote message={error} />}
        <button onClick={complete} disabled={busy} className="w-full ss-hero-gradient text-white rounded-full py-4 font-bold shadow-lg shadow-teal-900/20 disabled:opacity-60 inline-flex items-center justify-center gap-2 active:scale-[0.99] transition-transform">
          {busy ? (
            <>
              <span className="ss-thinking inline-flex items-center text-white" aria-hidden><span /><span /><span /></span>
              {lang === "en" ? "Running safety checks…" : "حفاظتی چیک جاری…"}
            </>
          ) : (
            <>
              <ClipboardCheck className="size-5" />
              {t("get_assessment")}
            </>
          )}
        </button>
        <p className="text-[11px] text-muted-foreground text-center">{t("review_rules_note")}</p>
      </div>
    );
  }

  return <Spinner label={t("loading")} />;
  })();

  return (
    <>
      {content}
      {emergency && (
        <EmergencyInterrupt
          info={emergency}
          onContinue={() => setEmergency(null)}
          onClose={() => setEmergency(null)}
        />
      )}
    </>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function ScreenHeader({ title, onBack }: { title: string; onBack: () => void }) {
  const { t, rtl } = useI18n();
  return (
    <div className="flex items-center gap-3">
      <button onClick={onBack} className="rounded-xl border border-border p-2 hover:bg-muted" aria-label={t("back")}>
        <ArrowRight className="size-4.5 rtl:rotate-180" style={{ transform: rtl ? undefined : "rotate(180deg)" }} />
      </button>
      <h1 className="text-lg font-extrabold tracking-tight">{title}</h1>
    </div>
  );
}

// Tiny 3 dot stepper so the patient always knows where they are
function FlowStepper({ current }: { current: "questions" | "review" }) {
  const { t } = useI18n();
  const steps = [
    { id: "symptoms", label: t("prog_step_symptoms"), done: true },
    { id: "questions", label: t("prog_step_questions"), done: current === "review" || current === "questions" },
    { id: "result", label: t("prog_step_result"), done: false },
  ];
  return (
    <div className="flex items-center gap-2 ss-fade-up" aria-hidden>
      {steps.map((s, i) => (
        <React.Fragment key={s.id}>
          {i > 0 && <span className="h-px flex-1 bg-border" />}
          <span className="flex items-center gap-1.5">
            <span className={cn(
              "grid place-items-center size-5 rounded-full text-[10px] font-bold transition-colors",
              s.done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
            )}>
              {s.done ? <Check className="size-3" /> : i + 1}
            </span>
            <span className={cn("text-[11px] font-semibold", s.done ? "text-foreground" : "text-muted-foreground")}>{s.label}</span>
          </span>
        </React.Fragment>
      ))}
    </div>
  );
}

// Handoff from the Symptoms category browser: one-shot prefill so the patient
// lands here with their picks already selected. Cleared right after read.
function readPrefill(): { symptoms: string[]; regions: string[] } {
  try {
    const raw = sessionStorage.getItem("ss_symptom_prefill");
    if (!raw) return { symptoms: [], regions: [] };
    const p = JSON.parse(raw) as { symptoms?: unknown; regions?: unknown };
    return {
      symptoms: Array.isArray(p.symptoms) ? p.symptoms.filter((x): x is string => typeof x === "string" && !!symptomById(x)) : [],
      regions: Array.isArray(p.regions) ? p.regions.filter((x): x is string => typeof x === "string") : [],
    };
  } catch { return { symptoms: [], regions: [] }; }
}

function ChecklistStart({ busy, onReady }: { busy: boolean; onReady: (symptoms: string[], regions: string[]) => void }) {
  const { t, lang } = useI18n();
  const prefill = readPrefill();
  const [selected, setSelected] = useState<string[]>(prefill.symptoms);
  const [regions, setRegions] = useState<string[]>(prefill.regions);
  useEffect(() => { try { sessionStorage.removeItem("ss_symptom_prefill"); } catch { /* ignore */ } }, []);
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-bold">{t("select_symptoms")}</h2>
        <p className="text-sm text-muted-foreground">{t("select_symptoms_sub")}</p>
      </div>
      <SymptomPicker selected={selected} onChange={setSelected} onRegionsChange={setRegions} />
      {selected.length === 0 && (
        <Banner kind="info" title={lang === "en" ? "Select at least one symptom" : "کم از کم ایک علامت منتخب کریں"} />
      )}
      <button
        onClick={() => {
          // regions from the body map plus the categories' own regions
          const derived = selected.flatMap((id) => { const r = symptomById(id)?.region; return r ? [r] : []; });
          onReady(selected, Array.from(new Set([...regions, ...derived])));
        }}
        disabled={busy || selected.length === 0}
        className="w-full ss-hero-gradient text-white rounded-2xl py-4 font-bold shadow-md shadow-teal-900/15 disabled:opacity-50 inline-flex items-center justify-center gap-2"
      >
        {t("continue")} <ArrowRight className="size-4.5 rtl:rotate-180" />
      </button>
    </div>
  );
}

function TextStart({ busy, onSend }: { busy: boolean; onSend: (msg: string) => void }) {
  const { t, lang } = useI18n();
  const [msg, setMsg] = useState("");
  const examples = lang === "en"
    ? ["I have had a fever for three days with headache and weakness.", "My stomach hurts since morning and I vomited twice.", "I feel breathless when I walk to the market."]
    : ["مجھے تین دن سے بخار ہے، سر درد اور کمزوری بھی ہے۔", "صبح سے پیٹ درد ہے اور دو بار قے ہوئی۔", "بازار جاتے ہوئے سانس پھول جاتا ہے۔"];
  return (
    <div className="space-y-4">
      <Banner kind="info" title={t("method_text_sub")}>
        {lang === "en" ? "Write naturally, like telling a family member." : "قدرتی انداز میں لکھیں، جیسے گھر والوں کو بتا رہے ہوں۔"}
      </Banner>
      <div className="ss-card p-5">
        <textarea
          rows={5}
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          placeholder={examples[0]}
          className="w-full rounded-xl border-2 border-border focus:border-primary outline-none p-4 bg-background text-[15px] leading-relaxed resize-none"
          dir="auto"
        />
        <div className="flex flex-wrap gap-2 mt-3">
          {examples.map((ex) => (
            <button key={ex} onClick={() => setMsg(ex)} className="rounded-full border border-border px-3 py-1.5 text-xs text-slatebody hover:border-primary/40">
              {ex.slice(0, 42)}…
            </button>
          ))}
        </div>
        <button
          onClick={() => onSend(msg)}
          disabled={busy || msg.trim().length < 5}
          className="mt-4 w-full ss-hero-gradient text-white rounded-xl py-3.5 font-bold disabled:opacity-50 inline-flex items-center justify-center gap-2"
        >
          <Send className="size-4.5" /> {t("send")}
        </button>
      </div>
    </div>
  );
}

function ChatThread({ messages, busy, endRef }: { messages: ChatMessage[]; busy: boolean; endRef: React.RefObject<HTMLDivElement | null> }) {
  return (
    <div className="ss-glass p-4 space-y-3 max-h-[46vh] overflow-y-auto ss-scroll rounded-3xl">
      <div className="flex gap-2.5 items-start">
        <AiAvatar />
        <div className="rounded-3xl rounded-ss-md bg-white/80 border border-white px-4 py-2.5 text-sm leading-relaxed shadow-sm">
          مرحبا! بتائیں کیسا محسوس ہو رہا ہے؟ / Tell me how you're feeling.
        </div>
      </div>
      {messages.map((m, i) => (
        <div key={i} className={cn("flex gap-2.5 items-start", m.role === "user" && "flex-row-reverse")}>
          {m.role === "assistant" && <AiAvatar />}
          <div className={cn("rounded-3xl px-4 py-2.5 text-sm leading-relaxed max-w-[85%] whitespace-pre-wrap shadow-sm", m.role === "user" ? "bg-primary text-primary-foreground rounded-se-md" : "bg-white/80 border border-white rounded-ss-md", m.role === "user" && "rounded-ee-md")} dir="auto">
            {m.content}
          </div>
        </div>
      ))}
      {busy && (
        <div className="flex items-center gap-2 ps-11"><AiThinking label="AI" /></div>
      )}
      <div ref={endRef} />
    </div>
  );
}

function ChatInput({ onSend, busy }: { onSend: (m: string) => void; busy: boolean }) {
  const [msg, setMsg] = useState("");
  return (
    <div className="flex gap-2">
      <input
        value={msg}
        onChange={(e) => setMsg(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && msg.trim()) { onSend(msg); setMsg(""); } }}
        placeholder="…"
        dir="auto"
        className="flex-1 rounded-xl border-2 border-border focus:border-primary outline-none px-4 py-3 bg-card text-[15px]"
      />
      <button
        onClick={() => { if (msg.trim()) { onSend(msg); setMsg(""); } }}
        disabled={busy || !msg.trim()}
        aria-label="Send"
        className="grid place-items-center size-12 rounded-xl ss-hero-gradient text-white disabled:opacity-50"
      >
        <Send className="size-5 rtl:rotate-180" />
      </button>
    </div>
  );
}

function QuestionBatch({ questions, busy, onSubmit }: { questions: PublicQuestion[]; busy: boolean; onSubmit: (answers: Record<string, unknown>) => void }) {
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const { t } = useI18n();
  return (
    <div className="space-y-3">
      {questions.map((q) => (
        <QuestionCard key={q.id} q={q} value={draft[q.id]} onChange={(v) => setDraft((d) => ({ ...d, [q.id]: v }))} onSkip={q.optional ? () => setDraft((d) => ({ ...d, [q.id]: "skipped" })) : undefined} />
      ))}
      <button
        onClick={() => {
          const clean = Object.fromEntries(Object.entries(draft).filter(([, v]) => v !== undefined && v !== "" && v !== "skipped"));
          onSubmit(clean);
        }}
        disabled={busy}
        className="w-full rounded-2xl bg-primary text-primary-foreground py-3.5 font-bold disabled:opacity-60"
      >
        {busy ? "…" : t("continue")}
      </button>
    </div>
  );
}

function AnswerList({ answers }: { answers: Record<string, unknown> }) {
  const { lang, t } = useI18n();
  const all = ALL_QUESTIONS as { id: string; en: string; type: string; options?: { value: string; en: string }[] }[];
  const entries = Object.entries(answers).filter(([, v]) => v !== "skipped");
  if (entries.length === 0) return <p className="text-sm text-muted-foreground">{t("none")}</p>;
  return (
    <dl className="space-y-1.5">
      {entries.map(([k, v]) => {
        const q = all.find((x) => x.id === k);
        let val = "";
        if (q?.options && Array.isArray(v)) val = v.map((x) => q.options?.find((o) => o.value === x)?.en ?? String(x)).join(", ");
        else if (q?.options && typeof v === "string") val = q.options.find((o) => o.value === v)?.en ?? v;
        else if (typeof v === "boolean") val = v ? (lang === "en" ? "Yes" : "ہاں") : lang === "en" ? "No" : "نہیں";
        else val = String(v);
        return (
          <div key={k} className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-3 py-1 border-b border-border/40 last:border-0">
            <dt className="text-xs text-muted-foreground sm:w-1/2 shrink-0">{q?.en ?? k}</dt>
            <dd className="text-sm font-medium">{val}</dd>
          </div>
        );
      })}
    </dl>
  );
}

// Result + follow-up screens are defined in result.tsx / followup.tsx
function ResultScreen({ screeningId }: { screeningId?: string }) {
  return <ResultView screeningId={screeningId} />;
}

function FollowUpScreen({ screeningId }: { screeningId?: string }) {
  return <FollowUpView screeningId={screeningId} />;
}
