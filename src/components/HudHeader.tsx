"use client";

import { useState } from "react";
import {
  BellRinging,
  BookOpenText,
  CloudSun,
  MapTrifold,
  MoonStars,
  Storefront,
  SunDim,
  Ticket,
} from "@phosphor-icons/react";
import { levelInfo, streakStatus } from "@/lib/game";
import { useStudyQuestStore } from "@/lib/store";
import { PixelAtlasIcon } from "./PixelAtlasIcon";

export type MainTab = "map" | "grimoire" | "shop" | "bag";
export type TimeMode = "auto" | "day" | "sunset" | "night";

interface HudHeaderProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  lightMode: boolean;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  cloudConnected: boolean;
  timeMode?: TimeMode;
  onCycleTimeMode?: () => void;
  floating?: boolean;
}

const TIME_LABELS: Record<TimeMode, string> = {
  auto: "Hora Real",
  day: "Manhã",
  sunset: "Entardecer",
  night: "Noite",
};

export function HudHeader({
  activeTab,
  onSelectTab,
  lightMode,
  onToggleTheme,
  onOpenSettings,
  cloudConnected,
  timeMode = "auto",
  onCycleTimeMode,
  floating = false,
}: HudHeaderProps) {
  const data = useStudyQuestStore((s) => s.data);
  const setCampaignTitle = useStudyQuestStore((s) => s.setCampaignTitle);

  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(data.campaign.title);

  const lvl = levelInfo(data.profile.xp);
  const streak = streakStatus(data);
  const pct = Math.max(4, Math.min(100, Math.round(lvl.progress * 100)));
  const unusedTickets = data.tickets.filter((t) => !t.usedAt).length;

  function submitTitle() {
    setCampaignTitle(draftTitle);
    setEditingTitle(false);
  }

  const navTabs: Array<{ id: MainTab; label: string; Icon: typeof MapTrifold; badge?: number }> = [
    { id: "map", label: "Mapa", Icon: MapTrifold },
    { id: "grimoire", label: "Grimório", Icon: BookOpenText },
    { id: "shop", label: "Taverna", Icon: Storefront },
    { id: "bag", label: "Tickets", Icon: Ticket, badge: unusedTickets },
  ];

  return (
    <header
      className={`warm-glass px-3.5 py-2.5 sm:px-4 sm:py-3 transition-all ${
        floating ? "w-full" : ""
      }`}
    >
      {/* DESKTOP / TABLET HUD (fiel à barra superior da referência) */}
      <div className="hidden md:flex items-center justify-between gap-4">
        {/* Marca + Título da Campanha */}
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-400/35 flex items-center justify-center shadow-inner">
              <MapTrifold size={16} weight="duotone" className="text-amber-300" aria-hidden="true" />
            </span>
            <span className="text-sm font-extrabold tracking-tight">StudyQuest</span>
          </div>

          <span className="h-4 w-px bg-[var(--glass-border)]" aria-hidden="true" />

          {editingTitle ? (
            <input
              type="text"
              autoFocus
              aria-label="Editar título da campanha"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={submitTitle}
              onKeyDown={(e) => e.key === "Enter" && submitTitle()}
              className="px-2 py-0.5 rounded-lg warm-glass-elevated text-sm font-semibold w-48 focus:outline-none focus:border-amber-400"
            />
          ) : (
            <button
              type="button"
              title="Clique para renomear sua trilha"
              onClick={() => {
                setDraftTitle(data.campaign.title);
                setEditingTitle(true);
              }}
              className="text-sm font-semibold text-[var(--text-primary)] hover:text-amber-300 transition truncate max-w-[200px] cursor-pointer"
            >
              {data.campaign.title}
            </button>
          )}
        </div>

        {/* Barra de Nível + XP Arcane Dawn (centro) */}
        <div className="flex-1 max-w-sm min-w-[200px]">
          <div className="flex items-baseline justify-between gap-2 text-xs mb-1">
            <span className="font-bold text-[var(--text-primary)]" title={lvl.title}>
              Nível <span className="font-tabular">{lvl.level}</span>
              <span className="hidden xl:inline text-[var(--text-secondary)] font-medium"> · {lvl.title}</span>
            </span>
            <span className="font-tabular text-[11px] text-[var(--text-secondary)]">
              {lvl.xpIntoLevel.toLocaleString("pt-BR")} / {lvl.xpForNext.toLocaleString("pt-BR")} XP
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={lvl.xpIntoLevel}
            aria-valuemin={0}
            aria-valuemax={lvl.xpForNext}
            aria-label="Progresso de experiência do nível atual"
            className="w-full h-2.5 rounded-full bg-black/40 border border-white/10 overflow-hidden p-[1px]"
          >
            <div
              className="h-full rounded-full xp-bar-arcane transition-all duration-500 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Economia (Ouro + Fogueira) & Controles */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Ouro */}
          <div
            title="Moeda da Taverna — gaste sem perder Nível"
            className="px-2.5 py-1.5 rounded-xl warm-glass-elevated flex items-center gap-1.5 text-xs font-bold"
          >
            <PixelAtlasIcon kind="coin" size={16} />
            <span className="font-tabular text-amber-300">
              {data.profile.gold.toLocaleString("pt-BR")}
            </span>
            <span className="text-[var(--text-secondary)] font-medium">Ouro</span>
          </div>

          {/* Fogueira / Escudo */}
          <div
            title={
              streak.protectedToday
                ? "Dia Livre ativo! Fogueira protegida por 24h"
                : "Dias seguidos mantendo sua fogueira acesa"
            }
            className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 text-xs font-bold ${
              streak.protectedToday
                ? "bg-emerald-950/65 border-emerald-400/40 text-emerald-300"
                : "bg-amber-950/55 border-orange-400/35 text-orange-200"
            }`}
          >
            <PixelAtlasIcon kind={streak.protectedToday ? "shield" : "flame"} size={16} />
            <span className="font-tabular">
              {streak.count} {streak.count === 1 ? "dia" : "dias"}
            </span>
          </div>

          {/* Navegação compacta integrada ao HUD */}
          <nav aria-label="Seções principais" className="hidden lg:flex items-center gap-1 pl-1 border-l border-[var(--glass-border)]">
            {navTabs.map(({ id, label, Icon, badge }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  aria-current={active ? "page" : undefined}
                  className={`relative px-2.5 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                    active
                      ? "bg-amber-400/20 text-amber-200 border border-amber-300/40"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5"
                  }`}
                >
                  <Icon size={15} weight={active ? "fill" : "duotone"} aria-hidden="true" />
                  <span>{label}</span>
                  {typeof badge === "number" && badge > 0 && (
                    <span className="px-1.5 rounded-full bg-amber-400 text-stone-950 font-tabular text-[10px] font-extrabold">
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Clima 2D + Tema + Push/Sync */}
          <div className="flex items-center gap-1 pl-1 border-l border-[var(--glass-border)]">
            {activeTab === "map" && onCycleTimeMode && (
              <button
                type="button"
                onClick={onCycleTimeMode}
                title={`Ciclo de iluminação 2D: ${TIME_LABELS[timeMode]}`}
                aria-label={`Alternar iluminação do mapa 2D (${TIME_LABELS[timeMode]})`}
                className="h-8 px-2 rounded-xl warm-glass-elevated text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 transition cursor-pointer"
              >
                <CloudSun size={15} weight="duotone" className="text-amber-300" aria-hidden="true" />
                <span className="hidden xl:inline">{TIME_LABELS[timeMode]}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={lightMode ? "Ativar tema noturno quente" : "Ativar tema claro pergaminho"}
              title={lightMode ? "Modo Noturno Quente" : "Modo Pergaminho Claro"}
              className="w-8 h-8 rounded-xl warm-glass-elevated flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
            >
              {lightMode ? <MoonStars size={16} weight="duotone" /> : <SunDim size={16} weight="duotone" />}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Notificações Push, iPhone e Sincronização Nuvem"
              title="Notificações Push & Sincronização Supabase"
              className="relative w-8 h-8 rounded-xl warm-glass-elevated flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
            >
              <BellRinging size={16} weight="duotone" />
              <span
                className={`absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${
                  cloudConnected ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE / IPHONE HUD (fiel ao frame do iPhone da referência + alvos de toque >=44px) */}
      <div className="md:hidden space-y-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              const next = window.prompt("Nome da sua trilha:", data.campaign.title);
              if (next && next.trim()) setCampaignTitle(next);
            }}
            className="text-sm font-bold tracking-tight truncate text-left min-h-[36px] flex items-center cursor-pointer"
          >
            {data.campaign.title}
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="px-2 py-1 rounded-full warm-glass-elevated flex items-center gap-1 text-xs font-bold">
              <PixelAtlasIcon kind="coin" size={14} />
              <span className="font-tabular text-amber-300">{data.profile.gold}</span>
            </div>

            <div
              className={`px-2.5 py-1 rounded-full border flex items-center gap-1 text-xs font-bold ${
                streak.protectedToday
                  ? "bg-emerald-950/70 border-emerald-400/40 text-emerald-300"
                  : "bg-amber-950/60 border-orange-400/35 text-orange-200"
              }`}
            >
              <PixelAtlasIcon kind={streak.protectedToday ? "shield" : "flame"} size={14} />
              <span className="font-tabular">
                {streak.count} {streak.count === 1 ? "dia" : "dias"}
              </span>
            </div>

            {activeTab === "map" && onCycleTimeMode && (
              <button
                type="button"
                onClick={onCycleTimeMode}
                aria-label="Alternar clima do mapa 2D"
                className="w-9 h-9 rounded-xl warm-glass-elevated flex items-center justify-center cursor-pointer"
              >
                <CloudSun size={17} weight="duotone" className="text-amber-300" />
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Abrir configurações de Push e Nuvem"
              className="relative w-9 h-9 rounded-xl warm-glass-elevated flex items-center justify-center cursor-pointer"
            >
              <BellRinging size={17} weight="duotone" />
              <span
                className={`absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${
                  cloudConnected ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
            </button>
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between text-[11px] mb-1">
            <span className="font-semibold text-[var(--text-primary)]">
              Nível <span className="font-tabular">{lvl.level}</span> ·{" "}
              <span className="text-[var(--text-secondary)]">{lvl.title}</span>
            </span>
            <span className="font-tabular text-[var(--text-secondary)]">
              {lvl.xpIntoLevel.toLocaleString("pt-BR")} / {lvl.xpForNext.toLocaleString("pt-BR")} XP
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-black/45 border border-white/10 overflow-hidden p-[1px]">
            <div
              className="h-full rounded-full xp-bar-arcane transition-all duration-500 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Sub-barra de abas para telas médias (entre 768px e 1024px) */}
      <nav
        aria-label="Navegação secundária tablet"
        className="hidden md:flex lg:hidden items-center gap-1.5 pt-2 mt-2 border-t border-[var(--glass-border)]"
      >
        {navTabs.map(({ id, label, Icon, badge }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`px-3 py-1 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                active ? "bg-amber-400/20 text-amber-200 border border-amber-300/40" : "text-[var(--text-secondary)]"
              }`}
            >
              <Icon size={15} weight={active ? "fill" : "duotone"} />
              <span>{label}</span>
              {typeof badge === "number" && badge > 0 && (
                <span className="px-1.5 rounded-full bg-amber-400 text-stone-950 font-tabular text-[10px] font-extrabold">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
