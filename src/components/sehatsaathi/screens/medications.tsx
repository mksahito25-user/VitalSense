"use client";
// Dawa Yaad (Medicine Reminders) — today's doses as one simple timeline.
// One tap marks a dose taken. A gentle streak line keeps the habit going.
// Browser reminders (while the app is open) are optional and honest.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Pill, Plus, Trash2, Loader2, Check, Bell, BellOff, Clock, Flame, PauseCircle, PlayCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionTitle, Spinner, ErrorNote, Modal, EmptyState } from "../shared/ui";
import { useI18n } from "../lib/i18n";
import { api, ApiError } from "../lib/api";

interface Med {
  id: string;
  name: string;
  dose: string | null;
  times: string; // JSON string[]
  active: boolean;
  createdAt: string;
  logs: { doseKey: string; status: string; day: string; loggedAt: string }[];
}

interface LogRow {
  medicationId: string;
  doseKey: string;
  day: string;
  status: string;
  loggedAt: string;
}

const localDay = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function slotState(med: Med, slot: string, day: string, now: Date): "taken" | "skipped" | "due" | "missed" | "upcoming" {
  const log = med.logs.find((l) => l.day === day && l.doseKey === slot);
  if (log?.status === "taken") return "taken";
  if (log?.status === "skipped") return "skipped";
  const [h, m] = slot.split(":").map(Number);
  const slotDate = new Date(now);
  slotDate.setHours(h, m, 0, 0);
  if (now.getTime() >= slotDate.getTime() + 90 * 60 * 1000) return "missed";
  if (now.getTime() >= slotDate.getTime() - 30 * 60 * 1000) return "due";
  return "upcoming";
}

function fmtSlot(slot: string, lang: string): string {
  const [h, m] = slot.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m);
  return d.toLocaleTimeString(lang === "en" ? "en-GB" : "ur-PK", { hour: "numeric", minute: "2-digit" });
}

