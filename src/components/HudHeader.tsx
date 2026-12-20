"use client";

import { useState } from "react";
import {
  ArrowsLeftRight,
  BellRinging,
  BookOpenText,
  CloudSun,
  MapTrifold,
  MoonStars,
  SignOut,
  Storefront,
  SunDim,
  Ticket,
  UsersThree,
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
  onOpenAuth?: () => void;
  onSignOut?: () => void;
  cloudConnected: boolean;
  visitorsCount?: number;
  receivedReactionsToday?: number;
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
  onOpenAuth,
  onSignOut,
  cloudConnected,
  visitorsCount = 0,
  receivedReactionsToday = 0,
  timeMode = "auto",
  onCycleTimeMode,
  floating = false,
}: HudHeaderProps) {
  const data = useStudyQuestStore((s) => s.data);
  const setCampaignTitle = useStudyQuestStore((s) => s.setCampaignTitle);
  const toggleProfileAvatar = useStudyQuestStore((s) => s.toggleProfileAvatar);

  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(data.campaign.title);

  const lvl = levelInfo(data.profile.xp);
  const streak = streakStatus(data);
  const pct = Math.max(4, Math.min(100, Math.round(lvl.progress * 100)));
  const unusedTickets = data.tickets.filter((t) => !t.usedAt).length;

  const isFemale = data.profile.avatar === "female";
  const avatarSrc = isFemale
    ? "/assets/map/prop-coder-avatar-female.png"
    : "/assets/map/prop-coder-avatar.png";
  const avatarToggleTitle = isFemale
    ? "Personagem: Dev Feminina — clique para trocar para Dev Masculino"
    : "Personagem: Dev Masculino — clique para trocar para Dev Feminina";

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
      className={`warm-glass px-2.5 py-1.5 sm:px-4 sm:py-2 transition-all ${
        floating ? "w-full" : ""
      }`}
    >
      {/* DESKTOP / TABLET HUD (Reflow-safe em 1024px–1440px, sem overflow horizontal) */}
      <div className="hidden md:flex items-center justify-between gap-2.5">
        {/* Marca + Título da Campanha */}
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-400/35 flex items-center justify-center shadow-inner">
              <MapTrifold size={16} weight="duotone" className="text-amber-300" aria-hidden="true" />
            </span>
            <span className="text-sm font-extrabold tracking-tight">StudyQuest</span>
          </div>

          <span className="h-4 w-px bg-[var(--glass-border)] hidden xl:inline-block" aria-hidden="true" />

          {editingTitle ? (
            <input
              type="text"
              aria-label="Editar título da campanha"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={submitTitle}
              onKeyDown={(e) => e.key === "Enter" && submitTitle()}
              className="px-2 py-0.5 rounded-lg warm-glass-elevated text-sm font-semibold w-40 focus:outline-none focus:border-amber-400"
            />
          ) : (
            <button
              type="button"
              title="Clique para renomear sua trilha"
              onClick={() => {
                setDraftTitle(data.campaign.title);
                setEditingTitle(true);
              }}
              className="hidden xl:inline-block text-sm font-semibold text-[var(--text-primary)] hover:text-amber-300 transition truncate max-w-[165px] cursor-pointer"
            >
              {data.campaign.title}
            </button>
          )}
        </div>

        {/* Barra de Nível + XP Arcane Dawn (centro) */}
        <div className="flex-1 max-w-[260px] min-w-[125px]">
          <div className="flex items-baseline justify-between gap-2 text-xs mb-1">
            <span className="font-bold text-[var(--text-primary)] truncate" title={`${data.profile.name} · ${lvl.title}`}>
              Nv.<span className="font-tabular">{lvl.level}</span>
            </span>
            <span className="font-tabular text-[11px] text-[var(--text-secondary)] shrink-0">
              {lvl.xpIntoLevel.toLocaleString("pt-BR")}/{lvl.xpForNext.toLocaleString("pt-BR")} XP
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
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Ouro */}
          <div
            title="Moeda da Taverna — gaste sem perder Nível"
            className="px-2 py-1.5 rounded-xl warm-glass-elevated flex items-center gap-1 text-xs font-bold"
          >
            <PixelAtlasIcon kind="coin" size={15} />
            <span className="font-tabular text-amber-300">
              {data.profile.gold.toLocaleString("pt-BR")}
            </span>
          </div>

          {/* Fogueira / Escudo + Reações Recebidas */}
          <div
            title={
              streak.protectedToday
                ? "Dia Livre ativo! Fogueira protegida por 24h"
                : receivedReactionsToday > 0
                  ? `Fogueira de ${streak.count} dias · ${receivedReactionsToday} amigo(s) enviaram 🔥 hoje!`
                  : "Dias seguidos mantendo sua fogueira acesa"
            }
            className={`px-2 py-1.5 rounded-xl flex items-center gap-1 text-xs font-bold ${
              streak.protectedToday ? "pill-shield" : "pill-streak"
            }`}
          >
            <PixelAtlasIcon kind={streak.protectedToday ? "shield" : "flame"} size={15} />
            <span className="font-tabular">{streak.count}d</span>
            {receivedReactionsToday > 0 && (
              <span className="px-1 py-0.2 rounded-full bg-black/20 text-[10px] font-tabular">
                +{receivedReactionsToday}
              </span>
            )}
          </div>

          {/* Navegação compacta integrada ao HUD */}
          <nav
            aria-label="Seções principais"
            className="hidden lg:flex items-center gap-1 pl-1 border-l border-[var(--glass-border)]"
          >
            {navTabs.map(({ id, label, Icon, badge }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  aria-current={active ? "page" : undefined}
                  className={`relative px-2 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1 cursor-pointer ${
                    active
                      ? "pill-nav-active"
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

          {/* Trocar Personagem + Visitantes + Clima + Tema + Push/Nuvem + Sair */}
          <div className="flex items-center gap-1 pl-1 border-l border-[var(--glass-border)]">
            <button
              type="button"
              onClick={toggleProfileAvatar}
              title={avatarToggleTitle}
              aria-label={avatarToggleTitle}
              className="h-8 px-1.5 rounded-xl warm-glass-elevated hover:border-amber-300/50 flex items-center gap-1 transition active:scale-[0.97] cursor-pointer"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={avatarSrc}
                alt=""
                aria-hidden="true"
                className="w-5 h-5 object-contain pixel-canvas"
              />
              <ArrowsLeftRight size={12} weight="bold" className="text-amber-300" aria-hidden="true" />
            </button>

            {visitorsCount > 0 && activeTab === "map" && (
              <span
                title={`${visitorsCount} aventureiro(s) estudando na sua fogueira hoje`}
                className="h-8 px-2 rounded-xl pill-shield text-[11px] font-tabular font-bold flex items-center gap-1"
              >
                <UsersThree size={14} weight="duotone" aria-hidden="true" />
                <span>{visitorsCount}</span>
              </span>
            )}

            {activeTab === "map" && onCycleTimeMode && (
              <button
                type="button"
                onClick={onCycleTimeMode}
                title={`Ciclo de iluminação 2D: ${TIME_LABELS[timeMode]}`}
                aria-label={`Alternar iluminação do mapa 2D (${TIME_LABELS[timeMode]})`}
                className="w-8 h-8 rounded-xl warm-glass-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition cursor-pointer"
              >
                <CloudSun size={16} weight="duotone" className="text-amber-300" aria-hidden="true" />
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
              onClick={cloudConnected || !onOpenAuth ? onOpenSettings : onOpenAuth}
              aria-label="Notificações Push, Conta e Sincronização Nuvem"
              title={cloudConnected ? "Conta conectada · Push & Sincronização" : "Entrar na nuvem / Push & Backup"}
              className="relative w-8 h-8 rounded-xl warm-glass-elevated flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
            >
              <BellRinging size={16} weight="duotone" />
              <span
                className={`absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${
                  cloudConnected ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
            </button>

            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                aria-label="Sair ou trocar usuário e trilha inicial"
                title={cloudConnected ? "Sair da conta" : "Sair / Trocar usuário ou trilha inicial"}
                className="w-8 h-8 rounded-xl warm-glass-elevated hover:border-rose-400/50 hover:text-rose-300 text-[var(--text-secondary)] flex items-center justify-center transition cursor-pointer"
              >
                <SignOut size={15} weight="duotone" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* MOBILE / IPHONE HUD COMPACTO (1 linha de status + barra de XP fina, sem perder informações) */}
      <div className="md:hidden space-y-1">
        <div className="flex items-center justify-between gap-1.5 min-h-[28px]">
          <button
            type="button"
            title={data.campaign.title}
            onClick={() => {
              const next = window.prompt("Nome da sua trilha:", data.campaign.title);
              if (next && next.trim()) setCampaignTitle(next);
            }}
            className="text-xs font-bold tracking-tight truncate text-left min-w-0 flex-1 py-0.5 cursor-pointer"
          >
            {data.campaign.title}
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <div
              title="Moeda da Taverna"
              className="px-1.5 py-0.5 rounded-full warm-glass-elevated flex items-center gap-1 text-[11px] font-bold leading-none h-7"
            >
              <PixelAtlasIcon kind="coin" size={13} />
              <span className="font-tabular text-amber-300">{data.profile.gold}</span>
            </div>

            <div
              title={
                streak.protectedToday
                  ? "Dia Livre ativo! Fogueira protegida por 24h"
                  : "Dias seguidos mantendo sua fogueira acesa"
              }
              className={`px-1.5 py-0.5 rounded-full flex items-center gap-1 text-[11px] font-bold leading-none h-7 ${
                streak.protectedToday ? "pill-shield" : "pill-streak"
              }`}
            >
              <PixelAtlasIcon kind={streak.protectedToday ? "shield" : "flame"} size={13} />
              <span className="font-tabular">{streak.count}d</span>
            </div>

            <button
              type="button"
              onClick={toggleProfileAvatar}
              aria-label={avatarToggleTitle}
              title={avatarToggleTitle}
              className="w-7 h-7 rounded-lg warm-glass-elevated flex items-center justify-center cursor-pointer active:scale-95 transition"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={avatarSrc}
                alt=""
                aria-hidden="true"
                className="w-5 h-5 object-contain pixel-canvas"
              />
            </button>

            {activeTab === "map" && onCycleTimeMode && (
              <button
                type="button"
                onClick={onCycleTimeMode}
                aria-label={`Alternar clima do mapa 2D (${TIME_LABELS[timeMode]})`}
                title={`Iluminação: ${TIME_LABELS[timeMode]}`}
                className="w-7 h-7 rounded-lg warm-glass-elevated flex items-center justify-center cursor-pointer"
              >
                <CloudSun size={15} weight="duotone" className="text-amber-300" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Abrir configurações de Push e Nuvem"
              className="relative w-7 h-7 rounded-lg warm-glass-elevated flex items-center justify-center cursor-pointer"
            >
              <BellRinging size={15} weight="duotone" aria-hidden="true" />
              <span
                className={`absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${
                  cloudConnected ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
            </button>

            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                aria-label="Sair ou trocar usuário e trilha inicial"
                title={cloudConnected ? "Sair da conta" : "Sair / Trocar usuário"}
                className="w-7 h-7 rounded-lg warm-glass-elevated text-[var(--text-secondary)] hover:text-rose-300 flex items-center justify-center cursor-pointer"
              >
                <SignOut size={15} weight="duotone" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-0.5">
          <div className="flex items-baseline justify-between gap-2 text-[10px] leading-tight">
            <span className="font-semibold text-[var(--text-primary)] truncate">
              Nv.<span className="font-tabular">{lvl.level}</span> ·{" "}
              <span className="text-[var(--text-secondary)]">{lvl.title}</span>
            </span>
            <span className="font-tabular text-[var(--text-secondary)] shrink-0">
              {lvl.xpIntoLevel.toLocaleString("pt-BR")}/{lvl.xpForNext.toLocaleString("pt-BR")} XP
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={lvl.xpIntoLevel}
            aria-valuemin={0}
            aria-valuemax={lvl.xpForNext}
            aria-label="Progresso de experiência do nível atual"
            className="w-full h-1.5 rounded-full bg-black/45 border border-white/10 overflow-hidden"
          >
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
                active ? "pill-nav-active" : "text-[var(--text-secondary)]"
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
