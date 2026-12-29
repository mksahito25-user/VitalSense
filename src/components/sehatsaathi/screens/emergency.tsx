"use client";
// Emergency Help Center (Module 7) — accessible from every major screen.
import React, { useEffect, useState } from "react";
import { PhoneCall, Share2, UserRound, Plus, Trash2, Loader2, Crosshair } from "lucide-react";
import { Banner, SectionTitle, Modal, Spinner, ErrorNote } from "../shared/ui";
import { useI18n, pick } from "../lib/i18n";
import { navigate } from "../lib/router";
import { api, ApiError } from "../lib/api";
import { useApp } from "../lib/store";
import type { EmergencyNumber, EmergencyContact, HospitalItem } from "../types";

const GUIDANCE = [
  {
    en: { t: "Unresponsive person", steps: ["Shout for help and call 1122 immediately.", "Turn the person on their side, tilt head back slightly.", "Do NOT give food or water.", "Stay with them until help arrives."] },
    ur: { t: "بے ہوش شخص", steps: ["مدد کے لیے پکاریں اور فوراً 1122 پر کال کریں۔", "شخص کو کروٹ پر لٹکائیں، سر ہلکا پیچھے کریں۔", "کچھ کھلائیں یا پلائیں نہیں۔", "مدد آنے تک ساتھ رہیں۔"] },
    sd: { t: "بي هوش ماڻهو", steps: ["مدد لاءِ پڪارو ۽ فوري 1122 تي ڪال ڪريو.", "ماڻهو کي پاسي کَريو، مٿو ٿورو پوئتي ڪريو.", "ڪجھ نه کارايو نه پياريو.", "مدد اچڻ تائين گڏ رهو."] },
  },
  {
    en: { t: "Severe bleeding", steps: ["Press hard on the wound with a clean cloth.", "Keep pressing. Do not peek for 10 minutes.", "Raise the injured part above heart level if possible.", "Call 1122 or go to the nearest emergency room."] },
    ur: { t: "شدید خون بہنا", steps: ["صاف کپڑے سے زخم پر زور سے دبائیں۔", "دباتے رہیں۔ 10 منٹ نہ ہٹیں۔", "ممکن ہو تو زخمی حصہ دل سے اوپر رکھیں۔", "1122 کالیں یا قریبی ایمرجنسی جائیں۔"] },
    sd: { t: "شديد لهه", steps: ["صاف ڪپڙي سان زخم تي زور سان دٻايو.", "دٻايو رهو. 10 منٽ نه ڏسو.", "ممڪن هجي تہ زخمي حصو دل کان مٿي رکو.", "1122 ڪال ڪريو يا ويجهي ايمرجنسي وڃو."] },
  },
  {
    en: { t: "Choking", steps: ["Encourage strong coughing if the person can cough.", "If they cannot breathe: give 5 back blows between shoulder blades.", "Then 5 abdominal thrusts (Heimlich).", "Call 1122 if not clearing."] },
    ur: { t: "گلا گھٹنا", steps: ["اگر کھانے والا کھانس سکے تو کھانسی کریں۔", "سانس نہ آئے: کندھوں کے درمیان 5 کمرہ ضربیں دیں۔", "پھر 5 پیٹ پر ضربیں (ہائملک)۔", "ٹھیک نہ ہو تو 1122 کالیں۔"] },
    sd: { t: "ڪنٽ بند ٿيڻ", steps: ["جيڪڏهن کَڪڙي سگهي تہ کَڪڙڻ چايو.", "ساهه نه اچي: ڪلهن جي وچ ۾ 5 پاٺيون ڏيو.", "پوءِ 5 پيٽ تي ڌڪ.", "ٺيڪ نه ٿئي ته 1122 ڪال ڪريو."] },
  },
  {
    en: { t: "Stroke signs (FAST)", steps: ["Face drooping? Arm weakness? Speech difficulty? Time to call.", "Note the exact time symptoms started.", "Call 1122 now. Do not drive yourself.", "Do not give medicines or water by mouth."] },
    ur: { t: "فالج کی علامتیں (FAST)", steps: ["منہ بکھرا؟ بازو کمزور؟ بولنے میں دشواری؟ فوراً کال۔", "علامات شروع ہونے کا صحیح وقت نوٹ کریں۔", "فوراً 1122 کالیں۔ خود نہ چلائیں۔", "دوا یا پانی منہ سے نہ دیں۔"] },
    sd: { t: "فالج جون علامتون (FAST)", steps: ["منهن ڪجهيل؟ ٻانهن ڪمزور؟ ڳالهائڻ ۾ ڏکيائي؟ فوري ڪال.", "علامتن شروع ٿيڻ جو صحيح وقت لکو.", "فوري 1122 ڪال ڪريو. پاڻ نه هلايو.", "دواءَ يا پاڻي وات سان نه ڏيو."] },
  },
];

