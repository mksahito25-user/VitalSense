"use client";
import React, { useEffect, useRef, useState } from "react";
import { motion, animate, useReducedMotion } from "framer-motion";
import { Mic, MapPin, FileText, FolderHeart, Sparkles, ArrowRight, Activity, Stethoscope, MessageSquareText, PersonStanding, Pill, HeartPulse, Clock, Scan, Thermometer, Bug } from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionTitle, UrgencyBadge, EmptyState, Skeleton } from "../shared/ui";
import { AiBadge } from "../shared/ai-orb";
import { ECG_D, ECG_FILL_D } from "../shared/vital-pulse";
import { useI18n } from "../lib/i18n";
import { navigate } from "../lib/router";
import { useApp } from "../lib/store";
import { api, fmtDate } from "../lib/api";
import { symptomById } from "@/lib/clinical/symptoms";
import { pick } from "../lib/i18n";
import type { ScreeningListItem, ReportItem, Lang } from "../types";

// A readable one line summary instead of a count: "Fever, cough + 2 more".
function symptomSentence(s: ScreeningListItem, lang: string): string {
  const l = lang as Lang;
  const names = s.selectedSymptoms
    .map((id) => symptomById(id))
    .filter(Boolean)
    .map((d) => pick(l, d!.nameEn, d!.nameUr, d!.nameSd));
  if (names.length === 0) return s.code;
  const head = names.slice(0, 2).join(", ");
  if (names.length <= 2) return head;
  const more = l === "ur" ? "اور" : l === "sd" ? "ٻيا" : "more";
  return `${head} + ${names.length - 2} ${more}`;
}

const fadeUp = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
};

// Count up to the real number once it arrives (keeps stats feeling alive)
function AnimatedNumber({ value }: { value: number }) {
  const [n, setN] = useState(0);
  const first = useRef(true);
  useEffect(() => {
    const ctrl = animate(first.current ? value : 0, value, {
      duration: 0.8,
      ease: "easeOut",
      onUpdate: (v) => setN(Math.round(v)),
    });
    first.current = false;
    return () => ctrl.stop();
  }, [value]);
  return <>{n}</>;
}

// Small progress arc for today's doses. Turns green when the day is done.
function DoseRing({ done, total }: { done: number; total: number }) {
  const pct = total > 0 ? done / total : 0;
  const r = 15;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 36 36" className="size-9 -rotate-90" aria-hidden>
      <circle cx="18" cy="18" r={r} fill="none" strokeWidth="4" className="stroke-violet-200/80 dark:stroke-violet-900/70" />
      <motion.circle
        cx="18" cy="18" r={r} fill="none" strokeWidth="4" strokeLinecap="round"
        className={pct >= 1 ? "stroke-emerald-500" : "stroke-violet-500"}
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - pct) }}
        transition={{ duration: 0.9, ease: "easeOut", delay: 0.25 }}
      />
    </svg>
  );
}

