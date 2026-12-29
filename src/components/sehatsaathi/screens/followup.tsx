"use client";
// Follow-up & Symptom Tracking (Module 12). Big friendly status cards, an
// empathetic AI reply for every status, a mood driven severity meter, and a
// visual timeline of every check in. "Feeling drained" has its own caring
// response, because tired patients need rest advice, not pressure.
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { TrendingUp, Minus, TrendingDown, Sparkles, Activity, Loader2, Smile, Meh, Frown, ShieldAlert, BatteryLow } from "lucide-react";
import { cn } from "@/lib/utils";
import { Banner, ErrorNote, Spinner, SectionTitle } from "../shared/ui";
import { AiAvatar } from "../shared/ai-orb";
import { useI18n } from "../lib/i18n";
import { navigate } from "../lib/router";
import { api, ApiError, fmtDate } from "../lib/api";
import { symptomById } from "@/lib/clinical/symptoms";
import { pick } from "../lib/i18n";
import { SYMPTOMS } from "@/lib/clinical/symptoms";
import type { ScreeningListItem } from "../types";

interface FollowUpRow {
  id: string;
  status: string;
  severityScore: number | null;
  notes: string | null;
  newSymptoms: string[];
  autoAssessment: { escalate: string | null; notes: string[] } | null;
  createdAt: string;
}