export function EmergencyScreen() {
  const { t, lang, rtl } = useI18n();
  const { me, refresh } = useApp();
  const [numbers] = useState<EmergencyNumber[]>([
    { key: "rescue", label: "Rescue 1122", number: "1122", descEn: "Ambulance & rescue service", descUr: "ایمبولینس اور ریسکیو سروس", descSd: "ايمبرولينس ۽ ريسڪيو سروس" },
    { key: "edhi", label: "Edhi Ambulance", number: "115", descEn: "Edhi Foundation ambulance", descUr: "عیدی فاؤنڈیشن ایمبولینس", descSd: "ايدي فائونڊيشن ايمبرولينس" },
    { key: "tabeeb", label: "Sindh Tele Tabeeb", number: "1123", descEn: "Health helpline (advice only, NOT ambulance dispatch)", descUr: "صحت ہیلپ لائن (مشورہ، ایمبولینس نہیں)", descSd: "صحت هيلپ لائن (مشورو، ايمبرولينس نه)" },
  ]);
  const [contacts, setContacts] = useState<EmergencyContact[] | null>(null);
  const [nearby, setNearby] = useState<HospitalItem[] | null>(null);
  const [locating, setLocating] = useState(false);
  const [locErr, setLocErr] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [newC, setNewC] = useState({ name: "", phone: "" });
  const [busy, setBusy] = useState(false);
  const [sharedLoc, setSharedLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        if (me?.authenticated) {
          const res = await api.get<{ contacts: EmergencyContact[] }>("/api/emergency-contacts");
          setContacts(res.contacts);
        } else setContacts([]);
      } catch { setContacts([]); }
    })();
  }, [me?.authenticated]);

  const locate = (mode: "emergency" | "share") => {
    setLocating(true); setLocErr("");
    if (!navigator.geolocation) { setLocErr("Location not supported on this device."); setLocating(false); return; }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        if (mode === "share") {
          setSharedLoc({ lat, lng });
          setLocating(false);
          return;
        }
        try {
          const res = await api.get<{ hospitals: HospitalItem[] }>(`/api/hospitals?emergency=1&lat=${lat}&lng=${lng}`);
          setNearby(res.hospitals.slice(0, 4));
        } catch (e) { setLocErr(e instanceof Error ? e.message : t("error_generic")); }
        setLocating(false);
      },
      () => { setLocErr(lang === "en" ? "Location permission denied. You can search by city in Hospital Finder." : "مقام کی اجازت نہیں ملی۔ ہسپتال فائنڈر میں شہر سے تلاش کریں۔"); setLocating(false); },
      { timeout: 10000 },
    );
  };

  const addContact = async () => {
    if (!newC.name.trim() || !newC.phone.trim()) return;
    setBusy(true);
    try {
      const next = [...(contacts ?? []), { name: newC.name, phone: newC.phone, relationship: "", isPrimary: (contacts ?? []).length === 0, id: "" }];
      await api.put("/api/emergency-contacts", { contacts: next.map(({ id, ...c }) => ({ ...c, name: c.name, phone: c.phone, relationship: c.relationship || undefined, isPrimary: c.isPrimary })) });
      const res = await api.get<{ contacts: EmergencyContact[] }>("/api/emergency-contacts");
      setContacts(res.contacts);
      setShowAdd(false);
      setNewC({ name: "", phone: "" });
      refresh();
    } catch (err) { setLocErr(err instanceof ApiError ? err.message : t("error_generic")); }
    finally { setBusy(false); }
  };

  const removeContact = async (id: string) => {
    const next = (contacts ?? []).filter((c) => c.id !== id);
    setContacts(next);
    await api.put("/api/emergency-contacts", { contacts: next.map(({ id: _id, ...c }) => ({ ...c })) }).catch(() => {});
  };

  const locText = sharedLoc
    ? `My location (VitalSense): https://www.google.com/maps?q=${sharedLoc.lat},${sharedLoc.lng}`
    : "";

  return (
    <div className="max-w-2xl space-y-5">
      <div className="rounded-3xl bg-red-600 text-white p-6 relative overflow-hidden">
        <span className="absolute -top-4 -end-4 size-32 rounded-full bg-white/10" aria-hidden />
        <div className="relative">
          <div className="flex items-center gap-2 font-bold text-lg"><span className="ss-pulse-ring grid place-items-center size-9 rounded-full bg-white/20"><PhoneCall className="size-4.5" /></span>{t("emergency_title")}</div>
          <p className="text-sm mt-1.5 opacity-90 leading-relaxed">{t("emergency_sub")}</p>
        </div>
      </div>

      {/* Emergency numbers */}
      <section className="space-y-2.5">
        {numbers.map((n) => (
          <a key={n.key} href={`tel:${n.number}`} className="ss-card ss-card-hover p-4 flex items-center gap-4 group">
            <span className="grid place-items-center size-12 rounded-2xl bg-red-50 text-red-600 shrink-0 group-hover:bg-red-100 transition-colors">
              <PhoneCall className="size-5.5" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block font-bold">{n.label}</span>
              <span className="block text-xs text-muted-foreground mt-0.5 leading-snug">{pick(lang, n.descEn, n.descUr, n.descSd)}</span>
            </span>
            <span className="font-extrabold text-2xl text-red-600 font-mono shrink-0">{n.number}</span>
          </a>
        ))}
      </section>

      <Banner kind="warning" title={t("not_dispatched_note")} />

      {/* Location sharing */}
      <section className="ss-card p-5 space-y-3">
        <SectionTitle>{t("share_location")}</SectionTitle>
        <p className="text-sm text-slatebody -mt-1.5">{t("location_shared_note")}</p>
        <button onClick={() => locate("share")} disabled={locating} className="w-full rounded-xl border-2 border-primary/40 bg-secondary text-secondary-foreground py-3 font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60">
          {locating ? <Loader2 className="size-4.5 animate-spin" /> : <Share2 className="size-4.5" />} {t("share_location")}
        </button>
        {locErr && <ErrorNote message={locErr} />}
        {locText && (
          <div className="flex gap-2 items-center">
            <input readOnly value={locText} className="flex-1 rounded-lg border border-border bg-muted/50 px-3 py-2.5 text-xs font-mono" />
            <button onClick={() => { navigator.clipboard.writeText(locText); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="rounded-lg bg-primary text-primary-foreground px-3.5 py-2.5 text-xs font-bold">
              {copied ? t("copied") : t("copy_link")}
            </button>
          </div>
        )}
      </section>

      {/* Nearby emergency hospitals */}
      <section className="ss-card p-5 space-y-3">
        <SectionTitle>{t("find_emergency_hospital")}</SectionTitle>
        <button onClick={() => locate("emergency")} disabled={locating} className="w-full ss-hero-gradient text-white rounded-xl py-3 font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60">
          {locating ? <Loader2 className="size-4.5 animate-spin" /> : <Crosshair className="size-4.5" />} {t("use_my_location")}
        </button>
        {nearby && (
          <div className="space-y-2">
            {nearby.length === 0 && <p className="text-sm text-muted-foreground">{t("no_hospitals")}</p>}
            {nearby.map((h) => (
              <div key={h.id} className="rounded-xl border border-border/70 p-3.5">
                <div className="font-bold text-sm">{h.name}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{h.address} {h.distanceKm !== null && `· ~${h.distanceKm} km`}</div>
                <div className="flex gap-2 mt-2.5">
                  <a href={h.mapsUrl} target="_blank" rel="noreferrer" className="flex-1 text-center rounded-lg bg-primary text-primary-foreground py-2 text-xs font-bold">{t("directions")}</a>
                  {h.phone ? (
                    <a href={`tel:${h.phone}`} className="flex-1 text-center rounded-lg border-2 border-primary/40 text-primary py-2 text-xs font-bold">{t("call")}</a>
                  ) : (
                    <span className="flex-1 text-center rounded-lg border border-dashed border-border text-muted-foreground py-2 text-[11px]">{t("call_unverified")}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        <button onClick={() => navigate("hospitals?emergency=1")} className="text-sm font-semibold text-primary underline underline-offset-2">{t("see_all")}</button>
      </section>

      {/* Personal emergency contacts */}
      {me?.authenticated && (
        <section className="ss-card p-5 space-y-3">
          <SectionTitle action={
            <button onClick={() => setShowAdd(true)} className="text-xs font-bold text-primary inline-flex items-center gap-1"><Plus className="size-4" /> {t("add_contact")}</button>
          }>{t("emergency_contacts")}</SectionTitle>
          {contacts === null ? <Spinner /> : contacts.length === 0 ? (
            <p className="text-sm text-muted-foreground">{lang === "en" ? "Add one family member so help can be called quickly." : "ایک گھر والا شامل کریں تاکہ فوری مدد کے لیے کال ہو سکے۔"}</p>
          ) : (
            <div className="space-y-2">
              {contacts.map((c) => (
                <div key={c.id} className="flex items-center gap-3 rounded-xl border border-border/70 p-3">
                  <span className="grid place-items-center size-9 rounded-full bg-secondary text-secondary-foreground shrink-0"><UserRound className="size-4.5" /></span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm truncate">{c.name} {c.isPrimary && <span className="text-[10px] bg-primary text-primary-foreground rounded-full px-1.5 py-0.5 ms-1">{lang === "en" ? "Primary" : "پرائمری"}</span>}</div>
                    <div className="text-xs text-muted-foreground font-mono">{c.phone}</div>
                  </div>
                  <a href={`tel:${c.phone}`} className="rounded-lg bg-primary text-primary-foreground px-3 py-2 text-xs font-bold">{t("call")}</a>
                  <button onClick={() => removeContact(c.id)} aria-label={t("remove")} className="rounded-lg p-2 text-muted-foreground hover:text-destructive hover:bg-red-50"><Trash2 className="size-4" /></button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Simple guidance */}
      <section className="space-y-2.5">
        <SectionTitle>{t("emergency_guidance")}</SectionTitle>
        {GUIDANCE.map((g) => {
          const content = g[lang];
          return (
            <details key={g.en.t} className="ss-card p-4 group">
              <summary className="font-semibold text-sm cursor-pointer list-none flex items-center justify-between">
                {content.t}
                <span className="text-muted-foreground group-open:rotate-180 transition-transform">▾</span>
              </summary>
              <ol className="mt-3 space-y-1.5 list-decimal ps-5 text-sm text-slatebody leading-relaxed">
                {content.steps.map((s, i) => <li key={i}>{s}</li>)}
              </ol>
            </details>
          );
        })}
      </section>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title={t("add_contact")}>
        <div className="space-y-3">
          <input value={newC.name} onChange={(e) => setNewC({ ...newC, name: e.target.value })} placeholder={t("name")} className="w-full rounded-xl border-2 border-border focus:border-primary outline-none px-4 py-3" />
          <input value={newC.phone} onChange={(e) => setNewC({ ...newC, phone: e.target.value })} inputMode="tel" placeholder="03xx-xxxxxxx" className="w-full rounded-xl border-2 border-border focus:border-primary outline-none px-4 py-3 font-mono" />
          <button onClick={addContact} disabled={busy || !newC.name || !newC.phone} className="w-full ss-hero-gradient text-white rounded-xl py-3 font-bold disabled:opacity-50">{t("save")}</button>
        </div>
      </Modal>
    </div>
  );
}
