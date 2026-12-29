"use client";
// VitalPulse — welcome hero. An illustrative monitor instead of a character:
// ECG sweep over clinical grid paper, ticking heart rate, floating reading
// chips. Reads as a medical instrument and carries the VitalSense brand.
// Reduced motion: static waveform, fixed BPM, no float loops.
import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { HeartPulse, Activity, Thermometer, Wind, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n, pick } from "../lib/i18n";

/* One PQRST heartbeat complex, 120 units wide, baseline y=62.
   Small P bump, sharp QRS spike, broad T wave — three complexes.
   Shared with the dashboard hero strip so home carries the same
   "live monitor" identity as the welcome screen. */
const COMPLEX = "q6 -9 12 0 h12 l4 6 l6 -40 l6 46 l4 -12 h12 q10 -13 20 0 h30";
export const ECG_D = `M0 62 ${COMPLEX} ${COMPLEX} ${COMPLEX}`;
export const ECG_FILL_D = `${ECG_D} L360 100 L0 100 Z`;

export function VitalPulseHero({ className }: { className?: string }) {
  const { lang } = useI18n();
  const reduce = useReducedMotion();
  const [bpm, setBpm] = useState(72);

  useEffect(() => {
    if (reduce) return;
    const seq = [72, 74, 73, 71, 72];
    let i = 0;
    const id = setInterval(() => {
      i = (i + 1) % seq.length;
      setBpm(seq[i]);
    }, 2800);
    return () => clearInterval(id);
  }, [reduce]);

  const liveLabel = pick(lang, "Example only", "صرف مثال", "صرف مثال");
  const hrLabel = pick(lang, "Heart rate", "دل کی رفتار", "دل جي رفتار");
  const bpLabel = pick(lang, "Blood pressure", "بلڈ پریشر", "بلڊ پريشر");
  const oxLabel = pick(lang, "Oxygen", "آکسیجن", "آڪسيجن");
  const tempLabel = pick(lang, "Temperature", "درجہ حرارت", "حرارت");
  const aria = pick(
    lang,
    "Animated vitals monitor showing heart rate",
    "دل کی رفتار دکھانے والا مانیٹر",
    "دل جي رفتار ڏيکاريندڙ مانيٽر",
  );
  const urduText = lang !== "en";

  const chips = [
    {
      icon: Activity,
      value: "118/76",
      label: bpLabel,
      tint:
        "bg-gradient-to-br from-violet-100 to-white text-violet-600 dark:from-violet-500/20 dark:to-violet-500/5 dark:text-violet-300",
      pos: "left-0 top-1",
      dur: 3.9,
      delay: 0,
    },
    {
      icon: Wind,
      value: "98%",
      label: oxLabel,
      tint:
        "bg-gradient-to-br from-teal-100 to-white text-[#087F8C] dark:from-teal-500/20 dark:to-teal-500/5 dark:text-teal-300",
      pos: "right-0 top-[43%]",
      dur: 4.5,
      delay: 0.7,
    },
    {
      icon: Thermometer,
      value: "36.8°",
      label: tempLabel,
      tint:
        "bg-gradient-to-br from-amber-100 to-white text-amber-600 dark:from-amber-500/20 dark:to-amber-500/5 dark:text-amber-300",
      pos: "left-2 bottom-1",
      dur: 4.2,
      delay: 1.2,
    },
  ];

  return (
    <div
      className={cn("relative w-full select-none", className)}
      role="img"
      aria-label={aria}
    >
      {/* Ambient glow + floating medical crosses */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-8 top-3 size-44 rounded-full bg-teal-300/35 blur-3xl dark:bg-teal-400/15" />
        <div className="absolute -right-6 bottom-0 size-40 rounded-full bg-violet-300/35 blur-3xl dark:bg-violet-400/15" />
        <motion.span
          className="absolute left-[7%] top-[15%] text-teal-900/25 dark:text-cyan-100/20"
          animate={reduce ? undefined : { y: [0, -6, 0], rotate: [0, 8, 0] }}
          transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut" }}
        >
          <Plus className="size-4" />
        </motion.span>
        <motion.span
          className="absolute right-[9%] top-[7%] text-teal-900/20 dark:text-cyan-100/15"
          animate={reduce ? undefined : { y: [0, 7, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.9 }}
        >
          <Plus className="size-3" />
        </motion.span>
        <motion.span
          className="absolute bottom-[10%] right-[15%] text-violet-900/20 dark:text-violet-200/15"
          animate={reduce ? undefined : { y: [0, -5, 0], rotate: [0, -10, 0] }}
          transition={{ duration: 5.6, repeat: Infinity, ease: "easeInOut", delay: 1.6 }}
        >
          <Plus className="size-3.5" />
        </motion.span>
      </div>

      {/* Monitor card */}
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-center">
        <div className="relative z-10 w-[76%] max-w-[330px] overflow-hidden rounded-3xl ss-glass shadow-xl shadow-teal-900/10">
          {/* clinical grid paper */}
          <svg aria-hidden className="absolute inset-0 h-full w-full text-[#087F8C]/10 dark:text-cyan-200/10">
            <defs>
              <pattern id="vpGrid" width="18" height="18" patternUnits="userSpaceOnUse">
                <path d="M18 0H0V18" fill="none" stroke="currentColor" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#vpGrid)" />
          </svg>

          <div className="relative p-4">
            {/* top row: live dot + label + pulsing heart */}
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <span className={cn("size-1.5 shrink-0 rounded-full bg-emerald-500", !reduce && "animate-pulse")} />
                <span className={cn("truncate text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground", urduText && "font-urdu normal-case tracking-normal")}>
                  {liveLabel}
                </span>
              </span>
              <motion.span
                className="grid size-9 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-rose-100 to-white text-rose-600 shadow-sm dark:from-rose-500/20 dark:to-rose-500/5 dark:text-rose-300"
                animate={reduce ? undefined : { scale: [1, 1.14, 1] }}
                transition={{ duration: 0.86, repeat: Infinity, ease: "easeInOut" }}
              >
                <HeartPulse className="size-4.5" />
              </motion.span>
            </div>

            {/* ECG waveform */}
            <svg
              aria-hidden
              viewBox="0 0 360 100"
              preserveAspectRatio="none"
              className="my-2.5 h-24 w-full"
            >
              <defs>
                <linearGradient id="vpFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#087F8C" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#087F8C" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={ECG_FILL_D} fill="url(#vpFill)" />
              <path
                d={ECG_D}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                className="text-[#087F8C]/25 dark:text-cyan-200/25"
              />
              <motion.path
                d={ECG_D}
                pathLength={1}
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                strokeDasharray="0.26 0.74"
                style={{ filter: "drop-shadow(0 0 5px currentColor)" }}
                className="text-[#087F8C] dark:text-cyan-300"
                initial={{ strokeDashoffset: 0 }}
                animate={{ strokeDashoffset: reduce ? 0 : -1 }}
                transition={{ duration: 3.4, repeat: Infinity, ease: "linear" }}
              />
            </svg>

            {/* bottom row: BPM readout + label */}
            <div className="flex items-end justify-between gap-2">
              <span className="flex items-baseline gap-1.5">
                <span className="font-mono text-[2.5rem] font-extrabold leading-none tracking-tight tabular-nums text-foreground">
                  {bpm}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  BPM
                </span>
              </span>
              <span className={cn("pb-0.5 text-[11px] font-semibold text-slatebody", urduText && "font-urdu")}>
                {hrLabel}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Floating reading chips */}
      {chips.map((c) => (
        <motion.span
          key={c.label}
          aria-hidden
          className={cn("absolute z-20 inline-flex items-center gap-2 rounded-2xl bg-white/85 px-2.5 py-2 shadow-lg shadow-teal-900/10 ring-1 ring-black/5 backdrop-blur dark:bg-white/10 dark:ring-white/10", c.pos)}
          animate={reduce ? undefined : { y: [0, -7, 0] }}
          transition={{ duration: c.dur, repeat: Infinity, ease: "easeInOut", delay: c.delay }}
        >
          <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg", c.tint)}>
            <c.icon className="size-3.5" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-mono text-[12.5px] font-extrabold tabular-nums text-foreground">{c.value}</span>
            <span className={cn("mt-0.5 text-[8.5px] font-semibold text-slatebody", urduText && "font-urdu")}>{c.label}</span>
          </span>
        </motion.span>
      ))}
    </div>
  );
}
