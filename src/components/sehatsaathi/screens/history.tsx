"use client";
// My Health History (Module 9) — timeline of screenings, search, view, delete.
// Every card reads like a sentence: what happened, when, and what to do next.
import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Search, FolderHeart, ChevronRight, FileText, Mic, MessageSquareText,
  ListChecks, UserRound, Clock,
} from "lucide-react";
import { UrgencyBadge, Spinner, EmptyState, ErrorNote } from "../shared/ui";
import { useI18n, pick } from "../lib/i18n";
import { navigate } from "../lib/router";
import { api, ApiError, fmtDate } from "../lib/api";
import { symptomById } from "@/lib/clinical/symptoms";
import type { ScreeningListItem } from "../types";

const METHOD_ICON: Record<string, typeof Mic> = {
  voice: Mic, text: MessageSquareText, checklist: ListChecks,
};

export function HistoryScreen() {
  const { t, lang } = useI18n();
  const tr3 = (en: string, ur: string, sd: string) => (lang === "en" ? en : lang === "ur" ? ur : sd);
  const [items, setItems] = useState<ScreeningListItem[] | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "completed" | "in_progress">("all");
  const [error, setError] = useState("");

  const load = async (query: string) => {
    try {
      const res = await api.get<{ screenings: ScreeningListItem[] }>(`/api/screenings/list?q=${encodeURIComponent(query)}&limit=100`);
      setItems(res.screenings);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
    }
  };

  useEffect(() => {
    const id = setTimeout(() => load(q), 300);
    return () => clearTimeout(id);
  }, [q]);

  const shown = useMemo(
    () => (items ?? []).filter((s) => filter === "all" || (filter === "completed" ? s.status === "completed" : s.status !== "completed")),
    [items, filter],
  );

  const relDay = (iso: string) => {
    const one = 86400000;
    const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / one);
    if (days <= 0) return tr3("Today", "آج", "اَڄ");
    if (days === 1) return tr3("Yesterday", "کل", "ڪالهه");
    if (days < 7) return tr3(`${days} days ago`, `${days} دن پہلے`, `${days} ڏينهن اڳ`);
    return fmtDate(iso, lang);
  };

  const chipCls = "inline-flex items-center gap-1 rounded-full text-[11px] font-semibold px-2.5 py-1";

  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute start-3.5 top-1/2 -translate-y-1/2 size-4.5 text-muted-foreground" />
          <input
            value={q} onChange={(e) => setQ(e.target.value)}
            placeholder={t("search_history")}
            className="w-full ss-card ps-11 pe-4 py-3 text-sm outline-none focus:border-primary bg-card rounded-2xl border-2 border-border"
          />
        </div>
      </div>

      <div className="flex gap-2">
        {(["all", "completed", "in_progress"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`rounded-full border-2 px-4 py-1.5 text-xs font-bold transition-all ${filter === f ? "border-transparent ss-hero-gradient text-white shadow-md shadow-teal-900/20" : "border-border text-slatebody hover:border-primary/40"}`}
          >
            {f === "all" ? (lang === "en" ? "All" : "سب") : t(f === "completed" ? "status_completed" : "status_in_progress")}
          </button>
        ))}
      </div>

      {error && <ErrorNote message={error} />}

      {items === null ? (
        <Spinner label={t("loading")} />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={<FolderHeart className="size-8" />}
          title={t("no_screenings_yet")}
          action={<button onClick={() => navigate("screening")} className="mt-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">{t("start_screening")}</button>}
        />
      ) : (
        <div className="relative space-y-3 ps-6">
          <div className="absolute inset-y-3 start-[9px] w-0.5 bg-border" aria-hidden />
          {shown.map((s, i) => {
            const dot = s.urgency === "emergency" ? "bg-red-500" : s.urgency === "urgent" ? "bg-amber-500" : s.urgency === "needs_attention" ? "bg-blue-500" : s.status === "completed" ? "bg-emerald-500" : "bg-slate-400";
            const Icon = METHOD_ICON[s.method] ?? ListChecks;
            // Headline reads like a sentence: what was checked, not a code.
            const names = s.selectedSymptoms.slice(0, 3).map((id) => pick(lang, symptomById(id)?.nameEn, symptomById(id)?.nameUr, symptomById(id)?.nameSd));
            const headline = names.length > 0
              ? names.join(", ") + (s.selectedSymptoms.length > 3 ? ` +${s.selectedSymptoms.length - 3}` : "")
              : s.status === "completed" ? t("assessment_ready") : t("status_in_progress");
            return (
              <motion.div
                key={s.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.05, 0.3), duration: 0.3, ease: "easeOut" }}
                className="relative ss-card ss-card-hover p-4"
              >
                <span className={`absolute -start-6 top-6 size-3.5 rounded-full ring-4 ring-background ${dot}`} aria-hidden />
                <button onClick={() => navigate(s.status === "completed" ? `screening/result/${s.id}` : `screening/${s.id}`)} className="w-full text-start">
                  {/* Headline row: what happened + how urgent */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="grid place-items-center size-9 rounded-xl bg-gradient-to-br from-[#087F8C] to-[#2563A6] text-white shadow-md shadow-teal-900/15 shrink-0">
                        <Icon className="size-4.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-sm leading-tight">{headline}</div>
                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-0.5">
                          <Clock className="size-3" /> {relDay(s.createdAt)}
                          {s.subjectName && (
                            <span className={chipCls + " bg-muted text-slatebody ms-1"}>
                              <UserRound className="size-3" /> {s.subjectName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <UrgencyBadge urgency={s.urgency} />
                  </div>

                  {/* Symptom chips (only when not already the headline) */}
                  {s.selectedSymptoms.length > 3 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {s.selectedSymptoms.slice(3, 6).map((id) => (
                        <span key={id} className={chipCls + " bg-secondary text-secondary-foreground"}>
                          {pick(lang, symptomById(id)?.nameEn, symptomById(id)?.nameUr, symptomById(id)?.nameSd) ?? id}
                        </span>
                      ))}
                    </div>
                  )}
                </button>

                <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-border/50 flex-wrap">
                  <button onClick={() => navigate(`screening/followup/${s.id}`)} className="rounded-full bg-secondary text-secondary-foreground text-[11px] font-bold px-3 py-1.5 inline-flex items-center gap-1 hover:brightness-95 active:scale-95 transition-all">
                    <ChevronRight className="size-3.5 rtl:rotate-180" /> {t("follow_up")}
                  </button>
                  {s.reports.length > 0 && (
                    <span className="rounded-full bg-muted text-slatebody text-[11px] font-semibold px-2.5 py-1.5 inline-flex items-center gap-1">
                      <FileText className="size-3" /> {s.reports.length} PDF
                    </span>
                  )}
                  {s.status === "completed" && (
                    <>
                      <a href={`/api/screenings/${s.id}/report`} target="_blank" rel="noreferrer" className="rounded-full border-2 border-border text-slatebody text-[11px] font-bold px-3 py-1.5 inline-flex items-center gap-1 hover:border-primary/40 active:scale-95 transition-all">
                        <FileText className="size-3.5" /> {t("download_report")}
                      </a>
                      <a href={`/api/screenings/${s.id}/doctor-summary`} target="_blank" rel="noreferrer" className="rounded-full border-2 border-border text-slatebody text-[11px] font-bold px-3 py-1.5 inline-flex items-center gap-1 hover:border-primary/40 active:scale-95 transition-all">
                        {t("doctor_summary")}
                      </a>
                    </>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
