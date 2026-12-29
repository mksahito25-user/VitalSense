"use client";
// Patient Health Profile (Module 8) + family profiles + emergency contact
// Visual first: identity card up top, forms grouped, medical details folded away.
import React, { useEffect, useState } from "react";
import { UserRound, Users, PhoneCall, Plus, Trash2, Loader2, HeartPulse, Settings, ChevronRight, ChevronDown, ShieldCheck } from "lucide-react";
import { SectionTitle, Spinner, ErrorNote, Modal } from "../shared/ui";
import { cn } from "@/lib/utils";
import { useI18n } from "../lib/i18n";
import { api, ApiError } from "../lib/api";
import { navigate } from "../lib/router";
import { useApp } from "../lib/store";
import type { FamilyProfile, EmergencyContact, PatientProfile } from "../types";

const inputCls = "w-full rounded-xl border-2 border-border focus:border-primary outline-none px-4 py-3 bg-background text-[15px]";

export function ProfileScreen() {
  const { t, lang } = useI18n();
  const { me, refresh } = useApp();
  const [form, setForm] = useState<Partial<PatientProfile>>({});
  const [family, setFamily] = useState<FamilyProfile[] | null>(null);
  const [contacts, setContacts] = useState<EmergencyContact[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [showFamily, setShowFamily] = useState(false);
  const [newF, setNewF] = useState({ name: "", relationship: "child", age: "", gender: "" });
  const [showMedical, setShowMedical] = useState(false);

  useEffect(() => {
    if (me?.user?.profile) setForm(me.user.profile);
    (async () => {
      try {
        const [f, c] = await Promise.all([
          api.get<{ familyProfiles: FamilyProfile[] }>("/api/family-profiles"),
          api.get<{ contacts: EmergencyContact[] }>("/api/emergency-contacts"),
        ]);
        setFamily(f.familyProfiles);
        setContacts(c.contacts);
      } catch { setFamily([]); setContacts([]); }
    })();
  }, [me?.user?.profile]);

  const save = async () => {
    setBusy(true); setSaved(false); setError("");
    try {
      await api.put("/api/profile", {
        age: form.age ?? null,
        gender: form.gender || undefined,
        city: form.city || undefined,
        preferredLanguage: form.preferredLanguage || undefined,
        bloodGroup: form.bloodGroup || undefined,
        medicalHistory: form.medicalHistory || undefined,
        existingConditions: form.existingConditions || undefined,
        allergies: form.allergies || undefined,
        currentMedications: form.currentMedications || undefined,
      });
      await refresh();
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
    } finally { setBusy(false); }
  };

  const addFamily = async () => {
    if (!newF.name.trim()) return;
    try {
      await api.post("/api/family-profiles", { name: newF.name, relationship: newF.relationship, age: newF.age ? Number(newF.age) : undefined, gender: newF.gender || undefined });
      const f = await api.get<{ familyProfiles: FamilyProfile[] }>("/api/family-profiles");
      setFamily(f.familyProfiles);
      setShowFamily(false);
      setNewF({ name: "", relationship: "child", age: "", gender: "" });
    } catch (err) { setError(err instanceof ApiError ? err.message : t("error_generic")); }
  };

  const delFamily = async (id: string) => {
    setFamily((f) => (f ?? []).filter((x) => x.id !== id));
    await api.del(`/api/family-profiles?id=${id}`).catch(() => {});
  };

  if (!me?.authenticated || !me.user) return <Spinner />;

  const initials = (me.user.name ?? "?").trim().charAt(0).toUpperCase();
  const medFilled = [form.existingConditions, form.allergies, form.currentMedications, form.medicalHistory].filter((v) => v && String(v).trim()).length;

  return (
    <div className="max-w-2xl space-y-5">
      {/* Identity card */}
      <section className="relative overflow-hidden rounded-3xl p-5 text-white ss-hero-gradient shadow-lg shadow-teal-900/15 ss-fade-up">
        <div className="pointer-events-none absolute -top-10 -end-8 size-36 rounded-full bg-white/15 blur-2xl" aria-hidden />
        <div className="relative flex items-center gap-4">
          <span className="grid place-items-center size-14 rounded-2xl bg-white/20 border border-white/30 text-xl font-extrabold backdrop-blur" aria-hidden>{initials}</span>
          <div className="min-w-0">
            <h1 className="font-display text-lg font-extrabold truncate">{me.user.name}</h1>
            <p className="text-xs text-white/80 truncate">{me.user.email}</p>
          </div>
          <span className="ms-auto text-[11px] font-bold bg-white/15 border border-white/25 rounded-full px-2.5 py-1 backdrop-blur">
            {form.bloodGroup ? form.bloodGroup : form.age ? `${form.age}` : ""}
          </span>
        </div>
      </section>

      {/* Personal */}
      <section className="ss-card p-5 space-y-3.5">
        <SectionTitle><span className="inline-flex items-center gap-2"><UserRound className="size-4.5 text-primary" />{t("profile_title")}</span></SectionTitle>
        <div className="grid sm:grid-cols-2 gap-3">
          <input className={inputCls} value={me.user.name} disabled aria-label={t("name")} />
          <input className={inputCls} value={me.user.email} disabled aria-label={t("email")} />
          <input className={inputCls} inputMode="numeric" placeholder={t("age")} value={form.age ?? ""} onChange={(e) => setForm({ ...form, age: /\d/.test(e.target.value) ? Number(e.target.value.replace(/\D/g, "")) : undefined })} />
          <select className={inputCls} value={form.gender ?? ""} onChange={(e) => setForm({ ...form, gender: e.target.value })} aria-label={t("gender")}>
            <option value="">{t("gender")}</option>
            <option value="female">{lang === "en" ? "Female" : "عورت"}</option>
            <option value="male">{lang === "en" ? "Male" : "مرد"}</option>
            <option value="other">{lang === "en" ? "Other" : "دیگر"}</option>
            <option value="prefer_not_to_say">{lang === "en" ? "Prefer not to say" : "بتانا نہیں چاہتا"}</option>
          </select>
          <input className={inputCls} placeholder={t("city")} value={form.city ?? ""} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <select className={inputCls} value={form.preferredLanguage ?? "en"} onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value as "en" | "ur" | "sd" })} aria-label={t("pref_language")}>
            <option value="en">{t("lang_en")}</option>
            <option value="ur">{t("lang_ur")}</option>
            <option value="sd">{t("lang_sd")}</option>
          </select>
          <input className={inputCls} placeholder={`${t("blood_group")} (A+, O-…)`} value={form.bloodGroup ?? ""} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value.toUpperCase() })} maxLength={4} />
        </div>
      </section>

      {/* Medical — folded away until needed */}
      <section className="ss-card overflow-hidden">
        <button
          onClick={() => setShowMedical((v) => !v)}
          className="w-full p-5 pb-4 flex items-center gap-2.5 text-start"
          aria-expanded={showMedical}
        >
          <HeartPulse className="size-4.5 text-primary shrink-0" />
          <span className="font-bold text-sm flex-1">{t("profile_details_toggle")}</span>
          {medFilled > 0 && (
            <span className="text-[11px] font-bold rounded-full bg-secondary text-secondary-foreground px-2.5 py-1">{medFilled}</span>
          )}
          <ChevronDown className={cn("size-4.5 text-muted-foreground transition-transform", showMedical && "rotate-180")} />
        </button>
        {showMedical && (
          <div className="px-5 pb-5 space-y-3.5 ss-fade-up">
            <textarea rows={2} className={inputCls + " resize-none"} placeholder={t("conditions")} value={form.existingConditions ?? ""} onChange={(e) => setForm({ ...form, existingConditions: e.target.value })} />
            <textarea rows={2} className={inputCls + " resize-none"} placeholder={t("allergies")} value={form.allergies ?? ""} onChange={(e) => setForm({ ...form, allergies: e.target.value })} />
            <textarea rows={2} className={inputCls + " resize-none"} placeholder={t("medications")} value={form.currentMedications ?? ""} onChange={(e) => setForm({ ...form, currentMedications: e.target.value })} />
            <textarea rows={2} className={inputCls + " resize-none"} placeholder={t("history_label")} value={form.medicalHistory ?? ""} onChange={(e) => setForm({ ...form, medicalHistory: e.target.value })} />
          </div>
        )}
      </section>

      {error && <ErrorNote message={error} />}

      <button onClick={save} disabled={busy} className="w-full ss-hero-gradient text-white rounded-2xl py-3.5 font-bold shadow-md shadow-teal-900/15 disabled:opacity-60 inline-flex items-center justify-center gap-2">
        {busy && <Loader2 className="size-4.5 animate-spin" />} {saved ? t("saved") : t("save")}
      </button>

      {/* Settings entry (mobile has no sidebar) */}
      <button
        onClick={() => navigate("settings")}
        className="ss-card w-full p-4 flex items-center gap-3 text-start ss-card-hover"
      >
        <Settings className="size-4.5 text-primary" />
        <span className="font-semibold text-sm flex-1">{t("nav_settings")}</span>
        <ChevronRight className="size-4 text-muted-foreground rtl:rotate-180" />
      </button>

      {/* Emergency contacts */}
      <section className="ss-card p-5 space-y-3">
        <SectionTitle><span className="inline-flex items-center gap-2"><PhoneCall className="size-4.5 text-primary" />{t("emergency_contact_info")}</span></SectionTitle>
        {contacts === null ? <Spinner /> : contacts.length === 0 ? (
          <p className="text-sm text-muted-foreground">{lang === "en" ? "No contact yet. Add one in Emergency." : "ابھی کوئی رابطہ نہیں۔ ایمرجنسی اسکرین سے شامل کریں۔"}</p>
        ) : contacts.map((c) => (
          <div key={c.id} className="flex items-center gap-3 rounded-xl border border-border/70 p-3">
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-sm">{c.name}</div>
              <div className="text-xs text-muted-foreground font-mono">{c.phone}</div>
            </div>
            <a href={`tel:${c.phone}`} className="rounded-lg bg-primary text-primary-foreground px-3 py-2 text-xs font-bold">{t("call")}</a>
          </div>
        ))}
      </section>

      {/* Family profiles */}
      <section className="ss-card p-5 space-y-3">
        <SectionTitle action={
          <button onClick={() => setShowFamily(true)} className="text-xs font-bold text-primary inline-flex items-center gap-1"><Plus className="size-4" />{t("add_family")}</button>
        }>
          <span className="inline-flex items-center gap-2"><Users className="size-4.5 text-primary" />{t("family_profiles")}</span>
        </SectionTitle>
        {family === null ? <Spinner /> : family.length === 0 ? (
          <p className="text-sm text-muted-foreground">{lang === "en" ? "No family profiles yet." : "ابھی کوئی فیملی پروفائل نہیں۔"}</p>
        ) : (
          <div className="space-y-2">
            {family.map((f) => (
              <div key={f.id} className="flex items-center gap-3 rounded-xl border border-border/70 p-3">
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm">{f.name} <span className="text-xs text-muted-foreground font-normal">· {f.relationship}{f.age ? ` · ${f.age}` : ""}</span></div>
                  <div className="text-[10.5px] text-muted-foreground mt-0.5">{f.accessLevel === "owner_only" ? (lang === "en" ? "Records visible to you only" : "ریکارڈ صرف آپ کو دکھتے ہیں") : f.accessLevel}</div>
                </div>
                <button onClick={() => delFamily(f.id)} aria-label={t("remove")} className="rounded-lg p-2 text-muted-foreground hover:text-destructive hover:bg-red-50"><Trash2 className="size-4" /></button>
              </div>
            ))}
          </div>
        )}
      </section>

      <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground pt-1">
        <ShieldCheck className="size-3.5 text-primary" />
        {lang === "en" ? "Your data stays in your account only." : "آپ کا ڈیٹا صرف آپ کے اکاؤنٹ میں رہتا ہے۔"}
      </p>

      <Modal open={showFamily} onClose={() => setShowFamily(false)} title={t("add_family")}>
        <div className="space-y-3">
          <input className={inputCls} placeholder={t("name")} value={newF.name} onChange={(e) => setNewF({ ...newF, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <select className={inputCls} value={newF.relationship} onChange={(e) => setNewF({ ...newF, relationship: e.target.value })} aria-label={t("relationship")}>
              {["spouse", "child", "parent", "sibling", "other"].map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <input className={inputCls} inputMode="numeric" placeholder={t("age")} value={newF.age} onChange={(e) => setNewF({ ...newF, age: e.target.value.replace(/\D/g, "") })} />
          </div>
          <select className={inputCls} value={newF.gender} onChange={(e) => setNewF({ ...newF, gender: e.target.value })} aria-label={t("gender")}>
            <option value="">{t("gender")}</option>
            <option value="female">F</option><option value="male">M</option><option value="other">O</option>
          </select>
          <button onClick={addFamily} disabled={!newF.name.trim()} className="w-full ss-hero-gradient text-white rounded-xl py-3 font-bold disabled:opacity-50">{t("save")}</button>
        </div>
      </Modal>
    </div>
  );
}
