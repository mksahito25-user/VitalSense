"use client";
// Guided symptom checklist + interactive medical body scan (top of screen)
// Symptom finder: search + short category chips + small filtered grid.
// The body map drives the categories, so users never scroll a long list.
import React from "react";
import { motion } from "framer-motion";
import {
  Thermometer, Brain, Wind, HeartPulse, WindArrowDown, Waves, Droplets, Toilet,
  BatteryLow, RotateCcw, PersonStanding, Scan, Mic, Bone, Droplet,
  AlertTriangle, FlaskConical, CloudRain, Eye, CircleHelp, Search, Ear, Activity, Zap, Moon, TrendingDown, Footprints, Hand, UtensilsCrossed, Check, Star, LayoutGrid, MousePointerClick,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "../lib/i18n";
import { SYMPTOMS, symptomById, conflictFor, type SymptomDef, type BodyRegion } from "@/lib/clinical/symptoms";
import { BodyMap, PartSuggestions, PART_INFO } from "../shared/body-map";

// Shared with the symptoms category browser so both pickers render the same
// icon language for the same symptom.
export const SYMPTOM_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Thermometer, Brain, Wind, HeartPulse, Droplets, Toilet,
  BatteryLow, RotateCcw, PersonStanding, Scan, Mic, Bone, Droplet,
  AlertTriangle, FlaskConical, CloudRain, Eye, CircleHelp, Ear, Activity, Zap, Moon, TrendingDown, Footprints, Hand, UtensilsCrossed,
  Stomach: Waves,        // catalog uses "Stomach"; lucide has no organ icon — waves stand in
  Lungs: WindArrowDown,  // airflow metaphor for breathing difficulty
};

type CatId = "common" | BodyRegion | "all";

// Every region gets its own calm tile color, so the eye can group symptoms
// before reading a single word (color carries the category).
const REGION_TILE: Record<string, string> = {
  head: "bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300",
  chest: "bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300",
  abdomen: "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300",
  back: "bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300",
  arms: "bg-cyan-100 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-300",
  legs: "bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300",
  skin: "bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-950/60 dark:text-fuchsia-300",
  general: "bg-teal-100 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300",
};

const COMMON_IDS = ["fever", "headache", "cough", "stomach_pain", "vomiting", "diarrhea", "weakness", "body_pain"];

const CATS: { id: CatId; key: string; region?: BodyRegion; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "common", key: "sym_common", icon: Star },
  { id: "head", key: "sym_head", region: "head", icon: Brain },
  { id: "chest", key: "sym_chest", region: "chest", icon: HeartPulse },
  { id: "abdomen", key: "sym_stomach", region: "abdomen", icon: Waves },
  { id: "back", key: "sym_limbs", region: "back", icon: Bone },
  { id: "skin", key: "sym_skin", region: "skin", icon: Scan },
  { id: "general", key: "sym_whole", region: "general", icon: PersonStanding },
  { id: "all", key: "sym_all", icon: LayoutGrid },
];

function symptomsFor(cat: CatId): string[] {
  if (cat === "common") return COMMON_IDS;
  if (cat === "all") return SYMPTOMS.map((s) => s.id);
  if (cat === "back") return SYMPTOMS.filter((s) => ["back", "arms", "legs"].includes(s.region)).map((s) => s.id);
  return SYMPTOMS.filter((s) => s.region === cat).map((s) => s.id);
}

