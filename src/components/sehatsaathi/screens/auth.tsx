"use client";
// Auth — as simple as it gets. Name, email, one password. Nothing else.
// The eye toggle replaces the old "confirm password" box, so the register
// form is three fields and the login form is two.
import React, { useState } from "react";
import { ArrowLeft, MailQuestion, ShieldCheck, Mail, Lock, UserRound, Eye, EyeOff, ArrowRight, AlertCircle } from "lucide-react";
import { Logo, Banner } from "../shared/ui";
import { useI18n } from "../lib/i18n";
import { navigate } from "../lib/router";
import { useApp } from "../lib/store";
import { api, ApiError } from "../lib/api";
import { cn } from "@/lib/utils";
import type { Lang } from "../types";

function LangSwitch() {
  const { lang, setLang } = useI18n();
  return (
    <div className="flex rounded-full border border-border bg-white/70 backdrop-blur p-1" role="group" aria-label="Language">
      {([["en", "EN"], ["ur", "اردو"], ["sd", "سنڌي"]] as [Lang, string][]).map(([id, label]) => (
        <button
          key={id}
          type="button"
          onClick={() => setLang(id)}
          aria-pressed={lang === id}
          className={cn(
            "rounded-full px-3 py-1 text-xs font-bold transition-all",
            id !== "en" && "font-urdu leading-none",
            lang === id ? "ss-hero-gradient text-white shadow-sm" : "text-slatebody hover:text-foreground",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function AuthShell({ title, sub, children, footer }: { title: string; sub?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  const { rtl } = useI18n();
  return (
    <div className="min-h-screen ss-soft-gradient flex flex-col" dir={rtl ? "rtl" : "ltr"}>
      <div className="flex-1 max-w-md w-full mx-auto px-5 py-5 flex flex-col">
        <div className="flex items-center justify-between">
          <button onClick={() => navigate("")} className="flex items-center gap-1.5 text-sm text-slatebody hover:text-foreground" aria-label="Back">
            <ArrowLeft className="size-4 rtl:rotate-180" />
          </button>
          <LangSwitch />
        </div>
        <div className="mt-6 flex flex-col items-center text-center">
          <Logo size={44} />
          <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight">{title}</h1>
          {sub && <p className="mt-1.5 text-sm text-slatebody leading-relaxed">{sub}</p>}
        </div>
        <div className="mt-6">{children}</div>
        {footer && <div className="mt-5 text-center text-sm text-slatebody">{footer}</div>}
      </div>
    </div>
  );
}

const fieldCls =
  "w-full rounded-2xl border-2 border-border focus:border-primary outline-none bg-white/80 dark:bg-white/5 ps-11 pe-11 py-3.5 text-[15px] transition-colors placeholder:text-muted-foreground/70";

function Field({ icon: Icon, children, ariaLabel }: { icon: typeof Mail; children: React.ReactNode; ariaLabel: string }) {
  return (
    <div className="relative">
      <Icon className="absolute start-3.5 top-1/2 -translate-y-1/2 size-4.5 text-muted-foreground pointer-events-none" aria-hidden />
      {children}
      <span className="sr-only">{ariaLabel}</span>
    </div>
  );
}

function PasswordField({ value, onChange, placeholder, ariaLabel, minLength }: {
  value: string; onChange: (v: string) => void; placeholder: string; ariaLabel: string; minLength?: number;
}) {
  const [show, setShow] = useState(false);
  const okLen = value.length >= 8;
  return (
    <div className="relative">
      <Lock className="absolute start-3.5 top-1/2 -translate-y-1/2 size-4.5 text-muted-foreground pointer-events-none" aria-hidden />
      <input
        className={fieldCls}
        type={show ? "text" : "password"}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        minLength={minLength}
        aria-label={ariaLabel}
        autoComplete={minLength ? "new-password" : "current-password"}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute end-2 top-1/2 -translate-y-1/2 grid place-items-center size-9 rounded-xl text-muted-foreground hover:text-foreground active:scale-90 transition-all"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
      </button>
      {minLength ? (
        <p className={cn("mt-1.5 px-1 text-[11.5px] font-medium flex items-center gap-1", okLen ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground")}>
          {okLen ? "✓" : "•"} {ariaLabel}
        </p>
      ) : null}
    </div>
  );
}

const ctaCls =
  "w-full ss-hero-gradient text-white rounded-full py-4 font-bold text-[15px] shadow-lg shadow-teal-900/25 hover:shadow-teal-900/40 active:scale-[0.98] disabled:opacity-60 transition-all flex items-center justify-center gap-2";

export function RegisterScreen() {
  const { t, lang } = useI18n();
  const { refresh } = useApp();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api.post("/api/auth/register", { ...form, language: lang });
      await refresh();
      navigate("onboarding");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={t("create_account")}
      sub={lang === "ur" ? "صرف تین تفصیلات" : lang === "sd" ? "صرف ٽي تفصيلون" : "Just three details"}
      footer={
        <button onClick={() => navigate("login")} className="font-semibold text-primary hover:underline underline-offset-2">
          {t("already_account")}
        </button>
      }
    >
      <form onSubmit={submit} className="space-y-3">
        <Field icon={UserRound} ariaLabel={t("full_name")}>
          <input className={fieldCls} placeholder={t("auth_your_name")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required aria-label={t("full_name")} autoComplete="name" />
        </Field>
        <Field icon={Mail} ariaLabel={t("email")}>
          <input className={fieldCls} type="email" placeholder={t("auth_email_ph")} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required aria-label={t("email")} autoComplete="email" inputMode="email" />
        </Field>
        <PasswordField value={form.password} onChange={(v) => setForm({ ...form, password: v })} placeholder={t("password")} ariaLabel={t("auth_pass_hint")} minLength={8} />
        {error && (
          <div className="flex items-center gap-2 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-4 py-3 text-sm text-red-800 dark:text-red-300" role="alert">
            <AlertCircle className="size-4.5 shrink-0" /> {error}
          </div>
        )}
        <button type="submit" disabled={busy} className={ctaCls}>
          {busy ? <>{t("auth_working")}</> : <>{t("register")} <ArrowRight className="size-4.5 rtl:rotate-180" /></>}
        </button>
        <div className="flex items-center justify-center gap-2 text-[11.5px] text-muted-foreground pt-1">
          <ShieldCheck className="size-4 shrink-0 text-primary" />
          Password securely stored. Never shared.
        </div>
      </form>
    </AuthShell>
  );
}

export function LoginScreen() {
  const { t, lang } = useI18n();
  const { refresh } = useApp();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await api.post<{ next: string }>("/api/auth/login", form);
      await refresh();
      navigate(res.next === "onboarding" ? "onboarding" : "dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={t("login_title")}
      sub={lang === "ur" ? "آپ کا صحت کا ساتھ" : lang === "sd" ? "توهان جي صحت جو ساٿھ" : "Your health, exactly where you left it"}
      footer={
        <button onClick={() => navigate("register")} className="font-semibold text-primary hover:underline underline-offset-2">
          {t("create_account")}
        </button>
      }
    >
      <form onSubmit={submit} className="space-y-3">
        <Field icon={Mail} ariaLabel={t("email")}>
          <input className={fieldCls} type="email" placeholder={t("auth_email_ph")} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required aria-label={t("email")} autoComplete="email" inputMode="email" />
        </Field>
        <PasswordField value={form.password} onChange={(v) => setForm({ ...form, password: v })} placeholder={t("password")} ariaLabel={t("password")} />
        {error && (
          <div className="flex items-center gap-2 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-4 py-3 text-sm text-red-800 dark:text-red-300" role="alert">
            <AlertCircle className="size-4.5 shrink-0" /> {error}
          </div>
        )}
        <button type="submit" disabled={busy} className={ctaCls}>
          {busy ? <>{t("auth_working")}</> : <>{t("login")} <ArrowRight className="size-4.5 rtl:rotate-180" /></>}
        </button>
        <button type="button" onClick={() => navigate("forgot")} className="w-full text-center text-sm text-slatebody hover:text-foreground flex items-center justify-center gap-1.5 py-1">
          <MailQuestion className="size-4" /> {t("forgot_password")}
        </button>
      </form>
    </AuthShell>
  );
}

export function ForgotScreen() {
  const { t } = useI18n();
  const [stage, setStage] = useState<"request" | "reset">("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const requestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setMsg(""); setBusy(true);
    try {
      const res = await api.post<{ message: string }>("/api/auth/forgot", { email });
      setMsg(res.message);
      setStage("reset");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
    } finally {
      setBusy(false);
    }
  };

  const doReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      const res = await api.post<{ message: string }>("/api/auth/reset", { email, code, password });
      setMsg(res.message);
      setTimeout(() => navigate("login"), 1200);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title={t("reset_password")} footer={<button onClick={() => navigate("login")} className="font-semibold text-primary">{t("back_to_login")}</button>}>
      {stage === "request" ? (
        <form onSubmit={requestCode} className="space-y-3">
          <Field icon={Mail} ariaLabel={t("email")}>
            <input className={fieldCls} type="email" placeholder={t("auth_email_ph")} value={email} onChange={(e) => setEmail(e.target.value)} required aria-label={t("email")} autoComplete="email" inputMode="email" />
          </Field>
          {error && (
            <div className="flex items-center gap-2 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-4 py-3 text-sm text-red-800 dark:text-red-300" role="alert">
              <AlertCircle className="size-4.5 shrink-0" /> {error}
            </div>
          )}
          <button type="submit" disabled={busy} className={ctaCls}>{t("send_code")}</button>
        </form>
      ) : (
        <form onSubmit={doReset} className="space-y-3">
          {msg && <Banner kind="success" title={msg} />}
          <input
            className={cn(fieldCls, "text-center font-mono text-lg tracking-[0.4em]")}
            inputMode="numeric"
            maxLength={6}
            placeholder="······"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            required
            aria-label={t("reset_code")}
          />
          <PasswordField value={password} onChange={setPassword} placeholder={t("new_password")} ariaLabel={t("new_password")} minLength={8} />
          {error && (
            <div className="flex items-center gap-2 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-4 py-3 text-sm text-red-800 dark:text-red-300" role="alert">
              <AlertCircle className="size-4.5 shrink-0" /> {error}
            </div>
          )}
          <button type="submit" disabled={busy} className={ctaCls}>{t("reset_password")}</button>
        </form>
      )}
    </AuthShell>
  );
}
