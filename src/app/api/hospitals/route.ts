import { db } from "@/lib/db";
import { ok, handleError } from "@/lib/api-utils";
import { ensureSeeded } from "@/lib/seed";
import { EMERGENCY_NUMBERS } from "@/lib/seed/hospitals";

export const dynamic = "force-dynamic";

// Healthcare facility discovery. Works WITHOUT location (search by city/name).
// If lat/lng provided, results include distance. Data is an unverified starter list.
export async function GET(req: Request) {
  try {
    await ensureSeeded();
    const url = new URL(req.url);
    const q = url.searchParams.get("q")?.trim() ?? "";
    const city = url.searchParams.get("city")?.trim() ?? "";
    const type = url.searchParams.get("type")?.trim() ?? "";
    const emergencyOnly = url.searchParams.get("emergency") === "1";
    const open247 = url.searchParams.get("247") === "1";
    const lat = Number(url.searchParams.get("lat"));
    const lng = Number(url.searchParams.get("lng"));
    const hasLoc = Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);

    const rows = await db.hospital.findMany({
      where: {
        ...(city ? { city: { contains: city, mode: "insensitive" } } : {}),
        ...(type ? { type: { in: type.split(",").filter(Boolean) } } : {}),
        ...(emergencyOnly ? { isEmergency: true } : {}),
        ...(open247 ? { is24x7: true } : {}),
      },
    });

    const qLower = q.toLowerCase();
    const list = rows.filter((h) => !qLower || h.name.toLowerCase().includes(qLower) || h.address.toLowerCase().includes(qLower));

    const withMeta = list.map((h) => {
      let distanceKm: number | null = null;
      if (hasLoc) {
        const R = 6371;
        const dLat = ((h.lat - lat) * Math.PI) / 180;
        const dLng = ((h.lng - lng) * Math.PI) / 180;
        const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat * Math.PI) / 180) * Math.cos((h.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
        distanceKm = Math.round(2 * R * Math.asin(Math.sqrt(a)) * 10) / 10;
      }
      return {
        id: h.id, name: h.name, city: h.city, address: h.address, phone: h.phone,
        lat: h.lat, lng: h.lng, type: h.type,
        services: JSON.parse(h.services) as string[],
        isEmergency: h.isEmergency, is24x7: h.is24x7,
        verified: h.verified, source: h.source, dataNote: h.dataNote,
        distanceKm,
        mapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lng}`,
      };
    });

    // Clinically appropriate ordering: emergency facilities with ED first.
    withMeta.sort((a, b) => {
      const score = (h: typeof a) => (h.isEmergency ? 0 : 1) * 10 + (h.distanceKm !== null ? Math.min(h.distanceKm / 10, 5) : 5);
      return score(a) - score(b);
    });

    return ok({ hospitals: withMeta, hasLocation: hasLoc, emergencyNumbers: EMERGENCY_NUMBERS, dataSource: "starter_list" });
  } catch (err) {
    return handleError(err);
  }
}
