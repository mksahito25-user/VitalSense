"use client";
// VitalSense root SPA — single visible route "/" with hash-based views.
import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRoute, navigate } from "./lib/router";
import { I18nProvider, useI18n } from "./lib/i18n";
import { AppProvider, useApp } from "./lib/store";
import { PulseLoader } from "./shared/ui";
import { AppShell } from "./shell";
import { WelcomeScreen } from "./screens/welcome";
import { RegisterScreen, LoginScreen, ForgotScreen } from "./screens/auth";
import { OnboardingScreen } from "./screens/onboarding";
import { DashboardScreen } from "./screens/dashboard";
import { ScreeningScreen } from "./screens/screening";
import { SymptomsScreen } from "./screens/symptoms";
import { SharedSummaryView } from "./screens/result";
import { EmergencyScreen } from "./screens/emergency";
import { HospitalsScreen } from "./screens/hospitals";
import { HealthScreen, type HealthTab } from "./screens/health";
import { VitalsScreen } from "./screens/vitals";
import { MedicationsScreen } from "./screens/medications";
import { EducationScreen } from "./screens/education";
import { ProfileScreen } from "./screens/profile";
import { SettingsScreen } from "./screens/settings";
import { useEffect } from "react";

function Router() {
  const route = useRoute();
  const { me, loading } = useApp();
  const { t } = useI18n();

  // PWA service worker
  useEffect(() => {
    if ("serviceWorker" in navigator && window.location.protocol === "https:") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  // Redirect to onboarding in an effect (never during render)
  const authed = !!me?.authenticated;
  const onboardingDone = me?.user?.profile?.onboardingCompleted ?? false;
  const topRaw = route.segments[0] ?? "";
  useEffect(() => {
    if (authed && !onboardingDone && topRaw !== "onboarding") {
      navigate("onboarding", { replace: true });
    }
  }, [authed, onboardingDone, topRaw]);

  if (loading) return (
    <div className="min-h-screen grid place-items-center bg-background">
      <div className="ss-aurora" aria-hidden />
      <PulseLoader label={t("loading")} />
    </div>
  );

  // Public share view (token link works without login)
  if (route.segments[0] === "share") {
    return (
      <>
        <div className="ss-aurora" aria-hidden />
        <SharedSummaryView token={route.segments[1] ?? ""} />
      </>
    );
  }

  const top = route.segments[0] ?? "";

  // Public screens (no account needed): welcome, auth, emergency, hospitals, education
  const publicScreens: Record<string, boolean> = { "": true, register: true, login: true, forgot: true, emergency: true, hospitals: true, education: true };

  if (!authed) {
    if (publicScreens[top] || top === "") {
      const publicScreen = (() => {
        if (top === "emergency") return <EmergencyScreen />;
        if (top === "hospitals") return <HospitalsScreen query={route.query} />;
        if (top === "education") return <EducationScreen query={route.query} />;
        if (top === "register") return <RegisterScreen />;
        if (top === "login") return <LoginScreen />;
        if (top === "forgot") return <ForgotScreen />;
        return <WelcomeScreen />;
      })();
      return (
        <>
          <div className="ss-aurora" aria-hidden />
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={top || "welcome"}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              {publicScreen}
            </motion.div>
          </AnimatePresence>
        </>
      );
    }
    // private route without session → welcome
    return <WelcomeScreen />;
  }

  // Authenticated: force onboarding until completed (render follows the effect redirect)
  if (!onboardingDone) {
    return <OnboardingScreen />;
  }
  if (top === "onboarding") return <OnboardingScreen />;

  const screen = (() => {
    switch (top) {
      case "": case "dashboard": return <DashboardScreen />;
      case "screening": return <ScreeningScreen route={route} />;
      case "symptoms": return <SymptomsScreen route={route} />;
      case "emergency": return <EmergencyScreen />;
      case "hospitals": return <HospitalsScreen query={route.query} />;
      case "health": return <HealthScreen tab={((route.query.get("tab") as HealthTab) || "history")} />;
      case "vitals": return <VitalsScreen />;
      case "meds": return <MedicationsScreen />;
      case "history": return <HealthScreen tab="history" />;
      case "reports": return <HealthScreen tab="reports" />;
      case "education":
        // deep link with ?article=slug renders the full education reader
        return route.query.get("article")
          ? <EducationScreen query={route.query} />
          : <HealthScreen tab="education" />;
      case "profile": return <ProfileScreen />;
      case "settings": return <SettingsScreen />;
      default: return <DashboardScreen />;
    }
  })();

  return (
    <AppShell active={top === "symptoms" ? "screening" : (top || "dashboard")}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={top || "dashboard"}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          {screen}
        </motion.div>
      </AnimatePresence>
    </AppShell>
  );
}

export function VitalSenseApp() {
  return (
    <I18nProvider>
      <AppProvider>
        <Router />
      </AppProvider>
    </I18nProvider>
  );
}
