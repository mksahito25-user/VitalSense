import { test } from "node:test";
import assert from "node:assert/strict";
import { triage } from "../src/lib/clinical/triage";
import { buildFollowUpPlan } from "../src/lib/clinical/questions";

const fromText = (text: string) => triage({ text, symptoms: [] }).urgency;

test("dangerous free text is an emergency", () => {
  for (const t of ["I cannot breathe", "saans nahi a rahi", "seene mein bohat dard hai", "my face is drooping and arm is weak",
    "I want to die", "marna chahta hoon", "snake bit me", "my baby is not breathing", "bacha behosh hai", "he had a seizure",
    "no, seizure started again", "khoon nahi ruk raha", "سانس نہیں آ رہی"]) {
    assert.equal(fromText(t), "emergency", t);
  }
});

test("harmless or negated text is not an emergency", () => {
  for (const t of ["my clothes fits well", "benefits of walking", "I have food poisoning mildly", "no seizure, just a cold",
    "sunstroke yesterday, fine now", "mujhe dil ka daura nahi, sirf zukam"]) {
    assert.notEqual(fromText(t), "emergency", t);
  }
});

test("plain chest pain is at least urgent", () => assert.equal(fromText("chest pain"), "urgent"));

test("infant fever rule needs a fever and respects the age answer", () => {
  assert.equal(triage({ symptoms: ["fever"], age: 0 }).urgency, "emergency");
  assert.notEqual(triage({ symptoms: ["cough"], age: 0 }).urgency, "emergency");
  assert.notEqual(triage({ symptoms: ["fever"], age: 0, answers: { patient_is_infant: false } }).urgency, "emergency");
});

test("safety and severity questions are never dropped", () => {
  const ids = buildFollowUpPlan(["chest_pain", "fever", "headache"]).questions.map((q) => q.id);
  for (const id of ["chest_pain_severity_num", "fever_temp", "headache_severity_num", "neuro_face_droop"]) assert.ok(ids.includes(id), id);
});

test("pregnancy follow-ups appear only after yes", () => {
  const ids = (a: Record<string, unknown>, g = "female") => buildFollowUpPlan([], a, { age: 28, gender: g }).questions.map((q) => q.id);
  assert.ok(ids({ ctx_pregnant: true }).includes("pregnancy_bleeding"));
  assert.ok(!ids({}).includes("pregnancy_bleeding"));
  assert.ok(!ids({}, "male").includes("ctx_pregnant"));
});

test("every answer id used by a rule has a question", async () => {
  const { readFileSync } = await import("node:fs");
  const rules = readFileSync("src/lib/clinical/redflags.ts", "utf8");
  const bank = readFileSync("src/lib/clinical/questions.ts", "utf8");
  for (const [, id] of rules.matchAll(/(?:answerIs|numAnswer)\(i, "([a-z_0-9]+)"/g)) assert.ok(bank.includes(`"${id}"`), id);
});
