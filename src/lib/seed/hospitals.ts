// Starter list of healthcare facilities. Coordinates are approximate and details are
// unverified, so the UI tells people to call before visiting.

export interface HospitalSeed {
  key: string;
  name: string;
  city: string;
  address: string;
  phone: string | null;
  lat: number;
  lng: number;
  type: "government" | "private" | "clinic" | "diagnostic_lab";
  services: string[];
  isEmergency: boolean;
  is24x7: boolean;
}

const NOTE = "Details are not verified. Call before you go.";

export const HOSPITALS: HospitalSeed[] = [
  // ── Karachi ────────────────────────────────────────────────────────────────
  {
    key: "akuh_khi", name: "Aga Khan University Hospital", city: "Karachi",
    address: "Stadium Road, Karachi", phone: "021-111-253-253",
    lat: 24.8918, lng: 67.0742, type: "private",
    services: ["Emergency", "ICU", "Laboratory", "Radiology", "Cardiology", "Pharmacy"],
    isEmergency: true, is24x7: true,
  },
  {
    key: "jpmc_khi", name: "Jinnah Postgraduate Medical Centre (JPMC)", city: "Karachi",
    address: "Rafiqui Shaheed Road, Karachi", phone: null,
    lat: 24.8556, lng: 67.0408, type: "government",
    services: ["Emergency", "Trauma Centre", "ICU", "Laboratory", "Burn Centre"],
    isEmergency: true, is24x7: true,
  },
  {
    key: "chk_khi", name: "Dr. Ruth K. M. Pfau Civil Hospital Karachi", city: "Karachi",
    address: "M.A. Jinnah Road, Karachi", phone: null,
    lat: 24.8607, lng: 67.0311, type: "government",
    services: ["Emergency", "ICU", "Laboratory", "Radiology", "Surgery"],
    isEmergency: true, is24x7: true,
  },
  {
    key: "lnh_khi", name: "Liaquat National Hospital", city: "Karachi",
    address: "Stadium Road, Karachi", phone: null,
    lat: 24.9032, lng: 67.0854, type: "private",
    services: ["Emergency", "ICU", "Laboratory", "Radiology", "Neurology"],
    isEmergency: true, is24x7: true,
  },
  {
    key: "indus_khi", name: "Indus Hospital & Health Network (Korangi)", city: "Karachi",
    address: "Korangi Crossing, Karachi", phone: null,
    lat: 24.8413, lng: 67.1300, type: "private",
    services: ["Emergency", "Pediatrics", "Laboratory", "Dialysis"],
    isEmergency: true, is24x7: true,
  },
  // ── Lahore ─────────────────────────────────────────────────────────────────
  {
    key: "services_lhr", name: "Services Hospital, Lahore", city: "Lahore",
    address: "Jail Road, Lahore", phone: null,
    lat: 31.5379, lng: 74.3287, type: "government",
    services: ["Emergency", "ICU", "Laboratory", "Radiology", "Surgery"],
    isEmergency: true, is24x7: true,
  },
  {
    key: "jinnah_lhr", name: "Jinnah Hospital, Lahore", city: "Lahore",
    address: "Allama Shabbir Ahmed Usmani Road, Lahore", phone: null,
    lat: 31.5060, lng: 74.3230, type: "government",
    services: ["Emergency", "Trauma Centre", "ICU", "Laboratory"],
    isEmergency: true, is24x7: true,
  },
  {
    key: "gangaram_lhr", name: "Sir Ganga Ram Hospital, Lahore", city: "Lahore",
    address: "Queen's Road, Lahore", phone: null,
    lat: 31.5600, lng: 74.3100, type: "government",
    services: ["Emergency", "Laboratory", "Radiology", "Orthopedics"],
    isEmergency: true, is24x7: true,
  },
  // ── Islamabad / Rawalpindi ────────────────────────────────────────────────
  {
    key: "shifa_isb", name: "Shifa International Hospital, Islamabad", city: "Islamabad",
    address: "Sector H-8/4, Islamabad", phone: null,
    lat: 33.6860, lng: 73.0500, type: "private",
    services: ["Emergency", "ICU", "Laboratory", "Cardiology", "Radiology"],
    isEmergency: true, is24x7: true,
  },
  {
    key: "pims_isb", name: "Pakistan Institute of Medical Sciences (PIMS)", city: "Islamabad",
    address: "G-8/3, Islamabad", phone: null,
    lat: 33.7040, lng: 73.0480, type: "government",
    services: ["Emergency", "ICU", "Burn Centre", "Laboratory", "Pediatrics"],
    isEmergency: true, is24x7: true,
  },
  {
    key: "holyfamily_rwp", name: "Holy Family Hospital, Rawalpindi", city: "Rawalpindi",
    address: "District Headquarters, Rawalpindi", phone: null,
    lat: 33.6260, lng: 73.0700, type: "government",
    services: ["Emergency", "ICU", "Laboratory", "Maternity"],
    isEmergency: true, is24x7: true,
  },
  // ── Other major cities ────────────────────────────────────────────────────
  {
    key: "nishtar_mux", name: "Nishtar Hospital, Multan", city: "Multan",
    address: "Nishtar Road, Multan", phone: null,
    lat: 29.7060, lng: 72.5600, type: "government",
    services: ["Emergency", "ICU", "Laboratory", "Surgery"],
    isEmergency: true, is24x7: true,
  },
  {
    key: "lrh_pesh", name: "Lady Reading Hospital, Peshawar", city: "Peshawar",
    address: "Soekarno Square, Peshawar", phone: null,
    lat: 34.0050, lng: 71.5650, type: "government",
    services: ["Emergency", "Trauma Centre", "ICU", "Laboratory"],
    isEmergency: true, is24x7: true,
  },
  {
    key: "bolan_qta", name: "Bolan Medical Complex, Quetta", city: "Quetta",
    address: "Brewery Road, Quetta", phone: null,
    lat: 30.1830, lng: 66.9750, type: "government",
    services: ["Emergency", "Laboratory", "Maternity"],
    isEmergency: true, is24x7: true,
  },
];

export const HOSPITAL_DATA_NOTE = NOTE;

// ── National emergency directory (region-configurable) ───────────────────────
// ⚠️ Must be re-verified per region before production deployment.
export const EMERGENCY_NUMBERS = [
  { key: "rescue", label: "Rescue 1122", number: "1122", descEn: "Ambulance & rescue service (Punjab, Sindh, KP, Balochistan)", descUr: "ایمبولینس اور ریسکیو سروس", descSd: "ايمبرولينس ۽ ريسڪيو سروس" },
  { key: "edhi", label: "Edhi Ambulance", number: "115", descEn: "Edhi Foundation ambulance service", descUr: "عیدی فاؤنڈیشن ایمبولینس سروس", descSd: "ايدي فائونڊيشن ایمبرولينس سروس" },
  { key: "tabeeb", label: "Sindh Tele Tabeeb", number: "1123", descEn: "Sindh health helpline (advice line, NOT ambulance dispatch)", descUr: "سندھ ہیلپ لائن (صحت مشورہ، ایمبولینس نہیں)", descSd: "سنڌ هيلپ لائن (صحت مشورو، ایمبرولينس نه)" },
];
