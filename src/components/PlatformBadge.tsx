"use client";

import type { Platform, StepType } from "@/lib/types";
import { STEP_TYPE_LABEL } from "@/lib/game";

const PLATFORM_STYLES: Record<Platform, { label: string; className: string }> = {
  UDEMY: {
    label: "Udemy",
    className: "bg-purple-500/15 text-purple-300 border-purple-500/35 html-light:text-purple-700",
  },
  DIO: {
    label: "DIO",
    className: "bg-sky-500/15 text-sky-300 border-sky-500/35",
  },
  YOUTUBE: {
    label: "YouTube",
    className: "bg-rose-500/15 text-rose-300 border-rose-500/35",
  },
  DOCS: {
    label: "Docs / Livro",
    className: "bg-amber-500/15 text-amber-300 border-amber-500/35",
  },
  OUTRO: {
    label: "Extra",
    className: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
  },
};

export function PlatformBadge({ platform }: { platform: Platform }) {
  const cfg = PLATFORM_STYLES[platform] ?? PLATFORM_STYLES.OUTRO;
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-semibold border ${cfg.className}`}>
      <span>🎓</span>
      <span>{cfg.label}</span>
    </span>
  );
}

export function StepTypeBadge({ stepType }: { stepType: StepType }) {
  if (stepType === "BOSS_PROJECT") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-semibold bg-amber-500/20 text-amber-400 border border-amber-500/40">
        🐉 {STEP_TYPE_LABEL[stepType]}
      </span>
    );
  }
  if (stepType === "QUIZ") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-semibold bg-teal-500/15 text-teal-400 border border-teal-500/35">
        🧩 {STEP_TYPE_LABEL[stepType]}
      </span>
    );
  }
  return null;
}
