"use client";
// Screening Result (Module 5) + Doctor-ready summary sharing (Module 11).
// The completion page is where a patient decides how good the app is, so it
// leads with ONE clear action, a timeframe, and visuals. Text stays short;
// details live in collapsed blocks for the doctor visit.
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle, FileDown, Share2, Activity, MapPin, RotateCcw,
  ClipboardList, HelpCircle, ShieldCheck, Printer, Copy, Check, Loader2,
  Siren, Eye, CircleCheck, PhoneCall, Clock, ChevronDown, ListChecks,
} from "lucide-react";
import { Banner, UrgencyBadge, Spinner, EmptyState, ErrorNote, PulseLoader } from "../shared/ui";
import { useI18n } from "../lib/i18n";
import { cn } from "@/lib/utils";
import { navigate } from "../lib/router";
import { api, ApiError, fmtDate } from "../lib/api";
import { URGENCY_STYLES } from "../shared/ui";
import { symptomById } from "@/lib/clinical/symptoms";
import { pick } from "../lib/i18n";
import type { Outcome, ChatMessage, RedFlagInfo } from "../types";

interface Detail {
  screening: {
    id: string; code: string; method: string; language: string; status: string;
    transcript: string | null; subjectName: string | null; subjectType: string;
    selectedSymptoms: string[]; answers: Record<string, unknown>;
    bodyRegions: string[]; createdAt: string; completedAt: string | null;
  };
  messages: ChatMessage[];
  outcome: Outcome | null;
  explanation: { summary: string; reasoning: string; source: string } | null;
}

