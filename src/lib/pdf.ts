// VitalSense — Server-side PDF generation (pdf-lib)
// Reports are generated in English (standard for medical documentation) and are
// print-friendly A4. Patient-reported vs AI-generated content is clearly
// distinguished. The report is NOT a medical certificate or diagnosis.

import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

const TEAL = rgb(0.031, 0.498, 0.549); // #087F8C
const NAVY = rgb(0.09, 0.169, 0.227); // #172B3A
const SLATE = rgb(0.392, 0.455, 0.545); // #64748B
const LIGHT = rgb(0.902, 0.941, 0.957); // #E6F4F5-ish
const RED = rgb(0.863, 0.149, 0.149);
const WHITE = rgb(1, 1, 1);

// pdf-lib standard fonts use WinAnsi — strip anything outside it.
function safe(text: string): string {
  return (text ?? "")
    .replace(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g, "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2013|\u2014/g, "-")
    .replace(/\u2022/g, "-")
    .replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF]/g, "")
    .trim();
}

export interface ReportInput {
  brand: { title: string; tagline: string };
  reportTitle: string;
  patient: {
    name: string; age?: string; gender?: string; city?: string; phone?: string;
    patientId: string; bloodGroup?: string; allergies?: string; medications?: string; conditions?: string;
  };
  screening: {
    code: string; date: Date; method: string; language: string;
    subject: string; transcript?: string;
    symptoms: string[]; duration?: string;
    answers: { q: string; a: string }[];
  };
  result: {
    urgency: string; urgencyLabel: string;
    redFlags: string[]; urgentFlags: string[];
    summary: string; reasoning: string;
    explanations: string[]; steps: string[];
    missingInfo: string[];
    protocolVersion: string; engine: string;
  };
  disclaimer: string;
  footerNote?: string;
}

