// VitalSense, Follow-up Question Bank (dynamic questionnaire engine)
// Versioned, clinician-reviewable. Questions are selected dynamically based on
// reported symptoms. RED-FLAG questions are marked trigger:"emergency", their
// answers feed directly into the deterministic red-flag engine.
// Question bank version: VS-QUESTIONS-2026.11-draft1

export const QUESTION_BANK_VERSION = "VS-QUESTIONS-2026.12-draft2";

export type QuestionType = "boolean" | "choice" | "multi" | "number" | "text";

export interface QuestionOption {
  value: string;
  en: string;
  ur: string;
  sd: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  en: string;
  ur: string;
  sd: string;
  options?: QuestionOption[];
  unit?: { en: string; ur: string; sd: string };
  min?: number;
  max?: number;
  trigger?: "emergency" | "urgent"; // answer paths feeding safety rules
  optional?: boolean;
}

const yn = (): QuestionOption[] => [
  { value: "yes", en: "Yes", ur: "ہاں", sd: "ها" },
  { value: "no", en: "No", ur: "نہیں", sd: "نه" },
];

const O = (value: string, en: string, ur: string, sd: string): QuestionOption => ({ value, en, ur, sd });

// ── Core (asked once for every screening) ─────────────────────────────────────

export const CORE_QUESTIONS: Question[] = [
  {
    id: "core_duration",
    type: "choice",
    en: "How long have you had these problems?",
    ur: "یہ تکلیفیں کب سے ہیں؟",
    sd: "هي تڪليفون ڪڏهن کان آهن؟",
    options: [
      O("today", "Started today", "آج سے", "اڄ کان"),
      O("1_2", "1 to 2 days", "1 to 2 دن", "1 to 2 ڏينهن"),
      O("2_3", "2 to 3 days", "2 to 3 دن", "2 to 3 ڏينهن"),
      O("more_3", "More than 3 days", "3 دن سے زیادہ", "3 ڏينهن کان وڌيڪ"),
      O("more_7", "More than a week", "ہفتے سے زیادہ", "هفتي کان وڌيڪ"),
    ],
  },
  {
    id: "core_severity",
    type: "number",
    en: "Overall, how bad does it feel? (1 = very mild, 10 = unbearable)",
    ur: "مجموعی طور پر تکلیف کتنی ہے؟ (1 = ہلکی، 10 = برداشت سے باہر)",
    sd: "ڪل طور تي تڪليف ڪيتري آهي؟ (1 = هلڪي، 10 = سهڻ کان ٻاهر)",
    min: 1,
    max: 10,
  },
  {
    id: "core_onset",
    type: "choice",
    en: "How did it start?",
    ur: "شروعات کیسی ہوئی؟",
    sd: "شروعات ڪيئن ٿي؟",
    options: [
      O("sudden", "Suddenly", "اچانک", "اوچتو"),
      O("gradual", "Gradually", "آہستہ آہستہ", "آهستي آهستي"),
    ],
  },
  {
    id: "core_progress",
    type: "choice",
    en: "Is it getting better, staying the same, or getting worse?",
    ur: "کیا بہتر ہو رہا ہے، ویسا ہی ہے، یا بگڑ رہا ہے؟",
    sd: "ڇا بهتر ٿي رهيو آهي، ساڳيو آهي، يا وڌي رهيو آهي؟",
    options: [
      O("improving", "Improving", "بہتر ہو رہا ہے", "بهتر ٿي رهيو آهي"),
      O("unchanged", "Same", "ویسا ہی", "ساڳيو"),
      O("worsening", "Getting worse", "بگڑ رہا ہے", "وڌي رهيو آهي"),
    ],
  },
];

// ── Context (medical background) ──────────────────────────────────────────────

export const CONTEXT_QUESTIONS: Question[] = [
  {
    id: "ctx_conditions",
    type: "multi",
    en: "Do you have any of these long-term conditions?",
    ur: "کیا آپ کو ان میں سے کوئی دائمی بیماری ہے؟",
    sd: "ڇا اوھان کولھن ھي مان ڪا دائمي بيماري آهي؟",
    options: [
      O("diabetes", "Diabetes", "ذیابیطس", "شوگري"),
      O("hypertension", "High blood pressure", "بلڈ پریشر", "بلڊ پريشر"),
      O("heart_disease", "Heart disease", "دل کی بیماری", "دل جي بيماري"),
      O("asthma_copd", "Asthma / lung disease", "دمہ / پھیپھڑے", "دمو / ڦڦڙ"),
      O("kidney_disease", "Kidney disease", "گردے کی بیماری", "گرڊي جي بيماري"),
      O("liver_disease", "Liver disease", "جگر کی بیماری", "جگر جي بيماري"),
      O("none", "None of these", "ان میں سے کوئی نہیں", "ان مان ڪا به نه"),
    ],
    optional: true,
  },
  {
    id: "ctx_allergies",
    type: "text",
    en: "Any allergies to medicines or foods? (write 'none' if no)",
    ur: "دواؤں یا کھانے سے کوئی الرجی؟ (نہ ہو تو 'none' لکھیں)",
    sd: "دوائن يا کاڌي کان ڪا الرجي؟ (نه هجي ته 'none' لکو)",
    optional: true,
  },
  {
    id: "ctx_medications",
    type: "text",
    en: "Any medicines you take regularly? (write 'none' if no)",
    ur: "کوئی باقاعدہ دوائیں؟ (نہ ہو تو 'none' لکھیں)",
    sd: "ڪا باقاعده دوائون؟ (نه هجي ته 'none' لکو)",
    optional: true,
  },
  {
    id: "ctx_pregnant",
    type: "boolean",
    en: "Are you pregnant or possibly pregnant?",
    ur: "کیا آپ حاملہ ہیں یا ہونے کا امکان ہے؟",
    sd: "ڇا اوھان حاملہ آھيو يا ٿيڻ جو امڪان آهي؟",
    optional: true,
  },
];

