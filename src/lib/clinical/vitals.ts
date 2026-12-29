// VitalSense — Home Vitals Zone Engine
// Pure, deterministic reference ranges for patient-home measurements.
// These zones give the patient gentle, honest feedback. They never diagnose;
// zone names map to patient-safe advice lines in the UI (i18n keys).
// Versioned for clinical audit.

export const VITALS_PROTOCOL_VERSION = "VS-VITALS-2026.11-draft1";

export type VitalKind = "bp" | "sugar" | "weight" | "temp" | "pulse";

export interface VitalZone {
  key: string; // i18n key suffix, e.g. "bp_normal"
  level: "good" | "watch" | "care" | "alert";
  // hex used by UI dots/charts; UI keeps a dark variant via opacity
  color: string;
}

// Blood pressure (mmHg), adult, resting. Bands follow widely used AHA-style
// categories with a crisis band that points to same-day care.
export function bpZone(sys: number, dia: number): VitalZone {
  const s = Math.round(sys);
  const d = Math.round(dia);
  if (s >= 180 || d >= 120) return { key: "bp_crisis", level: "alert", color: "#B91C1C" };
  if (s >= 140 || d >= 90) return { key: "bp_stage2", level: "care", color: "#DC2626" };
  if (s >= 130 || d >= 80) return { key: "bp_stage1", level: "watch", color: "#D97706" };
  if (s >= 120) return { key: "bp_elevated", level: "watch", color: "#D97706" };
  if (s < 90 || d < 60) return { key: "bp_low", level: "watch", color: "#2563A6" };
  return { key: "bp_normal", level: "good", color: "#059669" };
}

// Blood sugar (mg/dL). The context changes the bands: fasting (8h no food),
// after food (1 to 2 hours post meal), or random (any time).
export function sugarZone(mgdl: number, state: "fasting" | "post_meal" | "random"): VitalZone {
  const v = Math.round(mgdl);
  if (v < 70) return { key: "sugar_low", level: "alert", color: "#2563A6" };
  if (state === "fasting") {
    if (v <= 99) return { key: "sugar_normal", level: "good", color: "#059669" };
    if (v <= 125) return { key: "sugar_prediabetic", level: "watch", color: "#D97706" };
    if (v <= 180) return { key: "sugar_high", level: "care", color: "#DC2626" };
    return { key: "sugar_very_high", level: "alert", color: "#B91C1C" };
  }
  // post meal / random
  if (v <= 140) return { key: "sugar_normal", level: "good", color: "#059669" };
  if (v <= 199) return { key: "sugar_high", level: "care", color: "#DC2626" };
  return { key: "sugar_very_high", level: "alert", color: "#B91C1C" };
}

// Body temperature (°C).
export function tempZone(c: number): VitalZone {
  if (c >= 41) return { key: "temp_very_high", level: "alert", color: "#B91C1C" };
  if (c >= 38.5) return { key: "temp_high", level: "care", color: "#DC2626" };
  if (c >= 37.5) return { key: "temp_mild", level: "watch", color: "#D97706" };
  if (c < 35) return { key: "temp_low", level: "alert", color: "#2563A6" };
  return { key: "temp_normal", level: "good", color: "#059669" };
}

// Resting pulse (beats per minute), adult.
export function pulseZone(bpm: number): VitalZone {
  if (bpm >= 130) return { key: "pulse_very_fast", level: "care", color: "#DC2626" };
  if (bpm > 100) return { key: "pulse_fast", level: "watch", color: "#D97706" };
  if (bpm < 40) return { key: "pulse_slow", level: "alert", color: "#2563A6" };
  if (bpm < 50) return { key: "pulse_slow", level: "watch", color: "#2563A6" };
  return { key: "pulse_normal", level: "good", color: "#059669" };
}

// Weight itself has no single healthy number; the zone reflects trend context.
export function weightZone(): VitalZone {
  return { key: "weight_logged", level: "good", color: "#059669" };
}

export interface VitalZoneInput {
  kind: VitalKind;
  sys?: number;
  dia?: number;
  value?: number;
  state?: "fasting" | "post_meal" | "random";
}

export function zoneFor(input: VitalZoneInput): VitalZone {
  switch (input.kind) {
    case "bp":
      return bpZone(input.sys ?? 0, input.dia ?? 0);
    case "sugar":
      return sugarZone(input.value ?? 0, input.state ?? "random");
    case "temp":
      return tempZone(input.value ?? 0);
    case "pulse":
      return pulseZone(input.value ?? 0);
    default:
      return weightZone();
  }
}

// Plausibility guards so a fat-fingered entry never poisons the trend chart.
export function plausible(input: VitalZoneInput): boolean {
  switch (input.kind) {
    case "bp":
      return (input.sys ?? 0) >= 60 && (input.sys ?? 0) <= 260 && (input.dia ?? 0) >= 30 && (input.dia ?? 0) <= 180;
    case "sugar":
      return (input.value ?? 0) >= 20 && (input.value ?? 0) <= 700;
    case "temp":
      return (input.value ?? 0) >= 30 && (input.value ?? 0) <= 45;
    case "pulse":
      return (input.value ?? 0) >= 25 && (input.value ?? 0) <= 240;
    case "weight":
      return (input.value ?? 0) >= 2 && (input.value ?? 0) <= 350;
  }
}

// Safety escalation when a single reading lands in the crisis band. Returned
// text keys map to UI advice; the engine stays free of UI strings.
export function readingAdvice(input: VitalZoneInput): { zone: VitalZone; advice: string[] } {
  const zone = zoneFor(input);
  const advice: string[] = [];
  if (zone.key === "bp_crisis") {
    advice.push("This blood pressure is in the danger zone. Rest 5 minutes, then measure again.");
    advice.push("If it is still this high, or there is chest pain, headache or blurred vision, seek medical care right now.");
  } else if (zone.key === "sugar_very_high" || zone.key === "sugar_low") {
    advice.push(zone.key === "sugar_low"
      ? "A low sugar level needs quick attention. If you feel shaky, sweaty or confused, take something sweet right away."
      : "A very high sugar level needs same-day review. Drink water and contact your doctor today.");
  } else if (zone.key === "temp_very_high" || zone.key === "temp_low") {
    advice.push("This temperature is outside the safe range. Get medical help without delay.");
  } else if (zone.key === "temp_high") {
    advice.push("Fever this high deserves care today. Rest, drink fluids, and use a fever reducer as the label directs.");
  } else if (zone.key === "bp_stage2") {
    advice.push("Blood pressure this high should be checked by a doctor within a day or two. Measure again at rest to confirm.");
  } else if (zone.level === "watch") {
    advice.push("This reading sits a little outside the usual range. Recheck after rest, and keep logging so the trend is visible.");
  } else {
    advice.push("This reading is in the healthy range. Keep your routine going.");
  }
  return { zone, advice };
}
