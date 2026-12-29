"use client";
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Home, Stethoscope, FolderHeart, UserRound, MapPin, Settings, LogOut, Siren, Sun, Moon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "./shared/ui";
import { useI18n } from "./lib/i18n";
import { navigate } from "./lib/router";
import { useApp } from "./lib/store";
import { api } from "./lib/api";

// Minimal navigation: 4 destinations in the dock, nothing else. Hospitals sits
// on the dashboard tiles, Settings lives inside Profile. No drawer, no clutter.
const NAV = [
  { key: "home", icon: Home, labelKey: "nav_home", path: "dashboard" },
  { key: "checkup", icon: Stethoscope, labelKey: "nav_screening", path: "screening" },
  { key: "health", icon: FolderHeart, labelKey: "nav_health", path: "health" },
  { key: "profile", icon: UserRound, labelKey: "nav_profile", path: "profile" },
] as const;

const SECONDARY = [
  { key: "hospitals", icon: MapPin, labelKey: "nav_hospitals", path: "hospitals" },
  { key: "settings", icon: Settings, labelKey: "nav_settings", path: "settings" },
] as const;

// Which nav item should light up for a given route segment
const ACTIVE: Record<string, string> = {
  "": "home",
  dashboard: "home",
  hospitals: "home",
  emergency: "home",
  screening: "checkup",
  health: "health",
  history: "health",
  reports: "health",
  education: "health",
  vitals: "health",
  meds: "health",
  profile: "profile",
  settings: "profile",
};

export function AppShell({ active, children }: { active: string; children: React.ReactNode }) {
  const { t } = useI18n();
  const { me, refresh } = useApp();
  const activeKey = ACTIVE[active] ?? "home";
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    try { localStorage.setItem("ss_theme", next ? "dark" : "light"); } catch { /* private mode */ }
    document.documentElement.classList.toggle("dark", next);
  };

  const doLogout = async () => {
    await api.post("/api/auth/logout");
    await refresh();
    navigate("");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Top bar */}
      <header className="sticky top-0 z-40">
        <div className="absolute inset-0 bg-background/55 backdrop-blur-xl border-b border-white/60 dark:border-white/10" aria-hidden />
        <div className="relative flex items-center justify-between gap-3 px-4 sm:px-6 h-16 max-w-7xl mx-auto w-full">
          <div className="flex items-center gap-2">
            <button onClick={() => navigate("dashboard")} aria-label="Home">
              <Logo size={34} />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="grid place-items-center size-10 rounded-full ss-glass text-slatebody hover:text-foreground hover:scale-105 active:scale-95 transition-all"
              aria-label={isDark ? "Light mode" : "Dark mode"}
              title={isDark ? "Light mode" : "Dark mode"}
            >
              {isDark ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}
            </button>
            <button
              onClick={() => navigate("emergency")}
              aria-label={t("nav_emergency")}
              title={t("nav_emergency")}
              className="ss-pulse-ring grid place-items-center size-11 rounded-full bg-gradient-to-br from-[#DC2626] to-[#EF4444] text-white shadow-lg shadow-red-600/25 hover:shadow-red-600/40 hover:scale-[1.05] active:scale-95 transition-all"
            >
              <Siren className="size-5" />
            </button>
            {me?.authenticated && (
              <button
                onClick={doLogout}
                className="grid place-items-center size-10 rounded-full ss-glass text-slatebody hover:text-foreground hover:scale-105 active:scale-95 transition-all"
                aria-label={t("logout")}
                title={t("logout")}
              >
                <LogOut className="size-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1 w-full max-w-7xl mx-auto">
        {/* Desktop sidebar — 4 primary + 2 quiet secondary links */}
        <aside className="hidden lg:block w-60 shrink-0 py-6 pe-6">
          <div className="sticky top-24 ss-glass rounded-3xl p-3">
            <nav className="flex flex-col gap-1" aria-label="Main">
              {NAV.map((item) => {
                const isActive = activeKey === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => navigate(item.path)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "relative flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors text-start",
                      isActive ? "text-white" : "text-slatebody hover:bg-white/70 hover:text-secondary-foreground",
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="ss-nav-pill"
                        className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#087F8C] to-[#0AA0AF] shadow-md shadow-teal-900/20"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      />
                    )}
                    <item.icon className="relative z-10 size-[18px] shrink-0" />
                    <span className="relative z-10">{t(item.labelKey)}</span>
                  </button>
                );
              })}
            </nav>
            <div className="mt-3 pt-3 border-t border-border/50 flex flex-col gap-0.5">
              {SECONDARY.map((item) => (
                <button
                  key={item.key}
                  onClick={() => navigate(item.path)}
                  className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-[13px] text-muted-foreground hover:text-foreground hover:bg-white/60 transition-colors text-start"
                >
                  <item.icon className="size-4" />
                  {t(item.labelKey)}
                </button>
              ))}
            </div>
            <div className="mt-3 px-3 text-[11px] leading-relaxed text-muted-foreground">
              VitalSense v1.0<br />Not a medical device.
            </div>
          </div>
        </aside>

        <main className="flex-1 min-w-0 py-5 sm:py-6 px-4 sm:px-6 pb-32 lg:pb-8">{children}</main>
      </div>

      {/* Mobile floating dock — 4 items, Checkup as center hero button */}
      <nav
        className="fixed bottom-3 inset-x-0 z-40 lg:hidden px-4"
        aria-label="Bottom"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0px)" }}
      >
        <div className="ss-dock mx-auto max-w-md rounded-[26px] px-2 py-1.5">
          <div className="grid grid-cols-4 items-end">
            {NAV.map((item) => {
              const isActive = activeKey === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => navigate(item.path)}
                  aria-current={isActive ? "page" : undefined}
                  className="flex flex-col items-center gap-1 py-2"
                >
                  <span className="relative grid place-items-center">
                    {isActive && (
                      <motion.span
                        layoutId="ss-dock-pill"
                        className="absolute -inset-2 rounded-2xl bg-secondary"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      />
                    )}
                    <item.icon className={cn("relative z-10 size-[22px] transition-colors", isActive ? "text-secondary-foreground" : "text-slatebody")} />
                  </span>
                  <span className={cn("relative z-10 text-[10px] font-semibold", isActive ? "text-secondary-foreground" : "text-slatebody")}>{t(item.labelKey)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}