// Client side translations for warning sign labels (short, high impact words)
const FLAG_UR: Record<string, string> = {
  "red_flags.severe_breathing": "سانس لینے میں شدید تکلیف",
  "red_flags.cardiac_chest_pain": "دل کے درد کی علامت",
  "red_flags.stroke_fast": "فالج کی علامات",
  "red_flags.unconscious": "بے ہوشی",
  "red_flags.severe_bleeding": "شدید خون بہنا",
  "red_flags.seizure": "دورے کی علامت",
  "red_flags.allergic_anaphylaxis": "شدید الرجک ردعمل",
  "red_flags.thunderclap_headache": "اچانک انتہائی سر درد",
  "red_flags.meningeal": "بخار کے ساتھ گردن میں اکڑن",
  "red_flags.infant_fever": "تین ماہ سے چھوٹے بچے کو بخار",
  "red_flags.child_dehydration": "بچے میں پانی کی شدید کمی",
  "red_flags.pregnancy_emergency": "حمل کے خطرے کی علامات",
  "red_flags.self_harm": "خود کو نقصان پہنچانے کے خیالات",
  "red_flags.poisoning": "زہر یا زیادہ دوا لینا",
  "red_flags.major_injury": "شدید چوٹ",
  "urgent.fever_prolonged_high": "تیز یا دیر تک بخار",
  "urgent.persistent_vomiting": "کچھ بھی نہ ٹکنا",
  "urgent.moderate_breathing": "سانس میں درمیانی تکلیف",
  "urgent.blood_in_stool_urine": "پیشاب یا پاخانے میں خون",
  "urgent.severe_abdominal": "پیٹ کا شدید درد",
  "urgent.chronic_condition_acute": "دائمی بیماری کے ساتھ نئی علامت",
  "urgent.dengue_warning": "ڈینگی کے خطرے کی علامت",
  "urgent.severe_pain_any": "شدید درد (8+)",
  "urgent.dvt_suspected": "ایک ٹانگ کی سوجن",
  "urgent.tb_screen": "وزن کی کمی اور رات کے پسینے",
  "urgent.palpitations_rest": "آرام کے وقت بھی دل کی دھڑکن",
  "urgent.fever_neck_stiff_mild": "بخار کے ساتھ گردن اکڑنا",
  "urgent.fatigue_exertional": "تھکاوٹ کے ساتھ سانس پھولنا یا پیاس",
  "urgent.hypoglycemia_suspected": "شوگر کم ہونے کی علامت",
  "urgent.yellow_eyes_jaundice": "آنکھیں پیلی ہونا",
  "urgent.palpitations_dizziness": "دھڑکن کے ساتھ چکر",
  "urgent.pregnancy_urinary": "حمل میں پیشاب کا انفیکشن",
  "urgent.young_child_fever": "ننھے بچے کو تیز بخار",
};
const FLAG_SD: Record<string, string> = {
  "red_flags.severe_breathing": "ساهه وٺڻ ۾ سخت تڪليف",
  "red_flags.cardiac_chest_pain": "دل جي سور جي علامت",
  "red_flags.stroke_fast": "فالج جون علامتون",
  "red_flags.unconscious": "بي هوشي",
  "red_flags.severe_bleeding": "سخت رت وهڻ",
  "red_flags.seizure": "دورو پوڻ",
  "red_flags.allergic_anaphylaxis": "سخت الرجي",
  "red_flags.thunderclap_headache": "اچانڪ تمام سردرد",
  "red_flags.meningeal": "بخار سان گڏ ڳچ ۾ اڪڙ",
  "red_flags.infant_fever": "ٽن مهينن کان ننڍڙي ٻار کي بخار",
  "red_flags.child_dehydration": "ٻار ۾ پاڻي جي سخت گهٽتائي",
  "red_flags.pregnancy_emergency": "حمل جي خطرن جون علامتون",
  "red_flags.self_harm": "پاڻ کي نقصان جا خيال",
  "red_flags.poisoning": "زهر جي علامت",
  "red_flags.major_injury": "سخت زخم",
  "urgent.fever_prolonged_high": "تيز يا ڊگهو بخار",
  "urgent.persistent_vomiting": "ڪجهه به نه ترڻ",
  "urgent.moderate_breathing": "ساهه ۾ وچولي تڪليف",
  "urgent.blood_in_stool_urine": "پيشاب يا پاخاني ۾ رت",
  "urgent.severe_abdominal": "پيٽ جو سخت درد",
  "urgent.chronic_condition_acute": "دائمي بيماري سان نيون علامتون",
  "urgent.dengue_warning": "ڊينگي جي خطرني جي علامت",
  "urgent.severe_pain_any": "سخت درد (8+)",
  "urgent.dvt_suspected": "هڪ ٽنگ جي سوڄ",
  "urgent.tb_screen": "وزن گهٽٽائي ۽ رات جا پسينا",
  "urgent.palpitations_rest": "آرام ۾ به دل جي ڌڙڪ",
  "urgent.fever_neck_stiff_mild": "بخار سان گڏ ڳچ اڪڙڻ",
  "urgent.fatigue_exertional": "ٿڪ سان ساهه پُٽڻ يا پياس",
  "urgent.hypoglycemia_suspected": "شوگر گهٽ ٿيڻ جي علامت",
  "urgent.yellow_eyes_jaundice": "اکين پيليون ٿيڻ",
  "urgent.palpitations_dizziness": "ڌڙڪن سان چڪر",
  "urgent.pregnancy_urinary": "حمل ۾ پيشاب جو انفيڪشن",
  "urgent.young_child_fever": "ننڍي ٻار کي تيز بخار",
};

const URGENCY_VISUAL: Record<string, { color: string; icon: typeof Siren }> = {
  emergency: { color: "#DC2626", icon: Siren },
  urgent: { color: "#D97706", icon: AlertTriangle },
  needs_attention: { color: "#2563A6", icon: Eye },
  lower_urgency: { color: "#059669", icon: CircleCheck },
};

// One timeframe phrase per urgency band. Patients act on "by when", not on
// category names (NHS 111 pattern).
const URGENCY_TIME_KEY: Record<string, string> = {
  emergency: "result_time_emergency",
  urgent: "result_time_urgent",
  needs_attention: "result_time_attention",
  lower_urgency: "result_time_lower",
};

