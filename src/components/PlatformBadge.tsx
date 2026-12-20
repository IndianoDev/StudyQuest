"use client";

import type { Platform, StepType } from "@/lib/types";
import { STEP_TYPE_LABEL } from "@/lib/game";
import { PixelIcon, type IconName } from "./ui/icons";

const PLATFORM_STYLES: Record<Platform, { label: string; icon: IconName; className: string }> = {
  UDEMY: {
    label: "Udemy",
    icon: "platform",
    className: "bg-purple-500/15 text-purple-300 border-purple-500/35 html-light:text-purple-700",
  },
  DIO: {
    label: "DIO",
    icon: "platform",
    className: "bg-sky-500/15 text-sky-300 border-sky-500/35",
  },
  YOUTUBE: {
    label: "YouTube",
    icon: "play",
    className: "bg-rose-500/15 text-rose-300 border-rose-500/35",
  },
  DOCS: {
    label: "Docs / Livro",
    icon: "fileText",
    className: "bg-amber-500/15 text-amber-300 border-amber-500/35",
  },
  OUTRO: {
    label: "Extra",
    icon: "sparkles",
    className: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
  },
};

export function PlatformBadge({ platform }: { platform: Platform }) {
  const cfg = PLATFORM_STYLES[platform] ?? PLATFORM_STYLES.OUTRO;
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-semibold border ${cfg.className}`}>
      <PixelIcon name={cfg.icon} size={24} className="w-3.5 h-3.5" />
      <span>{cfg.label}</span>
    </span>
  );
}

export function StepTypeBadge({ stepType }: { stepType: StepType }) {
  if (stepType === "BOSS_PROJECT") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-semibold bg-amber-500/20 text-amber-400 border border-amber-500/40">
        <PixelIcon name="boss" size={24} className="w-3.5 h-3.5" />
        <span>{STEP_TYPE_LABEL[stepType]}</span>
      </span>
    );
  }
  if (stepType === "QUIZ") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md font-semibold bg-teal-500/15 text-teal-400 border border-teal-500/35">
        <PixelIcon name="quiz" size={24} className="w-3.5 h-3.5" />
        <span>{STEP_TYPE_LABEL[stepType]}</span>
      </span>
    );
  }
  return null;
}
