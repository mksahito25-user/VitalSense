"use client";
// VitalSense AI persona — gradient orb, badges and thinking indicator.
// The orb is the app's "AI presence": used on welcome, dashboard, screening hub,
// as the chat avatar, and on voice capture (listening state).
import React from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function AiOrb({ size = 96, listening = false, className }: { size?: number; listening?: boolean; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("ss-orb shrink-0", listening && "ss-orb-listening", className)}
      style={{ width: size, height: size }}
    />
  );
}

export function AiBadge({ label, className }: { label?: string; className?: string }) {
  // Distinct AI mark: breathing gradient dot + sparkle + shimmering text.
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full bg-white/80 border border-white px-2.5 py-1 text-[10.5px] font-extrabold tracking-wide shadow-sm", className)}>
      <span className="relative grid place-items-center size-3.5" aria-hidden>
        <span className="absolute inset-0 rounded-full bg-gradient-to-br from-[#087F8C] via-[#8B5CF6] to-[#EC4899] opacity-90 ss-ai-dot" />
        <span className="absolute -inset-0.5 rounded-full bg-[#8B5CF6]/30 ss-ai-dot-ring" />
      </span>
      <Sparkles className="size-3 text-[#8B5CF6] dark:text-violet-300" aria-hidden />
      <span className="ss-shimmer-text">{label ?? "AI"}</span>
    </span>
  );
}

export function AiThinking({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-1.5 text-muted-foreground" role="status" aria-live="polite">
      <span className="ss-thinking inline-flex items-center" aria-hidden>
        <span /><span /><span />
      </span>
      {label && <span className="text-xs">{label}</span>}
      <span className="sr-only">{label ?? "AI is thinking"}</span>
    </div>
  );
}

/* Chat avatar — mini orb with white ring */
export function AiAvatar({ size = 34 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="ss-orb shrink-0 ring-2 ring-white shadow-md"
      style={{ width: size, height: size }}
    />
  );
}
