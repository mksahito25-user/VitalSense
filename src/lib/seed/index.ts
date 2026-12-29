import { db } from "@/lib/db";
import { HOSPITALS, HOSPITAL_DATA_NOTE } from "./hospitals";
import { ARTICLES } from "./articles";
import { SYMPTOMS } from "@/lib/clinical/symptoms";

let seeded = false;

/** Idempotent seeding — safe to call on every request. */
export async function ensureSeeded() {
  if (seeded) return;
  try {
    const hospitalCount = await db.hospital.count();
    if (hospitalCount === 0) {
      await db.hospital.createMany({
        data: HOSPITALS.map((h) => ({
          id: `hs_${h.key}`,
          name: h.name,
          city: h.city,
          address: h.address,
          phone: h.phone ?? undefined,
          lat: h.lat,
          lng: h.lng,
          type: h.type,
          services: JSON.stringify(h.services),
          isEmergency: h.isEmergency,
          is24x7: h.is24x7,
          verified: false,
          source: "starter_list",
          dataNote: HOSPITAL_DATA_NOTE,
        })),
      });
    }

    const articleCount = await db.healthArticle.count();
    if (articleCount === 0) {
      await db.healthArticle.createMany({
        data: ARTICLES.map((a) => ({
          slug: a.slug,
          category: a.category,
          titleEn: a.titleEn,
          titleUr: a.titleUr,
          titleSd: a.titleSd,
          bodyEn: a.bodyEn,
          bodyUr: a.bodyUr,
          bodySd: a.bodySd,
          readMinutes: a.readMinutes,
          reviewedNote: "Draft. Pending clinical review",
          isPublished: true,
        })),
      });
    }

    const symptomCount = await db.symptom.count();
    if (symptomCount === 0) {
      await db.symptom.createMany({
        data: SYMPTOMS.map((s) => ({
          id: s.id,
          nameEn: s.nameEn,
          nameUr: s.nameUr,
          nameSd: s.nameSd,
          category: s.category,
          bodyRegion: s.region,
        })),
      });
    }
    seeded = true;
  } catch (e) {
    console.error("[seed] failed:", (e as Error).message);
  }
}
