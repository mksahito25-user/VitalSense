// VitalSense — Clinical Triage Protocol Engine
// ⚠️ SAFETY-CRITICAL FILE
// Urgency is decided ONLY by these deterministic, versioned rules — never by a
// generative model. The LLM may only re-explain the engine's output in simple
// language. All explanatory content is curated, uncertainty-first, and uses no
// invented probabilities. Requires clinical review before real patient use.

import {
  runRedFlagRules, runUrgentRules,
  RED_FLAGS_PROTOCOL_VERSION,
  type RedFlagInput, type RedFlagRule,
} from "./redflags";
import { symptomById, SYMPTOM_CATALOG_VERSION } from "./symptoms";

export const TRIAGE_PROTOCOL_VERSION = `VS-TRIAGE-2026.11-draft1 (+${RED_FLAGS_PROTOCOL_VERSION}, +${SYMPTOM_CATALOG_VERSION})`;

export type Urgency = "emergency" | "urgent" | "needs_attention" | "lower_urgency";

export interface TriageOutcome {
  urgency: Urgency;
  engine: "rule_engine" | "rule_engine_plus_llm_explain";
  matchedRedFlags: { key: string; labelEn: string; rationaleEn: string }[];
  matchedUrgent: { key: string; labelEn: string; rationaleEn: string }[];
  reasoningTrace: string[];
  possibleExplanations: string[];
  recommendedSteps: string[];
  whenEmergencyEn: string;
  missingInfo: string[];
  protocolVersion: string;
}