export function MedicationsScreen() {
  const { t, lang } = useI18n();
  const tr3 = (en: string, ur: string, sd: string) => (lang === "en" ? en : lang === "ur" ? ur : sd);
  const [meds, setMeds] = useState<Med[] | null>(null);
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [busySlot, setBusySlot] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notifOn, setNotifOn] = useState(false);
  const [tick, setTick] = useState(0);
  // add form
  const [name, setName] = useState("");
  const [dose, setDose] = useState("");
  const [times, setTimes] = useState<string[]>(["09:00"]);

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ medications: Med[]; logs: LogRow[] }>(`/api/medications?day=${localDay()}`);
      setMeds(res.medications.map((m) => ({ ...m, logs: m.logs ?? [] })));
      setLogs(res.logs);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
      setMeds([]);
    }
  }, [t]);

  useEffect(() => { load(); }, [load]);

  // keep "due/missed" fresh every minute
  useEffect(() => {
    const id = setInterval(() => setTick((x) => x + 1), 60000);
    return () => clearInterval(id);
  }, []);

  // optional browser reminders while the app is open
  const notifiedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    try { setNotifOn(localStorage.getItem("ss_med_notif") === "1" && typeof Notification !== "undefined" && Notification.permission === "granted"); } catch { /* private mode */ }
  }, []);
  useEffect(() => {
    if (!notifOn || !meds) return;
    const check = () => {
      const now = new Date();
      const day = localDay(now);
      for (const med of meds) {
        if (!med.active) continue;
        let slots: string[] = [];
        try { slots = JSON.parse(med.times) as string[]; } catch { continue; }
        for (const slot of slots) {
          const [h, m] = slot.split(":").map(Number);
          const due = new Date(now); due.setHours(h, m, 0, 0);
          const diff = due.getTime() - now.getTime();
          const taken = med.logs.some((l) => l.day === day && l.doseKey === slot && l.status === "taken");
          const key = `${med.id}|${slot}|${day}`;
          if (!taken && diff <= 0 && diff > -5 * 60 * 1000 && !notifiedRef.current.has(key)) {
            notifiedRef.current.add(key);
            try { new Notification(med.name, { body: `${fmtSlot(slot, lang)} · ${med.dose ?? ""}`.trim() }); } catch { /* denied */ }
          }
        }
      }
    };
    check();
    const id = setInterval(check, 60000);
    return () => clearInterval(id);
  }, [notifOn, meds, lang]);

  const enableNotifs = async () => {
    if (typeof Notification === "undefined") return;
    try {
      if (Notification.permission !== "granted") {
        const res = await Notification.requestPermission();
        if (res !== "granted") return;
      }
      localStorage.setItem("ss_med_notif", "1");
      setNotifOn(true);
    } catch { /* unsupported */ }
  };
  const disableNotifs = () => {
    try { localStorage.setItem("ss_med_notif", "0"); } catch { /* private mode */ }
    setNotifOn(false);
  };

  const logDose = async (med: Med, slot: string, status: "taken" | "skipped") => {
    setBusySlot(`${med.id}|${slot}`);
    try {
      await api.post("/api/medications/log", { medicationId: med.id, doseKey: slot, day: localDay(), status });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
    } finally {
      setBusySlot(null);
    }
  };

  const addMed = async () => {
    setBusy(true); setError("");
    try {
      await api.post("/api/medications", { name: name.trim(), dose: dose.trim() || undefined, times });
      setAddOpen(false); setName(""); setDose(""); setTimes(["09:00"]);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
    } finally { setBusy(false); }
  };

  const removeMed = async (id: string) => {
    try { await api.del(`/api/medications?id=${id}`); await load(); } catch { /* quiet */ }
  };
  const toggleActive = async (med: Med) => {
    try { await api.put("/api/medications", { id: med.id, active: !med.active }); await load(); } catch { /* quiet */ }
  };

  const activeMeds = useMemo(() => (meds ?? []).filter((m) => m.active), [meds]);
  const pausedMeds = useMemo(() => (meds ?? []).filter((m) => !m.active), [meds]);
  const day = localDay();

  // today's dose rows
  const todayRows = useMemo(() => {
    const rows: { med: Med; slot: string; state: ReturnType<typeof slotState> }[] = [];
    for (const med of activeMeds) {
      let slots: string[] = [];
      try { slots = JSON.parse(med.times) as string[]; } catch { continue; }
      for (const slot of slots) rows.push({ med, slot, state: slotState(med, slot, day, new Date()) });
    }
    rows.sort((a, b) => a.slot.localeCompare(b.slot));
    return rows;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMeds, day, tick, meds]);

  const takenCount = todayRows.filter((r) => r.state === "taken").length;
  const allDone = todayRows.length > 0 && takenCount === todayRows.length;

  // streak: consecutive days (walking back from today) where every logged scheduled dose was taken
  const streak = useMemo(() => {
    if (!meds || meds.length === 0) return 0;
    const byDay = new Map<string, LogRow[]>();
    for (const l of logs) {
      const arr = byDay.get(l.day) ?? [];
      arr.push(l);
      byDay.set(l.day, arr);
    }
    let count = 0;
    const cursor = new Date();
    for (let i = 0; i < 8; i++) {
      const d = localDay(cursor);
      const dayLogs = byDay.get(d) ?? [];
      const taken = dayLogs.filter((l) => l.status === "taken").length;
      const totalSlots = (meds ?? []).filter((m) => m.active).reduce((acc, m) => {
        try { return acc + (JSON.parse(m.times) as string[]).length; } catch { return acc; }
      }, 0);
      if (totalSlots === 0) break;
      if (i === 0 && taken === 0) { /* today still open — start streak from yesterday */ }
      else if (taken >= totalSlots) count++;
      else if (i > 0) break;
      cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  }, [logs, meds]);

  // last 7 days adherence dots
  const weekDots = useMemo(() => {
    const out: { day: string; level: "full" | "partial" | "none" }[] = [];
    const totalSlots = activeMeds.reduce((acc, m) => {
      try { return acc + (JSON.parse(m.times) as string[]).length; } catch { return acc; }
    }, 0);
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = localDay(d);
      const dayLogs = logs.filter((l) => l.day === key && l.status === "taken").length;
      out.push({ day: key, level: totalSlots === 0 ? "none" : dayLogs >= totalSlots ? "full" : dayLogs > 0 ? "partial" : "none" });
    }
    return out;
  }, [logs, activeMeds]);

  return (
    <div className="max-w-2xl space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 ss-fade-up">
        <div className="flex items-center gap-3 min-w-0">
          <span className="grid place-items-center size-11 rounded-2xl bg-gradient-to-br from-[#087F8C] to-[#2563A6] text-white shadow-md shadow-teal-900/15 shrink-0">
            <Pill className="size-5.5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-lg font-extrabold tracking-tight leading-tight">{t("med_title")}</h1>
            <p className="text-xs text-muted-foreground">{t("med_sub")}</p>
          </div>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-md active:scale-95 transition-all shrink-0"
        >
          <Plus className="size-4" /> {t("med_add")}
        </button>
      </div>

      {/* streak + week row */}
      {activeMeds.length > 0 && (
        <div className="ss-card p-4 flex items-center justify-between gap-4 ss-fade-up">
          <div className="flex items-center gap-2.5">
            <span className="grid place-items-center size-10 rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300">
              <Flame className="size-5" />
            </span>
            <div>
              <div className="font-display text-xl font-extrabold leading-none">{streak}</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">{t("med_streak")}</div>
            </div>
          </div>
          <div className="text-end">
            <div className="text-[11px] font-semibold text-slatebody mb-1.5">{t("med_week")}</div>
            <div className="flex gap-1.5 justify-end" aria-hidden>
              {weekDots.map((d) => (
                <span
                  key={d.day}
                  className={cn(
                    "size-2.5 rounded-full",
                    d.level === "full" && "bg-emerald-500",
                    d.level === "partial" && "bg-amber-400",
                    d.level === "none" && "bg-border",
                  )}
                />
              ))}
            </div>
          </div>
          <button
            onClick={notifOn ? disableNotifs : enableNotifs}
            className={cn(
              "grid place-items-center size-10 rounded-2xl border transition-colors shrink-0",
              notifOn ? "border-primary/40 bg-secondary text-secondary-foreground" : "border-border text-muted-foreground hover:text-foreground",
            )}
            aria-pressed={notifOn}
            title={t("med_notifications")}
          >
            {notifOn ? <Bell className="size-4.5" /> : <BellOff className="size-4.5" />}
          </button>
        </div>
      )}
      {notifOn && (
        <p className="text-[11px] text-muted-foreground ss-fade-up">{t("med_notifications_sub")}</p>
      )}

      {/* Today's doses */}
      <section className="ss-fade-up">
        <SectionTitle>{t("med_today")}</SectionTitle>
        {meds === null ? (
          <Spinner label={t("loading")} />
        ) : activeMeds.length === 0 ? (
          <EmptyState
            icon={<Pill className="size-8" />}
            title={t("med_empty")}
            action={
              <button onClick={() => setAddOpen(true)} className="mt-1 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-md active:scale-95 transition-all">
                {t("med_add")}
              </button>
            }
          />
        ) : (
          <div className="space-y-2">
            {allDone && (
              <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="rounded-2xl bg-emerald-50 border border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-900/60 p-4 flex items-center gap-3">
                <span className="grid place-items-center size-9 rounded-full bg-emerald-500 text-white shrink-0"><Check className="size-5" /></span>
                <div className="text-sm font-bold text-emerald-900 dark:text-emerald-300">{t("med_all_done")}</div>
              </motion.div>
            )}
            <AnimatePresence initial={false}>
              {todayRows.map(({ med, slot, state }) => {
                const key = `${med.id}|${slot}`;
                const busy = busySlot === key;
                return (
                  <motion.div
                    key={key}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25 }}
                    className={cn(
                      "ss-card p-3.5 flex items-center gap-3",
                      state === "taken" && "opacity-80",
                    )}
                  >
                    <span
                      className={cn(
                        "grid place-items-center size-10 rounded-2xl shrink-0 transition-colors",
                        state === "taken" && "bg-emerald-500 text-white",
                        state === "skipped" && "bg-muted text-muted-foreground",
                        (state === "due" || state === "missed") && "bg-secondary text-secondary-foreground ring-2 ring-primary/30",
                        state === "upcoming" && "bg-muted text-slatebody",
                      )}
                    >
                      {state === "taken" ? <Check className="size-5" /> : <Pill className="size-4.5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className={cn("font-bold text-sm leading-tight truncate", state === "taken" && "line-through decoration-1 opacity-70")}>{med.name}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1.5">
                        <Clock className="size-3" /> {fmtSlot(slot, lang)}
                        {med.dose && <span> · {med.dose}</span>}
                        {state === "missed" && <span className="font-bold text-amber-600 dark:text-amber-400"> · {t("med_missed")}</span>}
                        {state === "due" && <span className="font-bold text-primary"> · {t("med_due_now")}</span>}
                      </div>
                    </div>
                    {state === "taken" ? (
                      <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">{t("med_take")}</span>
                    ) : (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => logDose(med, slot, "skipped")}
                          disabled={busy}
                          className="rounded-full border-2 border-border px-3 py-1.5 text-[11px] font-bold text-slatebody hover:border-primary/40 active:scale-95 transition-all"
                        >
                          {t("med_skip")}
                        </button>
                        <button
                          onClick={() => logDose(med, slot, "taken")}
                          disabled={busy}
                          className="rounded-full ss-hero-gradient text-white px-4 py-1.5 text-[11px] font-bold shadow-md shadow-teal-900/15 active:scale-95 transition-all inline-flex items-center gap-1"
                        >
                          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />} {t("med_take")}
                        </button>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </section>

      {/* Paused medicines */}
      {pausedMeds.length > 0 && (
        <section className="ss-fade-up">
          <SectionTitle>{t("med_paused")}</SectionTitle>
          <div className="space-y-2">
            {pausedMeds.map((m) => (
              <div key={m.id} className="ss-card p-3.5 flex items-center gap-3 opacity-75">
                <span className="grid place-items-center size-9 rounded-xl bg-muted text-muted-foreground shrink-0"><Pill className="size-4" /></span>
                <span className="flex-1 min-w-0 font-semibold text-sm truncate">{m.name}</span>
                <button onClick={() => toggleActive(m)} className="rounded-full border-2 border-border p-2 text-slatebody hover:border-primary/40 active:scale-95 transition-all" aria-label={t("med_active")}>
                  <PlayCircle className="size-4" />
                </button>
                <button onClick={() => removeMed(m.id)} className="rounded-lg p-1.5 text-muted-foreground hover:text-red-600 transition-colors" aria-label={t("med_delete")}>
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Manage active list */}
      {activeMeds.length > 0 && (
        <section className="ss-fade-up">
          <SectionTitle>{t("med_active")}</SectionTitle>
          <div className="space-y-2">
            {activeMeds.map((m) => {
              let slots: string[] = [];
              try { slots = JSON.parse(m.times) as string[]; } catch { slots = []; }
              return (
                <div key={m.id} className="ss-card p-3.5 flex items-center gap-3">
                  <span className="grid place-items-center size-9 rounded-xl bg-secondary text-secondary-foreground shrink-0"><Pill className="size-4" /></span>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm truncate">{m.name}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      {m.dose ? `${m.dose} · ` : ""}{slots.map((s) => fmtSlot(s, lang)).join(", ")}
                    </div>
                  </div>
                  <button onClick={() => toggleActive(m)} className="rounded-full border-2 border-border p-2 text-slatebody hover:border-amber-300 hover:text-amber-600 active:scale-95 transition-all" aria-label={t("med_paused")}>
                    <PauseCircle className="size-4" />
                  </button>
                  <button onClick={() => removeMed(m.id)} className="rounded-lg p-1.5 text-muted-foreground hover:text-red-600 transition-colors" aria-label={t("med_delete")}>
                    <Trash2 className="size-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {error && !addOpen && <ErrorNote message={error} />}

      {/* Add medicine sheet */}
      <Modal open={addOpen} onClose={() => { setAddOpen(false); setError(""); }} title={t("med_add")}>
        <div className="space-y-4">
          <label className="block">
            <span className="text-xs font-bold text-slatebody">{t("med_name")}</span>
            <input
              value={name} onChange={(e) => setName(e.target.value)}
              placeholder={tr3("e.g. Metformin", "مثلاً میٹفارمن", "مثال طور ميٽفارمن")}
              className="mt-1 w-full rounded-xl border-2 border-border focus:border-primary outline-none px-3.5 py-3 bg-card"
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-slatebody">{t("med_dose")}</span>
            <input
              value={dose} onChange={(e) => setDose(e.target.value)}
              placeholder={tr3("e.g. 1 tablet after food", "مثلاً کھانے کے بعد 1 گولی", "مثال طور کاڌي کان پوءِ 1 گولي")}
              className="mt-1 w-full rounded-xl border-2 border-border focus:border-primary outline-none px-3.5 py-3 bg-card"
            />
          </label>
          <div>
            <span className="text-xs font-bold text-slatebody">{t("med_times")}</span>
            <div className="mt-1.5 space-y-2">
              {times.map((tm, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="time" value={tm}
                    onChange={(e) => setTimes(times.map((x, j) => (j === i ? e.target.value : x)))}
                    className="flex-1 rounded-xl border-2 border-border focus:border-primary outline-none px-3.5 py-2.5 bg-card text-sm font-semibold"
                  />
                  {times.length > 1 && (
                    <button
                      onClick={() => setTimes(times.filter((_, j) => j !== i))}
                      className="rounded-lg p-2 text-muted-foreground hover:text-red-600 transition-colors"
                      aria-label={t("med_delete")}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>
              ))}
              {times.length < 6 && (
                <button
                  onClick={() => setTimes([...times, "18:00"])}
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-dashed border-border px-4 py-2 text-xs font-bold text-slatebody hover:border-primary/40 hover:text-foreground transition-colors"
                >
                  <Plus className="size-3.5" /> {t("med_add_time")}
                </button>
              )}
            </div>
          </div>
          {error && <ErrorNote message={error} />}
          <button
            onClick={addMed}
            disabled={busy || name.trim().length === 0}
            className="w-full ss-hero-gradient text-white rounded-2xl py-3.5 font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-teal-900/15 active:scale-[0.99] transition-transform disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-4.5 animate-spin" /> : <Pill className="size-4.5" />} {t("med_add")}
          </button>
        </div>
      </Modal>
    </div>
  );
}
