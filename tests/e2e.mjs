// End-to-end API check against a running server: node tests/e2e.mjs [baseUrl]
// Creates two throwaway accounts and deletes them again.
import assert from "node:assert/strict";

const BASE = process.argv[2] || "http://localhost:3000";

function client(ip) {
  let cookie = "";
  return async (method, path, body) => {
    const res = await fetch(BASE + path, {
      method,
      headers: { "content-type": "application/json", origin: BASE, cookie, "x-forwarded-for": ip },
      body: body ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    const type = res.headers.get("content-type") || "";
    const data = type.includes("json") ? await res.json() : Buffer.from(await res.arrayBuffer());
    return { status: res.status, data };
  };
}

async function expect(label, promise, status = 200) {
  const r = await promise;
  assert.equal(r.status, status, `${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`);
  console.log("ok -", label);
  return r.data;
}

const stamp = Date.now();
const password = "Test-Passw0rd!";
const a = client("10.0.0.1");
const b = client("10.0.0.2");
const anon = client("10.0.0.3");

await expect("register A", a("POST", "/api/auth/register", { name: "Owner Person", email: `a${stamp}@example.com`, password }));
await expect("register B", b("POST", "/api/auth/register", { name: "Other Person", email: `b${stamp}@example.com`, password }));
await expect("password reset is off without email setup", anon("POST", "/api/auth/forgot", { email: `a${stamp}@example.com` }), 503);
await expect("profile", a("PUT", "/api/profile", { age: 45, gender: "male", allergies: "OWNER-ALLERGY" }));
await expect("consent", a("POST", "/api/consent", { type: "ai_processing", granted: false }));
const fam = (await expect("family member", a("POST", "/api/family-profiles", { name: "Baby", relationship: "child", age: 0 }))).familyProfile;

const made = await expect("start screening", a("POST", "/api/screenings", {
  method: "text", language: "ur", subjectType: "family", familyProfileId: fam.id, message: "بخار ہے اور کھانسی", selectedSymptoms: ["fever"],
}));
const id = made.screeningId ?? made.screening?.id ?? made.id;
assert.ok(id, "screening id in " + JSON.stringify(made).slice(0, 300));
await expect("answers", a("POST", `/api/screenings/${id}`, { action: "answers", answers: { fever_temp: 101, patient_is_infant: false } }));
await expect("chat", a("POST", `/api/screenings/${id}`, { action: "chat", message: "khansi bhi hai" }));
await expect("complete", a("POST", `/api/screenings/${id}`, { action: "complete" }));
const read = await expect("read result", a("GET", `/api/screenings/${id}`));
assert.ok(JSON.stringify(read).includes("fever"), "selected symptom was not saved");
assert.ok(JSON.stringify(read).includes("بخار"), "Urdu text was not saved");

const pdf = await expect("report PDF with Urdu input", a("GET", `/api/screenings/${id}/report`));
assert.equal(pdf.subarray(0, 4).toString(), "%PDF");
await expect("doctor summary PDF", a("GET", `/api/screenings/${id}/doctor-summary`));

const { share } = await expect("create share link", a("POST", `/api/screenings/${id}/share`, { hours: 1 }));
const shared = await expect("open share link", anon("GET", `/api/share/${share.token}`));
assert.equal(shared.summary.patient.allergies, null, "owner allergies leaked onto family summary");
assert.equal(shared.summary.patient.age, 0);
await expect("revoke link", a("POST", `/api/screenings/${id}/share`, { revoke: true, token: share.token }));
await expect("revoked link is closed", anon("GET", `/api/share/${share.token}`), 410);

await expect("B cannot read A's screening", b("GET", `/api/screenings/${id}`), 404);
await expect("B cannot download A's report", b("GET", `/api/screenings/${id}/report`), 404);
await expect("logged out is rejected", anon("GET", "/api/screenings/list"), 401);
await expect("history search ignores case", a("GET", "/api/screenings/list?q=vs-"));
await expect("follow-up", a("POST", `/api/screenings/${id}/followups`, { status: "improving" }));
await expect("vitals", a("POST", "/api/vitals", { kind: "bp", sys: 120, dia: 80 }));
await expect("medicine", a("POST", "/api/medications", { name: "Sample", times: ["09:00"] }));
await expect("medicines list", a("GET", "/api/medications?day=2026-01-01"));
await expect("hospital city search ignores case", anon("GET", "/api/hospitals?city=karachi")).then((d) => assert.ok(d.hospitals.length));
await expect("education", anon("GET", "/api/education"));
await expect("wrong password cannot delete", a("DELETE", "/api/account", { password: "nope" }), 401);
await expect("delete account A", a("DELETE", "/api/account", { password }));
await expect("delete account B", b("DELETE", "/api/account", { password }));
await expect("deleted account cannot log in", anon("POST", "/api/auth/login", { email: `a${stamp}@example.com`, password }), 401);
console.log("\nAll end-to-end checks passed.");
