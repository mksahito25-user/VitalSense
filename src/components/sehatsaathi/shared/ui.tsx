"use client";
// Shared UI atoms for VitalSense
import React from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "../lib/i18n";

export function Logo({ size = 40, light = false }: { size?: number; light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className="rounded-xl grid place-items-center shrink-0 shadow-sm"
        style={{ width: size, height: size, background: light ? "rgba(255,255,255,0.18)" : "linear-gradient(135deg,#087F8C,#2563A6)" }}
      >
        {/* VitalSense mark: a heartbeat that dips like a V, ending in a sense dot */}
        <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M3.2 9.6 H6.9 L9.2 17.6 L11.6 6.2 L13.5 12.4 L14.9 9.6 H19.2"
            stroke="white" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none"
          />
          <circle cx="21.1" cy="9.6" r="1.4" fill="white" />
        </svg>
      </div>
      <div className="leading-tight">
        <div className={cn("font-bold tracking-tight", light ? "text-white" : "text-foreground")} style={{ fontSize: size * 0.42 }}>
          VitalSense
        </div>
        {!light && <div className="hidden sm:block text-muted-foreground" style={{ fontSize: size * 0.22 }}>Know your body. Act early.</div>}
      </div>
    </div>
  );
}

export const URGENCY_STYLES: Record<string, { bg: string; text: string; border: string; labelKey: string; cls: string; dotCls: string }> = {
  emergency: { bg: "#FEE2E2", text: "#B91C1C", border: "#DC2626", labelKey: "urgency_emergency", cls: "bg-red-100 text-red-800 border-red-300 dark:bg-red-950/70 dark:text-red-300 dark:border-red-900", dotCls: "bg-red-500 dark:bg-red-400" },
  urgent: { bg: "#FEF3C7", text: "#B45309", border: "#D97706", labelKey: "urgency_urgent", cls: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-900", dotCls: "bg-amber-500 dark:bg-amber-400" },
  needs_attention: { bg: "#DBEAFE", text: "#1D4ED8", border: "#2563A6", labelKey: "urgency_needs_attention", cls: "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-900", dotCls: "bg-blue-500 dark:bg-blue-400" },
  lower_urgency: { bg: "#D1FAE5", text: "#047857", border: "#059669", labelKey: "urgency_lower", cls: "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-900", dotCls: "bg-emerald-500 dark:bg-emerald-400" },
};

export function UrgencyBadge({ urgency, className }: { urgency: string | null | undefined; className?: string }) {
  const { t } = useI18n();
  if (!urgency) return null;
  const s = URGENCY_STYLES[urgency] ?? URGENCY_STYLES.needs_attention;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border", s.cls, className)}>
      <span className={cn("size-2 rounded-full", s.dotCls)} aria-hidden />
      {t(s.labelKey)}
    </span>
  );
}

export function Banner({ kind, title, children, className }: { kind: "emergency" | "warning" | "info" | "success"; title: string; children?: React.ReactNode; className?: string }) {
  const styles = {
    emergency: { bg: "bg-red-50 border-red-200 text-red-900", icon: <AlertTriangle className="size-5 text-red-600 shrink-0" /> },
    warning: { bg: "bg-amber-50 border-amber-200 text-amber-900", icon: <AlertTriangle className="size-5 text-amber-600 shrink-0" /> },
    info: { bg: "bg-sky-50 border-sky-200 text-sky-900", icon: <Info className="size-5 text-sky-600 shrink-0" /> },
    success: { bg: "bg-emerald-50 border-emerald-200 text-emerald-900", icon: <CheckCircle2 className="size-5 text-emerald-600 shrink-0" /> },
  }[kind];
  return (
    <div className={cn("flex gap-3 rounded-2xl border p-4", styles.bg, className)} role={kind === "emergency" ? "alert" : "note"}>
      {styles.icon}
      <div className="text-sm space-y-1">
        <div className="font-semibold">{title}</div>
        {children && <div className="opacity-90 leading-relaxed">{children}</div>}
      </div>
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-muted-foreground">
      <Loader2 className="size-7 animate-spin text-primary" />
      {label && <div className="text-sm">{label}</div>}
    </div>
  );
}

// Full moment loader: the VitalSense heartbeat draws itself while the app
// thinks. Used on big waits (boot, assessment), not tiny inline ones.
export function PulseLoader({ label, className }: { label?: string; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 py-14", className)} role="status">
      <svg width="132" height="36" viewBox="0 0 132 36" fill="none" aria-hidden>
        <path
          d="M2 18 H30 L38 18 L45 6 L53 30 L59 13 L64 24 L68 18 H92 L98 18 L104 10 L111 26 L116 18 H130"
          stroke="url(#ssPulseGrad)"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={100}
          className="ss-pulse-draw"
        />
        <defs>
          <linearGradient id="ssPulseGrad" x1="0" y1="0" x2="132" y2="0" gradientUnits="userSpaceOnUse">
            <stop stopColor="#087F8C" />
            <stop offset="0.55" stopColor="#2563A6" />
            <stop offset="1" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
      </svg>
      {label && <div className="text-sm text-muted-foreground">{label}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, sub, action }: { icon?: React.ReactNode; title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed py-12 px-6 text-center bg-muted/30">
      {icon && (
        <span className="relative grid place-items-center mb-1">
          <span className="absolute size-[72px] rounded-full border-2 border-dashed border-primary/25" aria-hidden />
          <span className="absolute size-14 rounded-full bg-secondary/70" aria-hidden />
          <span className="relative text-primary/70">{icon}</span>
        </span>
      )}
      <div className="font-medium text-foreground">{title}</div>
      {sub && <div className="text-sm text-muted-foreground max-w-sm">{sub}</div>}
      {action}
    </div>
  );
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 text-red-800 text-sm p-3 flex items-center justify-between gap-3">
      <span>{message}</span>
      {onRetry && (
        <button onClick={onRetry} className="font-semibold underline underline-offset-2 shrink-0">
          Retry
        </button>
      )}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-3">
      <h2 className="text-lg font-bold tracking-tight text-foreground">{children}</h2>
      {action}
    </div>
  );
}

