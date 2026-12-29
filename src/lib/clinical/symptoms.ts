// VitalSense — Clinical Symptom Catalog (patient-facing selection)
// Multilingual labels: English, Urdu, Sindhi.
// This catalog is the single source of truth for checklist + body selector +
// follow-up question generation. Version-tagged for clinical audit.

export const SYMPTOM_CATALOG_VERSION = "VS-SYMPT-2026.11-draft1";

export type BodyRegion =
  | "head" | "chest" | "abdomen" | "back" | "arms" | "legs" | "skin" | "general";

export interface SymptomDef {
  id: string;
  nameEn: string;
  nameUr: string;
  nameSd: string;
  category: string;
  region: BodyRegion;
  icon: string; // lucide icon name hint used by UI
}

export const SYMPTOMS: SymptomDef[] = [
  { id: "fever", nameEn: "Fever", nameUr: "بخار", nameSd: "بخار", category: "fever", region: "general", icon: "Thermometer" },
  { id: "headache", nameEn: "Headache", nameUr: "سر درد", nameSd: "سر ڌوڌي", category: "pain", region: "head", icon: "Brain" },
  { id: "cough", nameEn: "Cough", nameUr: "کھانسی", nameSd: "کنگ", category: "respiratory", region: "chest", icon: "Wind" },
  { id: "chest_pain", nameEn: "Chest Pain", nameUr: "سینے میں درد", nameSd: "ککڙ ۾ درد", category: "cardiac", region: "chest", icon: "HeartPulse" },
  { id: "breathing_difficulty", nameEn: "Breathing Difficulty", nameUr: "سانس لینے میں دشواری", nameSd: "ساهہ وٺڻ ۾ ڏکيائي", category: "respiratory", region: "chest", icon: "Lungs" },
  { id: "stomach_pain", nameEn: "Stomach Pain", nameUr: "پیٹ درد", nameSd: "پيٽ درد", category: "gastro", region: "abdomen", icon: "Stomach" },
  { id: "vomiting", nameEn: "Vomiting", nameUr: "قے", nameSd: "اُلٽي", category: "gastro", region: "abdomen", icon: "Droplets" },
  { id: "diarrhea", nameEn: "Diarrhea / Loose Motion", nameUr: "دست", nameSd: "پيٽ ۾ بند", category: "gastro", region: "abdomen", icon: "Toilet" },
  { id: "weakness", nameEn: "Weakness / Fatigue", nameUr: "کمزوری", nameSd: "ڪمزوري", category: "general", region: "general", icon: "BatteryLow" },
  { id: "dizziness", nameEn: "Dizziness", nameUr: "چکر آنا", nameSd: "چڪر اچڻ", category: "neuro", region: "head", icon: "RotateCcw" },
  { id: "body_pain", nameEn: "Body Pain / Aches", nameUr: "جسم درد", nameSd: "جسم درد", category: "pain", region: "general", icon: "PersonStanding" },
  { id: "skin_problem", nameEn: "Skin Problem / Rash", nameUr: "جلد کی مسئلہ / خارش", nameSd: "چمري جو مسئلو", category: "skin", region: "skin", icon: "Scan" },
  { id: "throat_pain", nameEn: "Sore Throat", nameUr: "گلے میں درد", nameSd: "ڪنٽ ۾ درد", category: "respiratory", region: "head", icon: "Mic" },
  { id: "joint_pain", nameEn: "Joint Pain", nameUr: "جوڑوں کا درد", nameSd: "ڳنڍن جو درد", category: "pain", region: "arms", icon: "Bone" },
  { id: "bleeding", nameEn: "Bleeding", nameUr: "خون آنا", nameSd: "لهه اچڻ", category: "emergency", region: "general", icon: "Droplet" },
  { id: "unconscious", nameEn: "Fainting / Unconsciousness", nameUr: "بے ہوشی", nameSd: "بي هوشي", category: "emergency", region: "general", icon: "AlertTriangle" },
  { id: "burning_urine", nameEn: "Burning Urination", nameUr: "پیشاب میں جلن", nameSd: "پيشاب ۾ ساڙ", category: "urinary", region: "abdomen", icon: "FlaskConical" },
  { id: "anxiety", nameEn: "Anxiety / Low Mood", nameUr: "بے چینی / اداسی", nameSd: "بي چيني / اداسي", category: "mental", region: "general", icon: "CloudRain" },
  { id: "eye_problem", nameEn: "Eye Problem", nameUr: "آنکھوں کا مسئلہ", nameSd: "اکين جو مسئلو", category: "ent", region: "head", icon: "Eye" },
  { id: "back_pain", nameEn: "Lower Back Pain", nameUr: "کمر درد", nameSd: "ڪمر درد", category: "pain", region: "back", icon: "Zap" },
  { id: "neck_stiffness", nameEn: "Stiff Neck", nameUr: "گردن اکڑنا", nameSd: "ڳچي اڪڙڻ", category: "pain", region: "head", icon: "Bone" },
  { id: "ear_pain", nameEn: "Ear Pain", nameUr: "کان درد", nameSd: "ڪن درد", category: "ent", region: "head", icon: "Ear" },
  { id: "palpitations", nameEn: "Palpitations (heart racing)", nameUr: "دل کی دھڑکن", nameSd: "دل جي ڌڙڪن", category: "cardiac", region: "chest", icon: "Activity" },
  { id: "constipation", nameEn: "Constipation", nameUr: "قبض", nameSd: "قبض", category: "gastro", region: "abdomen", icon: "Toilet" },
  { id: "appetite_loss", nameEn: "Loss of Appetite", nameUr: "بھوک کم ہونا", nameSd: "بک نه لڳڻ", category: "gastro", region: "abdomen", icon: "UtensilsCrossed" },
  { id: "night_sweats", nameEn: "Night Sweats", nameUr: "رات کے پسینے", nameSd: "رات جا پسينا", category: "general", region: "general", icon: "Moon" },
  { id: "weight_loss", nameEn: "Unintentional Weight Loss", nameUr: "وزن کا کم ہونا", nameSd: "وزن ۾ گهٽتائي", category: "general", region: "general", icon: "TrendingDown" },
  { id: "leg_swelling", nameEn: "Leg Swelling", nameUr: "ٹانگوں میں سوجن", nameSd: "ٽنگن ۾ سوڄ", category: "general", region: "legs", icon: "Footprints" },
  { id: "numbness", nameEn: "Numbness / Tingling", nameUr: "سن ہونا / جھن جھناہٹ", nameSd: "سن هُجڻ", category: "neuro", region: "general", icon: "Hand" },
  { id: "other", nameEn: "Other Symptoms", nameUr: "دیگر علامات", nameSd: "ٻيون علامتون", category: "general", region: "general", icon: "CircleHelp" },
];

