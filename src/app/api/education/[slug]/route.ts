import { db } from "@/lib/db";
import { ok, fail, handleError } from "@/lib/api-utils";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(req: Request, ctx: Ctx) {
  try {
    await ensureSeeded();
    const { slug } = await ctx.params;
    const lang = (new URL(req.url).searchParams.get("lang") ?? "en") as "en" | "ur" | "sd";
    const a = await db.healthArticle.findUnique({ where: { slug } });
    if (!a || !a.isPublished) return fail(404, "Article not found.");
    return ok({
      article: {
        slug: a.slug,
        category: a.category,
        title: lang === "ur" ? a.titleUr : lang === "sd" ? a.titleSd : a.titleEn,
        body: lang === "ur" ? a.bodyUr : lang === "sd" ? a.bodySd : a.bodyEn,
        readMinutes: a.readMinutes,
        reviewedNote: a.reviewedNote,
        reviewedAt: a.reviewedAt,
        fallbackNote: lang !== "en" ? "Original reviewed copy is in English; this translation is a community draft." : null,
      },
    });
  } catch (err) {
    return handleError(err);
  }
}
