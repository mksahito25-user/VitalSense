"use client";
// Symptoms — dedicated section with big colorful body-area categories and a
// short, accurate sub-list under each. Picking symptoms here hands off to the
// existing checkup flow (questions → review → result) through a sessionStorage
// prefill, so the clinical engine is untouched.
import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight, Check, Brain, Ear, HeartPulse, Waves, Bone, Scan, Thermometer,
  Siren, MousePointerClick, CircleHelp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n, pick } from "../lib/i18n";
import { navigate } from "../lib/router";
import { symptomById, conflictFor } from "@/lib/clinical/symptoms";
import { SYMPTOM_GROUPS, symptomGroupById } from "@/lib/clinical/symptom-groups";
import { SYMPTOM_ICONS } from "./checklist-capture";

const GROUP_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Brain, Ear, HeartPulse, Stomach: Waves, Bone, Scan, Thermometer, Siren,
};

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" as const } },
};

export function SymptomsScreen({ route }: { route: { segments: string[]; query: URLSearchParams } }) {
  const groupId = route.segments[1];
  return groupId ? <GroupDetail key={groupId} groupId={groupId} /> : <SymptomsHub />;
}

/* ── Hub: big colorful category cards ─────────────────────────────────────── */

function SymptomsHub() {
  const { lang } = useI18n();
  const title = pick(lang, "Choose your symptoms", "اپنی علامات چنیں", "پنهنجيون علامتون چونڊيو");
  const sub = pick(lang, "First pick a body area, then what you feel", "پہلے جگہ چنیں، پھر تکلیف", "پهرين جاءِ، پوءِ تڪليف");

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="ss-fade-up">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="text-[14px] text-slatebody mt-0.5">{sub}</p>
      </div>

      <motion.div variants={stagger} initial="hidden" animate="show" className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {SYMPTOM_GROUPS.map((g) => {
          const Icon = GROUP_ICONS[g.icon] ?? Scan;
          return (
            <motion.button
              key={g.id}
              variants={item}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate(`symptoms/${g.id}`)}
              className={cn(
                "ss-glass rounded-3xl p-4 flex flex-col items-start gap-2.5 text-start min-h-[170px]",
                g.urgent && "ring-2 ring-red-200 dark:ring-red-900/60",
              )}
            >
              <span className={cn("grid place-items-center size-14 rounded-[20px] bg-gradient-to-br shadow-md shrink-0", g.tint)}>
                <Icon className="size-7" />
              </span>
              <span className="flex-1">
                <span className="block font-bold text-[15px] leading-tight">{pick(lang, g.nameEn, g.nameUr, g.nameSd)}</span>
                <span className="block text-[11.5px] text-muted-foreground mt-1 leading-snug">{pick(lang, g.descEn, g.descUr, g.descSd)}</span>
              </span>
              <span className="text-[10px] font-bold text-primary/60">
                {g.symptoms.length} {pick(lang, "symptoms", "علامتیں", "علامتون")}
              </span>
            </motion.button>
          );
        })}
      </motion.div>

      {/* Not sure? The body scan is still right here */}
      <motion.button
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => navigate("screening/checklist")}
        className="ss-glass w-full p-4 rounded-3xl flex items-center gap-3.5 text-start"
      >
        <span className="grid place-items-center size-12 rounded-2xl bg-gradient-to-br from-[#087F8C] to-[#2563A6] text-white shrink-0 shadow-md">
          <MousePointerClick className="size-5.5" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block font-bold text-[14.5px]">{pick(lang, "Not sure where it is?", "پتہ نہیں کہاں تکلیف ہے؟", "پتو نه ته ڪٿي تڪليف آهي؟")}</span>
          <span className="block text-[12px] text-muted-foreground mt-0.5">{pick(lang, "Mark the spot on the body map", "باڈی میپ پر جہاں درد ہے نشان لگائیں", "بادي ميپ تي جتي درد هجي نشان لڳايو")}</span>
        </span>
        <ArrowRight className="size-5 text-muted-foreground rtl:rotate-180 shrink-0" />
      </motion.button>
    </div>
  );
}

/* ── Detail: one category, its short symptom list, multi-select ───────────── */

