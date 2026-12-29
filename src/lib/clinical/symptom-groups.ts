// VitalSense — Symptom category groups (patient-facing browser)
// Presentation layer only: every symptom id below must exist in SYMPTOMS
// (symptoms.ts). Each symptom appears in exactly one group, so the clinical
// engine (questions / redflags / triage) receives the same ids as before.
// Grouping follows the catalog's own `region` field, kept clinically honest:
// fever stays under whole body, bleeding/fainting are flagged as urgent.

export interface SymptomGroupDef {
  id: string;
  nameEn: string;
  nameUr: string;
  nameSd: string;
  descEn: string;
  descUr: string;
  descSd: string;
  icon: string;   // resolved to a lucide component in the UI
  tint: string;   // gradient classes for the big colorful tile
  symptoms: string[];
  urgent?: boolean;
}

export const SYMPTOM_GROUPS: SymptomGroupDef[] = [
  {
    id: "head-neck",
    icon: "Brain",
    tint: "from-violet-100 to-white text-violet-600 dark:from-violet-500/20 dark:to-violet-500/5 dark:text-violet-300",
    nameEn: "Head & Neck", nameUr: "سر اور گردن", nameSd: "مندو ۽ ڳچي",
    descEn: "Headache, dizziness, stiff neck", descUr: "سر درد، چکر آنا، گردن اکڑنا", descSd: "سر ڌوڌي، چڪر اچڻ، ڳچي اڪڙڻ",
    symptoms: ["headache", "dizziness", "neck_stiffness"],
  },
  {
    id: "eyes-ears-throat",
    icon: "Ear",
    tint: "from-sky-100 to-white text-sky-600 dark:from-sky-500/20 dark:to-sky-500/5 dark:text-sky-300",
    nameEn: "Eyes, Ears & Throat", nameUr: "آنکھیں، کان اور گلے", nameSd: "اکين، ڪن ۽ ڪنٽ",
    descEn: "Eyes, ears and throat trouble", descUr: "آنکھ، کان اور گلے کی تکلیف", descSd: "اکين، ڪن ۽ ڪنٽ جي تڪليف",
    symptoms: ["eye_problem", "ear_pain", "throat_pain"],
  },
  {
    id: "chest-breathing",
    icon: "HeartPulse",
    tint: "from-rose-100 to-white text-rose-600 dark:from-rose-500/20 dark:to-rose-500/5 dark:text-rose-300",
    nameEn: "Chest & Breathing", nameUr: "سینہ اور سانس", nameSd: "ککڙ ۽ ساهہ",
    descEn: "Cough, breathing, chest pain", descUr: "کھانسی، سانس اور سینے کا درد", descSd: "کنگ، ساهہ ۽ ککڙ ۾ درد",
    symptoms: ["cough", "breathing_difficulty", "chest_pain", "palpitations"],
  },
  {
    id: "stomach-urinary",
    icon: "Stomach",
    tint: "from-amber-100 to-white text-amber-600 dark:from-amber-500/20 dark:to-amber-500/5 dark:text-amber-300",
    nameEn: "Stomach & Urinary", nameUr: "پیٹ اور پیشاب", nameSd: "پيٽ ۽ پيشاب",
    descEn: "Pain, vomiting, digestion, urine", descUr: "درد، قے، ہاضمہ اور پیشاب", descSd: "درد، اُلٽي، هاضمو ۽ پيشاب",
    symptoms: ["stomach_pain", "vomiting", "diarrhea", "constipation", "appetite_loss", "burning_urine"],
  },
  {
    id: "bones-muscles",
    icon: "Bone",
    tint: "from-emerald-100 to-white text-emerald-600 dark:from-emerald-500/20 dark:to-emerald-500/5 dark:text-emerald-300",
    nameEn: "Bones & Muscles", nameUr: "ہڈیاں اور پٹھے", nameSd: "هڏيون ۽ پٽيون",
    descEn: "Joints, back and body pain", descUr: "جوڑوں، کمر اور جسم کا درد", descSd: "ڳنڍن، ڪمر ۽ جسم جو درد",
    symptoms: ["joint_pain", "back_pain", "body_pain"],
  },
  {
    id: "skin-swelling",
    icon: "Scan",
    tint: "from-fuchsia-100 to-white text-fuchsia-600 dark:from-fuchsia-500/20 dark:to-fuchsia-500/5 dark:text-fuchsia-300",
    nameEn: "Skin & Swelling", nameUr: "جلد اور سوجن", nameSd: "چمڙي ۽ سوڄ",
    descEn: "Rash, itching or swelling", descUr: "خارش، دانے یا سوجن", descSd: "خارش، داڻا يا سوڄ",
    symptoms: ["skin_problem", "leg_swelling"],
  },
  {
    id: "whole-body",
    icon: "Thermometer",
    tint: "from-teal-100 to-white text-[#087F8C] dark:from-teal-500/20 dark:to-teal-500/5 dark:text-teal-300",
    nameEn: "Whole Body & General", nameUr: "پورا جسم / عمومی", nameSd: "سارو جسم / عام",
    descEn: "Fever, weakness and more", descUr: "بخار، کمزوری اور دیگر", descSd: "بخار، ڪمزوري ۽ ٻيا",
    symptoms: ["fever", "weakness", "numbness", "night_sweats", "weight_loss", "anxiety", "other"],
  },
  {
    id: "urgent",
    icon: "Siren",
    tint: "from-red-100 to-white text-red-600 dark:from-red-500/20 dark:to-red-500/5 dark:text-red-300",
    nameEn: "Serious Signs", nameUr: "خطرے کی علامات", nameSd: "خطر جي علامتون",
    descEn: "Bleeding or fainting — help fast", descUr: "خون یا بے ہوشی — فوری مدد", descSd: "لهه يا بي هوشي — فوري مدد",
    symptoms: ["bleeding", "unconscious"],
    urgent: true,
  },
];

export const symptomGroupById = (id: string) => SYMPTOM_GROUPS.find((g) => g.id === id);
