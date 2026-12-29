"use client";
// Health Monitor (Sehat Monitor) — log blood pressure, sugar, weight and
// temperature at home. Every reading gets a color zone and one honest, human
// line of feedback. Trends stay visual so the numbers speak for themselves.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  HeartPulse, Thermometer, Weight, Droplet, Activity, Plus, Trash2, Loader2,
  CheckCircle2, AlertTriangle, Info,
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { cn } from "@/lib/utils";
import { SectionTitle, Spinner, ErrorNote, Modal } from "../shared/ui";
import { useI18n } from "../lib/i18n";
import { api, ApiError, fmtDate } from "../lib/api";

type Kind = "bp" | "sugar" | "weight" | "temp";

interface Reading {
  id: string;
  kind: string;
  sys: number | null;
  dia: number | null;
  value: number | null;
  state: string | null;
  stage: string | null;
  note: string | null;
  takenAt: string;
}

interface Zone {
  key: string;
  level: "good" | "watch" | "care" | "alert";
  color: string;
}

const KIND_META: Record<Kind, { icon: typeof HeartPulse; tint: string; units: string }> = {
  bp: { icon: HeartPulse, tint: "bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-300", units: "mmHg" },
  sugar: { icon: Droplet, tint: "bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300", units: "mg/dL" },
  weight: { icon: Weight, tint: "bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300", units: "kg" },
  temp: { icon: Thermometer, tint: "bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300", units: "°C" },
};