// ── Per-symptom questions ─────────────────────────────────────────────────────

export const SYMPTOM_QUESTIONS: Record<string, Question[]> = {
  fever: [
    { id: "fever_temp", type: "number", en: "Highest temperature you measured (°C)? Write 0 if not measured.", ur: "زیادہ سے زیادہ ناپا گیا درجہ حرارت (°C)؟ نہ ناپا ہو تو 0 لکھیں۔", sd: "وڌ ۾ وڌ ماپيل حرارت (°C)؟ نه ماپيو هجي ته 0 لکو۔", min: 0, max: 45, optional: true },
    { id: "fever_pattern", type: "choice", en: "Fever pattern?", ur: "بخار کس طرح رہتا ہے؟", sd: "بخار ڪيئن رهندو آهي؟", options: [O("continuous", "Stays all day", "دن بھر رہتا ہے", "ڏينهن ۾ رهندو آهي"), O("on_off", "Comes and goes", "آتا جاتا ہے", "اچي وڃي ٿو")] },
    { id: "fever_rash", type: "boolean", en: "Any rash on the skin with fever?", ur: "بخار کے ساتھ جلد پر دانے؟", sd: "بخار سان گڏ چمري تي داڻا؟", trigger: "urgent" },
    { id: "fever_bleeding_gums", type: "boolean", en: "Bleeding from gums or nose?", ur: "مسوڑوں یا ناک سے خون؟", sd: "مساڙهن يا نڪ کان لهه؟", trigger: "urgent" },
    { id: "fever_stiff_neck", type: "boolean", en: "Is the neck stiff (hard to bend head forward)?", ur: "گردن اکڑی ہوئی ہے؟ (سر جھکانا مشکل)", sd: "گردن سخت آهي؟ (مٿو جهڪائڻ ڏکيو)", trigger: "emergency" },
    { id: "fever_confusion", type: "boolean", en: "Any confusion or unusual drowsiness with fever?", ur: "بخار کے ساتھ بے چینی یا غیر معمولی اونگھ؟", sd: "بخار سان گڏ ڦٽي يا غير معمولي اونهو؟", trigger: "emergency" },
  ],
  headache: [
    { id: "headache_location", type: "choice", en: "Where is the headache?", ur: "سر درد کہاں ہے؟", sd: "سر ڌوڌي ڪٿي آهي؟", options: [O("front", "Front / forehead", "پیشانی", "پيشاڻي"), O("side", "One side", "ایک طرف", "ھڪ پاسي"), O("all_over", "Whole head", "پورا سر", "پورو سر"), O("back", "Back of head", "سر کے پیچھے", "سر جي پوئتي")] },
    { id: "headache_severity_num", type: "number", en: "Headache pain 1 to 10?", ur: "سر درد 1 تا 10؟", sd: "سر درد 1 تا 10؟", min: 1, max: 10 },
    { id: "headache_worst_ever", type: "boolean", en: "Is this the sudden worst headache of your life?", ur: "کیا یہ زندگی کا اچانک سب سے شدید سر درد ہے؟", sd: "ڇا هي زندگي جو اوچتو سڀ کان وڏو سر درد آهي؟", trigger: "emergency" },
    { id: "headache_vision", type: "boolean", en: "Any blurred vision or seeing halos?", ur: "دھندلا نظر یا روشنی کے حلقے؟", sd: "ڌنڌل نظر يا روشني جا حلقا؟", trigger: "urgent" },
    { id: "headache_after_injury", type: "boolean", en: "Did it start after a head injury?", ur: "کیا سر کی چوٹ کے بعد شروع ہوا؟", sd: "ڇا سر جي زخم کان پوءِ شروع ٿيو؟", trigger: "urgent" },
  ],
  cough: [
    { id: "cough_type", type: "choice", en: "Type of cough?", ur: "کھانسی کی قسم؟", sd: "کنگ جي قسم؟", options: [O("dry", "Dry (no phlegm)", "خشک", "سڪل"), O("wet", "With phlegm", "بلغم کے ساتھ", "بلغم سان گڏ"), O("blood", "With blood", "خون کے ساتھ", "لهه سان گڏ")] },
    { id: "cough_duration", type: "choice", en: "How long have you been coughing?", ur: "کھانسی کب سے ہے؟", sd: "کنگ ڪڏهن کان آهي؟", options: [O("few_days", "A few days", "چند دن", "ڪجهه ڏينهن"), O("weeks", "Weeks", "ہفتوں سے", "هفتن کان"), O("months", "More than a month", "مہینے سے زیادہ", "مهيني کان وڌيڪ")] },
    { id: "cough_fever", type: "boolean", en: "Fever with the cough?", ur: "کھانسی کے ساتھ بخار؟", sd: "کنگ سان گڏ بخار؟" },
    { id: "cough_weight_loss", type: "boolean", en: "Unexplained weight loss or night sweats?", ur: "وزن میں غیر واضح کمی یا رات کا پسینہ؟", sd: "وزن ۾ غير واضح گهٽتائي يا رات جو پسينو؟", trigger: "urgent" },
  ],
  chest_pain: [
    { id: "chest_pain_type", type: "choice", en: "What does the chest pain feel like?", ur: "سینے کا درد کیسا لگتا ہے؟", sd: "ککڙ جو درد ڪيئن لڳندو آهي؟", options: [O("pressure", "Pressure / heaviness", "بوجھ / دباؤ", " heaviness"), O("sharp", "Sharp / stabbing", "چبھتا ہوا", "ڇنڀڙيندڙ"), O("burning", "Burning", "جلن", "ساڙ"), O("muscle", "Like muscle strain, worse on movement", "جیسے پٹھے کھنچے ہوں، حرکت سے بڑھے", "پٽن جي ڇڪ جهڙو")] },
    { id: "chest_pain_radiates", type: "boolean", en: "Does the pain spread to the arm, jaw, neck or back?", ur: "کیا درد بازو، جبڑے، گردن یا کمر تک جاتا ہے؟", sd: "ڇا درد ٻانهن، جبڙي، گردن يا ڪمر ڏانهن ويندو آهي؟", trigger: "emergency" },
    { id: "chest_pain_sweating", type: "boolean", en: "Sweating, nausea or vomiting with the pain?", ur: "درد کے ساتھ پسینہ، متلی یا قے؟", sd: "درد سان گڏ پسينو، متلي يا اُلٽي؟", trigger: "emergency" },
    { id: "chest_pain_severity_num", type: "number", en: "Chest pain 1 to 10 right now?", ur: "اس وقت سینے کا درد 1 تا 10؟", sd: "هن وقت ککڙ جو درد 1 کان 10؟", min: 1, max: 10 },
    { id: "chest_pain_exertion", type: "boolean", en: "Does it come on when walking or climbing stairs?", ur: "کیا چلنے یا سیڑھی چڑھنے پر ہوتا ہے؟", sd: "ڇا هلت يا سيڙهيون چڙهڻ تي ٿيندو آهي؟", trigger: "urgent" },
  ],
  breathing_difficulty: [
    { id: "breathing_severity", type: "choice", en: "How severe is the breathing problem?", ur: "سانس کی دشواری کتنی ہے؟", sd: "ساهہ جي ڏکيائي ڪيتري آهي؟", options: [O("mild", "Mild, only on heavy activity", "ہلکی, صرف زیادہ محنت پر", "هلڪي, رڳو وڏي محنت تي"), O("moderate", "Moderate, on normal walking", "درمیانی, عام چلنے پر", "درميانتي, عام هلت تي"), O("severe", "Severe, even sitting still", "شدید, بیٹھے بیٹھے بھی", "شديد, ويٺل به"), O("very_severe", "Very severe, gasping", "بہت شدید, ہانپتے ہوئے", "بلڪل شديد, هانپندي")] },
    { id: "breathing_speaking", type: "choice", en: "Can you complete a full sentence in one breath?", ur: "کیا ایک سانس میں مکمل جملہ بول سکتے ہیں؟", sd: "ڇا ھڪ ساهہ ۾ مڪمل جملي بچاري سگهو ٿا؟", options: [O("full", "Yes, easily", "ہاں، آسانی سے", "ها، آرام سے"), O("few_words", "Only a few words", "صرف چند الفاظ", "رڳو ٿورا لفظ"), O("cannot_speak", "Cannot speak due to breathlessness", "سانس کی وجہ سے نہیں بول سکتا", "ساهه جي ڪري نه ٿو بچاري")] },
    { id: "breathing_at_rest", type: "boolean", en: "Is it present even when resting?", ur: "کیا آرام کرتے وقت بھی ہے؟", sd: "ڇا آرام وقت به آهي؟", trigger: "urgent" },
    { id: "breathing_history", type: "boolean", en: "Do you have asthma or any lung disease?", ur: "کیا دمہ یا پھیپھڑوں کی بیماری ہے؟", sd: "ڇا دمو يا ڦڦڙن جي بيماري آهي؟" },
  ],
  stomach_pain: [
    { id: "stomach_location", type: "choice", en: "Where is the stomach pain mainly?", ur: "پیٹ درد زیادہ تر کہاں ہے؟", sd: "پيٽ درد گھڻو ڪري ڪٿي آهي؟", options: [O("upper", "Upper abdomen", "اوپری حصہ", "مٿيون حصو"), O("around_navel", "Around the navel", "ناف کے گرد", "ناف جي چوڌاري"), O("right_lower", "Lower right side", "دائیں نچلی طرف", "ساڄي ھيٺيون پاسي"), O("left_lower", "Lower left side", "بائیں نچلی طرف", "کاٻي ھيٺيون پاسي"), O("all_over", "All over / cramps", "پورے پیٹ / مرڑیا", "پورو پيٽ / مڙيا")] },
    { id: "stomach_severity_num", type: "number", en: "Stomach pain 1 to 10?", ur: "پیٹ درد 1 تا 10؟", sd: "پيٽ درد 1 کان 10؟", min: 1, max: 10 },
    { id: "gastro_blood_stool", type: "boolean", en: "Any blood in stool or black stool?", ur: "پاخانے میں خون یا کالا پاخانہ؟", sd: "پاخان ۾ لهه يا ڪارو پاخان؟", trigger: "urgent" },
    { id: "stomach_bloated", type: "boolean", en: "Stomach bloated or hard?", ur: "پیٹ پھولا یا سخت ہے؟", sd: "پيٽ ڀريل يا سخت آهي؟" },
  ],
  vomiting: [
    { id: "vomiting_times", type: "choice", en: "How many times have you vomited in 24 hours?", ur: "24 گھنٹوں میں کتنی بار قے ہوئی؟", sd: "24 ڪلاڪن ۾ ڪيترنيون اُلٽي ٿي؟", options: [O("1_2", "1 to 2 times", "1 to 2 بار", "1 to 2 ڀيرا"), O("3_5", "3 to 5 times", "3 to 5 بار", "3 to 5 ڀيرا"), O("more_5", "More than 5 times", "5 سے زیادہ", "5 کان وڌيڪ")] },
    { id: "vomiting_keep_fluids", type: "boolean", en: "Can you keep water or fluids down?", ur: "کیا پانی رک پاتے ہیں؟", sd: "ڇا پاني هيٺ رکي سگهو ٿا؟" },
    { id: "vomiting_blood", type: "boolean", en: "Any blood or coffee-colored material in vomit?", ur: "قے میں خون یا کافی جیسا رنگ؟", sd: "اُلٽي ۾ لهه يا ڪافي جهڙو رنگ؟", trigger: "emergency" },
    { id: "vomiting_diarrhea", type: "boolean", en: "Loose motions with vomiting?", ur: "قے کے ساتھ دست؟", sd: "اُلٽي سان گڏ پاخان؟" },
  ],
  diarrhea: [
    { id: "diarrhea_times_day", type: "choice", en: "How many loose motions per day?", ur: "دن میں کتنی بار دست؟", sd: "ڏينهن ۾ ڪيترائي ڀيرا؟", options: [O("3_4", "3 to 4", "3 to 4", "3 to 4"), O("5_8", "5 to 8", "5 to 8", "5 to 8"), O("more_8", "More than 8", "8 سے زیادہ", "8 کان وڌيڪ")] },
    { id: "diarrhea_blood", type: "boolean", en: "Blood or mucus in stool?", ur: "پاخانے میں خون یا بلغم؟", sd: "پاخان ۾ لهه يا بلغم؟", trigger: "urgent" },
    { id: "diarrhea_days", type: "choice", en: "For how many days?", ur: "کتنے دن سے؟", sd: "ڪيترن ڏينهن کان؟", options: [O("1", "1 day", "1 دن", "1 ڏينهن"), O("2_3", "2 to 3 days", "2 to 3 دن", "2 to 3 ڏينهن"), O("more_3", "More than 3 days", "3 دن سے زیادہ", "3 ڏينهن کان وڌيڪ")] },
  ],
  weakness: [
    { id: "weakness_one_side", type: "boolean", en: "Is the weakness on one side of the body (arm or leg)?", ur: "کیا کمزوری جسم کے ایک طرف ہے؟", sd: "ڇا ڪمزوري جسم جي ھڪ پاسي آهي؟", trigger: "emergency" },
    { id: "weakness_exertion", type: "boolean", en: "Do you feel breathless or get palpitations on light activity, like walking to the market?", ur: "ہلکی محنت پر، جیسے بازار جانے پر، سانس پھولتا ہے یا دل تیز ہوتا ہے؟", sd: "هلڪي محنت تي، جهڙوڪ بازار وڃڻ تي، ساهه پُٽڻ يا دل تيز ٿيندو آهي؟", trigger: "urgent" },
    { id: "weakness_thirst", type: "boolean", en: "Feeling very thirsty and passing urine often, especially at night?", ur: "بہت پیاس لگتی ہے اور پیشاب بار بار آتا ہے، خاص طور پر رات کو؟", sd: "ڀاڻي پياس لڳندو آهي ۽ پيشاب بار بار اچي ٿو، خاص طور تي رات ۾؟", trigger: "urgent" },
    { id: "weakness_appetite", type: "boolean", en: "Poor appetite or weight loss with weakness?", ur: "بھوک کم یا وزن کی کمی؟", sd: "بھوک گهٽ يا وزن گهٽ؟", trigger: "urgent" },
    { id: "weakness_duration", type: "choice", en: "For how long have you felt weak?", ur: "کمزوری کب سے ہے؟", sd: "ڪمزوري ڪڏهن کان آهي؟", optional: true, options: [O("few_days", "A few days", "چند دن", "ڪجهه ڏينهن"), O("weeks", "1 to 2 weeks", "1 سے 2 ہفتے", "1 کان 2 هفتا"), O("month", "2 to 4 weeks", "2 سے 4 ہفتے", "2 کان 4 هفتا"), O("more_month", "More than a month", "مہینے سے زیادہ", "مهيني کان وڌيڪ")] },
    { id: "weakness_sleep", type: "choice", en: "How is your sleep lately?", ur: "حالیہ نیند کیسی ہے؟", sd: "تازي ننڌ ڪيئن آهي؟", optional: true, options: [O("normal", "Sleeping fine", "نیند ٹھیک ہے", "ننڌ ٺيڪ آهي"), O("poor", "Hard to fall or stay asleep", "نیند نہیں آ رہی یا جلدی ٹوٹتی ہے", "ننڌ نه اچي رهي آهي يا جلدي ٽٽي ٿي"), O("snoring", "Someone says I snore loudly or gasp in sleep", "کہتے ہیں میں زور سے خراٹے لیتا ہوں یا نیند میں دم روک دیتا ہوں", "چوندا آهن ته زور سان خراٽا وڌيان يا ننڌ ۾ ساه روڪ")] },
  ],
  dizziness: [
    { id: "dizziness_when", type: "choice", en: "When does dizziness happen?", ur: "چکر کب آتے ہیں؟", sd: "چڪر ڪڏهن اچن ٿا؟", options: [O("standing", "On standing up quickly", "اچانک کھڑے ہونے پر", "اوچتو بيهڻ تي"), O("all_time", "All the time", "ہر وقت", "هر وقت"), O("spinning", "Room spins (vertigo)", "کمرہ گھومتا ہے", "ڪمرہ ڦِري ٿو")] },
    { id: "dizziness_fall", type: "boolean", en: "Have you fallen or almost fallen?", ur: "کیا گر گئے یا گرنے لگے؟", sd: "ڇا ڪري پيا يا ڪرڻ لڳا؟", trigger: "urgent" },
  ],
  body_pain: [
    { id: "body_pain_location", type: "multi", en: "Which areas hurt?", ur: "کہاں درد ہے؟", sd: "ڪٿي درد آهي؟", options: [O("back", "Back", "کمر", "ڪمر"), O("shoulders", "Shoulders", "کندھے", "کندھون"), O("legs", "Legs", "ٹانگیں", "ٽنگون"), O("arms", "Arms", "بازو", "ٻانهون"), O("whole", "Whole body", "پورا جسم", "پورو جسم")] },
    { id: "body_pain_fever", type: "boolean", en: "Fever with body pain?", ur: "جسم درد کے ساتھ بخار؟", sd: "جسم درد سان گڏ بخار؟" },
  ],
  skin_problem: [
    { id: "skin_rash_type", type: "choice", en: "What does it look like?", ur: "کیسا دکھتا ہے؟", sd: "ڪيئن نظر اچي ٿو؟", options: [O("red_spots", "Red spots", "سرخ دھبے", "لاڀ داڻا"), O("itchy_bumps", "Itchy bumps", "خارش والے دانے", "خارش وارا داڻا"), O("blister", "Blisters / pus", "پھبلے / مَس", "ڦڦڙ / مس"), O("patch", "Dry patch", "خشک دھبہ", "سڪل داغ")] },
    { id: "skin_spreading", type: "boolean", en: "Is it spreading fast?", ur: "کیا تیزی سے پھیل رہا ہے؟", sd: "ڇا تيزي سان وڌي رهيو آهي؟", trigger: "urgent" },
    { id: "skin_fever", type: "boolean", en: "Fever with the rash?", ur: "دانونے کے ساتھ بخار؟", sd: "داڻن سان گڏ بخار؟", trigger: "urgent" },
  ],
  burning_urine: [
    { id: "urinary_frequency", type: "boolean", en: "Passing urine very often?", ur: "پیشاب بار بار آتا ہے؟", sd: "پيشاب بار بار اچي ٿو؟" },
    { id: "urinary_blood", type: "boolean", en: "Blood or cloudiness in urine?", ur: "پیشاب میں خون یا بادامہ؟", sd: "پيشاب ۾ لهه يا اَبدار؟", trigger: "urgent" },
    { id: "urinary_back_pain", type: "boolean", en: "Pain in the side or lower back?", ur: "پہلو یا کمر کے نیچے درد؟", sd: "پاسي يا ڪمر جي هيٺ درد؟", trigger: "urgent" },
    { id: "urinary_fever", type: "boolean", en: "Fever with these urinary symptoms?", ur: "پیشاب کی تکلیف کے ساتھ بخار؟", sd: "پيشاب جي تڪليف سان گڏ بخار؟", trigger: "urgent" },
  ],
  anxiety: [
    { id: "mental_self_harm", type: "boolean", en: "Are you having thoughts of harming yourself?", ur: "کیا خود کو نقصان پہنچانے کے خیالات آ رہے ہیں؟", sd: "ڇا پاڻ کي ڏک پهچائڻ جا خيال اچي رهيا آهن؟", trigger: "emergency" },
    { id: "anxiety_sleep", type: "choice", en: "How is your sleep?", ur: "نیند کیسی ہے؟", sd: "ننڌ ڪيئن آهي؟", options: [O("normal", "Normal", "عام", "عام"), O("difficult", "Difficulty sleeping", "نیند مشکل", "ننڌ ڏکي"), O("too_much", "Sleeping too much", "زیادہ سو رہا ہوں", "گھڻو سهجو ٿو")] },
    { id: "anxiety_function", type: "boolean", en: "Is it affecting your daily work or family life?", ur: "کیا روزمرہ کام یا گھر پر اثر ڈال رہی ہے؟", sd: "ڇا روزمرهه ڪم يا گهر تي اثر پوي ٿو؟", optional: true },
  ],
  bleeding: [
    { id: "bleeding_source", type: "choice", en: "Where is the bleeding from?", ur: "خون کہاں سے آ رہا ہے؟", sd: "لهه ڪٿي کان اچي رهيو آهي؟", options: [O("wound", "A cut / wound", "زخم سے", "زخم کان"), O("nose", "Nose", "ناک", "نَڪ"), O("gums", "Gums / mouth", "مسوڑے", "مساڙهہ"), O("other_site", "Other site", "دیگر جگہ", "ٻي جاء")] },
    { id: "bleeding_amount", type: "choice", en: "How heavy is it?", ur: "خون کتنا ہے؟", sd: "لهه ڪيتري آهي؟", options: [O("light", "Light / drops", "ہلکا", "هلڪي"), O("moderate", "Moderate, soaking cloth", "درمیانہ", "درميانتي"), O("heavy", "Heavy / flowing", "شدید / بہتا ہوا", "شديد / وهيندڙ"), O("uncontrolled", "Does not stop with pressure", "دباؤ سے نہیں رکتا", "دٻاء سان نه رکي")] },
    { id: "bleeding_stops", type: "boolean", en: "Does it stop with 10 minutes of firm pressure?", ur: "کیا 10 منٹ دباؤ سے رک جاتا ہے؟", sd: "ڇا 10 منٽ دٻاء سان رڪي ٿو؟" },
  ],
  unconscious: [
    { id: "consciousness_now", type: "choice", en: "What is the person's condition right now?", ur: "اس وقت حالت کیا ہے؟", sd: "هن وقت حالت ڪهڙي آهي؟", options: [O("alert", "Alert / recovered", "ہوش میں / بہتر", "هوش ۾ / بهتر"), O("confused", "Confused / drowsy", "بے چین / اونگھتا", "ڦٽيل / اونهو"), O("unconscious", "Unconscious / not responding", "بے ہوش / جواب نہیں", "بي هوش / جواب نه ڏيندو")] },
  ],
  eye_problem: [
    { id: "eye_vision", type: "boolean", en: "Any change in vision?", ur: "نظر میں تبدیلی؟", sd: "نظر ۾ تبديلي؟", trigger: "urgent" },
    { id: "eye_injury", type: "boolean", en: "Any injury or chemical in the eye?", ur: "آنکھ میں چوٹ یا کیمیکل؟", sd: "اک ۾ زخم يا ڪيميڪل؟", trigger: "emergency" },
  ],
  back_pain: [
    { id: "back_injury", type: "boolean", en: "Did it start after lifting something heavy or a fall?", ur: "کیا بھاری چیز اٹھانے یا گرنے سے شروع ہوا؟", sd: "ڇا ڀاري شيءِ کڻڻ يا ڪرڻ کان شروع ٿيو؟", trigger: "urgent" },
    { id: "back_radiates_leg", type: "boolean", en: "Does the pain run down a leg below the knee?", ur: "کیا درد ٹانگ میں گھٹنے سے نیچے جاتا ہے؟", sd: "ڇا درد ٽنگ ۾ گوڏي کان هيٺ وڃي ٿو؟" },
    { id: "back_bladder", type: "boolean", en: "Any new problem controlling urine or stool, or numbness around the private area?", ur: "پیشاب یا پاخانے پر قابو میں نئی مسئلہ، یا تخلیقی اعضاء کے گرد سن ہونا؟", sd: "پيشاب يا پاخاني تي ڪنٽرول جو نئون مسئلو، يا تخليقي اعضاء جي چوڌاري سن هُجڻ؟", trigger: "emergency" },
    { id: "back_fever", type: "boolean", en: "Fever along with the back pain?", ur: "کمر درد کے ساتھ بخار؟", sd: "ڪمر درد سان گڏ بخار؟", trigger: "urgent" },
  ],
  neck_stiffness: [
    { id: "neck_chin_chest", type: "boolean", en: "Can you touch your chin to your chest?", ur: "کیا ٹھوڑی سینے سے لگا سکتے ہیں؟", sd: "ڇا ٿوڌ سيني سان لڳائي سگهو ٿا؟", trigger: "emergency" },
    { id: "neck_fever", type: "boolean", en: "Fever with the stiff neck?", ur: "گردن اکڑن کے ساتھ بخار؟", sd: "ڳچي اڪڙڻ سان گڏ بخار؟", trigger: "urgent" },
    { id: "neck_light", type: "boolean", en: "Does light hurt your eyes?", ur: "کیا روشنی آنکھوں کو تکلیف دیتی ہے؟", sd: "ڇا روشني اکين کي تڪليف ڏئي ٿي؟", trigger: "urgent" },
  ],
  ear_pain: [
    { id: "ear_discharge", type: "boolean", en: "Any fluid or pus coming from the ear?", ur: "کان سے کوئی سیال یا مَس؟", sd: "ڪن مان ڪو سيال يا مس؟", trigger: "urgent" },
    { id: "ear_hearing", type: "boolean", en: "Any hearing loss?", ur: "سُنائی میں کمی؟", sd: " ٻڌڻ ۾ گهٽتائي؟" },
    { id: "ear_days", type: "choice", en: "How many days has the ear hurt?", ur: "کان درد کتنے دن سے ہے؟", sd: "ڪن درد ڪيترا ڏينهن آهي؟", options: [O("1_2", "1 to 2 days", "1 to 2 دن", "1 to 2 ڏينهن"), O("3plus", "3 days or more", "3 دن یا زیادہ", "3 ڏينهن يا وڌيڪ")] },
  ],
  palpitations: [
    { id: "palpitations_when", type: "choice", en: "When does the heart race?", ur: "دل کب تیز ہوتا ہے؟", sd: "دل ڪڏهن تيز ٿيو؟", options: [O("rest", "Even at rest", "آرام کے وقت بھی", "آرام ۾ به"), O("activity", "Only during activity or stress", "صرف محنت یا پریشانی پر", "صرف محنت يا پريشاني تي"), O("constant", "Most of the time", "اکثر وقت", "گھڻو ڪري وقت")] },
    { id: "palpitations_faint", type: "boolean", en: "Did you faint or nearly faint with it?", ur: "کیا اس کے ساتھ بے ہوشی ہوئی یا ہوتی؟", sd: "ڇا ان سان بي هوشي ٿي يا ٿيڻ لڳي؟", trigger: "emergency" },
    { id: "palpitations_pain", type: "boolean", en: "Chest pain with the racing heart?", ur: "دل تیز ہونے کے ساتھ سینے میں درد؟", sd: "دل تيز هجڻ سان گڏ سيني ۾ درد؟", trigger: "urgent" },
  ],
  constipation: [
    { id: "const_days", type: "choice", en: "How many days without a normal stool?", ur: "کتنے دن سے پاخانہ نہیں ہوا؟", sd: "ڪيترا ڏينهن کان پاخانو نه ٿيو؟", options: [O("2_3", "2 to 3 days", "2 to 3 دن", "2 to 3 ڏينهن"), O("4_7", "4 to 7 days", "4 to 7 دن", "4 to 7 ڏينهن"), O("more_7", "More than a week", "ہفتے سے زیادہ", "هفتي کان وڌيڪ")] },
    { id: "gastro_blood_stool", type: "boolean", en: "Any blood in the stool?", ur: "پاخانے میں خون؟", sd: "پاخاني ۾ لهه؟", trigger: "urgent" },
    { id: "const_vomit", type: "boolean", en: "Vomiting along with constipation?", ur: "قبض کے ساتھ قے بھی؟", sd: "قبض سان گڏ اُلٽي به؟", trigger: "urgent" },
  ],
  appetite_loss: [
    { id: "appetite_days", type: "choice", en: "For how long has food not felt appealing?", ur: "کتنے عرصے سے بھوک نہیں لگتی؟", sd: "ڪيتري عرصي کان بک نه لڳي آهي؟", options: [O("few_days", "A few days", "چند دن", "ڪجهه ڏينهن"), O("weeks", "Weeks", "ہفتے", "هفتا"), O("months", "A month or more", "مہینہ یا زیادہ", "مهينو يا وڌيڪ")] },
    { id: "appetite_weight", type: "boolean", en: "Losing weight without trying?", ur: "بغیر کوشش کے وزن کم ہو رہا ہے؟", sd: "ڪوشش کان سواءِ وزن گهٽجي رهيو آهي؟", trigger: "urgent" },
  ],
  night_sweats: [
    { id: "sweats_soaked", type: "boolean", en: "Are clothes or bedsheets soaked by morning?", ur: "صبح تک کپڑے یا بستر بھیگ جاتے ہیں؟", sd: "صبح تائين ڪپڙا يا بسترو ڀرجي وڃي ٿو؟" },
    { id: "sweats_cough", type: "boolean", en: "Cough for more than 2 to 3 weeks with the sweats?", ur: "پسینوں کے ساتھ 2 to 3 ہفتے سے زیادہ کھانسی؟", sd: "پسينن سان گڏ 2 to 3 هفتن کان وڌيڪ کنگ؟", trigger: "urgent" },
  ],
  weight_loss: [
    { id: "weight_amount", type: "choice", en: "Roughly how much weight in the last 1 to 2 months?", ur: "گذشتہ 1 to 2 ماہ میں تقریباً کتنا وزن کم ہوا؟", sd: "گزريل 1 to 2 مهينن ۾ لڳ ڀڳ ڪيترو وزن گهٽيو؟", options: [O("small", "Less than 2 kg", "2 کلو سے کم", "2 ڪلو کان گهٽ"), O("medium", "2 to 5 kg", "2 to 5 کلو", "2 to 5 ڪلو"), O("large", "More than 5 kg", "5 کلو سے زیادہ", "5 ڪلو کان وڌيڪ")] },
    { id: "weight_fever", type: "boolean", en: "Fever or night sweats with the weight loss?", ur: "وزن کی کمی کے ساتھ بخار یا رات کے پسینے؟", sd: "وزن جي گهٽتائي سان گڏ بخار يا رات جا پسينا؟", trigger: "urgent" },
  ],
  leg_swelling: [
    { id: "leg_swelling_side", type: "choice", en: "Which legs are swollen?", ur: "کون سی ٹانگیں سوجی ہیں؟", sd: "ڪهڙيون ٽنگون سوجيون آهن؟", options: [O("both", "Both equally", "دونوں برابر", "ٻئي برابر"), O("one_only", "Mostly one leg", "زیادہ تر ایک ٹانگ", "گھڻو ڪري هڪ ٽنگ")] },
    { id: "leg_calf_pain", type: "boolean", en: "Is the calf painful, warm or hard?", ur: "کیا پنڈلی میں درد، گرمی یا سخت ہے؟", sd: "ڇا پنڊي ۾ درد، گرمي يا سخت آهي؟", trigger: "urgent" },
    { id: "leg_breathing", type: "boolean", en: "Any chest pain or breathlessness with the swelling?", ur: "سوجن کے ساتھ سینے میں درد یا سانس کی تکلیف؟", sd: "سوڄ سان گڏ سيني ۾ درد يا ساه جي تڪليف؟", trigger: "emergency" },
  ],
  numbness: [
    { id: "numbness_side", type: "choice", en: "Where is the numbness?", ur: "کہاں سن ہونا ہے؟", sd: "ڪٿي سن هُجڻ آهي؟", options: [O("one_side", "One side of the body", "جسم کے ایک طرف", "جسم جو هڪ پاسو"), O("hands_feet", "Hands or feet", "ہاتھ یا پاؤں", "هٿ يا پير"), O("other_area", "Somewhere else", "کہیں اور", "ڪٿي ٻيجر")] },
    { id: "numbness_sudden_weak", type: "boolean", en: "Did it come suddenly with weakness on one side or slurred speech?", ur: "کیا اچانک ایک طرف کمزوری یا لہجے میں مسائل کے ساتھ؟", sd: "ڇا اوچتو هڪ پاسو ڪمزوري يا لھجي جو مسئلو؟", trigger: "emergency" },
  ],
  other: [
    { id: "other_details", type: "text", en: "Please describe the problem in your own words.", ur: "اپنے الفاظ میں مسئلہ بیان کریں۔", sd: "پنهنجن لفظن ۾ مسئلو بيان ڪريو۔" },
  ],
};