export const symptomById = (id: string) => SYMPTOMS.find((s) => s.id === id);

// Clinically conflicting symptom pairs. When a patient picks one side, the
// opposite side is gently removed with a friendly explanation (the patient can
// always re-add it if things truly alternate, e.g. IBS). Deliberately tiny:
// only rock solid contradictions belong here. Co occurring symptoms (like
// vomiting with constipation, which can mean obstruction) must never be blocked.
export const CONFLICT_PAIRS: [string, string][] = [
  ["diarrhea", "constipation"],
];

export function conflictFor(id: string): string | null {
  for (const [a, b] of CONFLICT_PAIRS) {
    if (a === id) return b;
    if (b === id) return a;
  }
  return null;
}

// Body regions shown in the interactive body selector, mapped to suggested symptoms.
export const REGION_SYMPTOMS: Record<BodyRegion, string[]> = {
  head: ["headache", "dizziness", "throat_pain", "ear_pain", "neck_stiffness", "eye_problem"],
  chest: ["chest_pain", "breathing_difficulty", "cough", "palpitations"],
  abdomen: ["stomach_pain", "vomiting", "diarrhea", "constipation", "burning_urine", "appetite_loss"],
  back: ["back_pain", "body_pain", "joint_pain"],
  arms: ["joint_pain", "body_pain", "weakness", "numbness"],
  legs: ["joint_pain", "body_pain", "leg_swelling", "weakness"],
  skin: ["skin_problem"],
  general: ["fever", "weakness", "anxiety", "night_sweats", "weight_loss", "numbness", "bleeding", "unconscious", "other"],
};

