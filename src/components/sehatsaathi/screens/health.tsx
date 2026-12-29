"use client";
// Health hub — Daily care (vitals + medicines), History, Reports, Learn.
// The two daily-care features sit on top as big friendly cards; the three
// record tabs stay below, so the dock never grows.
import React from "react";
import { motion } from "framer-motion";
import { Activity, FileText, GraduationCap, FolderHeart, HeartPulse, Pill, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "../lib/i18n";
import { navigate } from "../lib/router";
import { HistoryScreen } from "./history";
import { ReportsScreen } from "./reports";
import { EducationScreen } from "./education";

export type HealthTab = "history" | "reports" | "education";

const TABS: { id: HealthTab; icon: typeof Activity; labelKey: string }[] = [
  { id: "history", icon: Activity, labelKey: "qa_history" },
  { id: "reports", icon: FileText, labelKey: "nav_reports" },
  { id: "education", icon: GraduationCap, labelKey: "nav_education" },
];

export function HealthScreen({ tab }: { tab: HealthTab }) {
  const { t, lang } = useI18n();
  const tr3 = (en: string, ur: string, sd: string) => (lang === "en" ? en : lang === "ur" ? ur : sd);

  const go = (id: HealthTab) => navigate(id === "history" ? "health" : `health?tab=${id}`, { replace: true });

  const careCards = [
    { path: "vitals", icon: HeartPulse, labelKey: "vit_title", sub: tr3("BP, sugar, weight, fever", "بلڈ پریشر، شوگر، وزن، بخار", "بلڊ پريشر، شوگر، وزن، بخار"), tint: "from-[#E6F4F5] to-white text-[#087F8C]" },
    { path: "meds", icon: Pill, labelKey: "med_title", sub: tr3("Doses, times, streak", "ڈوز، اوقات، سلسلہ", "ڊوز، وقت، سلسلو"), tint: "from-[#E4DEFA] to-white text-violet-600" },
  ];

  return (
    <div className="max-w-2xl space-y-4">
      {/* Friendly header so the screen reads at a glance */}
      <div className="flex items-center gap-3 ss-fade-up">
        <span className="grid place-items-center size-11 rounded-2xl bg-gradient-to-br from-[#087F8C] to-[#2563A6] text-white shadow-md shadow-teal-900/15 shrink-0">
          <FolderHeart className="size-5.5" />
        </span>
        <div>
          <h1 className="text-lg font-extrabold tracking-tight leading-tight">{t("history_title")}</h1>
          <p className="text-xs text-muted-foreground">{t("today_care")} · {t("history_sub")}</p>
        </div>
      </div>

      {/* Daily care — the two features patients touch every day */}
      <div className="grid grid-cols-2 gap-2.5 ss-fade-up">
        {careCards.map((c, i) => (
          <motion.button
            key={c.path}
            onClick={() => navigate(c.path)}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06, duration: 0.3 }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            className="ss-card ss-card-hover p-4 flex flex-col items-start gap-2.5 text-start"
          >
            <span className={`grid place-items-center size-11 rounded-2xl bg-gradient-to-br ${c.tint} shadow-sm`}>
              <c.icon className="size-5.5" />
            </span>
            <span className="text-sm font-bold leading-tight">{t(c.labelKey)}</span>
            <span className="text-[11px] text-muted-foreground leading-tight">{c.sub}</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary mt-0.5">
              {t("view")} <ChevronRight className="size-3.5 rtl:rotate-180" />
            </span>
          </motion.button>
        ))}
      </div>

      {/* Segmented tabs — one small control instead of three menu items */}
      <div className="ss-glass rounded-full p-1.5 grid grid-cols-3 gap-1" role="tablist" aria-label="Health sections">
        {TABS.map((tabDef) => {
          const active = tab === tabDef.id;
          return (
            <button
              key={tabDef.id}
              role="tab"
              aria-selected={active}
              onClick={() => go(tabDef.id)}
              className={cn(
                "relative flex items-center justify-center gap-1.5 rounded-full py-2.5 text-[12.5px] font-bold transition-colors",
                active ? "text-white" : "text-slatebody hover:text-foreground",
              )}
            >
              {active && (
                <motion.span
                  layoutId="ss-health-tab"
                  className="absolute inset-0 rounded-full bg-gradient-to-r from-[#087F8C] to-[#0AA0AF] shadow-md shadow-teal-900/20"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <tabDef.icon className="relative z-10 size-4" />
              <span className="relative z-10 truncate max-w-[92px]">{t(tabDef.labelKey)}</span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" key={tab} className="ss-fade-up">
        {tab === "history" && <HistoryScreen />}
        {tab === "reports" && <ReportsScreen />}
        {tab === "education" && <EducationScreen query={new URLSearchParams()} />}
      </div>
    </div>
  );
}
