# VitalSense — Clinical Features Requiring Professional Validation

**Status: all clinical content ships as DRAFT and is labelled as such in-product.**
The platform must not be used with real patients until a qualified review board
(complete list below) approves each artefact and its version string.

## Artefacts to review & approve

| # | Artefact | Location | Version string | Key risks to validate |
| --- | --- | --- | --- | --- |
| 1 | Red-flag emergency rules (15 rules) | `src/lib/clinical/redflags.ts` | `VS-REDFLAGS-2026.12-draft2` | Sensitivity of keyword patterns (en/roman-ur/urdu/sindhi), false-negative risk, threshold choices (severity ≥7 chest pain etc.) |
| 2 | Same-day urgency rules (8 rules) | `src/lib/clinical/redflags.ts` | same file | Escalation thresholds (fever ≥39.5 °C / >3 days, dengue watch-window logic) |
| 3 | Triage outcome mapping (4 urgency levels) | `src/lib/clinical/triage.ts` | `VS-TRIAGE-2026.11-draft1` | needs_attention vs lower_urgency boundary (severity/duration/worsening), wording of "lower urgency ≠ healthy" |
| 4 | Symptom catalog (20 items, 3 languages) | `src/lib/clinical/symptoms.ts` | `VS-SYMPT-2026.11-draft1` | Urdu/Sindhi terminology correctness, region relevance |
| 5 | Follow-up question bank (core + per-symptom + context) | `src/lib/clinical/questions.ts` | `VS-QUESTIONS-2026.12-draft2` | Clinical completeness per symptom, translation quality, question burden |
| 6 | Possible-explanations content | `src/lib/clinical/triage.ts` `explanationsFor()` | with triage | Accuracy/uncertainty phrasing, no probability claims, local epidemiology (dengue/malaria/TB) |
| 7 | Recommended next steps + emergency guidance | `src/lib/clinical/triage.ts` `stepsFor()` / `EMERGENCY_GUIDANCE` | with triage | First-aid advice correctness (recovery position, pressure for bleeding), number correctness |
| 8 | Follow-up safety re-check | `src/lib/clinical/triage.ts` `followUpSafety()` | with triage | Escalation logic for worsening / new red-flag symptoms |
| 9 | Health education articles (8 topics × en/ur/sd) | `src/lib/seed/articles.ts` | reviewedNote field | Medical accuracy, Urdu/Sindhi translation quality, review dates |
| 10 | LLM system prompts (extraction / chat / explanation) | `src/lib/ai/pipeline.ts` | — | No diagnosis leakage, language quality, refusal behaviour on red flags |
| 11 | PDF report wording & disclaimers | `src/lib/pdf.ts`, `src/lib/report-data.ts` | — | Legal disclaimer sufficiency, patient-reported vs AI-generated labelling |
| 12 | Emergency directory (1122 / 115 / 1123) | `src/lib/seed/hospitals.ts` | — | Per-region verification before deployment |

## Suggested approval process

1. Independent review by ≥2 clinicians (EM physician + family medicine) per artefact.
2. Test with translated patient panels for Urdu/Sindhi comprehension.
3. Sign-off recorded in `ClinicalProtocol` table (`status: approved`, `approvedBy`, `approvedAt`).
4. Flip version strings from `draftN` to `v1.0`.
5. Re-review on any change to the rule files (semver the version strings).

## Known limitations (must stay visible in product)

- Screening relies on self-reported information only — no vitals, examinations or tests.
- The LLM can mis-transcribe or mis-extract; patients confirm extracted data before triage.
- Urgency categories are risk communication, not diagnoses; "Lower Apparent Urgency" is explicitly not proof of health.
- Emergency numbers are region-specific and must be re-verified at deployment.