// Keyword patterns used by the extraction normalizer (en + roman ur + urdu/sindhi script).
// These only map to catalog symptoms — they never create clinical conclusions.
export const SYMPTOM_KEYWORDS: Record<string, string[]> = {
  fever: ["fever", "bukhar", "bukhaar", "بخار", "temperature", "hot body", "تپ"],
  headache: ["headache", "head ache", "sir dard", "sardard", "سر درد", "migraine", "سردرد"],
  cough: ["cough", "khansi", "khaansi", "کھانسی", "کنگ"],
  chest_pain: ["chest pain", "seenay", "seene mein dard", "سینے میں درد", "heart pain", "دل کا درد", "ککڙ ۾ درد"],
  breathing_difficulty: ["breathing", "breathless", "saans", "saans lene", "سانس", "ساهہ", "wheeze", "suffocat"],
  stomach_pain: ["stomach", "pet dard", "پیٹ درد", "abdominal", "پیٹ", "پيٽ", "gastric", "tummy"],
  vomiting: ["vomit", "qay", "ulti", "قے", "nausea", "matli", "اُلٽي"],
  diarrhea: ["diarrhea", "diarrhoea", "dast", "loose motion", "دست", "پاخانہ"],
  weakness: ["weak", "weakness", "kamzori", "کمزوری", "fatigue", "tired", "thak", "لاسيت"],
  dizziness: ["dizzy", "dizziness", "chakkar", "چکر", "lightheaded", "چڪر"],
  body_pain: ["body pain", "jism dard", "جسم درد", "ache", "muscle pain", "dard e jism"],
  skin_problem: ["rash", "khujli", "itch", "خارش", "skin", "چمڑا", "چمري", "boil", "dana"],
  throat_pain: ["throat", "gala", "galey", "گلے", "sore throat", "ڪنٽ"],
  joint_pain: ["joint", "jor", "جوڑ", "arthritis", "knee pain", "ڳنڍن"],
  bleeding: ["bleeding", "khoon", "خون", "blood", "لهه"],
  unconscious: ["faint", "unconscious", "behosh", "بے ہوش", "passed out", "collapse", "بي هوش"],
  burning_urine: ["urine", "peshab", "پیشاب", "burning urine", "جلن", "پيشاب"],
  anxiety: ["anxiety", "depress", "ghabrahat", "بے چینی", "tension", "اداسی", "panic", "بي چيني"],
  eye_problem: ["eye", "aankh", "آنکھ", "اکين", "vision", "nazla ankh"],
  back_pain: ["back pain", "kamar dard", "کمر درد", "کمر", "lower back", "ڪمر"],
  neck_stiffness: ["stiff neck", "gardan akar", "گردن اکڑ", "gardan", "گردن", "ڳچي", "neck pain"],
  ear_pain: ["ear pain", "kaan dard", "کان درد", "کان", "ear", "ڪن"],
  palpitations: ["palpitation", "dharkan", "دھڑکن", "heart racing", "دل تیز", "dharkan tez", "fluttering heart"],
  constipation: ["constipation", "qabz", "قبض", "not passing stool", "hard stool"],
  appetite_loss: ["appetite", "bhook", "بھوک", "بک", "no hunger", "food not feeling"],
  night_sweats: ["night sweat", "رات", "پسینہ", "pasina", "راتوں", "پسينو"],
  weight_loss: ["weight loss", "wazan kami", "وزن کم", "وزن گھٹ", "losing weight"],
  leg_swelling: ["swelling", "sojan", "سوجن", "waram", "ورم", "soojan", "پیر سوج"],
  numbness: ["numb", "sunn", "سن ہونا", "tingling", "jhanjhanahat", "جھن جھناہٹ", "sunn hona"],
  other: [],
};

// Common Urdu helpers (used by UI, kept near catalog for review)
export const URDU_COMMON = {
  none: "کوئی نہیں",
  yes: "ہاں",
  no: "نہیں",
};