// Curated, uncertainty-first possible explanations by dominant symptom pattern.
// These are general health-information phrasings — NOT a diagnosis.
function explanationsFor(symptoms: string[], answers: Record<string, unknown>): string[] {
  const has = (s: string) => symptoms.includes(s);
  const out: string[] = [];

  if (has("fever") && (has("body_pain") || has("headache"))) {
    out.push(
      "Viral fever is common and often causes fever with body aches and headache.",
      "In and after mosquito season, dengue can look similar. A blood test (CBC/dengue NS1) is the only way to check.",
    );
  }
  if (has("fever") && has("cough") ) {
    out.push("Fever with cough is commonly caused by respiratory infections, including flu or chest infection.");
  }
  if (has("fever") && (has("vomiting") || has("diarrhea"))) {
    out.push("Fever with vomiting or loose motion is commonly a stomach or water borne infection. Small sips of ORS after every loose stool prevent dehydration.");
  }
  if (has("fever") && has("throat_pain")) {
    out.push("Fever with a sore throat is usually a viral or bacterial throat infection. A doctor can decide if a strep test or antibiotics are needed.");
  }
  if (has("cough") && answers["cough_duration"] === "more_3" || has("cough") && answers["cough_duration"] === "months") {
    out.push("A cough lasting weeks needs checking for tuberculosis and other lung conditions with a doctor's examination and tests.");
  }
  if (has("cough") && !has("fever") && !has("breathing_difficulty")) {
    out.push("A cough without fever is often left over from a cold, or caused by dust, smoke or reflux. It should still be checked if it crosses 2 to 3 weeks.");
  }
  if (has("stomach_pain") && (has("vomiting") || has("diarrhea"))) {
    out.push("Stomach infection (gastroenteritis) from contaminated food or water commonly causes these symptoms.");
  }
  if (has("stomach_pain") && answers["stomach_location"] === "upper") {
    out.push("Upper abdominal burning or pain is often related to acidity (gastritis), but other causes need examination.");
  }
  if (has("stomach_pain") && has("burning_urine")) {
    out.push("Belly pain with burning urination often points to a urinary infection that has moved up. A urine test today guides the right antibiotic.");
  }
  if (has("burning_urine")) {
    out.push("Burning with urination is commonly a urinary tract infection, which needs a urine test before medicines.");
  }
  if (has("headache") && !has("fever")) {
    out.push("Tension-type headaches and eye strain are common causes of headache; high blood pressure can also cause headaches.");
  }
  if (has("skin_problem") && has("fever")) {
    out.push("Fever with rash can occur with several infections, including dengue. A doctor should examine the rash pattern.");
  }
  if (has("skin_problem") && !has("fever")) {
    out.push("Itchy patches between fingers, on the wrists or in body folds are commonly fungal infection or scabies, both very common and fully treatable with the right cream or medicine from a doctor.");
  }
  if (has("weakness") && has("fever")) {
    out.push("Weakness with fever often accompanies infections; anemia and low sugar levels can also cause weakness.");
  }
  if (has("weakness")) {
    out.push(
      "Tiredness lasting weeks is commonly linked with low hemoglobin (anemia), poor sleep, stress, thyroid or blood sugar problems. Basic blood tests (CBC, sugar, thyroid) can find most causes.",
      "Help yourself meanwhile: regular meals, water, short walks and a fixed sleep time. If weakness stops you doing daily work, do not wait to get checked.",
    );
  }
  if (answers["weakness_sleep"] === "snoring") {
    out.push("Loud snoring with gasping during sleep is a sign of disturbed breathing at night, a treatable cause of daytime tiredness. Tell a doctor about it.");
  }
  if (answers["weakness_thirst"] === true) {
    out.push("Constant thirst with frequent urination, especially at night, is a classic sign of high blood sugar. A simple sugar test today gives the answer.");
  }
  if (answers["weakness_exertion"] === true) {
    out.push("Breathlessness or a racing heart on light activity is commonly seen with anemia. A CBC blood test and a doctor check are the right next step.");
  }
  if (has("dizziness")) {
    out.push(
      "Dizziness is commonly caused by dehydration, low blood pressure on standing, anemia, or inner ear problems. Water, regular meals and rising slowly help.",
      "If dizziness is sudden and severe, comes with slurred speech or one-sided weakness, that is an emergency sign, not a routine one.",
    );
  }
  if (has("anxiety")) {
    out.push("Ongoing worry, low mood or sleep problems are health concerns that deserve care. Counselling and treatment help.");
  }
  if (has("anxiety") && has("palpitations")) {
    out.push("Anxiety can cause a racing heart, but anemia, thyroid overactivity and caffeine do the same. A basic blood test and an ECG can sort them out.");
  }
  if (has("back_pain")) {
    out.push("Lower back pain is most often muscular, from lifting, posture or daily activity. Most cases settle in 1 to 2 weeks with gentle movement and heat.", "Pain running down a leg, numbness, or any bladder control problem needs prompt doctor examination.");
  }
  if (has("leg_swelling") && answers["leg_swelling_side"] === "one_only") {
    out.push("Swelling in mostly one leg can be caused by a blood clot in the leg veins (DVT). This needs same-day examination and a simple test.");
  }
  if (has("leg_swelling")) {
    out.push("Swelling in both legs commonly relates to heat, long standing, kidney or heart causes. A doctor's examination and basic tests help find it.");
  }
  if (has("weight_loss") || has("night_sweats")) {
    out.push("Unintentional weight loss with night sweats needs proper evaluation. Tuberculosis is common in Pakistan and fully treatable when found early; other causes also need checking.");
  }
  if (has("ear_pain")) {
    out.push("Ear pain is commonly caused by an ear infection, especially after a cold. A doctor can look inside the ear and treat it correctly.");
  }
  if (has("ear_pain") && has("fever")) {
    out.push("Ear pain with fever in or after a cold is commonly a middle ear infection, especially in children. It needs ear drops or antibiotics chosen by a doctor.");
  }
  if (has("eye_problem")) {
    out.push("Red, itchy or watering eyes are commonly conjunctivitis, which spreads by touch and settles with clean water washing and proper drops. Sudden vision loss or eye injury is an emergency.");
  }
  if (has("constipation")) {
    out.push("Constipation is commonly related to low fibre, low water intake or some medicines; constipation with vomiting or blood in stool needs prompt examination.");
  }
  if (has("palpitations")) {
    out.push("A racing heart can be triggered by stress, caffeine, fever, anemia or thyroid problems; heart-rhythm causes need an ECG and doctor review.");
  }
  if (has("appetite_loss")) {
    out.push("Appetite loss lasting weeks, especially with weight loss, should be reviewed by a doctor with basic tests.");
  }
  if (has("numbness")) {
    out.push("Numbness or tingling in hands and feet is often from pressure on nerves, vitamin deficiency or uncontrolled blood sugar; sudden one-sided numbness is an emergency.");
  }
  if (has("bleeding") && !has("fever")) {
    out.push("For a small cut, press firmly with a clean cloth for 10 minutes and keep it raised. Bleeding that soaks through the cloth or does not stop with pressure is an emergency.");
  }
  if (has("body_pain") && !has("fever")) {
    out.push("Body aches without fever commonly follow physical overwork, poor sleep or dehydration. Rest, fluids and gentle stretching usually settle it in a few days.");
  }
  if (has("joint_pain") && !has("fever")) {
    out.push("Joint pain without fever is commonly wear and tear, old injury or early arthritis. Weight control and gentle movement protect the joint; severe swelling needs examination.");
  }
  if (out.length === 0) {
    out.push("Based on the reported symptoms alone, several everyday conditions can look like this. An in-person examination is the reliable way to find the cause.");
  }
  return out;
}