// ── Safety questions shared between symptoms ─────────────────────────────────
// Urdu and Sindhi wording needs review by a native speaker.
const danger = (id: string, en: string, ur: string, sd: string): Question => ({ id, type: "boolean", en, ur, sd, trigger: "emergency" });

const STROKE = [
  danger("neuro_face_droop", "Has one side of the face suddenly drooped?", "کیا چہرے کا ایک حصہ اچانک لٹک گیا ہے؟", "ڇا منهن جو هڪ پاسو اوچتو لڙڪي پيو آهي؟"),
  danger("neuro_arm_weakness_one_side", "Sudden weakness in one arm or leg?", "کیا ایک بازو یا ٹانگ میں اچانک کمزوری ہے؟", "ڇا هڪ ٻانهن يا ٽنگ ۾ اوچتو ڪمزوري آهي؟"),
  danger("neuro_speech_sudden", "Sudden difficulty speaking?", "کیا اچانک بولنے میں مشکل ہے؟", "ڇا اوچتو ڳالهائڻ ۾ ڏکيائي آهي؟"),
];
const SEIZURE = danger("neuro_seizure", "Any fit or seizure?", "کیا دورہ پڑا ہے؟", "ڇا دورو پيو آهي؟");
const POISON = danger("exposure_poison", "Any poison, medicine overdose, snake bite or sting?", "کیا زہر، دوا کی زیادہ مقدار، سانپ یا کیڑے کا کاٹنا ہوا ہے؟", "ڇا زهر، دوا جي گهڻي مقدار، نانگ يا جيت جو چڪ لڳو آهي؟");
const INJURY = danger("injury_major", "Did this follow a road accident or a fall from height?", "کیا یہ سڑک حادثے یا اونچائی سے گرنے کے بعد ہوا؟", "ڇا هي روڊ حادثي يا مٿانهين تان ڪرڻ کان پوءِ ٿيو؟");
const THROAT = danger("allergy_swelling_throat", "Swelling of lips, tongue or throat?", "کیا ہونٹ، زبان یا گلے میں سوجن ہے؟", "ڇا چپن، ڄڀ يا ڳلي ۾ سوڄ آهي؟");
const DEHYDRATION = [
  danger("dehydration_no_urine_8h", "No urine for 8 hours or more?", "کیا 8 گھنٹے سے پیشاب نہیں آیا؟", "ڇا 8 ڪلاڪن کان پيشاب نه آيو آهي؟"),
  danger("dehydration_lethargic", "Very drowsy or hard to wake?", "کیا بہت غنودگی ہے یا جگانا مشکل ہے؟", "ڇا گهڻي ننڊ آهي يا جاڳائڻ ڏکيو آهي؟"),
];
const NO_TEARS = danger("dehydration_no_tears", "Child crying without tears?", "کیا بچہ بغیر آنسو کے رو رہا ہے؟", "ڇا ٻار بنا ڳوڙهن جي روئي ٿو؟");
const INFANT = danger("patient_is_infant", "Is the baby younger than 3 months?", "کیا بچہ 3 ماہ سے چھوٹا ہے؟", "ڇا ٻار 3 مهينن کان ننڍو آهي؟");
const PREGNANCY = [
  danger("pregnancy_bleeding", "Any bleeding during this pregnancy?", "کیا حمل کے دوران خون آیا ہے؟", "ڇا حمل دوران رت آيو آهي؟"),
  danger("pregnancy_severe_pain", "Severe belly pain?", "کیا پیٹ میں شدید درد ہے؟", "ڇا پيٽ ۾ سخت سور آهي؟"),
  danger("pregnancy_reduced_movement", "Is the baby moving less than usual?", "کیا بچے کی حرکت کم ہو گئی ہے؟", "ڇا ٻار جي چرپر گهٽجي وئي آهي؟"),
];

