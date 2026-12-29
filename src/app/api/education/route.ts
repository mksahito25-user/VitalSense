import { db } from "@/lib/db";
import { ok, handleError } from "@/lib/api-utils";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await ensureSeeded();
    const url = new URL(req.url);
    const category = url.searchParams.get("category")?.trim() ?? "";
    const q = url.searchParams.get("q")?.trim().toLowerCase() ?? "";
    const lang = (url.searchParams.get("lang") ?? "en") as "en" | "ur" | "sd";

    const rows = await db.healthArticle.findMany({ where: { isPublished: true, ...(category ? { category } : {}) } });
    const articles = rows
      .filter((a) => !q || [a.titleEn, a.titleUr, a.titleSd].some((t) => t.toLowerCase().includes(q)))
      .map((a) => ({
        slug: a.slug,
        category: a.category,
        title: lang === "ur" ? a.titleUr : lang === "sd" ? a.titleSd : a.titleEn,
        excerpt: (lang === "ur" ? a.bodyUr : lang === "sd" ? a.bodySd : a.bodyEn).split("\n")[0].slice(0, 140),
        readMinutes: a.readMinutes,
        reviewedNote: a.reviewedNote,
        reviewedAt: a.reviewedAt,
      }));
    return ok({ articles });
  } catch (err) {
    return handleError(err);
  }
}
