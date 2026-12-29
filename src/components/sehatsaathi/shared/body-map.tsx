"use client";
// VitalSense — Realistic Interactive Body Map
// Hand-crafted anatomical SVG (front + back) with ~40 individually tappable regions,
// pain-marker selection (numbered pulsing dots), hover glow, per-region symptom
// suggestions, and full EN/UR/SD labels.
// Technique: region fills are clipped to the whole-body silhouette (clipPath), so
// every highlight stays perfectly inside the body outline.
// NOTE: "left/right" labels follow the VIEWER's left/right (common in consumer
// symptom checkers); flagged for clinical review in CLINICAL-VALIDATION.md.

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MousePointerClick } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "../lib/i18n";
import { symptomById } from "@/lib/clinical/symptoms";
import type { BodyRegion } from "@/lib/clinical/symptoms";

/* ───────────────────────────── Region metadata ───────────────────────────── */

export interface PartInfo {
  labelEn: string;
  labelUr: string;
  labelSd: string;
  region: BodyRegion;
  sugg: string[]; // suggested symptom ids from the SYMPTOMS catalog
}

export const PART_INFO: Record<string, PartInfo> = {
  // Front
  head:        { labelEn: "Head",            labelUr: "سر",                    labelSd: "مٿو",                 region: "head",    sugg: ["headache", "dizziness", "fever"] },
  face:        { labelEn: "Face",            labelUr: "چہرہ",                  labelSd: "منهن",                region: "head",    sugg: ["eye_problem", "skin_problem"] },
  neck:        { labelEn: "Throat & Neck",   labelUr: "گردن اور گلہ",          labelSd: "ڳچي ۽ ڪنٽ",           region: "head",    sugg: ["throat_pain", "neck_stiffness", "body_pain"] },
  "chest-l":   { labelEn: "Chest (left)",    labelUr: "سینہ (بائیں)",          labelSd: "ککڙ (کاٻي)",          region: "chest",   sugg: ["chest_pain", "breathing_difficulty", "cough"] },
  "chest-r":   { labelEn: "Chest (right)",   labelUr: "سینہ (دائیں)",          labelSd: "ککڙ (ساڄي)",          region: "chest",   sugg: ["chest_pain", "breathing_difficulty", "cough"] },
  abdomen:     { labelEn: "Stomach",         labelUr: "پیٹ",                   labelSd: "پيٽ",                 region: "abdomen", sugg: ["stomach_pain", "vomiting", "diarrhea"] },
  pelvis:      { labelEn: "Lower abdomen",   labelUr: "پیٹ کے نیچے",           labelSd: "پيٽ هيٺ",             region: "abdomen", sugg: ["burning_urine", "other"] },
  "shoulder-l":{ labelEn: "Shoulder (left)", labelUr: "کندھا (بائیں)",         labelSd: "ڪلهو (کاٻو)",         region: "arms",    sugg: ["joint_pain", "body_pain"] },
  "shoulder-r":{ labelEn: "Shoulder (right)",labelUr: "کندھا (دائیں)",         labelSd: "ڪلهو (ساڄو)",         region: "arms",    sugg: ["joint_pain", "body_pain"] },
  "uarm-l":    { labelEn: "Upper arm (left)",labelUr: "بازو (بائیں)",          labelSd: "ٻانهن (کاٻي)",        region: "arms",    sugg: ["body_pain", "weakness"] },
  "uarm-r":    { labelEn: "Upper arm (right)",labelUr: "بازو (دائیں)",         labelSd: "ٻانهن (ساڄي)",        region: "arms",    sugg: ["body_pain", "weakness"] },
  "farm-l":    { labelEn: "Forearm (left)",  labelUr: "ہاتھ کی بانہ (بائیں)",  labelSd: "اڳيون ٻانهن (کاٻي)",  region: "arms",    sugg: ["body_pain", "weakness"] },
  "farm-r":    { labelEn: "Forearm (right)", labelUr: "ہاتھ کی بانہ (دائیں)",  labelSd: "اڳيون ٻانهن (ساڄي)",  region: "arms",    sugg: ["body_pain", "weakness"] },
  "hand-l":    { labelEn: "Hand (left)",     labelUr: "ہاتھ (بائیں)",          labelSd: "هٿ (کاٻو)",           region: "arms",    sugg: ["joint_pain", "skin_problem"] },
  "hand-r":    { labelEn: "Hand (right)",    labelUr: "ہاتھ (دائیں)",          labelSd: "هٿ (ساڄو)",           region: "arms",    sugg: ["joint_pain", "skin_problem"] },
  "thigh-l":   { labelEn: "Thigh (left)",    labelUr: "ران (بائیں)",           labelSd: "ران (کاٻي)",          region: "legs",    sugg: ["joint_pain", "body_pain"] },
  "thigh-r":   { labelEn: "Thigh (right)",   labelUr: "ران (دائیں)",           labelSd: "ران (ساڄي)",          region: "legs",    sugg: ["joint_pain", "body_pain"] },
  "knee-l":    { labelEn: "Knee (left)",     labelUr: "گھٹنا (بائیں)",         labelSd: "گوڏي (کاٻي)",         region: "legs",    sugg: ["joint_pain"] },
  "knee-r":    { labelEn: "Knee (right)",    labelUr: "گھٹنا (دائیں)",         labelSd: "گوڏي (ساڄي)",         region: "legs",    sugg: ["joint_pain"] },
  "shin-l":    { labelEn: "Lower leg (left)",labelUr: "پنڈلی (بائیں)",         labelSd: "پنڊي (کاٻي)",         region: "legs",    sugg: ["body_pain", "joint_pain"] },
  "shin-r":    { labelEn: "Lower leg (right)",labelUr: "پنڈلی (دائیں)",        labelSd: "پنڊي (ساڄي)",         region: "legs",    sugg: ["body_pain", "joint_pain"] },
  "foot-l":    { labelEn: "Foot (left)",     labelUr: "پاؤں (بائیں)",          labelSd: "پير (کاٻو)",          region: "legs",    sugg: ["joint_pain", "skin_problem"] },
  "foot-r":    { labelEn: "Foot (right)",    labelUr: "پاؤں (دائیں)",          labelSd: "پير (ساڄو)",          region: "legs",    sugg: ["joint_pain", "skin_problem"] },
  // Back
  "head-b":    { labelEn: "Back of head",    labelUr: "سر (پیچھے)",            labelSd: "مٿو (پوئتي)",         region: "head",    sugg: ["headache", "dizziness", "neck_stiffness"] },
  "neck-b":    { labelEn: "Neck (back)",     labelUr: "گردن (پیچھے)",          labelSd: "ڳچي (پوئتي)",         region: "head",    sugg: ["neck_stiffness", "body_pain"] },
  "upback-l":  { labelEn: "Upper back (left)",labelUr: "اوپری کمر (بائیں)",    labelSd: "مٿيون ڪمر (کاٻو)",    region: "back",    sugg: ["back_pain", "body_pain"] },
  "upback-r":  { labelEn: "Upper back (right)",labelUr: "اوپری کمر (دائیں)",   labelSd: "مٿيون ڪمر (ساڄو)",    region: "back",    sugg: ["back_pain", "body_pain"] },
  "lowback":   { labelEn: "Lower back",      labelUr: "کمر (نیچے)",            labelSd: "ڪمر (هيٺ)",           region: "back",    sugg: ["back_pain", "other"] },
  "glute":     { labelEn: "Hips & buttocks", labelUr: "پچھلا حصہ",             labelSd: "پوٽا",                region: "back",    sugg: ["body_pain", "other"] },
  "uarm-bl":   { labelEn: "Upper arm (left)",labelUr: "بازو (بائیں)",          labelSd: "ٻانهن (کاٻي)",        region: "arms",    sugg: ["body_pain", "joint_pain"] },
  "uarm-br":   { labelEn: "Upper arm (right)",labelUr: "بازو (دائیں)",         labelSd: "ٻانهن (ساڄي)",        region: "arms",    sugg: ["body_pain", "joint_pain"] },
  "farm-bl":   { labelEn: "Forearm (left)",  labelUr: "ہاتھ کی بانہ (بائیں)",  labelSd: "اڳيون ٻانهن (کاٻي)",  region: "arms",    sugg: ["body_pain", "joint_pain"] },
  "farm-br":   { labelEn: "Forearm (right)", labelUr: "ہاتھ کی بانہ (دائیں)",  labelSd: "اڳيون ٻانهن (ساڄي)",  region: "arms",    sugg: ["body_pain", "joint_pain"] },
  "hand-bl":   { labelEn: "Hand (left)",     labelUr: "ہاتھ (بائیں)",          labelSd: "هٿ (کاٻو)",           region: "arms",    sugg: ["joint_pain", "skin_problem"] },
  "hand-br":   { labelEn: "Hand (right)",    labelUr: "ہاتھ (دائیں)",          labelSd: "هٿ (ساڄو)",           region: "arms",    sugg: ["joint_pain", "skin_problem"] },
  "thigh-bl":  { labelEn: "Back of thigh (left)", labelUr: "ران (پیچھے، بائیں)", labelSd: "ران (پوئتي، کاٻي)",  region: "legs",    sugg: ["joint_pain", "body_pain"] },
  "thigh-br":  { labelEn: "Back of thigh (right)",labelUr: "ران (پیچھے، دائیں)", labelSd: "ران (پوئتي، ساڄي)",  region: "legs",    sugg: ["joint_pain", "body_pain"] },
  "calf-l":    { labelEn: "Calf (left)",     labelUr: "پنڈلی (پیچھے، بائیں)",  labelSd: "پنڊي (پوئتي، کاٻي)",  region: "legs",    sugg: ["body_pain", "joint_pain"] },
  "calf-r":    { labelEn: "Calf (right)",    labelUr: "پنڈلی (پیچھے، دائیں)",  labelSd: "پنڊي (پوئتي، ساڄي)",  region: "legs",    sugg: ["body_pain", "joint_pain"] },
  "foot-bl":   { labelEn: "Heel & foot (left)", labelUr: "پاؤں (پیچھے، بائیں)", labelSd: "پير (پوئتي، کاٻو)",  region: "legs",    sugg: ["joint_pain", "skin_problem"] },
  "foot-br":   { labelEn: "Heel & foot (right)",labelUr: "پاؤں (پیچھے، دائیں)", labelSd: "پير (پوئتي، ساڄو)",  region: "legs",    sugg: ["joint_pain", "skin_problem"] },
};