function UrgencyGauge({ urgency, label, compact }: { urgency: string; label: string; compact?: boolean }) {
  const vis = URGENCY_VISUAL[urgency] ?? URGENCY_VISUAL.needs_attention;
  const Icon = vis.icon;
  const r = 54;
  const circ = 2 * Math.PI * r;
  // Fill fraction reads at a glance: higher urgency looks fuller and hotter
  const frac = urgency === "emergency" ? 1 : urgency === "urgent" ? 0.75 : urgency === "needs_attention" ? 0.5 : 0.3;
  return (
    <div className={cn("relative shrink-0", compact ? "size-24 sm:size-32" : "size-32")} aria-hidden>
      <svg viewBox="0 0 128 128" className="size-full -rotate-90">
        <circle cx="64" cy="64" r={r} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="11" />
        <motion.circle
          cx="64" cy="64" r={r} fill="none" stroke="#FFFFFF" strokeWidth="11" strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ * (1 - frac) }}
          transition={{ duration: 1, ease: "easeOut", delay: 0.2 }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center">
        <span className="grid place-items-center size-16 rounded-full bg-white/15 backdrop-blur-sm">
          <Icon className="size-8 text-white" />
        </span>
      </span>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function ResultView({ screeningId }: { screeningId?: string }) {
  const { t, lang, rtl } = useI18n();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [shareExpires, setShareExpires] = useState("");
  const [copied, setCopied] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);

  useEffect(() => {
    if (!screeningId) return;
    (async () => {
      try {
        const res = await api.get<Detail>(`/api/screenings/${screeningId}`);
        setDetail(res);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : t("error_generic"));
      }
    })();
  }, [screeningId, t]);

  if (!screeningId) {
    return <EmptyState title={t("no_screenings_yet")} action={<button onClick={() => navigate("screening")} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">{t("new_screening")}</button>} />;
  }
  if (error) return <ErrorNote message={error} />;
  if (!detail) return <PulseLoader label={t("loading")} />;

  const { screening, outcome, explanation } = detail;
  const style = outcome ? URGENCY_STYLES[outcome.urgency] : null;
  const flagLabel = (f: RedFlagInfo) => pick(lang, f.labelEn, FLAG_UR[f.key], FLAG_SD[f.key]) ?? f.labelEn;

  const createShare = async () => {
    setShareBusy(true);
    try {
      const res = await api.post<{ share: { url: string; expiresAt: string } }>(`/api/screenings/${screening.id}/share`, { hours: 72 });
      setShareUrl(res.share.url);
      setShareExpires(fmtDate(res.share.expiresAt, lang));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
    } finally {
      setShareBusy(false);
    }
  };

  const printReport = () => {
    window.open(`/api/screenings/${screening.id}/report`, "_blank");
    setTimeout(() => window.print(), 800);
  };

  // The one main action per urgency band, plus a quiet escape hatch.
  const action = (() => {
    if (!outcome) return null;
    const heroBtn = "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 font-bold text-[14.5px] shadow-lg active:scale-[0.97] transition-all";
    switch (outcome.urgency) {
      case "emergency":
        return {
          timeKey: URGENCY_TIME_KEY.emergency,
          primary: <a href="tel:1122" className={cn(heroBtn, "bg-white text-[#B91C1C] shadow-white/20")}><PhoneCall className="size-4.5" />{t("result_cta_emergency")}</a>,
          ghost: (
            <button onClick={() => navigate("hospitals?emergency=1")} className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-3.5 font-semibold text-[13px] text-white backdrop-blur hover:bg-white/20 active:scale-[0.97] transition-all">
              <MapPin className="size-4" />{t("result_cta_hospital")}
            </button>
          ),
        };
      case "urgent":
        return {
          timeKey: URGENCY_TIME_KEY.urgent,
          primary: <button onClick={() => navigate("hospitals?emergency=1")} className={cn(heroBtn, "bg-white text-[#92400E] shadow-white/20")}><MapPin className="size-4.5" />{t("result_cta_hospital")}</button>,
          ghost: (
            <a href="tel:1122" className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-3.5 font-semibold text-[13px] text-white backdrop-blur hover:bg-white/20 active:scale-[0.97] transition-all">
              <PhoneCall className="size-4" />{t("result_cta_emergency")}
            </a>
          ),
        };
      case "needs_attention":
        return {
          timeKey: URGENCY_TIME_KEY.needs_attention,
          primary: <button onClick={() => navigate("hospitals")} className={cn(heroBtn, "bg-white text-[#056471] shadow-white/20")}><MapPin className="size-4.5" />{t("result_cta_hospital")}</button>,
          ghost: (
            <button onClick={() => navigate(`screening/followup/${screening.id}`)} className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-3.5 font-semibold text-[13px] text-white backdrop-blur hover:bg-white/20 active:scale-[0.97] transition-all">
              <Activity className="size-4" />{t("result_cta_followup")}
            </button>
          ),
        };
      default:
        return {
          timeKey: URGENCY_TIME_KEY.lower_urgency,
          primary: <button onClick={() => navigate(`screening/followup/${screening.id}`)} className={cn(heroBtn, "bg-white text-[#056471] shadow-white/20")}><Activity className="size-4.5" />{t("result_cta_followup")}</button>,
          ghost: (
            <button onClick={() => navigate("hospitals")} className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-3.5 font-semibold text-[13px] text-white backdrop-blur hover:bg-white/20 active:scale-[0.97] transition-all">
              <MapPin className="size-4" />{t("result_cta_hospital")}
            </button>
          ),
        };
    }
  })();

  const MainIcon = outcome ? (URGENCY_VISUAL[outcome.urgency] ?? URGENCY_VISUAL.needs_attention).icon : Eye;

  return (
    <div className="max-w-2xl space-y-4 ss-fade-up">
      {/* Header — quiet, out of the way */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">{t("assessment_ready")}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">{screening.code} · {fmtDate(screening.completedAt ?? screening.createdAt, lang)}</p>
        </div>
        <button onClick={() => navigate("screening")} className="rounded-xl border border-border p-2 hover:bg-muted" aria-label={t("new_screening")}>
          <RotateCcw className="size-4.5" />
        </button>
      </div>

      {!outcome ? (
        <>
          <Banner kind="info" title={t("status_in_progress")}>
            {lang === "en" ? "This screening has not been completed yet." : "یہ اسکریننگ ابھی مکمل نہیں ہوئی۔"}
          </Banner>
          <button onClick={() => navigate(`screening/${screening.id}`)} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">
            {t("continue")}
          </button>
        </>
      ) : (
        <>
          {/* ── Action hero: one decision, one main button, one timeframe ── */}
          <div className="rounded-[28px] p-5 sm:p-6 text-white relative overflow-hidden shadow-xl" style={{ background: `linear-gradient(135deg, ${style?.border ?? "#087F8C"}, ${style?.border ?? "#087F8C"}CC)` }}>
            <MainIcon className="absolute -top-3 -end-3 size-28 opacity-10" aria-hidden />
            <div className="pointer-events-none absolute -bottom-14 -start-10 size-40 rounded-full bg-white/10 blur-2xl" aria-hidden />
            <div className="relative flex items-center gap-4">
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold uppercase tracking-widest opacity-80">{t("result_do_now")}</div>
                <div className="mt-1 font-display text-[1.7rem] sm:text-3xl font-extrabold leading-[1.15]">
                  {t(URGENCY_STYLES[outcome.urgency]?.labelKey ?? "urgency_needs_attention")}
                </div>
                {action && (
                  <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3 py-1.5 text-xs font-bold backdrop-blur-sm">
                    <Clock className="size-3.5" />{t(action.timeKey)}
                  </div>
                )}
              </div>
              <UrgencyGauge urgency={outcome.urgency} label={t(URGENCY_STYLES[outcome.urgency]?.labelKey ?? "urgency_needs_attention")} compact />
            </div>
            {action && (
              <div className="relative mt-4 flex flex-wrap gap-2">
                {action.primary}
                {action.ghost}
              </div>
            )}
          </div>

          {/* Slim honesty strip instead of a heavy banner */}
          <div className="flex items-start gap-2 rounded-xl bg-muted/60 dark:bg-muted/30 px-3.5 py-2.5 text-[11px] text-slatebody leading-relaxed">
            <ShieldCheck className="size-3.5 text-primary shrink-0 mt-0.5" />
            {t("result_disclaimer")}
          </div>

          {/* What this is based on — compact chips row */}
          <div className="ss-card p-4">
            <div className="text-xs font-bold text-slatebody uppercase tracking-wide mb-2 flex items-center gap-2">
              <ListChecks className="size-4 text-primary" />{t("result_symptoms")}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {screening.selectedSymptoms.length === 0 && <span className="text-sm text-muted-foreground">{t("none")}</span>}
              {screening.selectedSymptoms.map((id) => {
                const s = symptomById(id);
                return <span key={id} className="rounded-full bg-secondary text-secondary-foreground text-xs font-semibold px-3 py-1.5">{pick(lang, s?.nameEn, s?.nameUr, s?.nameSd) ?? id}</span>;
              })}
            </div>
            {screening.transcript && (
              <p className="mt-3 text-sm text-slatebody italic border-s-2 border-secondary/50 ps-3 line-clamp-3" dir="auto">"{screening.transcript}"</p>
            )}
          </div>

          {/* Next steps — the journey, action before explanation */}
          <Section title={t("result_steps")} icon={<ClipboardList className="size-4 text-primary" />}>
            <ol className="space-y-2">
              {outcome.recommendedSteps.map((s, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.05, duration: 0.3 }}
                  className="flex items-start gap-3 rounded-xl border border-border/60 bg-card p-3"
                >
                  <span className="grid place-items-center size-6 rounded-full ss-hero-gradient text-white text-[11px] font-bold shrink-0 mt-0.5">{i + 1}</span>
                  <span className="text-sm leading-relaxed">{s}</span>
                </motion.li>
              ))}
            </ol>
          </Section>

          {/* Warning signs — in the patient's own language */}
          {(outcome.matchedRedFlags.length > 0 || outcome.matchedUrgent.length > 0) && (
            <Section title={t("result_flags")} icon={<AlertTriangle className="size-4 text-red-600" />} tone="danger">
              <ul className="space-y-2">
                {[...outcome.matchedRedFlags, ...outcome.matchedUrgent].map((f) => (
                  <li key={f.key} className="flex items-start gap-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-100 dark:border-red-900/50 p-3">
                    <AlertTriangle className="size-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold text-red-900 dark:text-red-200">{flagLabel(f)}</div>
                      <div className="text-xs text-red-800/80 dark:text-red-300/80 mt-0.5 leading-relaxed">{f.rationaleEn}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {/* Possible explanations — numbered soft rows */}
          <Section title={t("result_explanations")} icon={<HelpCircle className="size-4 text-primary" />}>
            <ul className="space-y-2">
              {outcome.possibleExplanations.map((e, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.05, duration: 0.3 }}
                  className="flex items-start gap-2.5 rounded-xl bg-muted/60 dark:bg-muted/30 p-3"
                >
                  <span className="grid place-items-center size-5.5 rounded-full bg-secondary text-secondary-foreground text-[11px] font-bold shrink-0 mt-0.5">{i + 1}</span>
                  <span className="text-sm leading-relaxed">{e}</span>
                </motion.li>
              ))}
            </ul>
          </Section>

          {/* Emergency guidance — always visible, one card */}
          <Banner kind="emergency" title={t("result_when_emergency")}>
            {outcome.whenEmergencyEn}
          </Banner>

          {/* Doctor extras — missing info + engine reasoning, tucked away */}
          {(outcome.missingInfo.length > 0 || explanation?.reasoning) && (
            <details className="ss-card p-5 group">
              <summary className="flex items-center gap-2 text-sm font-bold cursor-pointer list-none select-none">
                <ShieldCheck className="size-4 text-primary" />
                {t("result_missing")}
                <ChevronDown className="ms-auto size-4 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <div className="mt-3 space-y-3">
                {outcome.missingInfo.length > 0 && (
                  <ul className="space-y-1.5 text-sm">
                    {outcome.missingInfo.map((m, i) => <li key={i} className="flex gap-2"><span className="text-muted-foreground">•</span>{m}</li>)}
                  </ul>
                )}
                {explanation?.reasoning && (
                  <p className="text-sm leading-relaxed text-slatebody border-t border-border/60 pt-3">{explanation.reasoning}</p>
                )}
              </div>
            </details>
          )}

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <a href={`/api/screenings/${screening.id}/report`} target="_blank" rel="noreferrer" className="col-span-2 sm:col-span-1 ss-hero-gradient text-white rounded-2xl py-3.5 font-bold text-sm inline-flex items-center justify-center gap-2 shadow-md shadow-teal-900/15">
              <FileDown className="size-4.5" /> {t("download_report")}
            </a>
            <button onClick={printReport} className="rounded-2xl border-2 border-border bg-card py-3.5 font-semibold text-sm inline-flex items-center justify-center gap-2">
              <Printer className="size-4.5" /> {lang === "en" ? "Print" : "پرنٹ"}
            </button>
            <button onClick={createShare} disabled={shareBusy} className="rounded-2xl border-2 border-primary/30 bg-secondary py-3.5 font-semibold text-sm text-secondary-foreground inline-flex items-center justify-center gap-2 disabled:opacity-60">
              {shareBusy ? <Loader2 className="size-4.5 animate-spin" /> : <Share2 className="size-4.5" />} {t("doctor_summary")}
            </button>
            <button onClick={() => navigate(`screening/followup/${screening.id}`)} className="rounded-2xl border-2 border-border bg-card py-3.5 font-semibold text-sm inline-flex items-center justify-center gap-2">
              <Activity className="size-4.5 text-primary" /> {t("start_followup")}
            </button>
          </div>

          {/* Share link result */}
          {shareUrl && (
            <div className="ss-card p-4 space-y-3 ss-fade-up">
              <div className="font-bold text-sm">{t("share_link_title")}</div>
              <p className="text-xs text-muted-foreground leading-relaxed">{t("share_link_note")} ({t("expires")}: {shareExpires})</p>
              <div className="flex gap-2">
                <input readOnly value={shareUrl} className="flex-1 rounded-lg border border-border bg-muted/50 px-3 py-2.5 text-xs font-mono" onFocus={(e) => e.target.select()} />
                <button
                  onClick={() => { navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
                  className="rounded-lg bg-primary text-primary-foreground px-4 font-bold text-sm inline-flex items-center gap-1.5"
                >
                  {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? t("copied") : t("copy_link")}
                </button>
              </div>
              <a href={shareUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-primary underline underline-offset-2">
                {t("view")} · {t("doctor_summary")}
              </a>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Section({ title, children, icon, tone }: { title: string; children: React.ReactNode; icon?: React.ReactNode; tone?: "danger" }) {
  return (
    <section className={cn("ss-card p-5", tone === "danger" && "border border-red-100 dark:border-red-900/40")}>
      <h2 className="font-bold text-[15px] flex items-center gap-2 mb-3">{icon}{title}</h2>
      {children}
    </section>
  );
}

// Public share view (accessible without login via token link)
export function SharedSummaryView({ token }: { token: string }) {
  const { t, lang } = useI18n();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get<{ summary: Record<string, unknown>; note: string }>(`/api/share/${token}`);
        setData(res);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : t("error_generic"));
      }
    })();
  }, [token, t]);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-5 py-8 space-y-4">
        <div className="ss-hero-gradient rounded-2xl p-5 text-white">
          <div className="font-extrabold text-lg">VitalSense · {t("doctor_summary")}</div>
          <div className="text-xs opacity-80 mt-1">{t("tagline")}</div>
        </div>
        {error && <ErrorNote message={error} />}
        {!data && !error && <Spinner label={t("loading")} />}
        {data && (
          <div className="ss-card p-5 space-y-4">
            {(() => {
              const s = data.summary as Record<string, unknown>;
              return (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold">{String(s.screeningCode)}</div>
                      <div className="text-xs text-muted-foreground">{fmtDate(String(s.screeningDate), lang)}</div>
                    </div>
                    <UrgencyBadge urgency={String(s.urgency)} />
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase text-slatebody mb-1.5">{t("review_symptoms")}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(s.symptoms as string[]).map((x) => <span key={x} className="rounded-full bg-secondary text-secondary-foreground text-xs font-semibold px-3 py-1.5">{x}</span>)}
                    </div>
                  </div>
                  {s.transcript && <p className="text-sm italic border-s-2 border-secondary/50 ps-3" dir="auto">"{String(s.transcript)}"</p>}
                  {Array.isArray(s.redFlags) && (s.redFlags as string[]).length > 0 && (
                    <Banner kind="emergency" title={t("result_flags")}>
                      <ul className="list-disc ps-4">{(s.redFlags as string[]).map((f) => <li key={f}>{f}</li>)}</ul>
                    </Banner>
                  )}
                  <div>
                    <div className="text-xs font-bold uppercase text-slatebody mb-1">{t("result_summary")}</div>
                    <p className="text-sm leading-relaxed" dir="auto">{String(s.summaryText)}</p>
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase text-slatebody mb-1">{t("result_steps")}</div>
                    <ol className="space-y-1.5 list-decimal ps-5 text-sm" dir="auto">
                      {(s.recommendedSteps as string[]).map((x, i) => <li key={i}>{x}</li>)}
                    </ol>
                  </div>
                  <div className="text-xs text-muted-foreground border-t border-border/60 pt-3 leading-relaxed">
                    {String(data.note)}<br />{String(s.protocolVersion)}
                  </div>
                </>
              );
            })()}
          </div>
        )}
        <p className="text-center text-[11px] text-muted-foreground">© VitalSense · confidential patient-prepared summary.</p>
      </div>
    </div>
  );
}