export function Modal({ open, onClose, children, title, wide }: { open: boolean; onClose: () => void; children: React.ReactNode; title?: string; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal>
      <div className="absolute inset-0 bg-navy/45 dark:bg-black/60 backdrop-blur-[2px]" onClick={onClose} />
      <div className={cn("relative bg-card w-full rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] overflow-y-auto ss-scroll ss-fade-up", wide ? "sm:max-w-2xl" : "sm:max-w-md")}>
        <div className="sticky top-0 bg-card/95 backdrop-blur border-b border-border/60 flex items-center justify-between px-5 py-3.5">
          <div className="font-bold">{title}</div>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-1.5 hover:bg-muted">
            <X className="size-4.5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

// Renders a question card (used by checklist + chat quick-answers)
export function QuestionCard({
  q, value, onChange, onSkip,
}: {
  q: { id: string; type: string; en: string; ur: string; sd: string; options?: { value: string; en: string; ur: string; sd: string }[]; min?: number; max?: number; optional?: boolean };
  value: unknown;
  onChange: (v: unknown) => void;
  onSkip?: () => void;
}) {
  const { lang, t } = useI18n();
  const text = lang === "ur" ? q.ur : lang === "sd" ? q.sd : q.en;
  const optText = (o: { en: string; ur: string; sd: string }) => (lang === "ur" ? o.ur : lang === "sd" ? o.sd : o.en);

  return (
    <div className="ss-card p-5 ss-fade-up">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="font-semibold leading-relaxed">{text}</div>
        {q.optional && <span className="text-[11px] text-muted-foreground border rounded-full px-2 py-0.5 shrink-0">{t("optional")}</span>}
      </div>

      {q.type === "boolean" && (
        <div className="grid grid-cols-2 gap-2.5">
          {[{ value: "yes", label: t("yes") }, { value: "no", label: t("no") }].map((o) => (
            <button
              key={o.value}
              onClick={() => onChange(o.value === "yes")}
              className={cn(
                "rounded-xl border-2 px-4 py-3 text-sm font-semibold transition-colors",
                value === (o.value === "yes") ? "border-primary bg-secondary text-secondary-foreground" : "border-border hover:border-primary/40",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}

      {q.type === "choice" && (
        <div className="space-y-2.5">
          {q.options?.map((o) => (
            <button
              key={o.value}
              onClick={() => onChange(o.value)}
              className={cn(
                "w-full text-start rounded-xl border-2 px-4 py-3 text-sm transition-colors",
                value === o.value ? "border-primary bg-secondary text-secondary-foreground font-semibold" : "border-border hover:border-primary/40",
              )}
            >
              {optText(o)}
            </button>
          ))}
        </div>
      )}

      {q.type === "multi" && (
        <div className="flex flex-wrap gap-2">
          {q.options?.map((o) => {
            const arr = Array.isArray(value) ? (value as string[]) : [];
            const active = arr.includes(o.value);
            return (
              <button
                key={o.value}
                onClick={() => onChange(active ? arr.filter((x) => x !== o.value) : [...arr, o.value])}
                className={cn("rounded-full border-2 px-4 py-2 text-sm transition-colors", active ? "border-primary bg-primary text-primary-foreground font-semibold" : "border-border hover:border-primary/40")}
              >
                {optText(o)}
              </button>
            );
          })}
        </div>
      )}

      {q.type === "number" && (
        <div>
          <input
            type="number"
            inputMode="numeric"
            min={q.min}
            max={q.max}
            value={value === undefined || value === null ? "" : String(value)}
            onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
            className="w-full rounded-xl border-2 border-border focus:border-primary outline-none px-4 py-3 text-lg font-semibold bg-background"
          />
          {typeof q.min === "number" && typeof q.max === "number" && q.max <= 10 && (
            <input
              type="range"
              min={q.min}
              max={q.max}
              step={1}
              value={typeof value === "number" ? value : 5}
              onChange={(e) => onChange(Number(e.target.value))}
              className="w-full mt-3 accent-[#087F8C]"
            />
          )}
        </div>
      )}

      {q.type === "text" && (
        <textarea
          rows={3}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border-2 border-border focus:border-primary outline-none px-4 py-3 bg-background resize-none"
        />
      )}

      {onSkip && (
        <button onClick={onSkip} className="mt-4 text-sm text-muted-foreground hover:text-foreground underline underline-offset-2">
          {t("skip_optional")}
        </button>
      )}
    </div>
  );
}

// Shimmering placeholder block shown while a section loads. Kept here so every
// screen borrows the same quiet loading language (loading-ui pattern).
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("ss-skel rounded-2xl bg-muted/70 dark:bg-white/5", className)} aria-hidden />;
}