const EMERGENCY_GUIDANCE =
  "If breathing becomes very difficult, chest pressure lasts more than a few minutes, someone becomes unresponsive, has seizure or stroke signs, heavy bleeding, or a baby under 3 months gets fever, call an ambulance immediately (Rescue 1122 / Edhi 115). Do not wait.";

function stepsFor(urgency: Urgency, flags: string[], symptoms: string[] = []): string[] {
  if (urgency === "emergency") {
    return [
      "Call an ambulance now: Rescue 1122 or Edhi 115.",
      "Do not drive yourself if you feel faint, breathless or have chest pain.",
      "Go to the nearest hospital with an emergency department. VitalSense can show you the closest ones.",
      "If the person is unconscious, turn them on their side and keep the airway clear.",
      "Do not give food, water or medicines by mouth to an unconscious person.",
    ];
  }
  if (urgency === "urgent") {
    return [
      "See a doctor today. Do not wait for the next day.",
      "Go to a hospital emergency department or an urgent care clinic now.",
      "Carry your VitalSense doctor-ready summary and any current medicines.",
      flags.length > 0
        ? `Mention these findings to the doctor: ${flags.join("; ")}.`
        : "Describe exactly when symptoms started and how they changed.",
      "If symptoms suddenly get worse on the way, call Rescue 1122.",
    ];
  }
  if (urgency === "needs_attention") {
    return [
      "Book a visit with a doctor or government dispensary within 1 to 2 days.",
      "Rest, drink clean water, and monitor your temperature and symptoms.",
      "Do not take antibiotics without a doctor's prescription.",
      "If you notice any emergency warning sign listed below, seek emergency care immediately.",
      "Use VitalSense follow-up to track whether you are improving.",
    ];
  }
  const home = [
    "Your answers suggest lower apparent urgency. This is NOT proof that you are healthy.",
    "Home care: rest, clean water, light meals, and monitor symptoms for 24 to 48 hours.",
  ];
  if (symptoms.includes("diarrhea")) {
    home.push("For loose motions, ORS after every loose stool matters most. Keep feeding light, home-cooked food.");
  }
  if (symptoms.includes("fever")) {
    home.push("For fever, paracetamol as per the packet label is safe for most adults, with plenty of fluids.");
  }
  home.push(
    "If symptoms last more than 2 to 3 days, worsen, or you feel worried, see a doctor.",
    "Learn the emergency warning signs below so you can act quickly if things change.",
    "Routine check-ups are still important. Visit a facility near you when convenient.",
  );
  return home;
}

