"use client";
// Health Education (Module 13) — categories, search, multilingual articles.
// Category icons and colour tints so topics are recognised before they are read.
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Search, GraduationCap, ChevronRight, ArrowLeft, ShieldCheck, LayoutGrid,
  Thermometer, Bug, Activity, HeartPulse, GlassWater, Wind, Apple, ShieldPlus, Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Spinner, EmptyState, ErrorNote, Banner } from "../shared/ui";
import { useI18n } from "../lib/i18n";
import { api, ApiError, fmtDate } from "../lib/api";

interface ArticleMeta {
  slug: string; category: string; title: string; excerpt: string; readMinutes: number; reviewedNote: string; reviewedAt: string | null;
}
interface ArticleFull extends ArticleMeta { body: string; fallbackNote: string | null }

const CATEGORIES = [
  { id: "", en: "All", ur: "سب", sd: "سڀ", icon: LayoutGrid, tint: "bg-secondary text-secondary-foreground" },
  { id: "fever", en: "Fever", ur: "بخار", sd: "بخار", icon: Thermometer, tint: "bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300" },
  { id: "dengue", en: "Dengue", ur: "ڈینگی", sd: "ڊينگو", icon: Bug, tint: "bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300" },
  { id: "diabetes", en: "Diabetes", ur: "ذیابیطس", sd: "شوگري", icon: Activity, tint: "bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300" },
  { id: "blood_pressure", en: "Blood Pressure", ur: "بلڈ پریشر", sd: "بلڊ پريشر", icon: HeartPulse, tint: "bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-300" },
  { id: "dehydration", en: "Dehydration", ur: "پانی کی کمی", sd: "پاڻي جي گهٽتائي", icon: GlassWater, tint: "bg-cyan-100 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-300" },
  { id: "respiratory", en: "Respiratory", ur: "سانس", sd: "ساهه", icon: Wind, tint: "bg-teal-100 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300" },
  { id: "nutrition", en: "Nutrition", ur: "غذائیت", sd: "غذائي", icon: Apple, tint: "bg-lime-100 text-lime-600 dark:bg-lime-950/60 dark:text-lime-300" },
  { id: "preventive", en: "Preventive Care", ur: "بچاؤ", sd: "بچاءُ", icon: ShieldPlus, tint: "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300" },
];

const catOf = (id: string) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];