export function SymptomPicker({
  selected,
  onChange,
  onRegionsChange,
}: {
  selected: string[];
  onChange: (ids: string[]) => void;
  onRegionsChange?: (regions: string[]) => void;
}) {
  const { lang, t } = useI18n();
  const [parts, setParts] = React.useState<string[]>([]);
  const [activePart, setActivePart] = React.useState<string | null>(null);
  const [cat, setCat] = React.useState<CatId>("common");
  const [q, setQ] = React.useState("");
  const [conflictNote, setConflictNote] = React.useState<string | null>(null);

  const symName = (sid: string) => {
    const d = symptomById(sid);
    return d ? (lang === "ur" ? d.nameUr : lang === "sd" ? d.nameSd : d.nameEn) : sid;
  };

  // Opposite symptoms never sit together: picking one quietly retires the
  // other and tells the patient why, in their own words.
  const toggleSymptom = (id: string) => {
    if (selected.includes(id)) {
      setConflictNote(null);
      onChange(selected.filter((s) => s !== id));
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
      onChange([...selected.filter((s) => s !== opposite), id]);
      return;
    }
    setConflictNote(null);
    onChange([...selected, id]);
  };

  const togglePart = (id: string) => {
    setParts((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    setActivePart(id);
    // follow the body: jump the finder to this part's area
    const region = PART_INFO[id]?.region;
    const match = CATS.find((c) => (c.id === "back" ? ["back", "arms", "legs"].includes(region ?? "") : c.region === region));
    if (match) { setCat(match.id); setQ(""); }
  };

  const clearParts = () => { setParts([]); setActivePart(null); };

  const name = (s: SymptomDef) => (lang === "ur" ? s.nameUr : lang === "sd" ? s.nameSd : s.nameEn);

  // coarse body regions for the API payload (deduped, max 10 handled by API)
  const coarseRegions = React.useMemo(
    () => Array.from(new Set(parts.map((p) => PART_INFO[p]?.region).filter(Boolean))) as string[],
    [parts],
  );
  React.useEffect(() => {
    onRegionsChange?.(coarseRegions);
  }, [coarseRegions]);

  // list shown in the finder: search wins over category
  const needle = q.trim().toLowerCase();
  const list = React.useMemo(() => {
    if (needle) {
      return SYMPTOMS.filter((s) =>
        [s.nameEn, s.nameUr, s.nameSd].some((n) => n.toLowerCase().includes(needle)),
      ).map((s) => s.id);
    }
    return symptomsFor(cat);
  }, [needle, cat]);

  const bodyMap = (
    <BodyMap selectedParts={parts} onTogglePart={togglePart} activePart={activePart} onActivatePart={setActivePart} onClear={clearParts} />
  );

  return (
    <div className="space-y-4">
      {/* Conflict explanation — one soft line, human words */}
      {conflictNote && (
        <div className="ss-fade-up flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-[13px] font-medium leading-relaxed text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
          <span aria-hidden>ⓘ</span>
          <span className="flex-1">{conflictNote}</span>
          <button onClick={() => setConflictNote(null)} aria-label={t("back")} className="shrink-0 font-bold">×</button>
        </div>
      )}
      {/* ── Interactive body scan — first thing on screen ─────────────── */}
      <div className="ss-card overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 pt-3.5 pb-1">
          <span className="grid place-items-center size-9 rounded-xl bg-gradient-to-br from-[#087F8C] to-[#2563A6] text-white shrink-0">
            <MousePointerClick className="size-4.5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold leading-tight">
              {lang === "en" ? "Tap where it hurts" : lang === "ur" ? "جہاں تکلیف ہے ٹیپ کریں" : "جتي تڪليف آهي ڇپ ڪريو"}
            </div>
          </div>
          {parts.length > 0 && (
            <button
              onClick={clearParts}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-white/80 px-2.5 py-1.5 text-[11px] font-semibold text-slatebody hover:border-red-200 hover:text-red-600 transition-colors active:scale-95"
            >
              <RotateCcw className="size-3.5" /> {t("reset")}
            </button>
          )}
        </div>
        {bodyMap}
        {/* Suggestions for the active part (the map already lists marked spots) */}
        <div className="px-4 pb-4">
          <PartSuggestions partId={activePart} selected={selected} onToggleSymptom={toggleSymptom} />
        </div>
      </div>

      {/* ── Symptom finder: search + categories + small grid ────────────────── */}
      <div className="ss-card p-4 space-y-3">
        <div className="relative">
          <Search className="absolute start-3.5 top-1/2 -translate-y-1/2 size-4.5 text-muted-foreground pointer-events-none" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("sym_search")}
            className="w-full rounded-2xl border-2 border-border bg-card ps-11 pe-4 py-2.5 text-sm outline-none focus:border-primary"
            aria-label={t("sym_search")}
          />
        </div>

        {!needle && (
          <div className="flex gap-1.5 overflow-x-auto pb-1 ss-scroll" role="tablist" aria-label="Symptom areas">
            {CATS.map((c) => {
              const CatIcon = c.icon;
              return (
                <button
                  key={c.id}
                  role="tab"
                  aria-selected={cat === c.id}
                  onClick={() => setCat(c.id)}
                  className={cn(
                    "shrink-0 inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-xs font-bold transition-colors active:scale-95",
                    cat === c.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-white/70 text-slatebody hover:border-primary/40",
                  )}
                >
                  <CatIcon className={cn("size-3.5", cat === c.id ? "opacity-90" : "opacity-60")} />
                  {t(c.key)}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {list.map((id) => {
            const s = symptomById(id);
            if (!s) return null;
            const active = selected.includes(id);
            const Icon = SYMPTOM_ICONS[s.icon] ?? CircleHelp;
            return (
              <motion.button
                key={id}
                onClick={() => toggleSymptom(id)}
                aria-pressed={active}
                whileTap={{ scale: 0.97 }}
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
                className={cn(
                  "relative flex items-center gap-2.5 rounded-2xl border-2 px-3 py-2.5 text-start transition-all",
                  active
                    ? "border-primary bg-gradient-to-br from-teal-50 to-white dark:from-teal-950/50 dark:to-transparent shadow-[0_6px_18px_-8px_rgba(8,127,140,0.45)] dark:shadow-none"
                    : "border-border bg-white/80 dark:bg-white/5 hover:border-primary/40 hover:shadow-sm",
                )}
              >
                <span className={cn("grid place-items-center size-8 rounded-lg shrink-0 transition-colors", active ? "bg-gradient-to-br from-[#087F8C] to-[#0AA0AF] text-white shadow-sm" : REGION_TILE[s.region] ?? "bg-muted text-slatebody")}>
                  <Icon className="size-4" />
                </span>
                <span className={cn("flex-1 text-[12.5px] font-medium leading-tight", active && "text-secondary-foreground font-semibold")}>{name(s)}</span>
                {active && (
                  <span className="absolute -top-1.5 -end-1.5 grid place-items-center size-4.5 rounded-full bg-primary text-primary-foreground ring-2 ring-background" aria-hidden>
                    <Check className="size-3" />
                  </span>
                )}
              </motion.button>
            );
          })}
          {list.length === 0 && (
            <div className="col-span-2 sm:col-span-3 rounded-2xl bg-muted/50 p-4 text-center text-sm text-muted-foreground">
              {lang === "en" ? "No match. Try another word, or pick Other." : lang === "ur" ? "کچھ نہیں ملا۔ دوسرا لفھ آزمائیں۔" : "ڪجهه نه مليو۔ ٻيو لفظ آزمائيو۔"}
            </div>
          )}
        </div>
      </div>

      {/* Selected summary */}
      {selected.length > 0 && (
        <div className="rounded-2xl bg-white/70 border border-border/70 backdrop-blur p-3.5">
          <div className="text-xs font-bold text-slatebody mb-1.5">{t("sym_your_picks")} ({selected.length})</div>
          <div className="flex flex-wrap gap-1.5">
            {selected.map((id) => (
              <button key={id} onClick={() => toggleSymptom(id)} className="rounded-full bg-primary text-primary-foreground text-[11px] font-semibold px-2.5 py-1 inline-flex items-center gap-1">
                {name(symptomById(id) ?? { id, nameEn: id, nameUr: id, nameSd: id, category: "", region: "general", icon: "" })}
                <span aria-hidden>×</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