export function triage(input: RedFlagInput): TriageOutcome {
  const symptoms = input.symptoms ?? [];
  const answers = (input.answers ?? {}) as Record<string, unknown>;
  const trace: string[] = [];

  const red = runRedFlagRules(input);
  const urgent = red.length === 0 ? runUrgentRules(input) : [];

  trace.push(`Reviewed ${symptoms.length} reported symptom(s) against protocol ${TRIAGE_PROTOCOL_VERSION}.`);

  let urgency: Urgency;
  if (red.length > 0) {
    urgency = "emergency";
    trace.push(`Emergency red-flag rules matched: ${red.map((r) => r.key).join(", ")}.`);
  } else if (urgent.length > 0) {
    urgency = "urgent";
    trace.push(`No emergency red flags. Same-day urgency rules matched: ${urgent.map((r) => r.key).join(", ")}.`);
  } else {
    const severity = Number(answers["core_severity"] ?? 0);
    const longDuration = ["more_3", "more_7"].includes(String(answers["core_duration"] ?? ""));
    const worsening = answers["core_progress"] === "worsening";
    const multiple = symptoms.length >= 3;

    if (severity >= 7 || longDuration || (worsening && (multiple || severity >= 5))) {
      urgency = "needs_attention";
      trace.push("No red flags. Notable severity, duration or worsening pattern. Schedule-level care advised.");
    } else if (symptoms.length === 0) {
      urgency = "lower_urgency";
      trace.push("No symptoms and no red-flag answers recorded.");
    } else {
      urgency = "lower_urgency";
      trace.push("No red flags. Mild, short-lived pattern. Home monitoring with clear escalation advice.");
    }
  }

  const redOut = red.map((r: RedFlagRule) => ({ key: r.key, labelEn: r.labelEn, rationaleEn: r.rationaleEn }));
  const urgentOut = urgent.map((r: RedFlagRule) => ({ key: r.key, labelEn: r.labelEn, rationaleEn: r.rationaleEn }));

  // missing info — which core safety questions were never answered
  const missingInfo: string[] = [];
  if (!("core_duration" in answers)) missingInfo.push("How long symptoms have been present");
  if (!("core_severity" in answers)) missingInfo.push("Severity rating (1 to 10)");
  if (symptoms.includes("fever") && !("fever_temp" in answers)) missingInfo.push("Measured temperature");
  if (symptoms.includes("chest_pain") && redOut.length === 0 && !("chest_pain_radiates" in answers))
    missingInfo.push("Whether chest pain radiates to arm/jaw");
  if (symptoms.includes("breathing_difficulty") && redOut.length === 0 && !("breathing_speaking" in answers))
    missingInfo.push("Whether full sentences can be spoken in one breath");

  const names = symptoms.map((s) => symptomById(s)?.nameEn ?? s);

  return {
    urgency,
    engine: "rule_engine",
    matchedRedFlags: redOut,
    matchedUrgent: urgentOut,
    reasoningTrace: trace,
    possibleExplanations: explanationsFor(symptoms, answers),
    recommendedSteps: stepsFor(urgency, [...redOut, ...urgentOut].map((r) => r.labelEn), symptoms),
    whenEmergencyEn: EMERGENCY_GUIDANCE,
    missingInfo,
    protocolVersion: TRIAGE_PROTOCOL_VERSION,
  };
}

// ── Follow-up safety re-check (Module 12) ─────────────────────────────────────

export function followUpSafety(status: string, newSymptoms: string[], severity?: number | null) {
  const notes: string[] = [];
  let escalate: Urgency | null = null;

  if (status === "worsening") {
    notes.push("Symptoms are getting worse. Please get examined by a doctor now rather than waiting.");
    escalate = "needs_attention";
  }
  if (status === "tired") {
    // Exhaustion deserves care, not pressure. Rest first, review if it lingers.
    notes.push("Feeling drained is common while the body recovers. Prioritise sleep, light meals and fluids.");
    notes.push("If tiredness lasts more than a week, or walking feels heavy or breathing feels tight, get basic tests (CBC, blood sugar) and a doctor review.");
  }
  if (status === "new_symptoms" && newSymptoms.some((s) => ["chest_pain", "breathing_difficulty", "bleeding", "unconscious"].includes(s))) {
    notes.push("A new symptom you reported can be serious. Use the emergency guidance immediately if it is severe.");
    escalate = "urgent";
  }
  if (typeof severity === "number" && severity >= 8) {
    notes.push("Severity 8 or more should be reviewed by a doctor today.");
    if (!escalate) escalate = "urgent";
  }
  if (status === "improving") notes.push("Good news. Symptoms are improving. Continue rest and fluids.");
  if (status === "unchanged" && severity !== null && severity !== undefined && severity <= 4)
    notes.push("Symptoms unchanged at mild level. If they persist beyond 2 to 3 days, see a doctor.");

  return { escalate, notes };
}
