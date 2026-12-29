"use client";
// Welcome — minimal, engaging intro. Illustrative monitor hero + 3 steps + one CTA.
import React from "react";
import { motion } from "framer-motion";
import { MessageSquareText, Zap, MapPin, Siren } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "../shared/ui";
import { AiBadge } from "../shared/ai-orb";
import { VitalPulseHero } from "../shared/vital-pulse";
import { useI18n } from "../lib/i18n";
import { navigate } from "../lib/router";
import { useApp } from "../lib/store";
import type { Lang } from "../types";

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.1 } },
};
const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" as const } },
};

export function WelcomeScreen() {
  const { t, lang, setLang } = useI18n();
  const { me } = useApp();

  const steps = [
    { icon: MessageSquareText, en: "Tell your symptoms", ur: "اپنی تکلیف بتائیں", sd: "پنهنجي تڪليف ٻڌايو", tint: "bg-gradient-to-br from-[#E6F4F5] to-white text-[#087F8C]" },
    { icon: Zap, en: "Get instant guidance", ur: "فوری رہنمائی حاصل کریں", sd: "فوري رهنمائي حاصل ڪريو", tint: "bg-gradient-to-br from-[#E4DEFA] to-white text-violet-600" },
    { icon: MapPin, en: "Find care nearby", ur: "قریبی دیکھ بھال", sd: "ويجهي سنڀال", tint: "bg-gradient-to-br from-[#CDEFE3] to-white text-emerald-600" },
  ];
  const step = (s: { en: string; ur: string; sd: string }) => (lang === "ur" ? s.ur : lang === "sd" ? s.sd : s.en);

  return (
    <div className="min-h-screen ss-soft-gradient flex flex-col" dir={lang === "en" ? "ltr" : "rtl"}>
      <div className="flex-1 max-w-xl w-full mx-auto px-5 py-5 flex flex-col">

        {/* Top: logo + compact language switch */}
        <motion.div className="flex items-center justify-between" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <Logo size={36} />
          <div className="flex rounded-full border border-border bg-white/70 backdrop-blur p-1" role="group" aria-label="Language">
            {([["en", "EN"], ["ur", "اردو"], ["sd", "سنڌي"]] as [Lang, string][]).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setLang(id)}
                aria-pressed={lang === id}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-bold transition-all",
                  id !== "en" && "font-urdu leading-none",
                  lang === id ? "ss-hero-gradient text-white shadow-sm" : "text-slatebody hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Hero: live vitals monitor */}
        <motion.div
          variants={stagger} initial="hidden" animate="show"
          className="flex flex-col items-center text-center mt-2"
        >
          <motion.div variants={item} className="w-full">
            <VitalPulseHero className="h-[300px] sm:h-[340px]" />
          </motion.div>

          <motion.div variants={item} className="mt-1 relative z-10">
            <AiBadge />
          </motion.div>
          <motion.h1
            variants={item}
            className="mt-2.5 font-display text-[2rem] sm:text-5xl font-extrabold leading-[1.12] tracking-tight text-foreground"
          >
            {t("welcome_title")}
          </motion.h1>
          <motion.p variants={item} className="mt-2.5 text-[15px] text-slatebody max-w-md leading-relaxed">
            {t("welcome_sub")}
          </motion.p>
        </motion.div>

        {/* Three steps — icons only, tiny labels */}
        <motion.div variants={stagger} initial="hidden" animate="show" className="mt-7 grid grid-cols-3 gap-2.5">
          {steps.map((s, i) => (
            <motion.div
              key={s.en}
              variants={item}
              className="ss-glass rounded-3xl px-2 py-4 flex flex-col items-center gap-2 text-center relative"
            >
              <span className="absolute top-2 end-2.5 text-[10px] font-extrabold text-primary/40 font-display" aria-hidden>{i + 1}</span>
              <span className={cn("grid place-items-center size-11 rounded-2xl shadow-md shadow-teal-900/10", s.tint)}>
                <s.icon className="size-5" />
              </span>
              <span className="text-[11px] font-semibold leading-tight text-slatebody px-1">{step(s)}</span>
            </motion.div>
          ))}
        </motion.div>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55, duration: 0.45 }}
          className="mt-7 space-y-2.5"
        >
          <button
            onClick={() => navigate(me?.authenticated ? "dashboard" : "register")}
            className="w-full ss-hero-gradient text-white rounded-full py-4 font-bold text-[15px] shadow-lg shadow-teal-900/25 active:scale-[0.98] transition-transform"
          >
            {t("get_started")}
          </button>
          <button
            onClick={() => navigate(me?.authenticated ? "dashboard" : "login")}
            className="w-full rounded-full border-2 border-border bg-white/70 backdrop-blur py-3 font-semibold text-sm hover:border-primary/40 transition-colors"
          >
            {t("already_account")}
          </button>
        </motion.div>

        {/* Emergency escape — one quiet line */}
        <motion.button
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.75 }}
          onClick={() => navigate("emergency")}
          className="mt-5 mx-auto inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50/70 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100 active:scale-95 transition-all"
        >
          <Siren className="size-3.5 ss-pulse-ring rounded-full" />
          {t("emergency_without_account")}
        </motion.button>

        <p className="mt-auto pt-6 pb-2 text-center text-[10.5px] text-muted-foreground leading-relaxed">
          {lang === "en"
            ? "Health guidance, not a medical device. Always consult a doctor for diagnosis."
            : lang === "ur"
              ? "صحت سے متعلق رہنمائی، طبی آلہ نہیں۔ تشخیص کے لیے ڈاکٹر سے رجوع کریں۔"
              : "صحت سان لاڳاپيل رهنمائي، طبي اوزار نه آهي۔ تشخيص لاءِ ڊاڪٽر سان رجوع ڪريو۔"}
        </p>
      </div>
    </div>
  );
}