export function DashboardScreen() {
  const { t, lang, rtl } = useI18n();
  const { me } = useApp();
  const [screenings, setScreenings] = useState<ScreeningListItem[] | null>(null);
  const [reports, setReports] = useState<ReportItem[] | null>(null);
  const [careMeds, setCareMeds] = useState<{ name: string; slot: string } | null>(null);
  const [careDoses, setCareDoses] = useState<{ done: number; total: number } | null>(null);
  const [careVital, setCareVital] = useState<{ label: string; value: string; stage: string } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [s, r] = await Promise.all([
          api.get<{ screenings: ScreeningListItem[] }>("/api/screenings/list?limit=3"),
          api.get<{ reports: ReportItem[] }>("/api/reports"),
        ]);
        setScreenings(s.screenings);
        setReports(r.reports);
      } catch {
        setScreenings([]); setReports([]);
      }
      // Daily care glance: next dose + latest reading. Quiet failure keeps the
      // dashboard fast for users who never touch these features.
      try {
        const m = await api.get<{ medications: { id: string; name: string; active: boolean; times: string; logs: { doseKey: string; status: string; day: string }[] }[]; logs: { medicationId: string; doseKey: string; day: string; status: string }[] }>(`/api/medications?day=${localDay()}`);
        const active = m.medications.filter((x) => x.active);
        const now = new Date();
        const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
        let next: { name: string; slot: string } | null = null;
        let done = 0;
        let total = 0;
        const dayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
        const takenKeys = new Set(m.logs.filter((l) => l.day === dayKey && l.status === "taken").map((l) => `${l.medicationId}|${l.doseKey}`));
        const upcoming: { name: string; slot: string }[] = [];
        for (const med of active) {
          let slots: string[] = [];
          try { slots = JSON.parse(med.times) as string[]; } catch { continue; }
          for (const slot of slots) {
            total++;
            if (takenKeys.has(`${med.id}|${slot}`)) { done++; continue; }
            if (slot >= hhmm(now)) upcoming.push({ name: med.name, slot });
          }
        }
        upcoming.sort((a, b) => a.slot.localeCompare(b.slot));
        setCareDoses({ done, total });
        next = upcoming[0] ?? null;
        setCareMeds(next);
      } catch { /* no meds yet */ }
      try {
        const v = await api.get<{ readings: { kind: string; sys: number | null; dia: number | null; value: number | null; stage: string | null; takenAt: string }[] }>("/api/vitals?limit=40");
        const bp = v.readings.find((x) => x.kind === "bp");
        const sugar = v.readings.find((x) => x.kind === "sugar");
        const pick = bp ?? sugar;
        if (pick) {
          setCareVital({
            label: pick.kind === "bp" ? t("vit_bp") : t("vit_sugar"),
            value: pick.kind === "bp" ? `${pick.sys}/${pick.dia}` : String(Math.round(pick.value ?? 0)),
            stage: pick.stage ?? "",
          });
        }
      } catch { /* no readings yet */ }
    })();
  }, [t]);

  const name = me?.user?.name?.split(" ")[0] ?? "";
  const completed = (screenings ?? []).filter((s) => s.status === "completed").length;
  const reduce = useReducedMotion();
  const nextDoseLabel = pick(lang, "Next dose", "اگلی خوراک", "اڳيون خوراڪ");

  const quick = [
    { icon: Mic, label: t("qa_voice"), path: "screening/voice", tint: "from-[#E6F4F5] to-white text-[#087F8C]" },
    { icon: PersonStanding, label: lang === "en" ? "Body map" : lang === "ur" ? "باڈی میپ" : "بڊي ميپ", path: "screening/checklist", tint: "from-[#E4DEFA] to-white text-violet-600" },
    { icon: MapPin, label: t("qa_hospitals"), path: "hospitals", tint: "from-[#CDEFE3] to-white text-emerald-600" },
    { icon: FolderHeart, label: t("nav_health"), path: "health", tint: "from-amber-100 to-white text-amber-600" },
  ];

  const hour = new Date().getHours();
  const greeting = lang === "en" ? (hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening") : lang === "ur" ? (hour < 12 ? "صبح بخیر" : hour < 17 ? "دوپہر بخیر" : "شام بخیر") : (hour < 12 ? "صبح جيو" : hour < 17 ? "منجهند جيو" : "شام جيو");

  return (
    <div className="space-y-7 max-w-3xl">
      {/* Health pulse hero — greeting, AI checkup and today's numbers in one card */}
      <motion.section
        aria-label={t("dash_primary_title")}
        initial={{ opacity: 0, y: 16, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, delay: 0.06 }}
        className="relative overflow-hidden rounded-[28px] ss-hero-gradient text-white shadow-xl shadow-teal-900/20"
      >
        {/* faint clinical grid */}
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.9) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.9) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />
        {/* soft orbs */}
        <div className="pointer-events-none absolute -top-16 -end-12 size-48 rounded-full bg-white/10 blur-2xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-24 start-6 size-48 rounded-full bg-[#8B5CF6]/25 blur-3xl" aria-hidden />

        <div className="relative p-5 pb-3 sm:p-7 sm:pb-4">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-[13.5px] font-semibold text-white/85">{greeting}{name ? `, ${name}` : ""}</p>
            <AiBadge label="AI" className="!bg-white/15 !border-white/25 !shadow-none shrink-0" />
          </div>

          <h2 className="mt-2 font-display text-[1.4rem] sm:text-3xl font-extrabold leading-snug tracking-tight">{t("dash_primary_sub")}</h2>
          <p className="mt-1 text-[12.5px] font-medium text-white/75">{t("dash_primary_title")}</p>

          {(careMeds || careVital) && (
            <div className="mt-3.5 flex flex-wrap gap-2">
              {careMeds && (
                <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-[11px] font-semibold backdrop-blur">
                  <Clock className="size-3 shrink-0" aria-hidden />
                  <span className="shrink-0 text-white/75">{nextDoseLabel}</span>
                  <b className="truncate font-bold max-w-[190px]">{careMeds.name} · {careMeds.slot}</b>
                </span>
              )}
              {careVital && (
                <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-[11px] font-semibold backdrop-blur">
                  <HeartPulse className="size-3 shrink-0" aria-hidden />
                  <span className="shrink-0 text-white/75">{careVital.label}</span>
                  <b className="truncate font-bold">{careVital.value}</b>
                </span>
              )}
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={() => navigate("screening")}
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 font-bold text-[14px] text-[#056471] shadow-lg hover:bg-teal-50 active:scale-[0.97] transition-all"
            >
              {t("start_screening")} <ArrowRight className="size-4.5 rtl:rotate-180" />
            </button>
            <button
              onClick={() => navigate("screening/checklist")}
              className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/30 px-4 py-3 text-[13px] font-semibold text-white backdrop-blur hover:bg-white/25 active:scale-[0.97] transition-all"
            >
              <Scan className="size-4" />
              {lang === "en" ? "Body map" : lang === "ur" ? "باڈی میپ" : "بڊي ميپ"}
            </button>
          </div>
        </div>

        {/* heartbeat strip — the same live line as the welcome monitor */}
        <svg viewBox="0 0 360 100" preserveAspectRatio="none" aria-hidden className="relative h-10 w-full sm:h-12">
          <defs>
            <linearGradient id="dashEcgFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={ECG_FILL_D} fill="url(#dashEcgFill)" />
          <path d={ECG_D} fill="none" stroke="white" strokeOpacity={0.3} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          <motion.path
            d={ECG_D}
            pathLength={1}
            fill="none"
            stroke="white"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            strokeDasharray={reduce ? "1 0" : "0.26 0.74"}
            style={{ filter: "drop-shadow(0 0 6px rgba(255,255,255,0.8))" }}
            initial={{ strokeDashoffset: 0 }}
            animate={{ strokeDashoffset: reduce ? 0 : -1 }}
            transition={{ duration: 3.4, repeat: Infinity, ease: "linear" }}
          />
        </svg>
      </motion.section>

      {/* Today's care — medicines + latest reading, one glance */}
      {(careMeds || careVital || (careDoses && careDoses.total > 0)) && (
        <motion.section {...fadeUp} transition={{ duration: 0.35, delay: 0.08 }}>
          <SectionTitle>{t("today_care")}</SectionTitle>
          <div className="grid grid-cols-2 gap-2.5">
            <motion.button
              onClick={() => navigate("meds")}
              whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}
              className="ss-glass rounded-3xl p-4 text-start flex flex-col gap-2"
            >
              <span className="flex items-center justify-between">
                <span className="grid place-items-center size-9 rounded-xl bg-gradient-to-br from-[#E4DEFA] to-white text-violet-600 shadow-sm">
                  <Pill className="size-4.5" />
                </span>
                {careDoses && careDoses.total > 0 && (
                  <span className="relative grid place-items-center">
                    <DoseRing done={careDoses.done} total={careDoses.total} />
                    <span className={cn("absolute text-[9px] font-extrabold", careDoses.done >= careDoses.total ? "text-emerald-600 dark:text-emerald-400" : "text-violet-600 dark:text-violet-300")}>
                      {careDoses.done}/{careDoses.total}
                    </span>
                  </span>
                )}
              </span>
              <span className="text-[12.5px] font-bold leading-tight">{t("med_title")}</span>
              <span className="text-[11px] text-muted-foreground leading-snug inline-flex items-center gap-1">
                {careMeds ? <><Clock className="size-3" /> {careMeds.name} · {careMeds.slot}</> : t("med_sub")}
              </span>
            </motion.button>
            <motion.button
              onClick={() => navigate("vitals")}
              whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}
              className="ss-glass rounded-3xl p-4 text-start flex flex-col gap-2"
            >
              <span className="grid place-items-center size-9 rounded-xl bg-gradient-to-br from-[#E6F4F5] to-white text-[#087F8C] shadow-sm">
                <HeartPulse className="size-4.5" />
              </span>
              <span className="text-[12.5px] font-bold leading-tight">{t("vit_title")}</span>
              <span className="text-[11px] text-muted-foreground leading-snug inline-flex items-center gap-1 truncate">
                {careVital ? <>{careVital.label}: <b className="text-foreground">{careVital.value}</b></> : t("vit_sub")}
              </span>
            </motion.button>
          </div>
        </motion.section>
      )}

      {/* Quick access */}
      <motion.section {...fadeUp} transition={{ duration: 0.35, delay: 0.1 }}>
        <SectionTitle>{t("quick_access")}</SectionTitle>
        <div className="grid grid-cols-4 sm:grid-cols-4 gap-2.5">
          {quick.map((q, i) => (
            <motion.button
              key={q.label}
              onClick={() => navigate(q.path)}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 + i * 0.04, duration: 0.3 }}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.96 }}
              className="ss-glass rounded-3xl p-3 flex flex-col items-center gap-2 text-center min-h-[96px] justify-center"
            >
              <span className={`grid place-items-center size-11 rounded-2xl bg-gradient-to-br ${q.tint} shadow-sm`}>
                <q.icon className="size-5" />
              </span>
              <span className="text-[11px] font-semibold leading-tight text-slatebody">{q.label}</span>
            </motion.button>
          ))}
        </div>
      </motion.section>

      {/* Health activity strip — hatched progress style */}
      <motion.section {...fadeUp} transition={{ duration: 0.35, delay: 0.14 }}>
        <SectionTitle>{t("health_activity")}</SectionTitle>
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { label: t("screenings_done"), value: completed, num: completed as number | null, icon: Activity, tone: "text-[#087F8C]", bar: completed > 0 ? 72 : 6 },
            { label: t("qa_reports"), value: reports?.length ?? 0, num: (reports?.length ?? 0) as number | null, icon: FileText, tone: "text-violet-600", bar: (reports?.length ?? 0) > 0 ? 55 : 6 },
            { label: t("last_screening"), value: screenings?.[0] ? fmtDate(screenings[0].createdAt, lang).split(",")[0] : t("none"), num: null, icon: FolderHeart, tone: "text-emerald-600", bar: screenings?.length ? 40 : 6 },
          ].map((c) => (
            <div key={c.label} className="ss-glass rounded-3xl p-4">
              <c.icon className={`size-4.5 ${c.tone} mb-2`} />
              <div className="text-lg font-extrabold leading-tight truncate font-display">
                {typeof c.num === "number" ? <AnimatedNumber value={c.num} /> : c.value}
              </div>
              <div className="text-[10.5px] text-muted-foreground leading-tight mt-0.5 mb-2.5">{c.label}</div>
              <div className={`h-2.5 rounded-full bg-muted/70 ${c.tone} overflow-hidden`} aria-hidden>
                <motion.div
                  className="h-full rounded-full ss-hatch opacity-70"
                  initial={{ width: 0 }}
                  animate={{ width: `${c.bar}%` }}
                  transition={{ duration: 0.9, delay: 0.3, ease: "easeOut" }}
                />
              </div>
            </div>
          ))}
        </div>
      </motion.section>

      {/* Recent screenings */}
      <motion.section {...fadeUp} transition={{ duration: 0.35, delay: 0.18 }}>
        <SectionTitle action={screenings && screenings.length > 0 ? <button onClick={() => navigate("history")} className="text-sm font-semibold text-primary hover:underline underline-offset-2">{t("see_all")}</button> : undefined}>
          {t("recent_screenings")}
        </SectionTitle>
        {screenings === null ? (
          <div className="space-y-2.5" aria-hidden>
            <Skeleton className="h-[76px] rounded-3xl" />
            <Skeleton className="h-[76px] rounded-3xl w-[92%]" />
          </div>
        ) : screenings.length === 0 ? (
          <EmptyState
            icon={<Stethoscope className="size-8" />}
            title={t("no_screenings_yet")}
            action={
              <button onClick={() => navigate("screening")} className="mt-1 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-md hover:shadow-lg active:scale-95 transition-all">
                {t("start_screening")}
              </button>
            }
          />
        ) : (
          <div className="space-y-2.5">
            {screenings.map((s, i) => (
              <motion.button
                key={s.id}
                onClick={() => navigate(s.status === "completed" ? `screening/result/${s.id}` : `screening/review/${s.id}`)}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.05 }}
                whileHover={{ y: -2 }}
                className="ss-glass w-full p-4 text-start flex items-center gap-3 rounded-3xl"
              >
                <span className="grid place-items-center size-11 rounded-2xl bg-gradient-to-br from-teal-50 to-white text-secondary-foreground border border-teal-100 shrink-0">
                  <MessageSquareText className="size-5" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-sm truncate">
                    {symptomSentence(s, lang)}
                  </span>
                  <span className="block text-xs text-muted-foreground mt-0.5">
                    {fmtDate(s.createdAt, lang)} · {t(s.status === "completed" ? "status_completed" : s.status === "cancelled" ? "status_cancelled" : "status_in_progress")}
                    <span className="ms-1.5 font-mono text-[10px] opacity-70">{s.code}</span>
                  </span>
                </span>
                {s.urgency ? <UrgencyBadge urgency={s.urgency} /> : <ArrowRight className="size-4 text-muted-foreground rtl:rotate-180 shrink-0" />}
              </motion.button>
            ))}
          </div>
        )}
      </motion.section>

      {/* Education teaser */}
      <motion.section {...fadeUp} transition={{ duration: 0.35, delay: 0.26 }}>
        <SectionTitle action={<button onClick={() => navigate("education")} className="text-sm font-semibold text-primary hover:underline underline-offset-2">{t("see_all")}</button>}>
          {t("health_edu")}
        </SectionTitle>
        <div className="grid sm:grid-cols-3 gap-2.5">
          {([
            { slug: "fever-awareness", icon: Thermometer, tile: "bg-gradient-to-br from-red-100 to-white dark:from-red-950/50 text-red-600 dark:text-red-300" },
            { slug: "dengue-awareness", icon: Bug, tile: "bg-gradient-to-br from-rose-100 to-white dark:from-rose-950/50 text-rose-600 dark:text-rose-300" },
            { slug: "blood-pressure", icon: HeartPulse, tile: "bg-gradient-to-br from-teal-100 to-white dark:from-teal-950/50 text-teal-700 dark:text-teal-300" },
          ] as const).map(({ slug, icon: Icon, tile }) => (
            <motion.button
              key={slug}
              onClick={() => navigate(`education?article=${slug}`)}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              className="ss-glass p-4 text-start flex items-start gap-3 rounded-3xl"
            >
              <span className={cn("grid place-items-center size-9 rounded-xl shadow-sm shrink-0", tile)}>
                <Icon className="size-4.5" />
              </span>
              <span className="text-sm font-medium leading-snug">{lang === "en" ? slug.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ") : slug === "fever-awareness" ? "بخار" : slug === "dengue-awareness" ? "ڈینگی" : "بلڈ پریشر"}</span>
            </motion.button>
          ))}
        </div>
      </motion.section>

      {/* screen-reader-only AI hint (kept for parity with spec wording) */}
      <span className="sr-only"><Sparkles aria-hidden /> {t("dash_primary_title")}</span>
    </div>
  );
}

function localDay(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
