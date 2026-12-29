"use client";
import React, { useState } from "react";
import { PhoneCall, MapPin, ArrowRight, Siren } from "lucide-react";
import { Modal, Banner } from "../shared/ui";
import { useI18n } from "../lib/i18n";
import { navigate } from "../lib/router";
import type { EmergencyInfo } from "../types";

// Emergency interrupt: shown whenever the deterministic red-flag engine fires.
export function EmergencyInterrupt({
  info, onContinue, onClose,
}: {
  info: EmergencyInfo;
  onContinue: () => void;
  onClose: () => void;
}) {
  const { t, lang } = useI18n();
  const [ack, setAck] = useState(false);

  return (
    <Modal open onClose={onClose} title={t("emergency_title")}>
      <div className="space-y-4">
        <div className="rounded-2xl bg-red-600 text-white p-5 text-center ss-fade-up">
          <Siren className="size-10 mx-auto mb-2 ss-pulse-ring rounded-full p-2" />
          <div className="text-lg font-extrabold">{t("emergency_title")}</div>
          <p className="text-sm mt-1 opacity-90">{t("emergency_sub")}</p>
        </div>

        <Banner kind="emergency" title={lang === "en" ? "Warning signs detected by safety rules" : "حفاظتی اصولوں نے خطرے کی علامات پائیں"}>
          <ul className="list-disc ps-4 space-y-1">
            {info.flags.map((f) => (
              <li key={f.key}><span className="font-semibold">{f.labelEn}</span>: {f.rationaleEn}</li>
            ))}
          </ul>
        </Banner>

        <div className="grid gap-2.5">
          <a href="tel:1122" className="flex items-center justify-center gap-2 rounded-2xl bg-destructive py-4 font-bold text-white text-lg">
            <PhoneCall className="size-5" /> {t("call_ambulance")} · 1122
          </a>
          <a href="tel:115" className="flex items-center justify-center gap-2 rounded-2xl bg-red-100 text-red-900 py-3.5 font-bold border-2 border-red-200">
            <PhoneCall className="size-4.5" /> Edhi · 115
          </a>
          <button
            onClick={() => navigate("hospitals?emergency=1")}
            className="flex items-center justify-center gap-2 rounded-2xl border-2 border-border bg-card py-3.5 font-semibold"
          >
            <MapPin className="size-4.5 text-primary" /> {t("find_emergency_hospital")}
          </button>
          <button onClick={() => navigate("emergency")} className="text-sm font-semibold text-primary py-2">
            {t("see_all")}
          </button>
        </div>

        <p className="text-[11px] text-muted-foreground leading-relaxed">{t("not_dispatched_note")}</p>

        <label className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/40 p-3.5 cursor-pointer">
          <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 size-4 accent-[#DC2626]" />
          <span className="text-xs leading-relaxed">
            {lang === "en"
              ? "I understand the warning above. I still want to continue this screening (not recommended if this is a real emergency)."
              : "میں اوپر کی تحریک سمجھ گیا۔ پھر بھی اسکریننگ جاری رکھنا چاہتا ہوں (اگر واقعی ایمرجنسی ہو تو سفارش نہیں)۔"}
          </span>
        </label>

        <div className="grid grid-cols-2 gap-2.5">
          <button onClick={onClose} className="rounded-xl border-2 border-border py-3 font-semibold text-sm">{t("close")}</button>
          <button onClick={onContinue} disabled={!ack} className="rounded-xl bg-muted py-3 font-semibold text-sm disabled:opacity-50 inline-flex items-center justify-center gap-1.5">
            {t("continue")} <ArrowRight className="size-4 rtl:rotate-180" />
          </button>
        </div>
      </div>
    </Modal>
  );
}