const EXTRA_QUESTIONS: Record<string, Question[]> = {
  headache: [...STROKE, SEIZURE, INJURY],
  dizziness: [...STROKE],
  numbness: [...STROKE],
  weakness: [...STROKE],
  unconscious: [SEIZURE, POISON, INJURY],
  vomiting: [POISON, ...DEHYDRATION],
  diarrhea: [...DEHYDRATION],
  stomach_pain: [POISON],
  bleeding: [INJURY],
  back_pain: [INJURY],
  skin_problem: [THROAT],
};

// Every question that can ever be asked, for showing stored answers with their wording.
export const ALL_QUESTIONS: Question[] = Array.from(
  new Map(
    [CORE_QUESTIONS, CONTEXT_QUESTIONS, PREGNANCY, [INFANT, NO_TEARS], ...Object.values(SYMPTOM_QUESTIONS), ...Object.values(EXTRA_QUESTIONS)]
      .flat()
      .map((q) => [q.id, q] as const),
  ).values(),
);

export type PlanContext = { age?: number | null; gender?: string | null };

// ── Engine ────────────────────────────────────────────────────────────────────

export interface FollowUpPlan {
  questions: Question[];
  groups: { symptom: string | "core" | "context"; questionIds: string[] }[];
}

const MAX_OPTIONAL_PER_SYMPTOM = 3;