export async function buildReportPdf(input: ReportInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const A4: [number, number] = [595.28, 841.89];
  const M = 48; // margin
  let page = doc.addPage(A4);
  let y = A4[1];

  const newPage = () => {
    page = doc.addPage(A4);
    y = A4[1] - M;
  };

  const ensure = (needed: number) => {
    if (y - needed < M + 40) newPage();
  };

  const wrap = (text: string, font: PDFFont, size: number, maxWidth: number): string[] => {
    const words = safe(text).split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(test, size) > maxWidth && line) {
        lines.push(line);
        line = w;
      } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  };

  const header = (first: boolean) => {
    const h = first ? 96 : 56;
    page.drawRectangle({ x: 0, y: A4[1] - h, width: A4[0], height: h, color: TEAL });
    page.drawText(safe(input.brand.title), { x: M, y: A4[1] - (first ? 44 : 34), size: first ? 22 : 14, font: bold, color: WHITE });
    if (first) {
      page.drawText(safe(input.brand.tagline), { x: M, y: A4[1] - 62, size: 9.5, font: regular, color: rgb(0.85, 0.95, 0.96) });
      page.drawText(safe(input.reportTitle).toUpperCase(), { x: M, y: A4[1] - 82, size: 11, font: bold, color: WHITE });
    } else {
      page.drawText(safe(input.reportTitle), { x: M, y: A4[1] - 46, size: 10, font: regular, color: rgb(0.85, 0.95, 0.96) });
    }
    y = A4[1] - h - 24;
  };

  const section = (title: string, badge?: "PATIENT-REPORTED" | "AI-GENERATED SUMMARY" | "SYSTEM") => {
    ensure(52);
    page.drawText(safe(title), { x: M, y: y - 12, size: 11.5, font: bold, color: NAVY });
    if (badge) {
      const w = bold.widthOfTextAtSize(badge, 7) + 10;
      page.drawRectangle({ x: A4[0] - M - w, y: y - 10, width: w, height: 13, color: badge === "PATIENT-REPORTED" ? LIGHT : rgb(0.95, 0.97, 1) });
      page.drawText(badge, { x: A4[0] - M - w + 5, y: y - 6.5, size: 7, font: bold, color: badge === "PATIENT-REPORTED" ? TEAL : SLATE });
    }
    page.drawLine({ start: { x: M, y: y - 18 }, end: { x: A4[0] - M, y: y - 18 }, thickness: 1, color: LIGHT });
    y -= 30;
  };

  const body = (text: string, opts?: { size?: number; color?: typeof NAVY; bold?: boolean; indent?: number; gap?: number }) => {
    const size = opts?.size ?? 10;
    const font = opts?.bold ? bold : regular;
    const indent = opts?.indent ?? 0;
    const lines = wrap(text, font, size, A4[0] - M * 2 - indent);
    for (const line of lines) {
      ensure(size + 4);
      page.drawText(line, { x: M + indent, y: y - size, size, font, color: opts?.color ?? NAVY });
      y -= size + 4;
    }
    y -= opts?.gap ?? 2;
  };

  const kv = (label: string, value: string) => {
    const labelW = 150;
    const valueLines = wrap(value || "-", regular, 10, A4[0] - M * 2 - labelW - 8);
    const labelLines = wrap(label, bold, 9.5, labelW - 8);
    const rows = Math.max(valueLines.length, labelLines.length);
    ensure(rows * 13 + 4);
    labelLines.forEach((line, i) => {
      page.drawText(line, { x: M, y: y - 10 - i * 13, size: 9.5, font: bold, color: SLATE });
    });
    valueLines.forEach((line, i) => {
      page.drawText(line, { x: M + labelW, y: y - 10 - i * 13, size: 10, font: regular, color: NAVY });
    });
    y -= rows * 13 + 5;
  };

  const bullets = (items: string[], color?: typeof NAVY) => {
    for (const item of items) {
      ensure(18);
      page.drawText("-", { x: M + 4, y: y - 10, size: 10, font: bold, color: color ?? TEAL });
      const lines = wrap(item, regular, 10, A4[0] - M * 2 - 18);
      lines.forEach((line, i) => {
        if (i > 0) ensure(14);
        page.drawText(line, { x: M + 16, y: y - 10 - i * 13, size: 10, font: regular, color: color ?? NAVY });
      });
      y -= Math.max(1, lines.length) * 13 + 3;
    }
    y -= 4;
  };

  // ── Page 1: header + patient + screening identity ──────────────────────────
  header(true);

  section("Patient Information", "PATIENT-REPORTED");
  kv("Name", input.patient.name);
  kv("Patient ID", input.patient.patientId);
  kv("Age / Gender", [input.patient.age, input.patient.gender].filter(Boolean).join(" / ") || "-");
  if (input.patient.city) kv("City", input.patient.city);
  if (input.patient.phone) kv("Phone", input.patient.phone);
  if (input.patient.bloodGroup) kv("Blood group", input.patient.bloodGroup);
  y -= 4;

  section("Screening Identity");
  kv("Screening ID", input.screening.code);
  kv("Date & time", input.screening.date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" }) + " (PKT)");
  kv("Input method", `${input.screening.method} (${input.screening.language})`);
  kv("Subject", input.screening.subject);
  y -= 4;

  if (input.patient.conditions || input.patient.allergies || input.patient.medications) {
    section("Relevant Medical History", "PATIENT-REPORTED");
    if (input.patient.conditions) kv("Existing conditions", input.patient.conditions);
    if (input.patient.allergies) kv("Allergies", input.patient.allergies);
    if (input.patient.medications) kv("Current medications", input.patient.medications);
    y -= 4;
  }

  // ── Urgency banner ──────────────────────────────────────────────────────────
  ensure(90);
  const urgencyColor = { Emergency: RED, Urgent: rgb(0.85, 0.47, 0.02), "Needs Medical Attention": rgb(0.15, 0.39, 0.65), "Lower Apparent Urgency": rgb(0.02, 0.59, 0.41) }[input.result.urgencyLabel] ?? SLATE;
  page.drawRectangle({ x: M, y: y - 56, width: A4[0] - M * 2, height: 46, color: urgencyColor });
  page.drawText(`URGENCY: ${safe(input.result.urgencyLabel).toUpperCase()}`, { x: M + 14, y: y - 26, size: 13, font: bold, color: WHITE });
  page.drawText(safe(`Determined by clinical rule engine ${input.result.protocolVersion} - not an AI opinion, not a diagnosis`), { x: M + 14, y: y - 42, size: 7.5, font: regular, color: WHITE });
  y -= 66;

  // ── Symptoms ────────────────────────────────────────────────────────────────
  section("Reported Symptoms", "PATIENT-REPORTED");
  if (input.screening.symptoms.length) bullets(input.screening.symptoms);
  else body("No catalog symptoms were selected; free-text description below.");
  if (input.screening.duration) kv("Symptom duration", input.screening.duration);
  if (input.screening.transcript) {
    body("Patient's own words:", { bold: true, size: 9.5, color: SLATE });
    body(input.screening.transcript, { size: 9.5, color: SLATE, indent: 8 });
  }

  // ── Warning signs ───────────────────────────────────────────────────────────
  section("Identified Warning Signs", "SYSTEM");
  if (input.result.redFlags.length || input.result.urgentFlags.length) {
    bullets([...input.result.redFlags, ...input.result.urgentFlags], RED);
  } else {
    body("No predefined emergency warning signs were identified by the rule engine.");
  }
  if (input.result.missingInfo.length) {
    body("Information still missing (ask the doctor):", { bold: true, size: 9.5, color: SLATE });
    bullets(input.result.missingInfo, SLATE);
  }

  // ── Screening answers ───────────────────────────────────────────────────────
  if (input.screening.answers.length) {
    section("Screening Answers", "PATIENT-REPORTED");
    for (const { q, a } of input.screening.answers.slice(0, 40)) kv(q, a);
  }

  // ── Result ──────────────────────────────────────────────────────────────────
  section("Screening Summary", "AI-GENERATED SUMMARY");
  body(input.result.summary, { size: 10 });

  section("Assessment Reasoning", "AI-GENERATED SUMMARY");
  body(input.result.reasoning, { size: 10 });

  section("Possible Explanations (not a diagnosis)");
  bullets(input.result.explanations);

  section("Recommended Next Steps");
  bullets(input.result.steps);

  // ── Disclaimer ──────────────────────────────────────────────────────────────
  ensure(120);
  page.drawRectangle({ x: M, y: y - 8 - 10 * wrap(input.disclaimer, regular, 9, A4[0] - M * 2 - 24).length - 24, width: A4[0] - M * 2, height: 10 * wrap(input.disclaimer, regular, 9, A4[0] - M * 2 - 24).length + 32, color: rgb(1, 0.96, 0.96) });
  const dLines = wrap(input.disclaimer, regular, 9, A4[0] - M * 2 - 24);
  page.drawText("IMPORTANT SAFETY DISCLAIMER", { x: M + 12, y: y - 4, size: 9, font: bold, color: RED });
  dLines.forEach((line, i) => page.drawText(line, { x: M + 12, y: y - 18 - i * 11, size: 9, font: regular, color: NAVY }));
  y -= dLines.length * 11 + 30;

  if (input.footerNote) body(input.footerNote, { size: 8.5, color: SLATE });

  // ── Page numbers + doc footer on every page ────────────────────────────────
  const pages = doc.getPages();
  pages.forEach((p: PDFPage, i: number) => {
    p.drawLine({ start: { x: M, y: 40 }, end: { x: A4[0] - M, y: 40 }, thickness: 0.75, color: LIGHT });
    p.drawText("VitalSense - Patient Screening Record - Confidential", { x: M, y: 28, size: 8, font: regular, color: SLATE });
    p.drawText(`Page ${i + 1} of ${pages.length}`, { x: A4[0] - M - 52, y: 28, size: 8, font: regular, color: SLATE });
    p.drawText(safe(`Generated ${new Date().toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Karachi" })}`), { x: M, y: 18, size: 7, font: regular, color: SLATE });
  });

  return doc.save();
}