export function EducationScreen({ query }: { query: URLSearchParams }) {
  const { t, lang, rtl } = useI18n();
  const openSlug = query.get("article");
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<ArticleMeta[] | null>(null);
  const [article, setArticle] = useState<ArticleFull | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const id = setTimeout(async () => {
      try {
        const res = await api.get<{ articles: ArticleMeta[] }>(`/api/education?category=${category}&q=${encodeURIComponent(q)}&lang=${lang}`);
        setItems(res.articles);
      } catch (err) { setError(err instanceof ApiError ? err.message : t("error_generic")); }
    }, 250);
    return () => clearTimeout(id);
  }, [category, q, lang, t]);

  useEffect(() => {
    if (!openSlug) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get<{ article: ArticleFull }>(`/api/education/${openSlug}?lang=${lang}`);
        if (!cancelled) setArticle(res.article);
        window.scrollTo({ top: 0 });
      } catch (err) { if (!cancelled) setError(err instanceof ApiError ? err.message : t("error_generic")); }
    })();
    return () => { cancelled = true; };
  }, [openSlug, lang, t]);

  // derived: only show article when it matches the open slug (avoids stale view)
  const showing = openSlug && article && article.slug === openSlug ? article : null;

  if (openSlug && showing) {
    const art = showing;
    const cat = catOf(art.category);
    return (
      <div className="max-w-2xl space-y-4 ss-fade-up">
        <button onClick={() => window.history.back()} className="flex items-center gap-1.5 text-sm text-slatebody hover:text-foreground">
          <ArrowLeft className="size-4 rtl:rotate-180" /> {t("back")}
        </button>
        <article className="ss-card p-6">
          <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wide">
            <span className={cn("grid place-items-center size-7 rounded-lg", cat.tint)}>
              <cat.icon className="size-4" />
            </span>
            {lang === "en" ? cat.en : lang === "ur" ? cat.ur : cat.sd}
          </div>
          <h1 className="mt-2.5 text-xl font-extrabold tracking-tight leading-snug">{art.title}</h1>
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 font-semibold">
              <Clock className="size-3" /> {art.readMinutes} {t("min_read")}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 font-semibold">
              <ShieldCheck className="size-3 text-primary" /> {t("reviewed_note")}: {art.reviewedNote}
            </span>
            {art.reviewedAt && <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 font-semibold">{fmtDate(art.reviewedAt, lang)}</span>}
          </div>
          {art.fallbackNote && <Banner kind="info" title={art.fallbackNote} className="mt-3" />}
          <div className={cn("mt-5 text-[15px] leading-[1.85] whitespace-pre-wrap", lang === "ur" && "font-urdu", lang === "sd" && "font-sindhi")} dir={lang === "en" ? "ltr" : "rtl"}>
            {art.body}
          </div>
          <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-muted/60 border border-border/60 p-3.5 text-xs text-slatebody leading-relaxed">
            <ShieldCheck className="size-4 text-primary shrink-0 mt-0.5" />
            {t("result_disclaimer")}
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-4">
      {/* Friendly header */}
      <div className="flex items-center gap-3 ss-fade-up">
        <span className="grid place-items-center size-11 rounded-2xl ss-hero-gradient text-white shadow-md shadow-teal-900/15 shrink-0">
          <GraduationCap className="size-5.5" />
        </span>
        <div className="min-w-0">
          <h1 className="text-lg font-extrabold tracking-tight leading-tight">{t("edu_title")}</h1>
          <p className="text-xs text-muted-foreground">{t("edu_sub")}</p>
        </div>
      </div>

      <div className="relative ss-fade-up">
        <Search className="absolute start-3.5 top-1/2 -translate-y-1/2 size-4.5 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("edu_search")} className="w-full ss-card ps-11 pe-4 py-3 text-sm outline-none focus:border-primary bg-card rounded-2xl border-2 border-border" />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 ss-scroll ss-fade-up">
        {CATEGORIES.map((c) => {
          const active = category === c.id;
          const Icon = c.icon;
          return (
            <button
              key={c.id || "all"}
              onClick={() => setCategory(c.id)}
              aria-pressed={active}
              className={cn(
                "shrink-0 inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-2 text-xs font-bold transition-all",
                active
                  ? "border-transparent ss-hero-gradient text-white shadow-md shadow-teal-900/20"
                  : "border-border bg-card text-slatebody hover:border-primary/40",
              )}
            >
              <Icon className="size-3.5" />
              {lang === "en" ? c.en : lang === "ur" ? c.ur : c.sd}
            </button>
          );
        })}
      </div>

      {error && <ErrorNote message={error} />}
      {items === null ? (
        <Spinner label={t("loading")} />
      ) : items.length === 0 ? (
        <EmptyState icon={<GraduationCap className="size-8" />} title={lang === "en" ? "No topics found" : "کوئی موضوع نہیں ملا"} />
      ) : (
        <div className="grid sm:grid-cols-2 gap-2.5">
          {items.map((a, i) => {
            const cat = catOf(a.category);
            const Icon = cat.icon;
            return (
              <motion.a
                key={a.slug}
                href={`#/education?article=${a.slug}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.05, 0.3), duration: 0.3, ease: "easeOut" }}
                className="ss-card ss-card-hover p-4 flex items-center gap-3"
              >
                <span className={cn("grid place-items-center size-11 rounded-xl shrink-0", cat.tint)}>
                  <Icon className="size-5" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-bold text-sm leading-snug">{a.title}</span>
                  <span className="block text-xs text-muted-foreground mt-0.5 line-clamp-2">{a.excerpt}</span>
                  <span className="mt-1.5 inline-flex items-center gap-1 text-[10.5px] text-muted-foreground/80 font-semibold">
                    <Clock className="size-3" /> {a.readMinutes} {t("min_read")}
                  </span>
                </span>
                <ChevronRight className="size-4.5 text-muted-foreground rtl:rotate-180 shrink-0" />
              </motion.a>
            );
          })}
        </div>
      )}
    </div>
  );
}