export function buildFollowUpPlan(
  selectedSymptoms: string[],
  alreadyAnswered: Record<string, unknown> = {},
  ctx: PlanContext = {},
): FollowUpPlan {
  const groups: FollowUpPlan["groups"] = [];
  const picked: Question[] = [];
  const seen = new Set<string>();

  const addQ = (q: Question, group: string) => {
    if (seen.has(q.id)) return;
    if (q.id in alreadyAnswered) return;
    seen.add(q.id);
    picked.push(q);
    let g = groups.find((x) => x.symptom === group);
    if (!g) { g = { symptom: group, questionIds: [] }; groups.push(g); }
    g.questionIds.push(q.id);
  };

  for (const q of CORE_QUESTIONS) addQ(q, "core");

  const { age, gender } = ctx;
  const isChild = typeof age === "number" && age < 5;

  for (const sid of selectedSymptoms) {
    const qs = [...(SYMPTOM_QUESTIONS[sid] ?? []), ...(EXTRA_QUESTIONS[sid] ?? [])];
    if (sid === "fever" && age === 0) qs.push(INFANT);
    if (isChild && (sid === "vomiting" || sid === "diarrhea" || sid === "fever")) qs.push(NO_TEARS);

    // Never drop safety or severity questions; only the remaining ones are capped.
    const essential = (q: Question) => q.trigger === "emergency" || q.type === "number";
    qs.filter(essential).forEach((q) => addQ(q, sid));
    qs.filter((q) => !essential(q)).slice(0, MAX_OPTIONAL_PER_SYMPTOM).forEach((q) => addQ(q, sid));
  }

  const mayBePregnant = gender?.toLowerCase() !== "male" && (age == null || (age >= 12 && age <= 55));
  for (const q of CONTEXT_QUESTIONS) {
    if (q.id === "ctx_pregnant" && !mayBePregnant) continue;
    addQ(q, "context");
  }
  if (alreadyAnswered["ctx_pregnant"] === true || alreadyAnswered["ctx_pregnant"] === "yes") {
    PREGNANCY.forEach((q) => addQ(q, "context"));
  }

  return { questions: picked, groups };
}
