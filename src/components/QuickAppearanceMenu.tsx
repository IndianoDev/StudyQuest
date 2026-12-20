"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useStudyQuestStore } from "@/lib/store";
import type { AvatarVariant } from "@/lib/types";
import type { TimeMode } from "./HudHeader";
import { PixelIcon, type IconName } from "./ui/icons";

interface QuickAppearanceMenuProps {
  lightMode: boolean;
  onToggleTheme: () => void;
  showTimeControl: boolean;
  timeMode: TimeMode;
  onSelectTimeMode: (mode: TimeMode) => void;
}

const TIME_OPTIONS: Array<{ id: TimeMode; label: string; icon: IconName }> = [
  { id: "auto", label: "Auto", icon: "weather" },
  { id: "day", label: "Manhã", icon: "sun" },
  { id: "sunset", label: "Tarde", icon: "weather" },
  { id: "night", label: "Noite", icon: "moon" },
];

export function QuickAppearanceMenu({
  lightMode,
  onToggleTheme,
  showTimeControl,
  timeMode,
  onSelectTimeMode,
}: QuickAppearanceMenuProps) {
  const avatar = useStudyQuestStore((s) => s.data.profile.avatar);
  const setProfileAvatar = useStudyQuestStore((s) => s.setProfileAvatar);

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const isFemale = avatar === "female";
  const avatarSrc = isFemale
    ? "/assets/map/prop-coder-avatar-female.png"
    : "/assets/map/prop-coder-avatar.png";

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative flex flex-col items-end">
      {/* Botão flutuante Warm Glassmorphism (canto superior direito abaixo do HUD) */}
      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.96 }}
        aria-expanded={open}
        aria-label="Personalizar aparência, personagem, tema e iluminação"
        className={`warm-glass group flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-2xl border transition cursor-pointer ${
          open
            ? "border-amber-300/70 ring-1 ring-amber-300/40"
            : "border-[var(--glass-border-strong)]/60 hover:border-amber-300/65"
        }`}
      >
        <span className="w-7 h-7 rounded-xl bg-amber-500/15 border border-amber-300/35 flex items-center justify-center overflow-hidden shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={avatarSrc}
            alt=""
            aria-hidden="true"
            className="w-6 h-6 object-contain pixel-canvas"
          />
        </span>

        <span className="w-6 h-6 rounded-lg warm-glass-elevated flex items-center justify-center text-amber-300">
          <PixelIcon name={lightMode ? "sun" : "moon"} size={24} className="w-4 h-4" />
        </span>

        {showTimeControl && (
          <span className="hidden sm:flex w-6 h-6 rounded-lg warm-glass-elevated items-center justify-center text-amber-200">
            <PixelIcon name="weather" size={24} className="w-4 h-4" />
          </span>
        )}

        <PixelIcon
          name={open ? "chevronUp" : "chevronDown"}
          size={24}
          className="w-3.5 h-3.5 text-[var(--text-secondary)] group-hover:text-amber-300 transition"
        />
      </motion.button>

      {/* Popover Warm Glassmorphism com Personagem, Tema Claro/Escuro e Iluminação 2D */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="mt-2 w-[264px] sm:w-[280px] warm-glass !bg-[var(--card)]/95 border-[var(--glass-border-strong)] p-3.5 space-y-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--glass-border)]">
              <span className="text-xs font-extrabold tracking-tight text-amber-300 flex items-center gap-1.5">
                <PixelIcon name="sparkles" size={24} className="w-4 h-4" />
                <span>Visual & Acampamento</span>
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar painel de aparência"
                className="w-7 h-7 rounded-lg warm-glass-elevated flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <PixelIcon name="close" size={24} className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* 1. Personagem no Mapa */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-[var(--text-secondary)]">Personagem na Trilha</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    {
                      id: "male" as AvatarVariant,
                      label: "Masculino",
                      src: "/assets/map/prop-coder-avatar.png",
                    },
                    {
                      id: "female" as AvatarVariant,
                      label: "Feminino",
                      src: "/assets/map/prop-coder-avatar-female.png",
                    },
                  ] as const
                ).map((opt) => {
                  const selected = avatar === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setProfileAvatar(opt.id)}
                      aria-pressed={selected}
                      className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition cursor-pointer ${
                        selected
                          ? "warm-glass-elevated border-amber-300/75 ring-1 ring-amber-300/35 text-[var(--text-primary)] font-bold"
                          : "bg-black/20 border-[var(--glass-border)] text-[var(--text-secondary)] hover:border-amber-200/35"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={opt.src}
                        alt=""
                        aria-hidden="true"
                        className="w-10 h-10 object-contain pixel-canvas"
                      />
                      <span className="text-[11px]">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
              {isFemale && (
                <p className="text-[10px] text-emerald-300 leading-snug">
                  Gatinhos rajadinho, preto e rajado cinza ativados pelo trajeto!
                </p>
              )}
            </div>

            {/* 2. Tema Claro / Escuro */}
            <div className="space-y-1.5 pt-2 border-t border-[var(--glass-border)]">
              <div className="text-[11px] font-bold text-[var(--text-secondary)]">Tema da Interface</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (lightMode) onToggleTheme();
                  }}
                  aria-pressed={!lightMode}
                  className={`px-2.5 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    !lightMode
                      ? "pill-nav-active"
                      : "bg-black/15 border-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <PixelIcon name="moon" size={24} className="w-4 h-4" />
                  <span>Noturno</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!lightMode) onToggleTheme();
                  }}
                  aria-pressed={lightMode}
                  className={`px-2.5 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    lightMode
                      ? "pill-nav-active"
                      : "bg-black/15 border-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <PixelIcon name="sun" size={24} className="w-4 h-4" />
                  <span>Claro</span>
                </button>
              </div>
            </div>

            {/* 3. Clima / Iluminação do Mapa 2D */}
            {showTimeControl && (
              <div className="space-y-1.5 pt-2 border-t border-[var(--glass-border)]">
                <div className="text-[11px] font-bold text-[var(--text-secondary)]">Iluminação do Mapa 2D</div>
                <div className="grid grid-cols-4 gap-1">
                  {TIME_OPTIONS.map((opt) => {
                    const active = timeMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSelectTimeMode(opt.id)}
                        aria-pressed={active}
                        className={`py-1.5 px-1 rounded-xl border text-[10px] font-semibold flex flex-col items-center gap-0.5 transition cursor-pointer ${
                          active
                            ? "pill-nav-active"
                            : "bg-black/15 border-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <PixelIcon name={opt.icon} size={24} className="w-3.5 h-3.5" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