const STATUS_META: Record<string, { tone: string; dot: string; tile: string }> = {
  improving: { tone: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60", dot: "bg-emerald-500", tile: "from-emerald-100 to-white text-emerald-600 dark:from-emerald-500/25 dark:to-transparent dark:text-emerald-300" },
  unchanged: { tone: "bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700", dot: "bg-slate-400", tile: "from-slate-100 to-white text-slate-600 dark:from-slate-500/25 dark:to-transparent dark:text-slate-300" },
  worsening: { tone: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/60", dot: "bg-red-500", tile: "from-red-100 to-white text-red-600 dark:from-red-500/25 dark:to-transparent dark:text-red-300" },
  tired: { tone: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-900/60", dot: "bg-violet-500", tile: "from-violet-100 to-white text-violet-600 dark:from-violet-500/25 dark:to-transparent dark:text-violet-300" },
  new_symptoms: { tone: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60", dot: "bg-amber-500", tile: "from-amber-100 to-white text-amber-600 dark:from-amber-500/25 dark:to-transparent dark:text-amber-300" },
};

export function FollowUpView({ screeningId }: { screeningId?: string }) {
  const { t, lang } = useI18n();
  const tr3 = (en: string, ur: string, sd: string) => (lang === "en" ? en : lang === "ur" ? ur : sd);
  const [screening, setScreening] = useState<ScreeningListItem | null>(null);
  const [rows, setRows] = useState<FollowUpRow[] | null>(null);
  const [status, setStatus] = useState<string>("improving");
  const [newSymptoms, setNewSymptoms] = useState<string[]>([]);
  const [severity, setSeverity] = useState<number>(5);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [safety, setSafety] = useState<{ escalate: string | null; notes: string[] } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!screeningId) return;
    (async () => {
      try {
        const [listRes, fuRes] = await Promise.all([
          api.get<{ screenings: ScreeningListItem[] }>("/api/screenings/list?limit=100"),
          api.get<{ followUps: FollowUpRow[] }>(`/api/screenings/${screeningId}/followups`),
        ]);
        setScreening(listRes.screenings.find((s) => s.id === screeningId) ?? null);
        setRows(fuRes.followUps);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : t("error_generic"));
      }
    })();
  }, [screeningId, t]);

  if (!screeningId) {
    return <div className="max-w-xl"><ErrorNote message={tr3("Open a screening from My Health to start follow-up.", "فالو اپ کے لیے میری صحت سے اسکریننگ کھولیں۔", "فالو اپ لاءِ منهنجي صحت مان اسڪريننگ کوليو.")} /></div>;
  }
  if (error && !rows) return <ErrorNote message={error} />;
  if (!rows) return <Spinner label={t("loading")} />;

  const save = async () => {
    setBusy(true); setError(""); setSaved(false);
    try {
      const res = await api.post<{ safety: { escalate: string | null; notes: string[] } }>(`/api/screenings/${screeningId}/followups`, {
        status,
        newSymptoms: status === "new_symptoms" ? newSymptoms : [],
        severityScore: severity,
        notes: notes || undefined,
      });
      setSafety(res.safety);
      setSaved(true);
      setNotes("");
      const fuRes = await api.get<{ followUps: FollowUpRow[] }>(`/api/screenings/${screeningId}/followups`);
      setRows(fuRes.followUps);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
    } finally {
      setBusy(false);
    }
  };

  const options = [
    { id: "improving", icon: TrendingUp, label: t("fu_improving"), caption: tr3("Recovering nicely", "اچھا ہو رہا ہے", "سهيو پيو"), meta: STATUS_META.improving },
    { id: "unchanged", icon: Minus, label: t("fu_unchanged"), caption: tr3("About the same", "پہلے جیسا ہی", "اڳيون جهڙو"), meta: STATUS_META.unchanged },
    { id: "worsening", icon: TrendingDown, label: t("fu_worsening"), caption: tr3("Needs action today", "آج ہی اقدام کروائیں", "اڄ ئي ڪارروائي"), meta: STATUS_META.worsening },
    { id: "tired", icon: BatteryLow, label: t("fu_tired"), caption: tr3("Just drained, rest first", "صرف تھکاؤٹ، آرام کریں", "رڳو ٿڪ، آرام ڪريو"), meta: STATUS_META.tired },
  ];
  const wideOption = { id: "new_symptoms", icon: Sparkles, label: t("fu_new"), caption: tr3("Something new appeared", "کوئی نئی علامت آئی", "ڪا نئين علامت آئي"), meta: STATUS_META.new_symptoms };

  const mood = severity <= 3
    ? { icon: Smile, cls: "text-emerald-600 dark:text-emerald-400", accent: "#059669" }
    : severity <= 6
      ? { icon: Meh, cls: "text-amber-600 dark:text-amber-400", accent: "#D97706" }
      : { icon: Frown, cls: "text-red-600 dark:text-red-400", accent: "#DC2626" };
  const MoodIcon = mood.icon;

  const severityBar = (score: number | null) => (
    <span className="inline-flex items-center gap-2">
      <span className="flex gap-0.5" aria-hidden>
        {Array.from({ length: 10 }).map((_, i) => (
          <span
            key={i}
            className={cn(
              "w-1.5 rounded-full",
              score !== null && i < score
                ? score <= 3 ? "bg-emerald-500" : score <= 6 ? "bg-amber-500" : "bg-red-500"
                : "bg-border",
            )}
            style={{ height: 10 + i * 1.1 }}
          />
        ))}
      </span>
      {score !== null && <span className="font-mono text-[11px] font-bold text-slatebody">{score}/10</span>}
    </span>
  );

  return (
    <div className="max-w-2xl space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3 ss-fade-up">
        <span className="grid place-items-center size-11 rounded-2xl ss-hero-gradient text-white shadow-md shadow-teal-900/15 shrink-0">
          <Activity className="size-5.5" />
        </span>
        <div className="min-w-0">
          <h1 className="text-lg font-extrabold tracking-tight leading-tight">{t("followup_title")}</h1>
          <p className="text-xs text-muted-foreground">{screening?.code}{screening?.subjectName ? ` · ${screening.subjectName}` : ""}</p>
        </div>
      </div>

      {/* One slim safety line instead of a heavy banner */}
      <div className="flex items-start gap-2 rounded-xl bg-muted/60 dark:bg-muted/30 px-3.5 py-2.5 text-[11px] text-slatebody leading-relaxed ss-fade-up">
        <ShieldAlert className="size-3.5 text-amber-600 shrink-0 mt-0.5" />
        {t("fu_safety_note")}
      </div>

      {safety && (
        <div className="space-y-2 ss-fade-up">
          {safety.notes.map((n, i) => (
            <Banner key={i} kind={safety.escalate ? (safety.escalate === "urgent" ? "emergency" : "warning") : "success"} title={n} />
          ))}
        </div>
      )}
      {saved && !safety?.notes.length && <Banner kind="success" title={t("saved")} />}

      {/* Status picker — four big tappable cards, then the wide new-symptoms card */}
      <div className="ss-card p-5 space-y-4 ss-fade-up">
        <div className="grid grid-cols-2 gap-2.5">
          {[...options, wideOption].map((o, i) => {
            const active = status === o.id;
            const wide = o.id === "new_symptoms";
            return (
              <motion.button
                key={o.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05, duration: 0.28 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => { setStatus(o.id); setSaved(false); setSafety(null); }}
                aria-pressed={active}
                className={cn(
                  "flex items-center gap-3 rounded-2xl border-2 p-3.5 text-start transition-all",
                  wide && "col-span-2",
                  active ? cn(o.meta.tone, "ring-2 ring-offset-1 ring-current/30 scale-[1.02] shadow-md") : "border-border hover:border-primary/30",
                )}
              >
                <span className={cn("grid place-items-center size-11 rounded-2xl bg-gradient-to-br shadow-sm transition-transform shrink-0", o.meta.tile, active && "scale-110")}>
                  <o.icon className="size-5.5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-bold leading-tight">{o.label}</span>
                  <span className="block text-[10.5px] opacity-70 leading-tight mt-0.5">{o.caption}</span>
                </span>
              </motion.button>
            );
          })}
        </div>

        {/* The app answers back like a person, not a form */}
        <div className="flex items-start gap-2.5 ss-fade-up" key={status}>
          <AiAvatar size={30} />
          <div className="rounded-2xl rounded-ss-md bg-secondary/80 px-4 py-3 text-[13px] font-medium leading-relaxed text-secondary-foreground">
            {t(`fu_reply_${status === "new_symptoms" ? "new" : status}`)}
          </div>
        </div>

        {status === "new_symptoms" && (
          <div className="ss-fade-up">
            <div className="text-xs font-bold text-slatebody mb-2">{t("fu_new_symptoms")}</div>
            <div className="flex flex-wrap gap-2">
              {SYMPTOMS.filter((s) => s.id !== "other").map((s) => {
                const active = newSymptoms.includes(s.id);
                return (
                  <button key={s.id} onClick={() => setNewSymptoms(active ? newSymptoms.filter((x) => x !== s.id) : [...newSymptoms, s.id])}
                    aria-pressed={active}
                    className={cn("rounded-full border-2 px-3.5 py-1.5 text-xs font-semibold transition-all", active ? "border-transparent ss-hero-gradient text-white shadow-sm" : "border-border text-slatebody hover:border-primary/40")}>
                    {pick(lang, s.nameEn, s.nameUr, s.nameSd)}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Severity with mood feedback */}
        <div>
          <div className="flex justify-between text-xs font-semibold text-slatebody mb-1.5">
            <span>{t("fu_severity")}</span>
            <span className={cn("inline-flex items-center gap-1.5 font-bold")}>
              <MoodIcon className={cn("size-4.5", mood.cls)} />
              <span className="font-mono">{severity}/10</span>
            </span>
          </div>
          <input
            type="range" min={1} max={10} value={severity}
            onChange={(e) => setSeverity(Number(e.target.value))}
            className="w-full cursor-pointer"
            style={{ accentColor: mood.accent }}
            aria-label={t("fu_severity")}
          />
          <div className="flex justify-between text-[10px] text-muted-foreground mt-0.5">
            <span>{tr3("Light", "ہلکا", "هلڪو")}</span>
            <span>{tr3("Severe", "شدید", "سخت")}</span>
          </div>
        </div>

        <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t("fu_notes")} className="w-full rounded-xl border-2 border-border focus:border-primary outline-none p-3 bg-card resize-none text-sm" />

        {error && <ErrorNote message={error} />}
        <button onClick={save} disabled={busy} className="w-full ss-hero-gradient text-white rounded-2xl py-3.5 font-bold disabled:opacity-60 inline-flex items-center justify-center gap-2 shadow-md shadow-teal-900/15 active:scale-[0.99] transition-transform">
          {busy ? <Loader2 className="size-4.5 animate-spin" /> : <Activity className="size-4.5" />} {t("fu_save")}
        </button>
      </div>

      {/* Timeline */}
      <section className="ss-fade-up">
        <SectionTitle>{t("fu_timeline")}</SectionTitle>
        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed py-10 px-6 text-center bg-muted/30">
            <Activity className="size-7 text-primary/50" />
            <p className="text-sm text-muted-foreground">{tr3("Your first check in will appear here.", "پہلا چیک ان یہاں نظر آئے گا۔", "پهريون چيڪ ان هتي نظر ايندو.")}</p>
          </div>
        ) : (
          <div className="relative space-y-3 ps-6">
            <div className="absolute inset-y-2 start-[9px] w-0.5 bg-border" aria-hidden />
            {rows.map((r, i) => {
              const meta = STATUS_META[r.status] ?? STATUS_META.unchanged;
              const label = options.find((o) => o.id === r.status)?.label ?? r.status;
              const Icon = options.find((o) => o.id === r.status)?.icon ?? Minus;
              return (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.05, 0.25), duration: 0.3 }}
                  className="relative ss-card p-4"
                >
                  <span className={cn("absolute -start-6 top-5 size-3.5 rounded-full ring-4 ring-background", meta.dot)} aria-hidden />
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className={cn("grid place-items-center size-8 rounded-lg border", meta.tone)}>
                        <Icon className="size-4" />
                      </span>
                      <div className="font-bold text-sm">{label}</div>
                    </div>
                    <div className="text-xs text-muted-foreground">{fmtDate(r.createdAt, lang)}</div>
                  </div>
                  {r.severityScore !== null && (
                    <div className="mt-2.5">{severityBar(r.severityScore)}</div>
                  )}
                  {r.newSymptoms.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {r.newSymptoms.map((id) => (
                        <span key={id} className="rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 px-2.5 py-1 text-[11px] font-semibold">
                          {pick(lang, symptomById(id)?.nameEn, symptomById(id)?.nameUr, symptomById(id)?.nameSd)}
                        </span>
                      ))}
                    </div>
                  )}
                  {r.notes && <p className="mt-2 text-sm text-slatebody">{r.notes}</p>}
                  {r.autoAssessment?.notes?.length ? (
                    <div className="mt-2 rounded-lg bg-muted/60 dark:bg-muted/30 p-2.5 text-xs text-slatebody leading-relaxed">
                      {r.autoAssessment.notes.map((n, j) => <div key={j}>• {n}</div>)}
                    </div>
                  ) : null}
                </motion.div>
              );
            })}
          </div>
        )}
        <button onClick={() => navigate(`screening/result/${screeningId}`)} className="mt-4 text-sm font-semibold text-primary underline underline-offset-2">
          {t("view")}
        </button>
      </section>
    </div>
  );
}