/* ───────────────────────────── SVG geometry ──────────────────────────────── */
/* ViewBox 0 0 220 460 · body centered on x=110 · viewer's left = smaller x.
   The silhouette is composed of torso+head+legs plus two separate arm capsules
   (narrow A-pose gap), all filled with the same opaque gradient.               */

/* Head (own subpath so the chin stays intact where the neck joins) */
const HEAD_PATH =
  "M110 11 " +
  "C 96 11 85.8 21.5 85.4 37.5 " +
  "C 85.1 47.5 87.8 56.5 92.3 62.8 " +
  "C 96.5 68.6 102.8 72.2 110 72.2 " +
  "C 117.2 72.2 123.5 68.6 127.7 62.8 " +
  "C 132.2 56.5 134.9 47.5 134.6 37.5 " +
  "C 134.2 21.5 124 11 110 11 Z";

/* Torso+legs loop (neck-down). Left side runs top→bottom, right side mirrors back up.
   The closing segment is the straight neck-top line, hidden behind the head. */
function buildTorso(): string {
  const left: [number, number][] = [
    [98.5, 62],     // neck top left (tucked inside the head so no seam shows)
    [98.5, 80],     // neck base left
    [84.5, 91.5],   // trapezius end left (widened, natural slope)
    [71.5, 98.5],   // shoulder point left (deltoid cap)
    [79.5, 118.5],  // armpit left
    [83.5, 142],    // chest side
    [85.5, 168],    // waist
    [75.5, 196],    // hip flare
    [74.5, 214],    // hip widest
    [75.5, 235],    // outer thigh top
    [77.5, 322],    // knee outer
    [79, 354],      // calf outer
    [83.5, 401],    // ankle outer
    [81.2, 419],    // heel outer
    [83, 433.2],    // heel bottom left
    [98, 433.2],    // toe front left
    [95, 401.5],    // ankle inner left
    [97.7, 341],    // inner shin
    [98.5, 322],    // inner knee
    [102.2, 273.5], // inner thigh
    [101.6, 240],   // inner thigh top
    [104.5, 227],   // crotch left
    [110, 226.5],   // crotch center
  ];
  const right = left.slice(0, -1).reverse().map(([x, y]) => [220 - x, y] as [number, number]);
  const pts = [...left, ...right];

  // Closed-loop Catmull-Rom → cubic bezier
  const n = pts.length;
  const P = (i: number) => pts[((i % n) + n) % n];
  let d = `M ${pts[0][0]} ${pts[0][1]} `;
  for (let i = 0; i < n; i++) {
    const p0 = P(i - 1);
    const p1 = P(i);
    const p2 = P(i + 1);
    const p3 = P(i + 2);
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0]} ${p2[1]} `;
  }
  return d + "Z";
}

const TORSO = buildTorso();

/* Arms hang in a relaxed A-pose and tuck INTO the torso at the shoulder, so
   the union reads as one seamless body (no light seam at the shoulder joint). */
const LEFT_ARM =
  "M85.5 95.5 " +
  "C 77.5 93 70.8 96 66.2 102 " +
  "C 61.2 108.8 58.5 117.5 57 127.5 " +
  "C 54.4 145.5 52.2 164.5 50.6 183.5 " +
  "C 49.4 199.5 48.4 217.5 47.6 235.5 " +
  "C 47.2 243.5 47.1 250 47.8 255 " +
  "C 46 262 46.2 271 48.6 278 " +
  "C 51 285.4 55.6 287.8 59 284.8 " +
  "C 61.4 282.2 62 275.6 61.8 268.6 " +
  "C 61.6 261.1 61.4 253.6 61.7 246.6 " +
  "C 63.4 225.6 65.4 204.6 67.6 185.6 " +
  "C 69.9 163.6 71.5 148 72.5 140 " +
  "C 73.5 133 74.5 130 76 128 " +
  "C 78 124.5 79.3 120 80.5 115 " +
  "C 81.8 109.5 83.5 103 86 97.5 Z";

const RIGHT_ARM_RAW =
  "M134.5 95.5 " +
  "C 142.5 93 149.2 96 153.8 102 " +
  "C 158.8 108.8 161.5 117.5 163 127.5 " +
  "C 165.6 145.5 167.8 164.5 169.4 183.5 " +
  "C 170.6 199.5 171.6 217.5 172.4 235.5 " +
  "C 172.8 243.5 172.9 250 172.2 255 " +
  "C 174 262 173.8 271 171.4 278 " +
  "C 169 285.4 164.4 287.8 161 284.8 " +
  "C 158.6 282.2 158 275.6 158.2 268.6 " +
  "C 158.4 261.1 158.6 253.6 158.3 246.6 " +
  "C 156.6 225.6 154.6 204.6 152.4 185.6 " +
  "C 150.1 163.6 148.5 148 147.5 140 " +
  "C 146.5 133 145.5 130 144 128 " +
  "C 142 124.5 140.7 120 139.5 115 " +
  "C 138.2 109.5 136.5 103 134 97.5 Z";

/* Mirroring a path flips its winding direction. With the default nonzero fill
   rule the right arm's overlap with the torso then cancels to a see-through
   hole at the shoulder. Reversing the traversal restores the same winding as
   the torso, head and left arm, so the union fills solid again. */
function reverseClosedPath(d: string): string {
  const nums = (d.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  const segs: number[][] = [];
  for (let i = 2; i < nums.length; i += 6) segs.push(nums.slice(i, i + 6));
  const pts: number[][] = [[nums[0], nums[1]]];
  for (const s of segs) pts.push([s[4], s[5]]);
  const parts: string[] = [`M ${pts[pts.length - 1][0]} ${pts[pts.length - 1][1]}`];
  for (let i = segs.length - 1; i >= 0; i--) {
    const [c1x, c1y, c2x, c2y] = segs[i];
    parts.push(`C ${c2x} ${c2y} ${c1x} ${c1y} ${pts[i][0]} ${pts[i][1]}`);
  }
  return parts.join(" ") + " Z";
}

const RIGHT_ARM = reverseClosedPath(RIGHT_ARM_RAW);

const SILHOUETTE = `${TORSO} ${HEAD_PATH} ${LEFT_ARM} ${RIGHT_ARM}`;

/* Subtle anatomy detail strokes */
const FRONT_DETAILS = [
  { d: "M95 98 C102 95.5 118 95.5 125 98", w: 1.4, o: 0.16 },   // clavicles
  { d: "M110 100 L110 157", w: 1.2, o: 0.10 },                   // sternum
  { d: "M96 106 C102 104.5 108 104.5 110 105 M124 106 C118 104.5 112 104.5 110 105", w: 1, o: 0.08 }, // pec hints
  { d: "M104 205 C108 206.5 112 206.5 116 205", w: 1.3, o: 0.16 }, // navel
  { d: "M100 168 C104 169.6 110 169.6 114 168 M99.5 178 C104 179.6 110 179.6 114.5 178", w: 1.1, o: 0.07 }, // soft ab hints
  { d: "M86 318 C88.6 316.4 91.4 316.4 94 318 M126 318 C128.6 316.4 131.4 316.4 134 318", w: 1.2, o: 0.15 }, // kneecap arcs
  { d: "M86 330 C88 333 90 334 92 333 M134 330 C132 333 130 334 128 333", w: 1.2, o: 0.14 }, // under-knee crease
  { d: "M92 352 C91 368 90.4 384 90 397 M128 352 C129 368 129.6 384 130 397", w: 1.1, o: 0.09 }, // shin crest
  { d: "M85 401 C86.5 403.5 89 404.6 91.5 404 M135 401 C133.5 403.5 131 404.6 128.5 404", w: 1.1, o: 0.12 }, // ankle hints
  { d: "M50 186 C53 188 56 188.5 59 187.5 M170 186 C167 188 164 188.5 161 187.5", w: 1.1, o: 0.13 }, // elbow creases
  { d: "M99 41 C101.5 39.8 105 39.8 107.5 41 M113 41 C115.5 39.8 119 39.8 121.5 41", w: 1.1, o: 0.28 }, // brows
  { d: "M100 47 C102 48.4 104.5 48.4 106.5 47 M114.5 47 C116.5 48.4 119 48.4 121 47", w: 1.2, o: 0.26 }, // eyes
  { d: "M110 47 L109.2 54 C109 55.8 111 55.8 111.2 54.2", w: 1, o: 0.20 },  // nose
  { d: "M105 63 C107.5 64.8 113 64.8 115.5 63", w: 1.2, o: 0.24 },          // mouth
  { d: "M85.5 40 C83.5 41 83 44.5 84.6 47 C86 49 88.6 48.6 89.3 46.6 M134.5 40 C136.5 41 137 44.5 135.4 47 C134 49 131.4 48.6 130.7 46.6", w: 1.1, o: 0.15 }, // ears
  // hand & finger hints (left + right)
  { d: "M50 277 C50.6 282.5 52 287 54 289.4 M170 277 C169.4 282.5 168 287 166 289.4", w: 1, o: 0.16 },
  { d: "M55.5 277.5 C55.8 282 56.6 286.5 58 288.4 M164.5 277.5 C164.2 282 163.4 286.5 162 288.4", w: 1, o: 0.13 },
  { d: "M44.8 264 C46.8 268 47.8 273.5 47.6 278.5 M175.2 264 C173.2 268 172.2 273.5 172.4 278.5", w: 1, o: 0.14 },
  // arm inner-edge creases (separation from torso)
  { d: "M73.6 130 C71.4 152 69.2 172 67.4 188 C65.8 206 63.8 226 62 245", w: 1.2, o: 0.12 },
  { d: "M146.4 130 C148.6 152 150.8 172 152.6 188 C154.2 206 156.2 226 158 245", w: 1.2, o: 0.12 },
  // soft inner-thigh depth line
  { d: "M110 236 C109.4 258 109.4 284 110 308", w: 7, o: 0.05 },
];

const BACK_DETAILS = [
  { d: "M110 96 L110 222", w: 1.6, o: 0.13 },                    // spine
  { d: "M92 112 C98 108 106 107.5 109 109 M128 112 C122 108 114 107.5 111 109", w: 1.3, o: 0.10 }, // scapula hints
  { d: "M100 130 C104 131.5 110 131.5 114 130 M100 142 C104 143.5 110 143.5 114.5 142", w: 1.1, o: 0.06 }, // back muscle hints
  { d: "M96 226 C102 224 118 224 124 226", w: 1.6, o: 0.15 },    // gluteal fold
  { d: "M86 318 C88.6 316.4 91.4 316.4 94 318 M126 318 C128.6 316.4 131.4 316.4 134 318", w: 1.2, o: 0.13 }, // knee back
  { d: "M86 350 C89 352.5 92 353 94 352 M134 350 C131 352.5 128 353 126 352", w: 1.1, o: 0.10 }, // calf hints
  { d: "M85.5 40 C83.5 41 83 44.5 84.6 47 C86 49 88.6 48.6 89.3 46.6 M134.5 40 C136.5 41 137 44.5 135.4 47 C134 49 131.4 48.6 130.7 46.6", w: 1.1, o: 0.13 }, // ears
  { d: "M73.6 130 C71.4 152 69.2 172 67.4 188 C65.8 206 63.8 226 62 245", w: 1.2, o: 0.12 },
  { d: "M146.4 130 C148.6 152 150.8 172 152.6 188 C154.2 206 156.2 226 158 245", w: 1.2, o: 0.12 },
  { d: "M110 236 C109.4 258 109.4 284 110 308", w: 7, o: 0.05 }, // inner-thigh depth line
];

/* Hair cap (back view) */
const HAIR_PATH = "M110 12.5 C97 12.5 87 22.5 86 36 C85.8 40 86.2 44 87 47.5 C90 43 92 36.5 92.5 31.5 C98 34 104 35 110 35 C116 35 122 34 127.5 31.5 C128 36.5 130 43 133 47.5 C133.8 44 134.2 40 134 36 C133 22.5 123 12.5 110 12.5 Z";

/* ───────────────────────────── Region shapes ─────────────────────────────── */
/* Clean horizontal bands that tile the body EXACTLY (clipped to the
   silhouette). Boundaries follow the drawn anatomy: chest ends 157 where the
   belly starts, lower belly ends 225 where the legs begin, knee band 318-344,
   ankle line 399. A tap at the stomach can therefore ONLY ever select the
   stomach. Later regions win tiny intentional overlaps (pelvis/thigh at the
   crotch, shin/foot at the ankle). */

interface PartShape { id: string; d: string; dot: [number, number]; }

const FRONT_PARTS: PartShape[] = [
  { id: "head", dot: [110, 28], d: "M110 11 C94.5 11 84.5 22.5 84.2 38 C83.9 49 87 58 91.8 64 C96 69.5 102.5 73 110 73 C117.5 73 124 69.5 128.2 64 C133 58 136.1 49 135.8 38 C135.5 22.5 125.5 11 110 11 Z" },
  { id: "face", dot: [110, 55], d: "M84.3 38 C90 41 100 43.5 110 43.5 C120 43.5 130 41 135.7 38 C136 49 133 58 128.2 64 C124 69.5 117.5 73 110 73 C102.5 73 96 69.5 91.8 64 C87 58 84 49 84.3 38 Z" },
  { id: "neck", dot: [110, 81], d: "M97.5 68 C101 71.5 119 71.5 122.5 68 L122.5 80 C122.5 86 126.5 89.8 134 93.8 L86 93.8 C93.5 89.8 97.5 86 97.5 80 Z" },
  { id: "chest-l", dot: [96, 124], d: "M81 94.5 L111.5 94.5 L111.5 158 L81 158 Z" },
  { id: "chest-r", dot: [124, 124], d: "M139 94.5 L108.5 94.5 L108.5 158 L139 158 Z" },
  { id: "abdomen", dot: [110, 180], d: "M74 157 L146 157 L146 206 L74 206 Z" },
  { id: "pelvis", dot: [110, 214], d: "M72 204 L148 204 L148 227 L72 227 Z" },
  { id: "shoulder-l", dot: [64, 108], d: "M44 92 L87 92 L87 129 L44 129 Z" },
  { id: "shoulder-r", dot: [156, 108], d: "M176 92 L133 92 L133 129 L176 129 Z" },
  { id: "uarm-l", dot: [60, 158], d: "M40 128 L82 128 L82 192 L40 192 Z" },
  { id: "uarm-r", dot: [160, 158], d: "M180 128 L138 128 L138 192 L180 192 Z" },
  { id: "farm-l", dot: [57, 218], d: "M38 191 L73 191 L73 248 L38 248 Z" },
  { id: "farm-r", dot: [163, 218], d: "M182 191 L147 191 L147 248 L182 248 Z" },
  { id: "hand-l", dot: [54, 267], d: "M36 247 L72 247 L72 296 L36 296 Z" },
  { id: "hand-r", dot: [166, 267], d: "M184 247 L148 247 L148 296 L184 296 Z" },
  { id: "thigh-l", dot: [90, 272], d: "M66 224 L110 224 L110 319 L66 319 Z" },
  { id: "thigh-r", dot: [130, 272], d: "M154 224 L110 224 L110 319 L154 319 Z" },
  { id: "knee-l", dot: [88, 331], d: "M66 318 L110 318 L110 344 L66 344 Z" },
  { id: "knee-r", dot: [132, 331], d: "M154 318 L110 318 L110 344 L154 344 Z" },
  { id: "shin-l", dot: [88, 371], d: "M66 343 L110 343 L110 401 L66 401 Z" },
  { id: "shin-r", dot: [132, 371], d: "M154 343 L110 343 L110 401 L154 401 Z" },
  { id: "foot-l", dot: [90, 416], d: "M56 399 L108 399 L108 436 L56 436 Z" },
  { id: "foot-r", dot: [130, 416], d: "M164 399 L112 399 L112 436 L164 436 Z" },
];

const BACK_PARTS: PartShape[] = [
  { id: "head-b", dot: [110, 28], d: "M110 11 C94.5 11 84.5 22.5 84.2 38 C83.9 49 87 58 91.8 64 C96 69.5 102.5 73 110 73 C117.5 73 124 69.5 128.2 64 C133 58 136.1 49 135.8 38 C135.5 22.5 125.5 11 110 11 Z" },
  { id: "neck-b", dot: [110, 82], d: "M97.5 68 C101 71.5 119 71.5 122.5 68 L122.5 78 C122.5 85.5 127 89.5 136.5 93.5 L83.5 93.5 C93 89.5 97.5 85.5 97.5 78 Z" },
  { id: "shoulder-l", dot: [64, 108], d: "M44 92 L87 92 L87 129 L44 129 Z" },
  { id: "shoulder-r", dot: [156, 108], d: "M176 92 L133 92 L133 129 L176 129 Z" },
  { id: "upback-l", dot: [94, 124], d: "M81 94.5 L110.5 94.5 L110.5 158 L81 158 Z" },
  { id: "upback-r", dot: [126, 124], d: "M139 94.5 L109.5 94.5 L109.5 158 L139 158 Z" },
  { id: "lowback", dot: [110, 178], d: "M74 157 L146 157 L146 206 L74 206 Z" },
  { id: "glute", dot: [110, 214], d: "M72 204 L148 204 L148 227 L72 227 Z" },
  { id: "uarm-bl", dot: [60, 158], d: "M40 128 L82 128 L82 192 L40 192 Z" },
  { id: "uarm-br", dot: [160, 158], d: "M180 128 L138 128 L138 192 L180 192 Z" },
  { id: "farm-bl", dot: [57, 218], d: "M38 191 L73 191 L73 248 L38 248 Z" },
  { id: "farm-br", dot: [163, 218], d: "M182 191 L147 191 L147 248 L182 248 Z" },
  { id: "hand-bl", dot: [54, 267], d: "M36 247 L72 247 L72 296 L36 296 Z" },
  { id: "hand-br", dot: [166, 267], d: "M184 247 L148 247 L148 296 L184 296 Z" },
  { id: "thigh-bl", dot: [90, 272], d: "M66 224 L110 224 L110 319 L66 319 Z" },
  { id: "thigh-br", dot: [130, 272], d: "M154 224 L110 224 L110 319 L154 319 Z" },
  { id: "calf-l", dot: [88, 362], d: "M66 318 L110 318 L110 401 L66 401 Z" },
  { id: "calf-r", dot: [132, 362], d: "M154 318 L110 318 L110 401 L154 401 Z" },
  { id: "foot-bl", dot: [90, 416], d: "M56 399 L108 399 L108 436 L56 436 Z" },
  { id: "foot-br", dot: [130, 416], d: "M164 399 L112 399 L112 436 L164 436 Z" },
];

/* ───────────────────────────── Component ─────────────────────────────────── */

type View = "front" | "back";

export function BodyMap({
  selectedParts,
  onTogglePart,
  activePart,
  onActivatePart,
  className,
}: {
  selectedParts: string[];
  onTogglePart: (id: string) => void;
  activePart?: string | null;
  onActivatePart?: (id: string | null) => void;
  onClear?: () => void;
  className?: string;
}) {
  const { lang } = useI18n();
  const [view, setView] = React.useState<View>("front");
  const [hover, setHover] = React.useState<string | null>(null);

  const parts = view === "front" ? FRONT_PARTS : BACK_PARTS;
  const details = view === "front" ? FRONT_DETAILS : BACK_DETAILS;

  const partLabel = (id: string) => {
    const info = PART_INFO[id];
    if (!info) return id;
    return lang === "ur" ? info.labelUr : lang === "sd" ? info.labelSd : info.labelEn;
  };

  const regionFill = (id: string) => {
    if (selectedParts.includes(id)) return "url(#gradPain)";
    if (hover === id || activePart === id) return "rgba(8,127,140,0.20)";
    return "transparent";
  };

  const regionStroke = (id: string) => {
    if (selectedParts.includes(id)) return "rgba(220,38,38,0.85)";
    if (hover === id || activePart === id) return "rgba(8,127,140,0.75)";
    return "transparent";
  };

  const num = (id: string) => selectedParts.indexOf(id) + 1;

  const tap = (id: string) => {
    onTogglePart(id);
    onActivatePart?.(id);
  };

  return (
    <div className={cn("relative", className)}>
      {/* Body canvas — cool clinical chart panel with a faint monitor grid */}
      <div className="relative rounded-3xl bg-gradient-to-b from-[#F1F6F9] via-[#EBF3F6] to-[#E2EEF3] dark:from-[#101F2B] dark:via-[#0D1924] dark:to-[#0A141D] border border-border/60 overflow-hidden">
        {/* clinical grid (echoes the VitalPulse monitor) */}
        <div className="ss-body-grid pointer-events-none absolute inset-0" aria-hidden />
        {/* ambient blobs */}
        <div className="pointer-events-none absolute -top-10 -start-10 size-40 rounded-full bg-cyan-100/60 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-12 -end-8 size-44 rounded-full bg-mint/50 blur-3xl" aria-hidden />
        {/* centre spotlight — gives the figure a scan-station feel */}
        <div className="ss-body-spot pointer-events-none absolute inset-0" aria-hidden />

        <div className="relative flex items-stretch pt-11 pb-8">
          {/* SVG body */}
          <div className="relative flex-1 min-w-0 flex justify-center">
            <AnimatePresence mode="wait" initial={false}>
              <motion.svg
                key={view}
                viewBox="0 0 220 460"
                className="h-[380px] sm:h-[450px] w-auto max-w-full touch-manipulation select-none"
                role="img"
                aria-label={view === "front" ? "Front body map" : "Back body map"}
                initial={{ opacity: 0, x: view === "front" ? -14 : 14, scale: 0.985 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: view === "front" ? 14 : -14, scale: 0.985 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
              >
                <defs>
                  <linearGradient id="gradBody" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F0F6F9" />
                    <stop offset="45%" stopColor="#DCE9EF" />
                    <stop offset="100%" stopColor="#C3D8E2" />
                  </linearGradient>
                  <linearGradient id="gradPain" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FCA5A5" stopOpacity="0.94" />
                    <stop offset="100%" stopColor="#EF4444" stopOpacity="0.90" />
                  </linearGradient>
                  <radialGradient id="gradHalo" cx="50%" cy="40%" r="62%">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.5" />
                    <stop offset="75%" stopColor="#FFFFFF" stopOpacity="0" />
                  </radialGradient>
                  <clipPath id="bodyClip">
                    <path d={SILHOUETTE} />
                  </clipPath>
                  <filter id="bodyShadow" x="-30%" y="-8%" width="160%" height="126%">
                    <feDropShadow dx="0" dy="7" stdDeviation="9" floodColor="#2E5468" floodOpacity="0.24" />
                  </filter>
                  <filter id="painGlow" x="-60%" y="-60%" width="220%" height="220%">
                    <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#EF4444" floodOpacity="0.5" />
                  </filter>
                  <filter id="softBlur" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="5" />
                  </filter>
                </defs>

                {/* platform glow — layered, echoes the 3D hologram base */}
                <ellipse cx="110" cy="441" rx="64" ry="8.5" fill="#0E9FB0" opacity="0.10" />
                <ellipse cx="110" cy="441" rx="40" ry="5.8" fill="#22D3EE" opacity="0.14" />
                <ellipse cx="110" cy="441" rx="64" ry="8.5" fill="none" stroke="#0E9FB0" strokeOpacity="0.24" strokeWidth="1" strokeDasharray="3 4" />
                <ellipse cx="110" cy="441.5" rx="30" ry="4.6" fill="#2E5468" opacity="0.10" />

                {/* base silhouette — stroke pass then fill pass keeps the outline
                    crisp around the multi-subpath union (head, torso, arms) */}
                <g filter="url(#bodyShadow)">
                  <path d={SILHOUETTE} fill="#C9DCE6" stroke="#5F8497" strokeWidth="2.8" strokeOpacity="0.55" strokeLinejoin="round" />
                  <path d={SILHOUETTE} fill="url(#gradBody)" />
                </g>
                <path d={SILHOUETTE} fill="url(#gradHalo)" pointerEvents="none" />

                {/* soft edge shading + centre light — gives the figure volume */}
                <g clipPath="url(#bodyClip)" pointerEvents="none">
                  <path d={SILHOUETTE} fill="none" stroke="#40617A" strokeOpacity="0.10" strokeWidth="20" strokeLinejoin="round" />
                  <path d={SILHOUETTE} fill="none" stroke="#40617A" strokeOpacity="0.10" strokeWidth="9" strokeLinejoin="round" />
                  <path d="M110 88 L110 220" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="30" strokeLinecap="round" filter="url(#softBlur)" />
                  <path d="M110 88 L110 220" stroke="#FFFFFF" strokeOpacity="0.20" strokeWidth="13" strokeLinecap="round" filter="url(#softBlur)" />
                </g>

                {/* anatomy detail strokes */}
                <g fill="none" stroke="#40617A" strokeLinecap="round" clipPath="url(#bodyClip)">
                  {view === "back" && <path d={HAIR_PATH} fill="#334C5C" opacity="0.85" stroke="none" />}
                  {details.map((s, i) => (
                    <path key={i} d={s.d} strokeWidth={s.w} opacity={s.o} />
                  ))}
                </g>

                {/* interactive regions — clipped to the body */}
                <g clipPath="url(#bodyClip)">
                  {parts.map((p) => {
                    const selected = selectedParts.includes(p.id);
                    return (
                      <g
                        key={p.id}
                        role="button"
                        tabIndex={0}
                        aria-pressed={selected}
                        aria-label={partLabel(p.id)}
                        className="cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        onClick={() => tap(p.id)}
                        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(p.id); } }}
                        onMouseEnter={() => setHover(p.id)}
                        onMouseLeave={() => setHover((h) => (h === p.id ? null : h))}
                      >
                        {/* hit area — small tolerance only, keeps boundaries exact */}
                        <path d={p.d} fill="transparent" stroke="transparent" strokeWidth="3" />
                        <path
                          d={p.d}
                          fill={regionFill(p.id)}
                          stroke={regionStroke(p.id)}
                          strokeWidth={selected ? 1.6 : 1.1}
                          strokeLinejoin="round"
                          style={{ transition: "fill 160ms ease, stroke 160ms ease" }}
                          filter={selected ? "url(#painGlow)" : undefined}
                          pointerEvents="none"
                        />
                        {/* pain marker */}
                        {selected && (
                          <g transform={`translate(${p.dot[0]}, ${p.dot[1]})`} style={{ pointerEvents: "none" }}>
                            <circle r="9" fill="#EF4444" opacity="0.25" className="ss-pain-halo" />
                            <circle r="6.4" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.6" />
                            <text y="2.9" textAnchor="middle" fontSize="7.6" fontWeight="700" fill="#FFFFFF">{num(p.id)}</text>
                          </g>
                        )}
                        <title>{partLabel(p.id)}</title>
                      </g>
                    );
                  })}
                </g>
              </motion.svg>
            </AnimatePresence>

            {/* hover / active readout — centred, sits above the hint chip */}
            <AnimatePresence>
              {(hover || activePart) && (
                <motion.div
                  key={(hover ?? activePart)!}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="pointer-events-none absolute bottom-11 left-1/2 -translate-x-1/2 z-10 rounded-full bg-navy/85 text-white text-[11px] font-semibold px-3 py-1.5 shadow-lg backdrop-blur max-w-[80%] truncate"
                >
                  {partLabel((hover ?? activePart)!)}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* floating view switcher — glass pill, top centre */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10">
          <div
            className="inline-flex rounded-full bg-white/85 dark:bg-[#16303D]/90 backdrop-blur p-1 border border-border/70 dark:border-white/10 shadow-sm"
            role="tablist"
            aria-label={lang === "en" ? "Body view" : "جسم کا رخ"}
          >
            {(["front", "back"] as View[]).map((v) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                onClick={() => { setView(v); onActivatePart?.(null); }}
                className={cn(
                  "relative rounded-full px-4 py-1.5 text-xs font-bold transition-colors",
                  view === v ? "text-white" : "text-slatebody hover:text-foreground",
                )}
              >
                {view === v && (
                  <motion.span layoutId="bodymap-view-pill" className="absolute inset-0 rounded-full bg-primary shadow-sm" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
                )}
                <span className="relative z-10">{v === "front" ? (lang === "en" ? "Front" : lang === "ur" ? "سامنے" : "اڳيان") : lang === "en" ? "Back" : lang === "ur" ? "پیچھے" : "پويان"}</span>
              </button>
            ))}
          </div>
        </div>

        {/* bottom hint chip — matches the 3D view's helper */}
        <div className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 z-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 backdrop-blur border border-border/60 px-3 py-1.5 text-[10.5px] font-semibold text-slatebody shadow-sm">
            <MousePointerClick className="size-3" />
            {lang === "en"
              ? "Tap a body part to mark pain"
              : lang === "ur"
                ? "درد والے حصے پر ٹیپ کریں"
                : "درد وارو حصو ڇپ ڪريو"}
          </span>
        </div>
      </div>

      {/* numbered chips for every marked spot */}
      {selectedParts.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5 items-center">
          <span className="text-[10.5px] font-bold uppercase tracking-wide text-slatebody me-1">
            {lang === "en" ? "Marked spots" : lang === "ur" ? "نشان زد جگہیں" : "نشاندھي ٿيل جايون"}
          </span>
          <AnimatePresence initial={false}>
            {selectedParts.map((id) => (
              <motion.button
                key={id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: "spring", stiffness: 420, damping: 30 }}
                onClick={() => { onTogglePart(id); onActivatePart?.(id); }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                  activePart === id ? "border-red-300 bg-red-50 text-red-800" : "border-border bg-white/80 text-foreground",
                )}
              >
                <span className="grid place-items-center size-4 rounded-full bg-[#DC2626] text-white text-[9px] font-bold">{num(id)}</span>
                {partLabel(id)}
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

/* Suggested symptoms for the active part — used by the checklist screen */
export function PartSuggestions({
  partId,
  selected,
  onToggleSymptom,
}: {
  partId: string | null;
  selected: string[];
  onToggleSymptom: (id: string) => void;
}) {
  const { lang } = useI18n();
  const info = partId ? PART_INFO[partId] : null;

  return (
    <AnimatePresence initial={false}>
      {info && (
        <motion.div
          key={partId}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.24, ease: "easeOut" }}
          className="overflow-hidden"
        >
          <div className="mt-2.5 rounded-2xl border border-teal-200/80 bg-teal-50/60 dark:border-teal-900/60 dark:bg-teal-950/30 p-3.5">
            <div className="text-xs font-bold text-secondary-foreground mb-2">
              {lang === "en" ? "What do you feel in your" : lang === "ur" ? "مجھے اس جگہ محسوس ہوتا ہے" : "مون کي هن جاء تي محسوس ٿيندو آهي"}{" "}
              <span className="text-primary">
                {lang === "ur" ? info.labelUr : lang === "sd" ? info.labelSd : info.labelEn}
              </span>
              {lang === "en" ? "?" : "؟"}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {info.sugg.map((sid) => {
                const s = symptomById(sid);
                if (!s) return null;
                const active = selected.includes(sid);
                const name = lang === "ur" ? s.nameUr : lang === "sd" ? s.nameSd : s.nameEn;
                return (
                  <button
                    key={sid}
                    onClick={() => onToggleSymptom(sid)}
                    aria-pressed={active}
                    className={cn(
                      "rounded-full border-2 px-3 py-1.5 text-xs font-semibold transition-all active:scale-95",
                      active ? "border-primary bg-primary text-primary-foreground shadow-sm" : "border-border bg-white/80 text-slatebody hover:border-primary/50",
                    )}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
