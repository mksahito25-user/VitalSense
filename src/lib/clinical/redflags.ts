// VitalSense — Emergency Red-Flag Detection Rules
// ⚠️ SAFETY-CRITICAL FILE
// These rules are deterministic (keyword + structured-answer based). They NEVER
// depend on a generative model. Every rule is versioned and traceable, and must
// be reviewed and approved by qualified clinicians before real patient use.
// Protocol key prefix: red_flags.*

export const RED_FLAGS_PROTOCOL_VERSION = "VS-REDFLAGS-2026.12-draft2";

export type RedFlagInput = {
  text?: string; // free text (transcript, chat, notes) — checked against patterns
  symptoms?: string[]; // catalog symptom ids
  answers?: Record<string, unknown>; // questionId → answer
  age?: number | null;
  isPregnant?: boolean;
  hasConditions?: string[]; // diabetes, hypertension, heart_disease, asthma...
};

export interface RedFlagRule {
  key: string; // e.g. red_flags.airway_breathing
  labelEn: string;
  rationaleEn: string;
  // Returns true when the rule fires. Pure function of structured input.
  test: (input: RedFlagInput) => boolean | undefined;
}

// ── helpers ───────────────────────────────────────────────────────────────────

const norm = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// "no seizure", "without any seizure"
const NEGATED_BEFORE = /(^| )(no|not|never|without|denies)( (a|an|any|having))? $/;
// "daura nahi" / "daura nahi hai". Deliberately narrow: "nahi ruk raha" (not stopping) must still fire.
const NEGATED_AFTER = /^ (nahi|nahin|نہیں)( (hai|hua|tha))?$/;

