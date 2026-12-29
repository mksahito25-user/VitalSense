"use client";
// Hospitals & clinics finder (Module 6). Leaflet + OpenStreetMap (no API key),
// visual filter chips, quick city picks, animated result cards.
// Every unverified card is labelled as such.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Search, MapPin, Phone, Navigation, Crosshair, Siren, Clock, Building2,
  FlaskConical, Hospital as HospitalIcon, Landmark, Stethoscope, Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ErrorNote, EmptyState } from "../shared/ui";
import { useI18n } from "../lib/i18n";
import { api, ApiError } from "../lib/api";
import type { HospitalItem } from "../types";

let L: typeof import("leaflet") | null = null;

const QUICK_CITIES = ["Karachi", "Lahore", "Islamabad", "Hyderabad", "Peshawar", "Quetta"];
const TYPE_KEYS = ["government", "private", "clinic", "diagnostic_lab"] as const;

export function HospitalsScreen({ query }: { query: URLSearchParams }) {
  const { t, lang } = useI18n();
  const tr3 = (en: string, ur: string, sd: string) => (lang === "en" ? en : lang === "ur" ? ur : sd);
  const [q, setQ] = useState("");
  const [city, setCity] = useState(query.get("city") ?? "");
  const [filters, setFilters] = useState<Record<string, boolean>>({
    emergency: query.get("emergency") === "1",
    government: false, private: false, clinic: false, diagnostic_lab: false, "247": false,
  });
  const [items, setItems] = useState<HospitalItem[] | null>(null);
  const [loc, setLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<HospitalItem | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapObj = useRef<import("leaflet").Map | null>(null);
  const markersRef = useRef<import("leaflet").Marker[]>([]);

  const fetchList = useCallback(async (locOverride?: { lat: number; lng: number } | null) => {
    setError("");
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (city) p.set("city", city);
    const types = TYPE_KEYS.filter((k) => filters[k]);
    if (types.length) p.set("type", types.join(","));
    if (filters.emergency) p.set("emergency", "1");
    if (filters["247"]) p.set("247", "1");
    const useLoc = locOverride !== undefined ? locOverride : loc;
    if (useLoc) { p.set("lat", String(useLoc.lat)); p.set("lng", String(useLoc.lng)); }
    try {
      const res = await api.get<{ hospitals: HospitalItem[] }>(`/api/hospitals?${p.toString()}`);
      setItems(res.hospitals);
      setSelected(res.hospitals[0] ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
    }
  }, [q, city, filters, loc, t]);

  useEffect(() => { fetchList();   }, []);

  // debounce live search
  useEffect(() => {
    const id = setTimeout(() => fetchList(), 350);
    return () => clearTimeout(id);
  }, [q, city, filters]);

  const useMyLocation = () => {
    setLocating(true);
    if (!navigator.geolocation) { setLocating(false); setError(tr3("Location is off. Search by city instead.", "مقام کی اجازت نہیں۔ شہر سے تلاش کریں۔", "مقام جي اجازت ڪانهي. شهر سان ڳوليو.")); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const l = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setLoc(l); setLocating(false);
        fetchList(l);
      },
      () => { setLocating(false); setError(tr3("Location is off. Search by city instead.", "مقام کی اجازت نہیں۔ شہر سے تلاش کریں۔", "مقام جي اجازت ڪانهي. شهر سان ڳوليو.")); },
      { timeout: 10000 },
    );
  };

  // Leaflet map
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!L) L = await import("leaflet");
      await import("leaflet/dist/leaflet.css");
      if (cancelled || !mapRef.current || !L) return;
      if (!mapObj.current) {
        mapObj.current = L.map(mapRef.current, { scrollWheelZoom: false }).setView([30.3753, 69.3451], 5);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(mapObj.current);
      }
      const map = mapObj.current;
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      const list = items ?? [];
      if (list.length) {
        const latLngs: [number, number][] = [];
        for (const h of list) {
          const isSel = selected?.id === h.id;
          const icon = L.divIcon({
            className: "",
            html: `<div style="width:${isSel ? 32 : 22}px;height:${isSel ? 32 : 22}px;border-radius:50%;background:${h.isEmergency ? "#DC2626" : "#087F8C"};border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.35);display:grid;place-items:center;color:white;font-size:11px;font-weight:800">${h.isEmergency ? "E" : "H"}</div>`,
            iconSize: [isSel ? 32 : 22, isSel ? 32 : 22],
          });
          const m = L.marker([h.lat, h.lng], { icon }).addTo(map);
          m.on("click", () => setSelected(h));
          markersRef.current.push(m);
          latLngs.push([h.lat, h.lng]);
        }
        if (loc) latLngs.push([loc.lat, loc.lng]);
        map.fitBounds(L.latLngBounds(latLngs).pad(0.25), { maxZoom: 13 });
      } else if (loc) {
        map.setView([loc.lat, loc.lng], 12);
      }
      setTimeout(() => map.invalidateSize(), 60);
    })();
    return () => { cancelled = true; };
  }, [items, selected, loc]);

  const typeIcon = (type: string) => type === "diagnostic_lab" ? <FlaskConical className="size-5" /> : type === "clinic" ? <Stethoscope className="size-5" /> : type === "government" ? <Landmark className="size-5" /> : <HospitalIcon className="size-5" />;
  const typeLabel = (type: string) => ({ government: t("filter_gov"), private: t("filter_private"), clinic: t("filter_clinic"), diagnostic_lab: t("filter_lab") }[type] ?? type);

  const filterChips: { key: string; label: string; icon: typeof Siren }[] = [
    { key: "emergency", label: t("filter_emergency"), icon: Siren },
    { key: "government", label: t("filter_gov"), icon: Landmark },
    { key: "private", label: t("filter_private"), icon: Building2 },
    { key: "clinic", label: t("filter_clinic"), icon: Stethoscope },
    { key: "diagnostic_lab", label: t("filter_lab"), icon: FlaskConical },
    { key: "247", label: t("filter_247"), icon: Clock },
  ];

  const chipCls = "inline-flex items-center gap-1 rounded-full text-[10px] font-bold px-2 py-1";

  return (
    <div className="max-w-4xl space-y-4">
      {/* Compact engaging header */}
      <div className="flex items-center gap-3 ss-fade-up">
        <span className="grid place-items-center size-11 rounded-2xl ss-hero-gradient text-white shadow-md shadow-teal-900/15 shrink-0">
          <MapPin className="size-5.5" />
        </span>
        <div className="min-w-0">
          <h1 className="text-lg font-extrabold tracking-tight leading-tight">{t("hospitals_title")}</h1>
          {items !== null && items.length > 0 && (
            <p className="text-xs text-muted-foreground">
              {items.length} {tr3("places found", "جگہیں ملیں", "جايون مليون")}
            </p>
          )}
        </div>
      </div>

      {/* Search, city and location in one friendly bar */}
      <div className="ss-card ss-fade-up flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 p-2 rounded-[24px]" style={{ transitionDelay: "40ms" }}>
        <div className="relative flex-1">
          <Search className="absolute start-3.5 top-1/2 -translate-y-1/2 size-4.5 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search_placeholder")} className="w-full bg-transparent ps-11 pe-3 py-3 text-sm outline-none rounded-2xl focus:bg-muted/40 transition-colors" />
        </div>
        <div className="hidden sm:block h-7 w-px bg-border" aria-hidden />
        <div className="relative sm:w-44 border-t sm:border-t-0 border-border/60 pt-1.5 sm:pt-0">
          <MapPin className="absolute start-3.5 top-[60%] sm:top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input value={city} onChange={(e) => setCity(e.target.value)} placeholder={t("city_placeholder")} className="w-full bg-transparent ps-10 pe-3 py-3 text-sm outline-none rounded-2xl focus:bg-muted/40 transition-colors" />
        </div>
        <button
          onClick={useMyLocation} disabled={locating}
          title={t("use_my_location")} aria-label={t("use_my_location")}
          className="ss-hero-gradient grid place-items-center size-12 rounded-2xl text-white shadow-lg shadow-teal-900/20 hover:scale-105 active:scale-95 transition-transform disabled:opacity-60 shrink-0 self-end sm:self-auto"
        >
          {locating ? <Loader2 className="size-5 animate-spin" /> : <Crosshair className="size-5" />}
        </button>
      </div>

      {/* Visual filter chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 ss-scroll ss-fade-up">
        {filterChips.map((f) => {
          const on = !!filters[f.key];
          return (
            <button
              key={f.key}
              onClick={() => setFilters((s) => ({ ...s, [f.key]: !s[f.key] }))}
              aria-pressed={on}
              className={cn(
                "shrink-0 inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-2 text-xs font-bold transition-all",
                on
                  ? "ss-hero-gradient text-white border-transparent shadow-md shadow-teal-900/20"
                  : "border-border bg-card text-slatebody hover:border-primary/40",
              )}
            >
              <f.icon className="size-3.5" />
              {f.label}
            </button>
          );
        })}
      </div>

      {error && <ErrorNote message={error} />}

      {/* Map with legend */}
      <div className="ss-map ss-card overflow-hidden p-1.5 relative ss-fade-up">
        <div ref={mapRef} className="h-60 sm:h-80 w-full rounded-xl bg-muted" role="application" aria-label="Map" />
        <div className="absolute bottom-4 start-4 ss-glass rounded-full px-3.5 py-1.5 flex items-center gap-3 text-[10px] font-bold text-slatebody">
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#DC2626]" aria-hidden /> {t("filter_emergency")}</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#087F8C]" aria-hidden /> {tr3("Hospital", "ہسپتال", "هسپتال")}</span>
        </div>
      </div>

      {/* Results */}
      {items === null ? (
        <div className="grid sm:grid-cols-2 gap-3" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="ss-card p-4 space-y-3 animate-pulse">
              <div className="flex gap-3">
                <div className="size-10 rounded-xl bg-muted" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-3.5 w-3/4 rounded bg-muted" />
                  <div className="h-3 w-1/3 rounded bg-muted" />
                </div>
              </div>
              <div className="h-3 w-full rounded bg-muted" />
              <div className="flex gap-2">
                <div className="h-9 flex-1 rounded-lg bg-muted" />
                <div className="h-9 flex-1 rounded-lg bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="space-y-4">
          <EmptyState icon={<MapPin className="size-8" />} title={t("no_hospitals")} />
          <div className="flex flex-wrap justify-center gap-2">
            {QUICK_CITIES.map((c) => (
              <button key={c} onClick={() => setCity(c)} className="ss-glass rounded-full px-4 py-2 text-xs font-bold text-slatebody hover:scale-105 active:scale-95 transition-transform">
                {c}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {items.map((h, i) => (
            <motion.button
              key={h.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.05, 0.35), duration: 0.3, ease: "easeOut" }}
              onClick={() => setSelected(h)}
              className={cn("ss-card ss-card-hover p-4 text-start space-y-3", selected?.id === h.id && "ring-2 ring-primary/50")}
            >
              <div className="flex items-start gap-3">
                <span className={cn("grid place-items-center size-11 rounded-xl shrink-0", h.isEmergency ? "bg-gradient-to-br from-red-500 to-red-600 text-white shadow-md shadow-red-600/20" : "bg-gradient-to-br from-[#087F8C] to-[#0AA0AF] text-white shadow-md shadow-teal-900/15")}>
                  {typeIcon(h.type)}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm leading-snug">{h.name}</div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <span className={cn(chipCls, "bg-muted text-slatebody")}>{typeLabel(h.type)}</span>
                    <span className={cn(chipCls, "bg-muted text-slatebody")}>{h.city}</span>
                    {h.distanceKm !== null && (
                      <span className={cn(chipCls, "bg-secondary text-secondary-foreground")}>~{h.distanceKm} km</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{h.address}</div>
              {(h.isEmergency || h.is24x7 || !h.verified || h.services.length > 0) && (
                <div className="flex flex-wrap gap-1.5">
                  {h.isEmergency && (
                    <span className={cn(chipCls, "inline-flex items-center gap-1 bg-red-50 text-red-700")}>
                      <Siren className="size-3" /> {t("filter_emergency")}
                    </span>
                  )}
                  {h.is24x7 && (
                    <span className={cn(chipCls, "inline-flex items-center gap-1 bg-blue-50 text-[#2563A6]")}>
                      <Clock className="size-3" /> {t("filter_247")}
                    </span>
                  )}
                  {h.services.filter((s) => s.toLowerCase() !== "emergency").slice(0, 3).map((s) => (
                    <span key={s} className={cn(chipCls, "bg-muted text-slatebody font-medium")}>{s}</span>
                  ))}
                  {!h.verified && (
                    <span className={cn(chipCls, "bg-amber-50 text-amber-700 font-medium")}>{tr3("unverified", "غیر تصدیق شدہ", "غير تصديق ٿيل")}</span>
                  )}
                </div>
              )}
              <div className="flex gap-2 pt-0.5">
                <a
                  href={h.mapsUrl} target="_blank" rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="flex-1 text-center rounded-xl ss-hero-gradient text-white py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition-all"
                >
                  <Navigation className="size-3.5" /> {t("directions")}
                </a>
                {h.phone ? (
                  <a href={`tel:${h.phone}`} onClick={(e) => e.stopPropagation()} className="flex-1 text-center rounded-xl border-2 border-primary/40 text-primary py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-secondary/60 active:scale-[0.98] transition-all">
                    <Phone className="size-3.5" /> {t("call")}
                  </a>
                ) : (
                  <span className="flex-1 text-center rounded-xl border border-dashed border-border text-muted-foreground py-2.5 text-[10px] leading-tight px-2">{t("call_unverified")}</span>
                )}
              </div>
            </motion.button>
          ))}
        </div>
      )}

      <p className="text-[11px] text-muted-foreground leading-relaxed text-center">
        {tr3(
          "Unverified data. Confirm phone and services before you go. Map © OpenStreetMap",
          "ڈیمو ڈیٹا۔ جانے سے پہلے فون اور خدمات جانچ لیں۔ نقشہ © OpenStreetMap",
          "ڊيمو ڊيٽا آهي. وڃڻ کان اڳ فون ۽ خدمتون جانچيو. نقشو © OpenStreetMap",
        )}
      </p>
    </div>
  );
}
