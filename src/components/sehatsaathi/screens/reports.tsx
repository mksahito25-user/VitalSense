"use client";
// My Reports (Module 10/11 management) — saved reports, share link management.
import React, { useEffect, useState } from "react";
import { FileText, FileDown, Trash2, Share2, Ban, Loader2, Copy, Check } from "lucide-react";
import { Spinner, EmptyState, ErrorNote } from "../shared/ui";
import { useI18n } from "../lib/i18n";
import { navigate } from "../lib/router";
import { api, ApiError, fmtDate } from "../lib/api";
import type { ReportItem } from "../types";

export function ReportsScreen() {
  const { t, lang } = useI18n();
  const [items, setItems] = useState<ReportItem[] | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [copied, setCopied] = useState("");

  const load = async () => {
    try {
      const res = await api.get<{ reports: ReportItem[] }>("/api/reports");
      setItems(res.reports);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
    }
  };

  useEffect(() => { load();   }, []);

  const del = async (id: string) => {
    setBusyId(id);
    try { await api.del(`/api/reports/${id}`); await load(); } catch (err) { setError(err instanceof ApiError ? err.message : t("error_generic")); }
    finally { setBusyId(""); }
  };

  const revokeAll = async (id: string) => {
    setBusyId(id);
    try { await api.post(`/api/reports/${id}`); await load(); } catch (err) { setError(err instanceof ApiError ? err.message : t("error_generic")); }
    finally { setBusyId(""); }
  };

  return (
    <div className="max-w-2xl space-y-4">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight">{t("qa_reports")}</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{t("data_privacy_sub")}</p>
      </div>

      {error && <ErrorNote message={error} />}

      {items === null ? (
        <Spinner label={t("loading")} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<FileText className="size-8" />}
          title={lang === "en" ? "No reports yet" : "ابھی کوئی رپورٹ نہیں"}
          sub={lang === "en" ? "Complete a checkup and its PDF appears here." : "چیک اپ مکمل کریں، PDF یہیں آ جائے گی۔"}
          action={<button onClick={() => navigate("screening")} className="mt-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">{t("start_screening")}</button>}
        />
      ) : (
        <div className="space-y-3">
          {items.map((r) => (
            <div key={r.id} className="ss-card p-4 space-y-3">
              <div className="flex items-start gap-3">
                <span className={`grid place-items-center size-10 rounded-xl shrink-0 ${r.type === "doctor_summary" ? "bg-blue-50 text-[#2563A6]" : "bg-teal-50 text-[#087F8C]"}`}>
                  <FileText className="size-5" />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm truncate">{r.title}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {r.type === "doctor_summary" ? t("doctor_summary") : t("download_report")} · {fmtDate(r.createdAt, lang)}
                    {r.screeningCode && ` · ${r.screeningCode}`}
                  </div>
                </div>
                {busyId === r.id ? <Loader2 className="size-4 animate-spin text-muted-foreground" /> : (
                  <button onClick={() => del(r.id)} aria-label={t("delete")} className="rounded-lg p-2 text-muted-foreground hover:text-destructive hover:bg-red-50">
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {r.screeningId && r.type === "screening_report" && (
                  <a href={`/api/screenings/${r.screeningId}/report`} target="_blank" rel="noreferrer" className="rounded-lg bg-primary text-primary-foreground px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5">
                    <FileDown className="size-3.5" /> PDF
                  </a>
                )}
                {r.screeningId && r.type === "doctor_summary" && (
                  <a href={`/api/screenings/${r.screeningId}/doctor-summary`} target="_blank" rel="noreferrer" className="rounded-lg bg-primary text-primary-foreground px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5">
                    <FileDown className="size-3.5" /> PDF
                  </a>
                )}
                {r.screeningId && (
                  <a href={`#/screening/followup/${r.screeningId}`} className="rounded-lg border-2 border-border px-3.5 py-2 text-xs font-bold text-slatebody">{t("follow_up")}</a>
                )}
                {r.activeShares.length > 0 && (
                  <button onClick={() => revokeAll(r.id)} className="rounded-lg border-2 border-red-200 text-red-700 px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5">
                    <Ban className="size-3.5" /> {t("revoke")} ({r.activeShares.length})
                  </button>
                )}
              </div>

              {r.activeShares.map((s) => (
                <div key={s.token} className="rounded-lg bg-muted/60 border border-border/60 p-2.5 space-y-1.5">
                  <div className="text-[10.5px] font-bold text-slatebody flex items-center gap-1.5">
                    <Share2 className="size-3" /> {t("share_link_title")} · {t("expires")}: {fmtDate(s.expiresAt, lang)}
                  </div>
                  <div className="flex gap-2">
                    <input readOnly value={`${window.location.origin}/${s.url}`} className="flex-1 min-w-0 rounded border border-border bg-card px-2.5 py-1.5 text-[10.5px] font-mono" />
                    <button
                      onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/${s.url}`); setCopied(s.token); setTimeout(() => setCopied(""), 1500); }}
                      className="rounded bg-primary text-primary-foreground px-2.5 text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      {copied === s.token ? <Check className="size-3" /> : <Copy className="size-3" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
