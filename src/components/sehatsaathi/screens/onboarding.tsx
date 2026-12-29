"use client";
// Onboarding + privacy/consent (multi-step)
import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Lock, Database, Sparkles, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo, Banner } from "../shared/ui";
import { useI18n } from "../lib/i18n";
import { navigate } from "../lib/router";
import { useApp } from "../lib/store";
import { api } from "../lib/api";
import type { Lang } from "../types";

const steps = ["about", "profile", "contact", "consent"] as const;

export function OnboardingScreen() {
  const { t, lang, setLang, rtl } = useI18n();
  const { me, refresh } = useApp();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    age: "", gender: "", city: "", preferredLanguage: (me?.user?.profile?.preferredLanguage ?? lang) as Lang,
    emergencyName: "", emergencyPhone: "",
    consentHealth: true, consentAI: true, consentLocation: false,
  });
  const [error, setError] = useState("");

  const save = async () => {
    setBusy(true); setError("");
    try {
      await api.put("/api/profile", {
        age: form.age ? Number(form.age) : undefined,
        gender: form.gender || undefined,
        city: form.city || undefined,
        preferredLanguage: form.preferredLanguage,
        onboardingCompleted: true,
      });
      if (form.emergencyName && form.emergencyPhone) {
        await api.put("/api/emergency-contacts", {
          contacts: [{ name: form.emergencyName, phone: form.emergencyPhone, relationship: "family", isPrimary: true }],
        });
      }
      for (const [type, granted] of [
        ["health_data", form.consentHealth],
        ["ai_processing", form.consentAI],
        ["location", form.consentLocation],
      ] as const) {
        await api.post("/api/consent", { type, granted });
      }
      await refresh();
      if (form.preferredLanguage !== lang) setLang(form.preferredLanguage);
      navigate("dashboard");
    } catch (e) {
      setError(e instanceof Error ? e.message : t("error_generic"));
    } finally {
      setBusy(false);
    }
  };

  const inputCls = "w-full rounded-xl border-2 border-border focus:border-primary outline-none px-4 py-3 bg-background text-[15px]";

  const About = (
    <div className="space-y-4">
      <Banner kind="info" title={t("app_name")}>
        {t("welcome_sub")}
      </Banner>
      <div className="grid gap-3">
        {[
          { icon: Sparkles, text: "AI understands your words. Urgency is always decided by fixed clinical rules." },
          { icon: Lock, text: "Your data is private. Only you can see your health records." },
          { icon: Database, text: "Collect only what is needed. Delete your data anytime from Settings." },
          { icon: MapPin, text: "Location is used only when you ask to find nearby hospitals." },
        ].map((i) => (
          <div key={i.text} className="flex gap-3 items-start rounded-xl border border-border/70 bg-muted/40 p-3.5">
            <i.icon className="size-5 text-primary shrink-0 mt-0.5" />
            <p className="text-sm leading-relaxed text-slatebody">{i.text}</p>
          </div>
        ))}
      </div>
    </div>
  );

  const Profile = (
    <div className="space-y-3.5">
      <p className="text-sm text-muted-foreground">{t("profile_sub")}</p>
      <div className="grid grid-cols-2 gap-3">
        <input className={inputCls} inputMode="numeric" placeholder={`${t("age")} (${t("optional")})`} value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value.replace(/\D/g, "") })} />
        <select className={inputCls} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} aria-label={t("gender")}>
          <option value="">{t("gender")}</option>
          <option value="female">{lang === "en" ? "Female" : "عورت"}</option>
          <option value="male">{lang === "en" ? "Male" : "مرد"}</option>
          <option value="other">{lang === "en" ? "Other" : "دیگر"}</option>
          <option value="prefer_not_to_say">{lang === "en" ? "Prefer not to say" : "بتانا نہیں چاہتا"}</option>
        </select>
      </div>
      <input className={inputCls} placeholder={t("city")} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
      <select className={inputCls} value={form.preferredLanguage} onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value as Lang })} aria-label={t("pref_language")}>
        <option value="en">{t("lang_en")}</option>
        <option value="ur">{t("lang_ur")}</option>
        <option value="sd">{t("lang_sd")}</option>
      </select>
    </div>
  );

  const Contact = (
    <div className="space-y-3.5">
      <p className="text-sm text-muted-foreground">
        {lang === "en" ? "We may suggest calling them in an emergency. Optional." : "ایمرجنسی میں ہم انہیں کال کرنے کا مشورہ دیں گے۔ اختیاری۔"}
      </p>
      <input className={inputCls} placeholder={t("name")} value={form.emergencyName} onChange={(e) => setForm({ ...form, emergencyName: e.target.value })} />
      <input className={inputCls} inputMode="tel" placeholder="03xx-xxxxxxx" value={form.emergencyPhone} onChange={(e) => setForm({ ...form, emergencyPhone: e.target.value })} />
      <Banner kind="warning" title={lang === "en" ? "Emergency numbers" : "ایمرجنسی نمبر"}>
        {lang === "en" ? "Rescue 1122 · Edhi 115 · Tele-Tabeeb (Sindh) 1123" : "ریسکیو 1122 · ایڈھی 115 · ٹیلی طب (سندھ) 1123"}
      </Banner>
    </div>
  );

  const Consent = (
    <div className="space-y-3">
      <h2 className="font-bold text-lg">{t("consents")}</h2>
      {[
        { key: "consentHealth" as const, label: t("consent_health"), required: true },
        { key: "consentAI" as const, label: t("consent_ai"), required: true },
        { key: "consentLocation" as const, label: t("consent_location"), required: false },
      ].map((c) => (
        <label key={c.key} className={cn("flex items-start gap-3 rounded-xl border-2 p-4 cursor-pointer transition-colors", form[c.key] ? "border-primary bg-secondary/60" : "border-border")}>
          <input type="checkbox" checked={form[c.key]} onChange={(e) => setForm({ ...form, [c.key]: e.target.checked })} className="mt-0.5 size-4.5 accent-[#087F8C]" />
          <span className="text-sm leading-relaxed">
            {c.label} {!c.required && <span className="text-muted-foreground">({t("optional")})</span>}
          </span>
        </label>
      ))}
      <p className="text-[11px] text-muted-foreground leading-relaxed">
        We do not sell health data or use it for advertising. Consent records are stored with timestamps and can be withdrawn in Settings.
      </p>
    </div>
  );

  const titles = [
    lang === "en" ? "Welcome to VitalSense" : "ویٹل سینس میں خوش آمدید",
    t("profile_title"),
    t("emergency_contact_info"),
    t("consents"),
  ];

  const Back = rtl ? ArrowRight : ArrowLeft;
  const Fwd = rtl ? ArrowLeft : ArrowRight;

  return (
    <div className="min-h-screen ss-soft-gradient flex flex-col" dir={rtl ? "rtl" : "ltr"}>
      <div className="flex-1 max-w-lg w-full mx-auto px-5 py-8 flex flex-col">
        <Logo size={38} />
        {/* progress */}
        <div className="mt-6 flex gap-1.5" aria-hidden>
          {steps.map((_, i) => (
            <div key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors", i <= step ? "bg-primary" : "bg-border")} />
          ))}
        </div>
        <h1 className="mt-5 text-xl font-extrabold tracking-tight">{titles[step]}</h1>
        <div className="mt-4 ss-card p-5 ss-fade-up">
          {step === 0 && About}
          {step === 1 && Profile}
          {step === 2 && Contact}
          {step === 3 && Consent}
        </div>
        {error && <div className="mt-3 text-sm text-destructive">{error}</div>}
        <div className="mt-5 flex gap-3">
          {step > 0 && (
            <button onClick={() => setStep(step - 1)} className="flex-1 rounded-2xl border-2 border-border bg-card py-3.5 font-semibold text-sm inline-flex items-center justify-center gap-2">
              <Back className="size-4" /> {t("back")}
            </button>
          )}
          <button
            onClick={() => (step === steps.length - 1 ? save() : setStep(step + 1))}
            disabled={busy}
            className="flex-[2] ss-hero-gradient text-white rounded-2xl py-3.5 font-bold shadow-md shadow-teal-900/15 disabled:opacity-60 inline-flex items-center justify-center gap-2"
          >
            {step === steps.length - 1 ? (busy ? "…" : t("get_started")) : t("continue")} <Fwd className="size-4" />
          </button>
        </div>
        {step > 0 && (
          <button onClick={save} disabled={busy} className="mt-3 text-center text-xs text-muted-foreground underline underline-offset-2">
            {lang === "en" ? "Skip and finish setup" : "چھوڑ کر سیٹ اپ مکمل کریں"}
          </button>
        )}
      </div>
    </div>
  );
}
