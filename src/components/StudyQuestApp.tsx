"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpenText, MapTrifold, Storefront, Ticket } from "@phosphor-icons/react";
import { uid } from "@/lib/game";
import { useStudyQuestStore } from "@/lib/store";
import { getSupabaseClient, pullCloudGameData, pushCloudGameData } from "@/lib/supabase";
import { GrimoirePanel } from "./GrimoirePanel";
import { HudHeader, type MainTab, type TimeMode } from "./HudHeader";
import { MapQuestDock } from "./MapQuestDock";
import { PixelAvatarCanvas } from "./PixelSprites";
import { SettingsSyncModal } from "./SettingsSyncModal";
import { TavernShopPanel } from "./TavernShopPanel";
import { TicketsBagPanel } from "./TicketsBagPanel";
import { WorldMap2D, type FloatingMapParticle } from "./WorldMap2D";

export function StudyQuestApp() {
  const hydrated = useStudyQuestStore((s) => s.hydrated);
  const data = useStudyQuestStore((s) => s.data);
  const toasts = useStudyQuestStore((s) => s.toasts);
  const dismissToast = useStudyQuestStore((s) => s.dismissToast);
  const levelUpModal = useStudyQuestStore((s) => s.levelUpModal);
  const closeLevelUpModal = useStudyQuestStore((s) => s.closeLevelUpModal);
  const replaceGameData = useStudyQuestStore((s) => s.replaceGameData);

  const [activeTab, setActiveTab] = useState<MainTab>("map");
  const [timeMode, setTimeMode] = useState<TimeMode>("auto");
  const [lightMode, setLightMode] = useState(
    () => typeof window !== "undefined" && window.localStorage.getItem("studyquest_theme") === "light",
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cloudConnected, setCloudConnected] = useState(false);
  const [particles, setParticles] = useState<FloatingMapParticle[]>([]);
  const [pushPreview, setPushPreview] = useState<{ title: string; body: string } | null>(null);

  const initialPullDoneRef = useRef(false);

  useEffect(() => {
    document.documentElement.classList.toggle("light", lightMode);
  }, [lightMode]);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }
  }, []);

  // Verifica sessão Supabase e puxa dados iniciais se mais novos
  useEffect(() => {
    if (!hydrated || initialPullDoneRef.current) return;
    const client = getSupabaseClient();
    if (!client) return;
    initialPullDoneRef.current = true;

    client.auth.getUser().then(async ({ data: auth }) => {
      if (!auth.user) return;
      setCloudConnected(true);
      const pulled = await pullCloudGameData();
      if (pulled.data) {
        const remoteTs = new Date(pulled.data.updatedAt || pulled.updatedAt || 0).getTime();
        const localTs = new Date(useStudyQuestStore.getState().data.updatedAt || 0).getTime();
        if (remoteTs > localTs) {
          replaceGameData(pulled.data);
        }
      }
    });
  }, [hydrated, replaceGameData]);

  // Auto-sync debounced quando conectado ao Supabase
  useEffect(() => {
    if (!hydrated || !cloudConnected) return;
    const timer = window.setTimeout(() => {
      pushCloudGameData(data).catch(() => {});
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [hydrated, cloudConnected, data]);

  function handleToggleTheme() {
    const next = !lightMode;
    setLightMode(next);
    window.localStorage.setItem("studyquest_theme", next ? "light" : "dark");
  }

  function handleCycleTimeMode() {
    const order: TimeMode[] = ["auto", "day", "sunset", "night"];
    setTimeMode(order[(order.indexOf(timeMode) + 1) % order.length]);
  }

  const spawnParticle = useCallback((text: string) => {
    const id = uid();
    setParticles((prev) => [...prev, { id, text }]);
    window.setTimeout(() => {
      setParticles((prev) => prev.filter((p) => p.id !== id));
    }, 1650);
  }, []);

  const handleSimulatedBanner = useCallback((title: string, body: string) => {
    setPushPreview({ title, body });
    window.setTimeout(() => {
      setPushPreview((curr) => (curr?.body === body ? null : curr));
    }, 6500);
  }, []);

  const unusedTickets = data.tickets.filter((t) => !t.usedAt).length;

  if (!hydrated) {
    return (
      <main className="min-h-screen w-full flex items-center justify-center p-4">
        <div className="w-full max-w-md warm-glass p-6 text-center space-y-3 animate-pulse">
          <div className="h-4 w-36 mx-auto rounded bg-white/10" />
          <div className="h-2.5 w-52 mx-auto rounded bg-white/10" />
        </div>
      </main>
    );
  }

  const mobileNavItems: Array<{
    id: MainTab;
    label: string;
    Icon: typeof MapTrifold;
    badge?: number;
  }> = [
    { id: "map", label: "Mapa", Icon: MapTrifold },
    { id: "grimoire", label: "Grimório", Icon: BookOpenText },
    { id: "shop", label: "Taverna", Icon: Storefront },
    { id: "bag", label: "Tickets", Icon: Ticket, badge: unusedTickets },
  ];

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden">
      {/* TELA 1 ( REFEITA ): PALCO 2D FULL-VIEWPORT + HUD E DOCK EM WARM GLASSMORPHISM */}
      {activeTab === "map" ? (
        <div className="relative w-full h-[100dvh] overflow-hidden">
          {/* Mundo 2D ocupando 100% do palco */}
          <WorldMap2D particles={particles} timeMode={timeMode} />

          {/* HUD Superior Flutuante */}
          <div className="fixed top-0 inset-x-0 z-30 pointer-events-none pt-safe px-3 sm:px-5">
            <div className="max-w-5xl mx-auto space-y-2 pointer-events-auto">
              {pushPreview && (
                <div
                  onClick={() => setPushPreview(null)}
                  className="warm-glass border-amber-300/45 p-3 flex items-start gap-3 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-amber-200">{pushPreview.title}</span>
                      <span className="text-[10px] text-[var(--text-muted)]">agora</span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">{pushPreview.body}</p>
                  </div>
                </div>
              )}

              <HudHeader
                activeTab={activeTab}
                onSelectTab={setActiveTab}
                lightMode={lightMode}
                onToggleTheme={handleToggleTheme}
                onOpenSettings={() => setSettingsOpen(true)}
                cloudConnected={cloudConnected}
                timeMode={timeMode}
                onCycleTimeMode={handleCycleTimeMode}
                floating
              />
            </div>
          </div>

          {/* Dock Inferior Flutuante da Aula Atual */}
          <div className="fixed inset-x-0 bottom-[70px] md:bottom-4 z-30 pointer-events-none px-3 sm:px-5">
            <div className="pointer-events-auto">
              <MapQuestDock
                onSpawnParticle={spawnParticle}
                onGoToGrimoire={() => setActiveTab("grimoire")}
              />
            </div>
          </div>
        </div>
      ) : (
        /* OUTRAS TELAS (aguardando seu OK antes do redesign visual) */
        <div className="min-h-[100dvh] pb-24 md:pb-10">
          <main className="max-w-5xl w-full mx-auto px-3 sm:px-5 pt-safe space-y-4">
            <HudHeader
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              lightMode={lightMode}
              onToggleTheme={handleToggleTheme}
              onOpenSettings={() => setSettingsOpen(true)}
              cloudConnected={cloudConnected}
            />
            {activeTab === "grimoire" && <GrimoirePanel />}
            {activeTab === "shop" && <TavernShopPanel onGoToBag={() => setActiveTab("bag")} />}
            {activeTab === "bag" && <TicketsBagPanel onGoToShop={() => setActiveTab("shop")} />}
          </main>
        </div>
      )}

      {/* Tab Bar Inferior Warm Glass para iPhone / Mobile (alvos >=44pt) */}
      <nav
        aria-label="Navegação principal mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-safe pt-1 pointer-events-none"
      >
        <div className="warm-glass px-1.5 py-1 grid grid-cols-4 gap-1 max-w-md mx-auto pointer-events-auto">
          {mobileNavItems.map(({ id, label, Icon, badge }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={active ? "page" : undefined}
                className={`relative min-h-[44px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition cursor-pointer ${
                  active
                    ? "bg-amber-400/20 text-amber-200 border border-amber-300/35"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                <Icon size={18} weight={active ? "fill" : "duotone"} aria-hidden="true" />
                <span>{label}</span>
                {typeof badge === "number" && badge > 0 && (
                  <span className="absolute top-1 right-2.5 px-1.5 rounded-full bg-amber-400 text-stone-950 font-tabular text-[10px] font-extrabold">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toasts Flutuantes Warm Glass */}
      {toasts.length > 0 && (
        <div className="fixed top-24 right-3 sm:right-5 z-50 space-y-2 max-w-xs w-full pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              onClick={() => dismissToast(t.id)}
              className={`pointer-events-auto warm-glass p-3.5 cursor-pointer transition ${
                t.kind === "error"
                  ? "border-rose-400/50"
                  : t.kind === "shield"
                    ? "border-emerald-400/55"
                    : "border-amber-300/55"
              }`}
            >
              <div className="text-xs font-bold">{t.title}</div>
              {t.subtitle && <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{t.subtitle}</div>}
            </div>
          ))}
        </div>
      )}

      {/* Modal de Level Up */}
      {levelUpModal && (
        <div
          onClick={closeLevelUpModal}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm warm-glass border-amber-300/60 p-6 text-center space-y-4"
          >
            <div className="w-20 h-20 mx-auto rounded-2xl warm-glass-elevated border-amber-400/40 flex items-center justify-center">
              <PixelAvatarCanvas level={levelUpModal.level} className="w-14 h-14" />
            </div>
            <div className="space-y-1">
              <div className="text-xs font-tabular uppercase tracking-widest text-amber-300 font-bold">
                Novo Marco Conquistado
              </div>
              <h3 className="text-2xl font-extrabold">Nível {levelUpModal.level}</h3>
              <p className="text-sm font-semibold text-emerald-300">{levelUpModal.title}</p>
              <p className="text-xs text-[var(--text-secondary)] pt-1">
                Seu conhecimento é permanente — e seu acampamento no Vale 2D evolui junto com você!
              </p>
            </div>
            <button
              type="button"
              onClick={closeLevelUpModal}
              className="btn-quest-emerald w-full py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer min-h-[44px]"
            >
              Continuar Jornada
            </button>
          </div>
        </div>
      )}

      {/* Modal de Push, iPhone, Supabase & Backup */}
      <SettingsSyncModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSimulatedBanner={handleSimulatedBanner}
        onCloudStatusChange={setCloudConnected}
      />
    </div>
  );
}