function dayLabel(iso: string) {
  const d = new Date(iso);
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

// Same day readings repeat the date on the axis; show the time instead so the
// trend line reads like a story (morning spike, evening calm) not a glitch.
function pointLabel(iso: string, prevIso?: string) {
  if (prevIso && dayLabel(prevIso) === dayLabel(iso)) {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  return dayLabel(iso);
}

function readingText(r: Reading): string {
  if (r.kind === "bp") return `${r.sys}/${r.dia}`;
  const v = r.value ?? 0;
  if (r.kind === "temp") return v.toFixed(1);
  if (r.kind === "weight") return String(Math.round(v * 10) / 10);
  return String(Math.round(v));
}

export function VitalsScreen() {
  const { t, lang } = useI18n();
  const tr3 = (en: string, ur: string, sd: string) => (lang === "en" ? en : lang === "ur" ? ur : sd);
  const [rows, setRows] = useState<Reading[] | null>(null);
  const [kind, setKind] = useState<Kind>("bp");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [lastZone, setLastZone] = useState<{ zone: Zone; at: string } | null>(null);
  // form state
  const [sys, setSys] = useState("");
  const [dia, setDia] = useState("");
  const [pulse, setPulse] = useState("");
  const [value, setValue] = useState("");
  const [state, setState] = useState<"fasting" | "random" | "post_meal">("fasting");

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ readings: Reading[] }>("/api/vitals?limit=120");
      setRows(res.readings);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
      setRows([]);
    }
  }, [t]);

  useEffect(() => { load(); }, [load]);

  const forKind = useMemo(() => (rows ?? []).filter((r) => r.kind === kind), [rows, kind]);
  const latest = forKind[0] ?? null;
  const chartData = useMemo(
    () => {
      const rs = [...forKind].slice(0, 14).reverse();
      return rs.map((r, i) => ({
        day: pointLabel(r.takenAt, i > 0 ? rs[i - 1].takenAt : undefined),
        v: r.kind === "bp" ? (r.sys ?? 0) : (r.value ?? 0),
        stage: r.stage ?? "",
      }));
    },
    [forKind],
  );

  const resetForm = () => { setSys(""); setDia(""); setPulse(""); setValue(""); setState("fasting"); setError(""); };

  const save = async () => {
    setBusy(true); setError("");
    try {
      const payload: Record<string, unknown> = { kind };
      if (kind === "bp") {
        payload.sys = Number(sys);
        payload.dia = Number(dia);
        if (pulse.trim()) payload.value = Number(pulse); // store pulse alongside
      } else {
        payload.value = Number(value);
        if (kind === "sugar") payload.state = state;
      }
      const res = await api.post<{ zone: Zone }>("/api/vitals", payload);
      setLastZone({ zone: res.zone, at: new Date().toISOString() });
      setOpen(false);
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    try { await api.del(`/api/vitals?id=${id}`); await load(); } catch { /* quiet */ }
  };

  const zoneLine = (key: string | null) => (key ? t(`zone_${key}`) : "");

  const LEVEL_DOT: Record<string, string> = {
    good: "bg-emerald-500", watch: "bg-amber-500", care: "bg-red-500", alert: "bg-red-700",
  };

  const feedback = lastZone?.zone
    ? t(`zone_${lastZone.zone.key}`)
    : latest?.stage ? zoneLine(latest.stage) : "";

  const feedbackLevel = lastZone?.zone.level ?? (latest?.stage?.includes("normal") || latest?.stage?.includes("logged") ? "good" : latest?.stage?.includes("crisis") || latest?.stage?.includes("very_high") || latest?.stage?.includes("low") ? "alert" : latest ? "watch" : null);

  return (
    <div className="max-w-2xl space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 ss-fade-up">
        <div className="flex items-center gap-3 min-w-0">
          <span className="grid place-items-center size-11 rounded-2xl bg-gradient-to-br from-[#087F8C] to-[#2563A6] text-white shadow-md shadow-teal-900/15 shrink-0">
            <HeartPulse className="size-5.5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-lg font-extrabold tracking-tight leading-tight">{t("vit_title")}</h1>
            <p className="text-xs text-muted-foreground">{t("vit_sub")}</p>
          </div>
        </div>
        <button
          onClick={() => { setOpen(true); setLastZone(null); }}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-md active:scale-95 transition-all shrink-0"
        >
          <Plus className="size-4" /> {t("vit_add")}
        </button>
      </div>

      {/* Kind cards — tap to switch; shows the latest reading + zone */}
      <div className="grid grid-cols-2 gap-2.5 ss-fade-up">
        {(Object.keys(KIND_META) as Kind[]).map((k, i) => {
          const meta = KIND_META[k];
          const Icon = meta.icon;
          const last = (rows ?? []).find((r) => r.kind === k);
          const active = kind === k;
          return (
            <motion.button
              key={k}
              onClick={() => setKind(k)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.3 }}
              whileTap={{ scale: 0.97 }}
              aria-pressed={active}
              className={cn(
                "ss-card p-4 text-start flex items-center gap-3 transition-all",
                active && "ring-2 ring-primary/40 border-primary/50",
              )}
            >
              <span className={cn("grid place-items-center size-10 rounded-xl shrink-0", meta.tint)}>
                <Icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12.5px] font-bold leading-tight">{t(k === "bp" ? "vit_bp" : k === "sugar" ? "vit_sugar" : k === "weight" ? "vit_weight" : "vit_temp")}</span>
                {last ? (
                  <span className="mt-0.5 flex items-center gap-1.5">
                    <span className="font-display text-base font-extrabold">{readingText(last)}</span>
                    <span className="text-[10px] text-muted-foreground">{meta.units}</span>
                    {last.stage && <span className={cn("size-2 rounded-full shrink-0", LEVEL_DOT[zoneLevel(last.stage)])} aria-hidden />}
                  </span>
                ) : (
                  <span className="mt-0.5 block text-[10.5px] text-muted-foreground">{t("vit_empty").split(".")[0]}</span>
                )}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* Zone feedback — one honest line, colored by zone */}
      {feedback && (
        <motion.div
          key={lastZone?.at ?? latest?.id ?? "fb"}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className={cn(
            "rounded-2xl border p-4 flex items-start gap-3 text-sm font-medium leading-relaxed",
            feedbackLevel === "good" && "bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60",
            feedbackLevel === "watch" && "bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60",
            feedbackLevel === "care" && "bg-red-50 border-red-200 text-red-900 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/60",
            feedbackLevel === "alert" && "bg-red-100 border-red-300 text-red-950 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800",
          )}
        >
          {feedbackLevel === "good" ? <CheckCircle2 className="size-5 shrink-0" /> : feedbackLevel === "watch" ? <Info className="size-5 shrink-0" /> : <AlertTriangle className="size-5 shrink-0" />}
          <div>
            {feedback}
            {lastZone && <div className="mt-1 text-xs opacity-70">{t("med_taken_at")} · {fmtDate(lastZone.at, lang)}</div>}
          </div>
        </motion.div>
      )}

      {/* Trend */}
      {chartData.length >= 2 && (
        <section className="ss-card p-4 ss-fade-up">
          <SectionTitle>{t("vit_trend")}</SectionTitle>
          <div className="h-44" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} domain={["auto", "auto"]} />
                <Tooltip
                  contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12, color: "var(--foreground)" }}
                  formatter={(v: number) => [`${v}${kind === "temp" ? " °C" : kind === "weight" ? " kg" : ""}`, ""]}
                />
                <Line
                  type="monotone" dataKey="v"
                  stroke="var(--primary)" strokeWidth={2.5}
                  dot={<ZoneDot />}
                  activeDot={{ r: 5.5 }}
                  isAnimationActive
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-emerald-500" aria-hidden />{tr3("Fine", "ٹھیک", "ٺيڪ")}</span>
            <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-amber-500" aria-hidden />{tr3("Borderline", "حد پر", "حد تي")}</span>
            <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-red-500" aria-hidden />{tr3("High or low", "زیادہ یا کم", "وڌيڪ يا گهٽ")}</span>
            <span className="ms-auto">{chartData.length} {tr3("readings", "ریڈنگز", "ريڊنگون")}</span>
          </p>
        </section>
      )}

      {/* Recent readings for the selected kind */}
      <section className="ss-fade-up">
        <SectionTitle>{t("vit_recent")}</SectionTitle>
        {rows === null ? (
          <Spinner label={t("loading")} />
        ) : forKind.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed py-10 px-6 text-center bg-muted/30">
            <Activity className="size-7 text-primary/50" />
            <p className="text-sm text-muted-foreground max-w-xs">{t("vit_empty")}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {forKind.slice(0, 10).map((r, i) => (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.04, 0.2) }}
                className="ss-card p-3.5 flex items-center gap-3"
              >
                <span className={cn("size-2.5 rounded-full shrink-0", LEVEL_DOT[zoneLevel(r.stage ?? "")])} aria-hidden />
                <span className="font-display text-lg font-extrabold w-24 shrink-0">
                  {readingText(r)}
                  <span className="text-[10px] font-semibold text-muted-foreground ms-1">{KIND_META[kind].units}</span>
                </span>
                <span className="flex-1 min-w-0 text-xs text-muted-foreground truncate">
                  {r.kind === "sugar" && r.state ? t(r.state === "fasting" ? "vit_fasting" : r.state === "post_meal" ? "vit_post_meal" : "vit_random") + " · " : ""}
                  {fmtDate(r.takenAt, lang)}
                </span>
                <button
                  onClick={() => remove(r.id)}
                  aria-label={t("vit_delete")}
                  className="rounded-lg p-1.5 text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors shrink-0"
                >
                  <Trash2 className="size-4" />
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {error && !open && <ErrorNote message={error} />}

      {/* Add reading sheet */}
      <Modal open={open} onClose={() => { setOpen(false); resetForm(); }} title={t("vit_add")}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(KIND_META) as Kind[]).map((k) => {
              const Icon = KIND_META[k].icon;
              return (
                <button
                  key={k}
                  onClick={() => setKind(k)}
                  aria-pressed={kind === k}
                  className={cn(
                    "flex items-center gap-2 rounded-xl border-2 px-3 py-2.5 text-sm font-bold transition-colors",
                    kind === k ? "border-primary bg-secondary text-secondary-foreground" : "border-border hover:border-primary/40",
                  )}
                >
                  <Icon className="size-4" /> {t(k === "bp" ? "vit_bp" : k === "sugar" ? "vit_sugar" : k === "weight" ? "vit_weight" : "vit_temp")}
                </button>
              );
            })}
          </div>

          {kind === "bp" ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="text-xs font-bold text-slatebody">{t("vit_systolic")}</span>
                  <input type="number" inputMode="numeric" value={sys} onChange={(e) => setSys(e.target.value)} placeholder="120" className="mt-1 w-full rounded-xl border-2 border-border focus:border-primary outline-none px-3 py-2.5 text-lg font-bold bg-card" />
                </label>
                <label className="block">
                  <span className="text-xs font-bold text-slatebody">{t("vit_diastolic")}</span>
                  <input type="number" inputMode="numeric" value={dia} onChange={(e) => setDia(e.target.value)} placeholder="80" className="mt-1 w-full rounded-xl border-2 border-border focus:border-primary outline-none px-3 py-2.5 text-lg font-bold bg-card" />
                </label>
              </div>
              <label className="block">
                <span className="text-xs font-bold text-slatebody">{t("vit_pulse")}</span>
                <input type="number" inputMode="numeric" value={pulse} onChange={(e) => setPulse(e.target.value)} placeholder="72" className="mt-1 w-full rounded-xl border-2 border-border focus:border-primary outline-none px-3 py-2.5 bg-card" />
              </label>
            </div>
          ) : (
            <div className="space-y-3">
              <label className="block">
                <span className="text-xs font-bold text-slatebody">
                  {kind === "sugar" ? t("vit_sugar") : kind === "weight" ? t("vit_weight") : t("vit_temp")}
                </span>
                <input
                  type="number" inputMode="decimal" step={kind === "temp" ? "0.1" : "1"}
                  value={value} onChange={(e) => setValue(e.target.value)}
                  placeholder={kind === "sugar" ? "100" : kind === "weight" ? "65" : "37.0"}
                  className="mt-1 w-full rounded-xl border-2 border-border focus:border-primary outline-none px-3 py-2.5 text-lg font-bold bg-card"
                />
                <span className="mt-0.5 block text-[10.5px] text-muted-foreground">{KIND_META[kind].units}</span>
              </label>
              {kind === "sugar" && (
                <div>
                  <span className="text-xs font-bold text-slatebody">{t("vit_sugar_state")}</span>
                  <div className="mt-1.5 grid grid-cols-3 gap-2">
                    {([["fasting", "vit_fasting"], ["random", "vit_random"], ["post_meal", "vit_post_meal"]] as const).map(([v, key]) => (
                      <button
                        key={v}
                        onClick={() => setState(v)}
                        aria-pressed={state === v}
                        className={cn(
                          "rounded-xl border-2 px-2 py-2 text-[12px] font-bold transition-colors",
                          state === v ? "border-primary bg-secondary text-secondary-foreground" : "border-border hover:border-primary/40",
                        )}
                      >
                        {t(key)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {error && <ErrorNote message={error} />}
          <button
            onClick={save}
            disabled={busy}
            className="w-full ss-hero-gradient text-white rounded-2xl py-3.5 font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-teal-900/15 active:scale-[0.99] transition-transform disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-4.5 animate-spin" /> : <Plus className="size-4.5" />} {t("vit_save")}
          </button>
        </div>
      </Modal>
    </div>
  );
}

function zoneLevel(stage: string): "good" | "watch" | "care" | "alert" {
  if (stage.includes("normal") || stage.includes("logged")) return "good";
  if (stage.includes("crisis") || stage.includes("very_high") || stage.includes("_low")) return "alert";
  if (stage.includes("stage2") || stage.includes("high") || stage.includes("fast")) return "care";
  return "watch";
}

// Each dot wears its own zone color, so the trend line also tells you WHICH
// readings were fine and which were not (color + shape, not just position).
const ZONE_DOT: Record<string, string> = { good: "#10B981", watch: "#F59E0B", care: "#EF4444", alert: "#B91C1C" };

function ZoneDot(props: { cx?: number; cy?: number; payload?: { stage?: string } }) {
  const { cx, cy, payload } = props;
  if (typeof cx !== "number" || typeof cy !== "number") return null;
  const fill = ZONE_DOT[zoneLevel(payload?.stage ?? "")] ?? "var(--primary)";
  return <circle cx={cx} cy={cy} r={4} fill={fill} stroke="var(--card)" strokeWidth={1.5} />;
}