function GroupDetail({ groupId }: { groupId: string }) {
  const { lang, t, rtl } = useI18n();
  const group = symptomGroupById(groupId);
  const [selected, setSelected] = useState<string[]>([]);
  const [conflictNote, setConflictNote] = useState<string | null>(null);

  if (!group) return <SymptomsHub />;

  const Icon = GROUP_ICONS[group.icon] ?? Scan;
  const name = pick(lang, group.nameEn, group.nameUr, group.nameSd);
  const desc = pick(lang, group.descEn, group.descUr, group.descSd);

  const symName = (sid: string) => {
    const d = symptomById(sid);
    return d ? (lang === "ur" ? d.nameUr : lang === "sd" ? d.nameSd : d.nameEn) : sid;
  };

  // Same gentle conflict rule as the body-map picker (e.g. diarrhea vs constipation)
  const toggle = (id: string) => {
    if (selected.includes(id)) {
      setConflictNote(null);
      setSelected(selected.filter((s) => s !== id));
      return;
    }
    const opposite = conflictFor(id);
    if (opposite && selected.includes(opposite)) {
      setConflictNote(
        lang === "en"
          ? `${symName(id)} and ${symName(opposite)} usually do not come together. We kept ${symName(id)} and removed ${symName(opposite)}. If yours truly alternate, tell the doctor.`
          : lang === "ur"
            ? `${symName(id)} اور ${symName(opposite)} عام طور پر ایک ساتھ نہیں ہوتے۔ ہم نے ${symName(id)} رکھا اور ${symName(opposite)} ہٹا دیا۔ اگر واقعی باری باری آتے ہوں تو ڈاکٹر کو بتائیں۔`
            : `${symName(id)} ۽ ${symName(opposite)} عام طور تي گڏ نه ٿيندا آهن. اسين ${symName(id)} رکيو ۽ ${symName(opposite)} هٽايو. جيڪڏهن واقعي باري باري هجن ته ڊاڪٽر کي ٻڌايو.`,
      );
      setSelected([...selected.filter((s) => s !== opposite), id]);
      return;
    }
    setConflictNote(null);
    setSelected([...selected, id]);
  };

  const handoff = () => {
    const regions = Array.from(new Set(selected.flatMap((id) => { const r = symptomById(id)?.region; return r ? [r] : []; })));
    try {
      sessionStorage.setItem("ss_symptom_prefill", JSON.stringify({ symptoms: selected, regions }));
    } catch { /* private mode */ }
    navigate("screening/checklist");
  };

  return (
    <div className="space-y-4 max-w-2xl pb-2">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate("symptoms")}
          className="rounded-xl border border-border p-2 hover:bg-muted"
          aria-label={t("back")}
        >
          <ArrowRight className="size-4.5 rtl:rotate-180" style={{ transform: rtl ? undefined : "rotate(180deg)" }} />
        </button>
        <span className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
          {pick(lang, "All categories", "تمام زمرے", "سڀ ڪيٽيگريون")}
        </span>
      </div>

      <div className="ss-card p-4 flex items-center gap-3.5">
        <span className={cn("grid place-items-center size-13 rounded-2xl bg-gradient-to-br shadow-md shrink-0", group.tint)}>
          <Icon className="size-6.5" />
        </span>
        <div className="min-w-0">
          <h1 className="font-display text-xl font-extrabold tracking-tight leading-tight">{name}</h1>
          <p className="text-[12px] text-muted-foreground mt-0.5">{desc}</p>
        </div>
      </div>

      {conflictNote && (
        <div className="ss-fade-up flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-[13px] font-medium leading-relaxed text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
          <span aria-hidden>ⓘ</span>
          <span className="flex-1">{conflictNote}</span>
          <button onClick={() => setConflictNote(null)} aria-label={t("back")} className="shrink-0 font-bold">×</button>
        </div>
      )}

      <div className="space-y-2">
        {group.symptoms.map((sid, i) => {
          const d = symptomById(sid);
          if (!d) return null;
          const SIcon = SYMPTOM_ICONS[d.icon] ?? CircleHelp;
          const sel = selected.includes(sid);
          return (
            <motion.button
              key={sid}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 + i * 0.035 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => toggle(sid)}
              aria-pressed={sel}
              className={cn(
                "ss-glass w-full p-3.5 flex items-center gap-3 rounded-2xl text-start transition-colors",
                sel && "ring-2 ring-primary/60",
              )}
            >
              <span className={cn(
                "grid place-items-center size-10 rounded-xl shrink-0 transition-colors",
                sel ? "bg-primary text-primary-foreground" : "bg-muted text-slatebody",
              )}>
                <SIcon className="size-4.5" />
              </span>
              <span className="flex-1 text-[14px] font-semibold leading-snug">{symName(sid)}</span>
              <span className={cn(
                "grid place-items-center size-6 rounded-full border-2 shrink-0 transition-colors",
                sel ? "bg-primary border-primary" : "border-border",
              )}>
                {sel && <Check className="size-3.5 text-primary-foreground" />}
              </span>
            </motion.button>
          );
        })}
      </div>

      <button
        onClick={handoff}
        disabled={selected.length === 0}
        className="w-full ss-hero-gradient text-white rounded-full py-4 font-bold shadow-lg shadow-teal-900/20 disabled:opacity-50 inline-flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
      >
        {t("continue")}
        {selected.length > 0 && (
          <span className="opacity-90">· {selected.length} {pick(lang, "selected", "منتخب", "چونڊيل")}</span>
        )}
        <ArrowRight className="size-4.5 rtl:rotate-180" />
      </button>
    </div>
  );
}
