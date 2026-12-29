"use client";
// Settings — language, reminders, privacy, data, about.
// Visual cards, icon options, minimal text. Every control stays functional.
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  SlidersHorizontal, Languages, BellOff, BellRing, CalendarDays, HeartPulse,
  Sparkles, MapPin, Trash2, Siren, PhoneCall, Stethoscope, Loader2, Check,
  ShieldCheck, Sun, Moon, Monitor,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionTitle, ErrorNote, Spinner, Logo } from "../shared/ui";
import { useI18n } from "../lib/i18n";
import { api, ApiError } from "../lib/api";
import { useApp } from "../lib/store";
import type { Lang } from "../types";

const reveal = (i: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { delay: i * 0.06, duration: 0.35, ease: "easeOut" as const },
});

export function SettingsScreen() {
  const { t, lang, setLang } = useI18n();
  const tr3 = (en: string, ur: string, sd: string) => (lang === "en" ? en : lang === "ur" ? ur : sd);
  const { me, refresh } = useApp();
  const [reminder, setReminder] = useState("none");
  const [theme, setTheme] = useState("system");
  const [consents, setConsents] = useState<Record<string, boolean>>({});
  const [error, setError] = useState("");
  const [wiping, setWiping] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");

  useEffect(() => {
    if (me?.user?.profile) setReminder(me.user.profile.reminderPreference ?? "none");
    (async () => {
      try {
        const res = await api.get<{ latest: Record<string, boolean> }>("/api/consent");
        setConsents(res.latest);
      } catch { setConsents({}); }
    })();
  }, [me?.user?.profile]);

  useEffect(() => {
    setTheme(typeof window !== "undefined" ? localStorage.getItem("ss_theme") ?? "system" : "system");
  }, []);

  const applyTheme = (mode: string) => {
    setTheme(mode);
    try { localStorage.setItem("ss_theme", mode); } catch { /* private mode */ }
    const dark = mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
  };

  const setConsent = async (type: string, granted: boolean) => {
    setConsents((c) => ({ ...c, [type]: granted }));
    await api.post("/api/consent", { type, granted }).catch(() => {});
  };

  const saveReminder = async (value: string) => {
    setReminder(value);
    await api.put("/api/profile", { reminderPreference: value }).catch(() => {});
  };

  const wipeMyReports = async () => {
    if (!window.confirm(tr3("Delete ALL your saved reports? Screenings stay in history.", "تمام محفوظ رپورٹس حذف کریں؟ اسکریننگز تاریخ میں رہیں گی۔", "سڀ محفوظ رپورٽون مٽائيون؟ اسڪريننگون تاريخ ۾ رهنديون."))) return;
    setWiping(true);
    try {
      const res = await api.get<{ reports: { id: string }[] }>("/api/reports");
      for (const r of res.reports) await api.del(`/api/reports/${r.id}`);
    } catch (err) { setError(err instanceof ApiError ? err.message : t("error_generic")); }
    finally { setWiping(false); }
  };

  const deleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/account", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: deletePassword }),
    });
    if (res.ok) window.location.assign("/");
    else setError((await res.json().catch(() => null))?.error ?? t("error_generic"));
  };

  if (!me?.authenticated || !me.user) return <Spinner label={t("loading")} />;

  const consentRows = [
    { key: "health_data", label: tr3("Health history", "صحت کا ریکارڈ", "صحت جو رڪارڊ"), full: t("consent_health"), icon: HeartPulse },
    { key: "ai_processing", label: tr3("AI help", "AI مدد", "AI مدد"), full: t("consent_ai"), icon: Sparkles },
    { key: "location", label: tr3("Nearby search", "قریبی تلاش", "ويجهي ڳولا"), full: t("consent_location"), icon: MapPin },
  ];

  const reminderOpts = [
    { id: "none", icon: BellOff, label: t("reminder_none") },
    { id: "daily", icon: BellRing, label: t("reminder_daily") },
    { id: "weekly", icon: CalendarDays, label: t("reminder_weekly") },
  ];

  const hotlines = [
    { icon: Siren, name: "Rescue", num: "1122", cls: "from-red-500 to-red-600 shadow-red-600/20" },
    { icon: PhoneCall, name: "Edhi", num: "115", cls: "from-[#2563A6] to-[#3B82C4] shadow-blue-600/20" },
    { icon: Stethoscope, name: "Tabeeb", num: "1123", cls: "from-[#087F8C] to-[#0AA0AF] shadow-teal-900/20" },
  ];

  const optBtn = (active: boolean) =>
    cn(
      "relative rounded-xl border-2 py-3 text-sm font-bold transition-all inline-flex flex-col items-center justify-center gap-1.5",
      active
        ? "border-transparent ss-hero-gradient text-white shadow-md shadow-teal-900/20"
        : "border-border bg-card text-slatebody hover:border-primary/40",
    );

  return (
    <div className="max-w-2xl space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3 ss-fade-up">
        <span className="grid place-items-center size-11 rounded-2xl ss-hero-gradient text-white shadow-md shadow-teal-900/15 shrink-0">
          <SlidersHorizontal className="size-5.5" />
        </span>
        <div className="min-w-0">
          <h1 className="text-lg font-extrabold tracking-tight leading-tight">{t("settings_title")}</h1>
          <p className="text-xs text-muted-foreground truncate">{me.user.email}</p>
        </div>
      </div>

      {/* Look: light, dark, system */}
      <motion.section {...reveal(0)} className="ss-card p-5 space-y-3">
        <SectionTitle><span className="inline-flex items-center gap-2"><Moon className="size-4.5 text-primary" />{tr3("App look", "ایپ کا لُک", "ايپ جو ڏيک")}</span></SectionTitle>
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { id: "light", icon: Sun, label: tr3("Light", "روشن", "روشن") },
            { id: "dark", icon: Moon, label: tr3("Dark", "تاریک", "اونداهو") },
            { id: "system", icon: Monitor, label: tr3("System", "سسٹم", "سسٽم") },
          ].map((o) => (
            <button key={o.id} onClick={() => applyTheme(o.id)} aria-pressed={theme === o.id} className={optBtn(theme === o.id)}>
              <o.icon className="size-4.5" />
              {o.label}
            </button>
          ))}
        </div>
      </motion.section>

      {/* Language */}
      <motion.section {...reveal(1)} className="ss-card p-5 space-y-3">
        <SectionTitle><span className="inline-flex items-center gap-2"><Languages className="size-4.5 text-primary" />{t("language_pref")}</span></SectionTitle>
        <div className="grid grid-cols-3 gap-2.5">
          {(["en", "ur", "sd"] as Lang[]).map((l) => {
            const active = lang === l;
            return (
              <button
                key={l}
                onClick={() => { setLang(l); api.put("/api/profile", { preferredLanguage: l }).catch(() => {}); }}
                aria-pressed={active}
                className={cn(optBtn(active), l !== "en" && "font-urdu")}
              >
                {active && <Check className="size-4" />}
                {t(`lang_${l}`)}
              </button>
            );
          })}
        </div>
      </motion.section>

      {/* Reminders */}
      <motion.section {...reveal(2)} className="ss-card p-5 space-y-3">
        <SectionTitle><span className="inline-flex items-center gap-2"><BellRing className="size-4.5 text-primary" />{t("reminders")}</span></SectionTitle>
        <div className="grid grid-cols-3 gap-2.5">
          {reminderOpts.map((r) => (
            <button key={r.id} onClick={() => saveReminder(r.id)} aria-pressed={reminder === r.id} className={optBtn(reminder === r.id)}>
              <r.icon className="size-4.5" />
              {r.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground">{tr3("Shows inside the app only.", "صرف ایپ کے اندر دکھتا ہے۔", "صرف ايپ جي اندر ڏيکاريو ويندو.")}</p>
      </motion.section>

      {/* Privacy */}
      <motion.section {...reveal(3)} className="ss-card p-5 space-y-2.5">
        <SectionTitle><span className="inline-flex items-center gap-2"><ShieldCheck className="size-4.5 text-primary" />{t("consents")}</span></SectionTitle>
        {consentRows.map((c) => (
          <label key={c.key} className="flex items-center justify-between gap-3 rounded-xl border border-border/70 p-3.5 cursor-pointer hover:border-primary/40 transition-colors" title={c.full}>
            <span className="flex items-center gap-2.5 text-sm font-semibold leading-snug">
              <c.icon className="size-4.5 text-primary shrink-0" />
              {c.label}
            </span>
            <button
              role="switch"
              aria-checked={!!consents[c.key]}
              aria-label={c.full}
              onClick={() => setConsent(c.key, !consents[c.key])}
              className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", consents[c.key] ? "ss-hero-gradient" : "bg-slate-300")}
            >
              <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", consents[c.key] ? "start-[22px]" : "start-0.5")} />
            </button>
          </label>
        ))}
        <p className="text-[11px] text-muted-foreground">{tr3("Every change is saved with its time.", "ہر تبدیلی وقت کے ساتھ محفوظ ہوتی ہے۔", "هر تبديلي وقت سان گڏ محفوظ ٿيندي آهي.")}</p>
      </motion.section>

      {/* Data */}
      <motion.section {...reveal(4)} className="ss-card p-5 space-y-3">
        <SectionTitle><span className="inline-flex items-center gap-2"><Trash2 className="size-4.5 text-primary" />{t("data_privacy")}</span></SectionTitle>
        <p className="text-sm text-slatebody">{tr3("Reports go away. Screenings stay in history.", "رپورٹس حذف ہوں گی۔ اسکریننگز تاریخ میں رہیں گی۔", "رپورٽون هلي وينديون. اسڪريننگون تاريخ ۾ رهنديون.")}</p>
        <button onClick={wipeMyReports} disabled={wiping} className="rounded-xl border-2 border-red-200 text-red-700 px-4 py-2.5 text-sm font-bold inline-flex items-center gap-2 hover:bg-red-50 active:scale-[0.98] transition-all disabled:opacity-60">
          {wiping && <Loader2 className="size-4 animate-spin" />}
          {tr3("Delete saved reports", "محفوظ رپورٹس حذف کریں", "محفوظ رپورٽون مٽايو")}
        </button>
        {!confirmDelete ? (
          <button onClick={() => setConfirmDelete(true)} className="block text-sm font-bold text-red-700 underline">
            {tr3("Delete my account", "میرا اکاؤنٹ حذف کریں", "منهنجو اڪائونٽ مٽايو")}
          </button>
        ) : (
          <form onSubmit={deleteAccount} className="space-y-2">
            <p className="text-sm text-red-700">
              {tr3("This permanently removes your account and all records.", "اس سے آپ کا اکاؤنٹ اور تمام ریکارڈ ہمیشہ کے لیے مٹ جائیں گے۔", "هن سان اوهان جو اڪائونٽ ۽ سڀ رڪارڊ هميشه لاءِ مٽجي ويندا.")}
            </p>
            <input type="password" required value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} placeholder={t("password")} aria-label={t("password")} autoComplete="current-password" className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm" />
            <button type="submit" className="rounded-xl bg-red-600 text-white px-4 py-2.5 text-sm font-bold">
              {tr3("Delete permanently", "ہمیشہ کے لیے حذف کریں", "هميشه لاءِ مٽايو")}
            </button>
          </form>
        )}
      </motion.section>

      {error && <ErrorNote message={error} />}

      {/* About */}
      <motion.section {...reveal(5)} className="ss-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Logo size={30} />
          <div className="flex gap-1.5">
            <span className="rounded-full bg-muted text-slatebody text-[10px] font-bold px-2.5 py-1">v1.0</span>
          </div>
        </div>
        <p className="text-sm text-slatebody">{t("tagline")}</p>
        <div>
          <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wide mb-2">{t("nav_emergency")}</p>
          <div className="grid grid-cols-3 gap-2">
            {hotlines.map((h) => (
              <a key={h.num} href={`tel:${h.num}`} className="group rounded-xl border border-border/70 p-3 flex flex-col items-center gap-1.5 hover:border-primary/40 hover:scale-[1.03] active:scale-95 transition-all">
                <span className={cn("grid place-items-center size-9 rounded-full bg-gradient-to-br text-white shadow-md", h.cls)}>
                  <h.icon className="size-4.5" />
                </span>
                <span className="text-[11px] font-semibold text-slatebody leading-none">{h.name}</span>
                <span className="text-sm font-extrabold tracking-tight">{h.num}</span>
              </a>
            ))}
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {tr3(
            "Health guidance only, not a medical device. Draft stage: doctor review pending.",
            "صرف صحت کی رہنمائی، طبی آلہ نہیں۔ ڈرافٹ مرحلہ: ڈاکٹر کی تصدیق باقی ہے۔",
            "صرف صحت جي رهنمائي، طبي ڊوائيس نه. ڊرافٽ مرحلو: ڊاڪٽر جي تصديق باقي آهي.",
          )}
        </p>
      </motion.section>
    </div>
  );
}