// Whole-word phrase match, one clause at a time, so "fits" does not match "benefits".
function textHas(input: RedFlagInput, patterns: string[], opts: { allowNegation?: boolean } = {}): boolean {
  if (!input.text) return false;
  const clauses = input.text.split(/[،,.;!؟?\n]+/).map(norm).filter(Boolean);
  return patterns.some((p) => {
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(norm(p))}(?![\\p{L}\\p{N}])`, "gu");
    return clauses.some((c) =>
      Array.from(c.matchAll(re)).some((m) => {
        if (opts.allowNegation === false) return true;
        const i = m.index ?? 0;
        return !NEGATED_BEFORE.test(c.slice(0, i)) && !NEGATED_AFTER.test(c.slice(i + m[0].length));
      }),
    );
  });
}

function answerIs(input: RedFlagInput, qid: string, ...values: (string | number | boolean)[]): boolean {
  const a = input.answers?.[qid];
  if (a === undefined || a === null) return false;
  if (Array.isArray(a)) return a.some((v) => values.includes(String(v).toLowerCase()) || values.includes(v as never));
  return values.includes(a as string | number | boolean) || values.includes(String(a).toLowerCase() as never);
}

function numAnswer(input: RedFlagInput, qid: string): number | null {
  const a = input.answers?.[qid];
  if (typeof a === "number") return a;
  if (typeof a === "string" && a.trim() !== "" && !Number.isNaN(Number(a))) return Number(a);
  return null;
}

// ── Emergency red-flag rules (any match ⇒ urgency = EMERGENCY) ───────────────

export const RED_FLAG_RULES: RedFlagRule[] = [
  {
    key: "red_flags.severe_breathing",
    labelEn: "Severe breathing difficulty",
    rationaleEn: "Reported severe breathlessness, blue lips, or inability to complete a sentence. Possible airway or lung emergency.",
    test: (i) =>
      i.symptoms?.includes("breathing_difficulty") &&
        (answerIs(i, "breathing_severity", "severe", "very_severe")) ||
      i.symptoms?.includes("breathing_difficulty") && answerIs(i, "breathing_speaking", "cannot_speak", "few_words") ||
      textHas(i, ["cannot breathe", "not breathing", "stopped breathing", "saans nahi a rahi", "saans nahi le", "saans band", "سانس بند", "can not breathe", "cant breathe", "can't breathe", "not able to breathe", "saans nahi aa rahi", "saans atak", "سانس نہیں آ رہی", "neela hona lips", "blue lips", "suffocating", "گھٹن"]),
  },
  {
    key: "red_flags.cardiac_chest_pain",
    labelEn: "Possible cardiac chest pain",
    rationaleEn: "Chest pain with features such as pressure, sweating, radiation to arm or jaw, or breathlessness can indicate a heart emergency.",
    test: (i) =>
      i.symptoms?.includes("chest_pain") &&
        (answerIs(i, "chest_pain_type", "pressure", "crushing", "heaviness") ||
          answerIs(i, "chest_pain_radiates", true, "yes") ||
          answerIs(i, "chest_pain_sweating", true, "yes") ||
          (numAnswer(i, "chest_pain_severity_num") ?? 0) >= 7) ||
      textHas(i, ["severe chest pain", "seene mein bohat dard", "seene mein shadeed dard", "seenay mein bohat dard", "crushing chest", "chest pressure with sweat", "seenay dabish", "سینے میں شدید درد", "heart attack", "دل کا دورہ"]),
  },
  {
    key: "red_flags.stroke_fast",
    labelEn: "Stroke warning signs (FAST)",
    rationaleEn: "Sudden facial drooping, arm weakness, or speech difficulty are FAST stroke warning signs. Minutes matter.",
    test: (i) =>
      answerIs(i, "neuro_face_droop", true, "yes") ||
      answerIs(i, "neuro_arm_weakness_one_side", true, "yes") ||
      answerIs(i, "neuro_speech_sudden", true, "yes") ||
      textHas(i, ["face is drooping", "face drooping", "arm is weak", "sudden slurred speech", "face droop", "mouth crooked", "moonh tedha", "منہ کا بکھڑ جانا", "slurred speech suddenly", "can't lift arm", "بازو اٹھا نہیں سکتا", "stroke", "فالج"]),
  },
  {
    key: "red_flags.unconscious",
    labelEn: "Loss of consciousness or unresponsiveness",
    rationaleEn: "Fainting with no recovery or an unresponsive person is a life-threatening emergency.",
    test: (i) =>
      i.symptoms?.includes("unconscious") ||
      answerIs(i, "consciousness_now", "unconscious", "not_responding") ||
      textHas(i, ["passed out", "unresponsive", "unconscious", "behosh", "بے ہوش", "not waking up", "hosh nahi", "no response", "collapse"]),
  },
  {
    key: "red_flags.severe_bleeding",
    labelEn: "Severe bleeding",
    rationaleEn: "Heavy uncontrollable bleeding, vomiting blood, or coughing blood requires immediate emergency care.",
    test: (i) =>
      i.symptoms?.includes("bleeding") &&
        (answerIs(i, "bleeding_amount", "heavy", "uncontrolled") || answerIs(i, "bleeding_stops", false, "no")) ||
      textHas(i, ["vomiting blood", "khoon ki qay", "خون کی قے", "coughing blood", "khooni khansi", "blood not stopping", "khoon nahi ruk raha", "خون نہیں رک رہا", "heavy bleeding", "نس پرا", "cut bleeding badly"]),
  },
  {
    key: "red_flags.seizure",
    labelEn: "Active or first-time seizure",
    rationaleEn: "Seizures (fits), especially first-time or prolonged, need urgent emergency assessment.",
    test: (i) =>
      answerIs(i, "neuro_seizure", true, "yes") ||
      textHas(i, ["having fits", "had fits", "fits aa", "seizures", "seizure", "daura", "دورہ", "jhatke", "مرگی", "tang aayi jibh", "convulsion"]),
  },
  {
    key: "red_flags.allergic_anaphylaxis",
    labelEn: "Severe allergic reaction",
    rationaleEn: "Swelling of face, lips or throat with breathing trouble can be anaphylaxis, a minutes-critical emergency.",
    test: (i) =>
      answerIs(i, "allergy_swelling_throat", true, "yes") ||
      textHas(i, ["anaphylaxis", "anaphylactic", "tongue swelling", "throat closing", "zaban sooj", "زبان سوج", "hosh mein gala", "face swollen breathing", "anaphylactic shock"]),
  },
  {
    key: "red_flags.thunderclap_headache",
    labelEn: "Sudden worst-ever headache",
    rationaleEn: "A sudden, extremely severe headache, unlike any before, can signal bleeding in the brain.",
    test: (i) =>
      i.symptoms?.includes("headache") &&
        ((numAnswer(i, "headache_severity_num") ?? 0) >= 9 || answerIs(i, "headache_worst_ever", true, "yes")) ||
      textHas(i, ["worst headache", "sab se zyada dard", "سب سے زیادہ درد", "sudden severe headache", "bijli ka dard"]),
  },
  {
    key: "red_flags.meningeal",
    labelEn: "Fever with stiff neck or confusion",
    rationaleEn: "Fever together with a stiff neck, light sensitivity or confusion can indicate meningitis.",
    test: (i) =>
      i.symptoms?.includes("fever") &&
        (answerIs(i, "fever_stiff_neck", true, "yes") || answerIs(i, "fever_confusion", true, "yes") ||
         (i.symptoms?.includes("neck_stiffness") && answerIs(i, "neck_chin_chest", false, "no"))) ||
      textHas(i, ["stiff neck with fever", "gardan akar", "گردن اکڑ", "gardan mein dard nahi jhuk sakta", "confused with fever"]),
  },
  {
    key: "red_flags.infant_fever",
    labelEn: "Fever in a baby under 3 months",
    rationaleEn: "Any fever in an infant under 3 months is treated as an emergency by paediatric protocol.",
    // Age is stored in whole years, so 0 means "under 1". With a fever we assume the worst
    // unless the caregiver confirms the baby is 3 months or older.
    test: (i) =>
      !!i.symptoms?.includes("fever") &&
      (answerIs(i, "patient_is_infant", true, "yes") ||
        (i.age === 0 && !answerIs(i, "patient_is_infant", false, "no"))),
  },
  {
    key: "red_flags.child_dehydration",
    labelEn: "Severe dehydration signs",
    rationaleEn: "No urination for many hours, no tears when crying, or extreme drowsiness in a child suggests dangerous dehydration.",
    test: (i) =>
      answerIs(i, "dehydration_no_urine_8h", true, "yes") ||
      answerIs(i, "dehydration_no_tears", true, "yes") ||
      answerIs(i, "dehydration_lethargic", true, "yes") ||
      textHas(i, ["no urine 8", "peshab nahi aa raha", "پیشاب نہیں آ رہا", "no tears crying", "ansu nahi", "bohat sust bacha"]),
  },
  {
    key: "red_flags.pregnancy_emergency",
    labelEn: "Pregnancy warning signs",
    rationaleEn: "Severe abdominal pain with bleeding during pregnancy, or reduced fetal movement, needs emergency obstetric care.",
    test: (i) =>
      !!i.isPregnant &&
        (answerIs(i, "pregnancy_bleeding", true, "yes") ||
          answerIs(i, "pregnancy_severe_pain", true, "yes") ||
          answerIs(i, "pregnancy_reduced_movement", true, "yes") ||
          i.symptoms?.includes("bleeding")),
  },
  {
    key: "red_flags.self_harm",
    labelEn: "Thoughts of self-harm",
    rationaleEn: "Thoughts of harming oneself are a mental health emergency. Immediate support is needed.",
    test: (i) =>
      answerIs(i, "mental_self_harm", true, "yes") ||
      textHas(i, ["want to die", "marna chahta", "marna chahti", "jeena nahi chahta", "jeena nahi chahti", "مرنا چاہتا", "مرنا چاہتی", "kill myself", "suicide", "khudkushi", "خودکشی", "end my life", "zindagi khatam", "hurt myself on purpose"], { allowNegation: false }),
  },
  {
    key: "red_flags.poisoning",
    labelEn: "Poisoning or overdose",
    rationaleEn: "Swallowed chemicals, medicines overdose, or snake/scorpion sting are poison-center emergencies.",
    test: (i) =>
      answerIs(i, "exposure_poison", true, "yes") ||
      textHas(i, ["poisoned", "snake bit", "snake bitten", "bitten by a snake", "saanp ne kaat", "saanp ne kata", "poison", "zeher", "زہر", "overdose", "snake bite", "saanp kaat", "سانپ کاٹ", "scorpion sting", "bichhu", "kerosene swallowed"]),
  },
  {
    key: "red_flags.major_injury",
    labelEn: "Major injury or trauma",
    rationaleEn: "Injury from a road accident, a fall from height, or a deformed/broken limb needs emergency care.",
    test: (i) =>
      answerIs(i, "injury_major", true, "yes") ||
      textHas(i, ["road accident", "accident hua", "حادثہ", "fell from", "bone visible", "haddi bahar", "ہڈی باہر", "head injury vomiting"]),
  },
  {
    key: "red_flags.other_answered_danger_sign",
    labelEn: "Emergency warning sign reported",
    rationaleEn: "An answer to a safety question points to a condition that needs emergency assessment.",
    test: (i) =>
      ["eye_injury", "back_bladder", "palpitations_faint", "leg_breathing", "numbness_sudden_weak"].some((q) =>
        answerIs(i, q, true, "yes"),
      ),
  },
];

// ── Urgent (same-day) escalation rules — not full emergencies ────────────────

export const URGENT_RULES: RedFlagRule[] = [
  {
    key: "urgent.chest_pain_any",
    labelEn: "Chest pain",
    rationaleEn: "Chest pain should be examined the same day, even without other warning features.",
    test: (i) => !!i.symptoms?.includes("chest_pain") || textHas(i, ["chest pain", "seene mein dard", "سینے میں درد"]),
  },
  {
    key: "urgent.fever_prolonged_high",
    labelEn: "High or prolonged fever",
    rationaleEn: "Fever above 39.5°C or lasting more than 3 days needs same-day medical review (dengue/malaria are seasonal risks).",
    test: (i) =>
      i.symptoms?.includes("fever") &&
        ((numAnswer(i, "fever_temp") ?? 0) >= 39.5 || answerIs(i, "core_duration", "more_3", "more_7")),
  },
  {
    key: "urgent.persistent_vomiting",
    labelEn: "Cannot keep fluids down",
    rationaleEn: "Vomiting everything for more than 12 to 24 hours risks serious dehydration.",
    test: (i) => i.symptoms?.includes("vomiting") && answerIs(i, "vomiting_keep_fluids", false, "no", "cannot"),
  },
  {
    key: "urgent.moderate_breathing",
    labelEn: "Moderate breathing difficulty",
    rationaleEn: "New or worsening breathlessness on mild activity should be assessed the same day.",
    test: (i) =>
      i.symptoms?.includes("breathing_difficulty") &&
        (answerIs(i, "breathing_severity", "moderate")),
  },
  {
    key: "urgent.blood_in_stool_urine",
    labelEn: "Blood in stool or urine",
    rationaleEn: "Visible blood in stool or urine always requires prompt medical assessment.",
    test: (i) => answerIs(i, "gastro_blood_stool", true, "yes") || answerIs(i, "urinary_blood", true, "yes"),
  },
  {
    key: "urgent.severe_abdominal",
    labelEn: "Severe or localized abdominal pain",
    rationaleEn: "Severe, localized or worsening abdominal pain needs same-day examination.",
    test: (i) =>
      i.symptoms?.includes("stomach_pain") &&
        ((numAnswer(i, "stomach_severity_num") ?? 0) >= 7 || answerIs(i, "stomach_location", "right_lower")),
  },
  {
    key: "urgent.chronic_condition_acute",
    labelEn: "Chronic condition with new symptoms",
    rationaleEn: "With diabetes, heart, kidney or lung disease, new fever, chest or breathing symptoms need faster review.",
    test: (i) =>
      !!i.hasConditions?.some((c) => ["diabetes", "heart_disease", "kidney_disease", "asthma_copd", "hypertension"].includes(c)) &&
      !!i.symptoms?.some((s) => ["fever", "chest_pain", "breathing_difficulty", "vomiting"].includes(s)),
  },
  {
    key: "urgent.dengue_warning",
    labelEn: "Possible dengue warning period",
    rationaleEn: "Fever with body pain, rash or bleeding gums in dengue season needs platelet monitoring. Get tested today.",
    test: (i) =>
      i.symptoms?.includes("fever") &&
      !!i.symptoms?.some((s) => ["body_pain", "skin_problem", "headache"].includes(s)) &&
      answerIs(i, "core_duration", "2_3", "more_3", "more_7"),
  },
  {
    key: "urgent.fatigue_exertional",
    labelEn: "Tiredness with exertion or thirst signs",
    rationaleEn: "Breathlessness or a racing heart on light activity, or constant thirst with frequent urination, can point to anemia, blood sugar or heart problems. Basic tests (CBC, sugar) and a same-day review are advised.",
    test: (i) =>
      i.symptoms?.includes("weakness") &&
      (answerIs(i, "weakness_exertion", true, "yes") || answerIs(i, "weakness_thirst", true, "yes")),
  },
  {
    key: "urgent.severe_pain_any",
    labelEn: "Severe pain (8+ of 10)",
    rationaleEn: "Pain rated 8 or higher needs prompt in-person assessment.",
    test: (i) =>
      ["pain_severity_num", "headache_severity_num", "stomach_severity_num", "chest_pain_severity_num"].some(
        (q) => (numAnswer(i, q) ?? 0) >= 8,
      ),
  },
  {
    key: "urgent.dvt_suspected",
    labelEn: "One-sided leg swelling with pain",
    rationaleEn: "Swelling in mostly one leg, with a painful, warm or hard calf, can indicate a blood clot (DVT) that needs same-day assessment.",
    test: (i) =>
      i.symptoms?.includes("leg_swelling") &&
        (answerIs(i, "leg_swelling_side", "one_only") || answerIs(i, "leg_calf_pain", true, "yes")),
  },
  {
    key: "urgent.tb_screen",
    labelEn: "Weight loss with night sweats or long cough",
    rationaleEn: "Unintentional weight loss together with night sweats, or a cough beyond 2 to 3 weeks, needs TB and general health screening.",
    test: (i) =>
      (i.symptoms?.includes("weight_loss") || answerIs(i, "appetite_weight", true, "yes")) &&
      (i.symptoms?.includes("night_sweats") ||
        answerIs(i, "weight_fever", true, "yes") ||
        answerIs(i, "sweats_cough", true, "yes") ||
        (i.symptoms?.includes("cough") && ["more_3", "more_7"].includes(String(i.answers?.["core_duration"] ?? "")))),
  },
  {
    key: "urgent.palpitations_rest",
    labelEn: "Heart racing at rest",
    rationaleEn: "Palpitations happening even at rest or most of the time, or with chest pain, should be checked the same day.",
    test: (i) =>
      i.symptoms?.includes("palpitations") &&
        (answerIs(i, "palpitations_when", "rest", "constant") || answerIs(i, "palpitations_pain", true, "yes")),
  },
  {
    key: "urgent.fever_neck_stiff_mild",
    labelEn: "Fever with neck stiffness",
    rationaleEn: "Fever together with a stiff neck needs same-day medical review even when gentle movement is possible.",
    test: (i) => i.symptoms?.includes("fever") && i.symptoms?.includes("neck_stiffness"),
  },
  {
    key: "urgent.hypoglycemia_suspected",
    labelEn: "Possible low blood sugar",
    rationaleEn: "Shaking, sweating or confusion with weakness, especially in someone with diabetes, can mean blood sugar has dropped low. It needs quick attention.",
    test: (i) =>
      i.symptoms?.includes("weakness") &&
      (textHas(i, ["low sugar", "sugar low", "sugar kam", "shaking with hunger", "shaking and sweating", "sweating with weakness", "shooger kam", "hypogly", "شوگر کم", "کمبوڈی"]) ||
        (!!i.hasConditions?.includes("diabetes") && answerIs(i, "weakness_exertion", true, "yes"))),
  },
  {
    key: "urgent.yellow_eyes_jaundice",
    labelEn: "Yellow eyes or skin (jaundice)",
    rationaleEn: "Yellowing of the eyes with dark urine or belly pain needs same-day assessment. Hepatitis and bile problems are common and treatable when caught early.",
    test: (i) =>
      textHas(i, ["yellow eyes", "yellow skin", "peeli aankh", "peela ho", "jund", "jaundice", "یرقان", "پیلی آنکھیں", "پیلا ہونا", "پيليون اکين", "dark urine yellow"]) ||
      (i.symptoms?.includes("stomach_pain") && textHas(i, ["پیلی", "yellowish"])),
  },
  {
    key: "urgent.palpitations_dizziness",
    labelEn: "Racing heart with dizziness",
    rationaleEn: "A racing or irregular heartbeat together with dizziness or near fainting can signal a heart rhythm problem and needs same-day assessment with an ECG.",
    test: (i) =>
      i.symptoms?.includes("palpitations") && (i.symptoms?.includes("dizziness") || i.symptoms?.includes("unconscious")),
  },
  {
    key: "urgent.pregnancy_urinary",
    labelEn: "Urinary infection during pregnancy",
    rationaleEn: "Burning with urination during pregnancy can climb to a kidney infection quickly. Same-day urine testing and safe treatment are advised.",
    test: (i) => !!i.isPregnant && i.symptoms?.includes("burning_urine"),
  },
  {
    key: "urgent.young_child_fever",
    labelEn: "Fever in a child under 3",
    rationaleEn: "Fever of 39°C or more, or fever beyond two days, in a child under 3 years needs same-day examination. Young children hide illness until it is serious.",
    test: (i) =>
      i.symptoms?.includes("fever") &&
      i.age !== null && i.age !== undefined && i.age >= 0.25 && i.age < 3 &&
      ((numAnswer(i, "fever_temp") ?? 0) >= 39 || answerIs(i, "core_duration", "more_3", "more_7")),
  },
];

export function runRedFlagRules(input: RedFlagInput): RedFlagRule[] {
  return RED_FLAG_RULES.filter((r) => safeTest(r, input));
}

export function runUrgentRules(input: RedFlagInput): RedFlagRule[] {
  return URGENT_RULES.filter((r) => safeTest(r, input));
}

function safeTest(rule: RedFlagRule, input: RedFlagInput): boolean {
  try {
    return !!(rule.test(input));
  } catch {
    return false; // a buggy rule must never crash triage
  }
}
