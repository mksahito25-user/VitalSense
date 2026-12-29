// Shared client types for VitalSense
export type Lang = "en" | "ur" | "sd";

export interface Me {
  authenticated: boolean;
  user?: {
    id: string;
    name: string;
    email: string;
    profile: PatientProfile | null;
  };
}

export interface PatientProfile {
  age: number | null;
  dateOfBirth: string | null;
  gender: string | null;
  city: string | null;
  preferredLanguage: Lang;
  medicalHistory: string | null;
  existingConditions: string | null;
  allergies: string | null;
  currentMedications: string | null;
  bloodGroup: string | null;
  onboardingCompleted: boolean;
  reminderPreference: string;
}

export interface SymptomDef {
  id: string;
  nameEn: string;
  nameUr: string;
  nameSd: string;
  category: string;
  region: string;
  icon: string;
}

export interface QuestionOption {
  value: string;
  en: string;
  ur: string;
  sd: string;
}

export interface PublicQuestion {
  id: string;
  type: "boolean" | "choice" | "multi" | "number" | "text";
  en: string;
  ur: string;
  sd: string;
  options?: QuestionOption[];
  min?: number;
  max?: number;
  optional?: boolean;
}

export interface RedFlagInfo {
  key: string;
  labelEn: string;
  rationaleEn: string;
}

export interface EmergencyInfo {
  triggered: boolean;
  flags: RedFlagInfo[];
}

export interface ScreeningListItem {
  id: string;
  code: string;
  method: string;
  status: string;
  subjectName: string | null;
  subjectType: string;
  createdAt: string;
  completedAt: string | null;
  selectedSymptoms: string[];
  urgency: string | null;
  lastFollowUp: { status: string; createdAt: string } | null;
  reports: { id: string; type: string; title: string; createdAt: string }[];
}

export interface Outcome {
  urgency: "emergency" | "urgent" | "needs_attention" | "lower_urgency";
  engine: string;
  matchedRedFlags: RedFlagInfo[];
  matchedUrgent: RedFlagInfo[];
  reasoningTrace: string[];
  possibleExplanations: string[];
  recommendedSteps: string[];
  whenEmergencyEn: string;
  missingInfo: string[];
  protocolVersion: string;
}

export interface HospitalItem {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string | null;
  lat: number;
  lng: number;
  type: string;
  services: string[];
  isEmergency: boolean;
  is24x7: boolean;
  verified: boolean;
  source: string;
  dataNote: string | null;
  distanceKm: number | null;
  mapsUrl: string;
}

export interface EmergencyNumber {
  key: string;
  label: string;
  number: string;
  descEn: string;
  descUr: string;
  descSd: string;
}

export interface ReportItem {
  id: string;
  type: string;
  title: string;
  screeningId: string | null;
  screeningCode: string | null;
  createdAt: string;
  activeShares: { token: string; expiresAt: string; url: string }[];
}

export interface FamilyProfile {
  id: string;
  name: string;
  relationship: string;
  age: number | null;
  gender: string | null;
  notes: string | null;
  accessLevel: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relationship: string | null;
  isPrimary: boolean;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  at: string;
}
