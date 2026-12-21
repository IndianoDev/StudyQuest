"use client";

import { useCallback, useEffect, useState } from "react";
import { MotionConfig } from "motion/react";
import { toDateKey, uid } from "@/lib/game";
import { useStudyQuestStore } from "@/lib/store";
import {
  fetchCampfireVisitors,
  getSupabaseClient,
  isSupabaseConfigured,
  pullCloudGameData,
  pushCloudGameData,
  sendCampfireReaction,
  syncWidgetSnapshot,
} from "@/lib/supabase";
import type { CampfireVisitor } from "@/lib/types";
import { GrimoirePanel } from "./GrimoirePanel";
import { HudHeader, type MainTab, type TimeMode } from "./HudHeader";
import { MapQuestDock } from "./MapQuestDock";
import { OnboardingAuthModal } from "./OnboardingAuthModal";
import { PixelAvatarCanvas } from "./PixelSprites";
import { QuickAppearanceMenu } from "./QuickAppearanceMenu";
import { SettingsSyncModal } from "./SettingsSyncModal";
import { TavernShopPanel } from "./TavernShopPanel";
import { TicketsBagPanel } from "./TicketsBagPanel";
import { PixelIcon, type IconName } from "./ui/icons";
import { WorldMap2D, type FloatingMapParticle } from "./WorldMap2D";

export function StudyQuestApp() {
  const hydrated = useStudyQuestStore((s) => s.hydrated);
  const data = useStudyQuestStore((s) => s.data);
  const toasts = useStudyQuestStore((s) => s.toasts);
  const dismissToast = useStudyQuestStore((s) => s.dismissToast);
  const pushToast = useStudyQuestStore((s) => s.pushToast);
  const levelUpModal = useStudyQuestStore((s) => s.levelUpModal);
  const closeLevelUpModal = useStudyQuestStore((s) => s.closeLevelUpModal);
  const replaceGameData = useStudyQuestStore((s) => s.replaceGameData);
  const signOutLocal = useStudyQuestStore((s) => s.signOutLocal);

  const [activeTab, setActiveTab] = useState<MainTab>("map");
  const [grimoireInitialTab, setGrimoireInitialTab] = useState<"builder" | "notebook" | "import">("builder");
  const [timeMode, setTimeMode] = useState<TimeMode>("auto");
  const [lightMode, setLightMode] = useState(
    () => typeof window !== "undefined" && window.localStorage.getItem("studyquest_theme") === "light",
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalView, setAuthModalView] = useState<"auth" | "onboarding">("auth");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [suggestedName, setSuggestedName] = useState<string | undefined>(undefined);
  const [cloudConnected, setCloudConnected] = useState(false);
  const [visitors, setVisitors] = useState<CampfireVisitor[]>([]);
  const [receivedReactionsToday, setReceivedReactionsToday] = useState(0);
  const [particles, setParticles] = useState<FloatingMapParticle[]>([]);
  const [pushPreview, setPushPreview] = useState<{ title: string; body: string } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("light", lightMode);
  }, [lightMode]);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }
  }, []);

  const refreshCampfire = useCallback(async () => {
    const res = await fetchCampfireVisitors(toDateKey());
    if (!res.error) {
      setVisitors(res.visitors);
      setReceivedReactionsToday(res.receivedReactionsToday);
    }
  }, []);

  // Escuta mudanças de autenticação Supabase (Google OAuth + Magic Link) e sincroniza estado inicial
  useEffect(() => {
    if (!hydrated) return;
    const client = getSupabaseClient();
    if (!client) return;

    let active = true;

    async function syncOnSignIn(email: string | null, fullName?: string) {
      if (!active) return;
      setUserEmail(email);
      setSuggestedName(fullName);
      if (!email) {
        setCloudConnected(false);
        setVisitors([]);
        setReceivedReactionsToday(0);
        return;
      }

      setCloudConnected(true);
      const pulled = await pullCloudGameData();
      if (!active) return;
      let latestForWidget = useStudyQuestStore.getState().data;
      if (pulled.data) {
        const remoteTs = new Date(pulled.data.updatedAt || pulled.updatedAt || 0).getTime();
        const localTs = new Date(latestForWidget.updatedAt || 0).getTime();
        if (remoteTs > localTs) {
          replaceGameData(pulled.data);
          latestForWidget = pulled.data;
        }
      } else {
        // Primeira conta nova na nuvem: se o usuário já concluiu onboarding local, sobe para nuvem
        if (latestForWidget.settings.onboardingDone) {
          pushCloudGameData(latestForWidget).catch(() => {});
        }
      }

      // Garante upsert do snapshot do Widget ao abrir o app (atualiza status do dia / fogueira / próxima aula)
      syncWidgetSnapshot(latestForWidget).catch(() => {});
      refreshCampfire().catch(() => {});
    }

    client.auth.getUser().then(({ data: auth }) => {
      const user = auth.user;
      const metaName =
        (user?.user_metadata?.full_name as string | undefined) ||
        (user?.user_metadata?.name as string | undefined);
      syncOnSignIn(user?.email ?? null, metaName);
    });

    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      const metaName =
        (user?.user_metadata?.full_name as string | undefined) ||
        (user?.user_metadata?.name as string | undefined);
      syncOnSignIn(user?.email ?? null, metaName);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [hydrated, replaceGameData, refreshCampfire]);

  // Auto-sync debounced (privado + resumo público na fogueira)
  useEffect(() => {
    if (!hydrated || !cloudConnected) return;
    const timer = window.setTimeout(() => {
      pushCloudGameData(data)
        .then(() => refreshCampfire())
        .catch(() => {});
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [hydrated, cloudConnected, data, refreshCampfire]);

  // Atualiza visitantes da Fogueira Comunitária a cada 60s quando a aba está visível
  useEffect(() => {
    if (!hydrated || !cloudConnected) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshCampfire().catch(() => {});
      }
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [hydrated, cloudConnected, refreshCampfire]);

  function handleToggleTheme() {
    const next = !lightMode;
    setLightMode(next);
    window.localStorage.setItem("studyquest_theme", next ? "light" : "dark");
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

  const handleSignOut = useCallback(async () => {
    if (cloudConnected) {
      const ok = window.confirm(
        `Deseja sair da conta ${userEmail ?? ""}? Seu progresso já será sincronizado na nuvem antes de encerrar a sessão.`,
      );
      if (!ok) return;
      await pushCloudGameData(useStudyQuestStore.getState().data).catch(() => {});
      const client = getSupabaseClient();
      await client?.auth.signOut().catch(() => {});
      setUserEmail(null);
      setSuggestedName(undefined);
      setCloudConnected(false);
      setVisitors([]);
      setReceivedReactionsToday(0);
      signOutLocal();
      setActiveTab("map");
      setAuthModalView("auth");
      setAuthModalOpen(true);
      pushToast({ kind: "info", title: "Sessão encerrada com sucesso" });
      return;
    }

    const ok = window.confirm(
      "Sair do perfil atual e voltar para a tela inicial (escolher personagem e trilha CONFEF / FullCycle)?\n\nObs.: no modo offline sem Supabase, isso reinicia o progresso salvo neste navegador. Se quiser apenas trocar de trilha mantendo seu XP e Ouro, clique em Cancelar e use Grimório → Trilhas prontas.",
    );
    if (!ok) return;
    signOutLocal();
    setActiveTab("map");
    setAuthModalView(isSupabaseConfigured() ? "auth" : "onboarding");
    setAuthModalOpen(false);
    pushToast({ kind: "info", title: "Sessão local encerrada · Escolha seu personagem e trilha" });
  }, [cloudConnected, userEmail, signOutLocal, pushToast]);

  const handleReactVisitor = useCallback(
    async (visitor: CampfireVisitor) => {
      if (visitor.reactedByMe) return;

      // Estado otimista imediato na UI
      setVisitors((prev) =>
        prev.map((v) =>
          v.userId === visitor.userId
            ? { ...v, reactedByMe: true, reactionCount: v.reactionCount + 1 }
            : v,
        ),
      );
      spawnParticle(`Incentivo enviado para ${visitor.displayName.split(" ")[0]}!`);

      const res = await sendCampfireReaction(visitor.userId, toDateKey());
      if (!res.ok) {
        // Reverte caso falhe na rede
        setVisitors((prev) =>
          prev.map((v) =>
            v.userId === visitor.userId
              ? { ...v, reactedByMe: false, reactionCount: Math.max(0, v.reactionCount - 1) }
              : v,
          ),
        );
        pushToast({ kind: "error", title: res.error || "Não foi possível enviar a reação." });
      } else {
        pushToast({
          kind: "reward",
          title: `Você aqueceu a fogueira de ${visitor.displayName}!`,
        });
      }
    },
    [pushToast, spawnParticle],
  );

  const unusedTickets = data.tickets.filter((t) => !t.usedAt).length;
  const needsOnboarding = hydrated && !data.settings.onboardingDone;
  const showOnboardingOrAuth = authModalOpen || needsOnboarding;
  const effectiveModalView: "auth" | "onboarding" = authModalOpen
    ? authModalView
    : isSupabaseConfigured() && !userEmail
      ? "auth"
      : "onboarding";

  useEffect(() => {
    if (!levelUpModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLevelUpModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [levelUpModal, closeLevelUpModal]);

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
    icon: IconName;
    badge?: number;
  }> = [
    { id: "map", label: "Mapa", icon: "map" },
    { id: "grimoire", label: "Grimório", icon: "grimoire" },
    { id: "shop", label: "Taverna", icon: "tavern" },
    { id: "bag", label: "Tickets", icon: "tickets", badge: unusedTickets },
  ];

  return (
    <MotionConfig reducedMotion="user">
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden">
      {/* TELA 1: HUD COMPACTO NO TOPO + PALCO 2D ABAIXO DO HUD */}
      {activeTab === "map" ? (
        <div className="relative flex flex-col w-full h-[100dvh] overflow-hidden bg-[var(--bg-abyss)]">
          {/* HUD Superior em fluxo normal para nunca cobrir o começo da trilha */}
          <div className="shrink-0 z-30 pt-safe px-2.5 sm:px-5 pb-1.5 bg-[var(--bg-abyss)]/95 border-b border-[var(--glass-border)]">
            <div className="max-w-6xl mx-auto space-y-1.5">
              {pushPreview && (
                <button
                  type="button"
                  onClick={() => setPushPreview(null)}
                  className="w-full text-left warm-glass border-amber-300/45 p-3 flex items-start gap-3 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-amber-200">{pushPreview.title}</span>
                      <span className="text-[10px] text-[var(--text-muted)]">agora</span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">{pushPreview.body}</p>
                  </div>
                </button>
              )}

              <HudHeader
                activeTab={activeTab}
                onSelectTab={(tab) => {
                  if (tab === "grimoire") setGrimoireInitialTab("builder");
                  setActiveTab(tab);
                }}
                onOpenSettings={() => setSettingsOpen(true)}
                onOpenAuth={() => {
                  if (isSupabaseConfigured()) {
                    setAuthModalView("auth");
                    setAuthModalOpen(true);
                  } else {
                    setSettingsOpen(true);
                  }
                }}
                onSignOut={handleSignOut}
                cloudConnected={cloudConnected}
                visitorsCount={visitors.length}
                receivedReactionsToday={receivedReactionsToday}
              />
            </div>
          </div>

          {/* Container do Mapa 2D começando estritamente abaixo do HUD */}
          <div className="relative flex-1 min-h-0 w-full overflow-hidden">
            {/* Botão flutuante de Personagem, Tema Claro/Escuro e Iluminação (canto superior direito abaixo do HUD) */}
            <div className="absolute top-2.5 right-2.5 sm:top-3 sm:right-5 z-30">
              <QuickAppearanceMenu
                lightMode={lightMode}
                onToggleTheme={handleToggleTheme}
                showTimeControl
                timeMode={timeMode}
                onSelectTimeMode={setTimeMode}
              />
            </div>

            <WorldMap2D
              particles={particles}
              timeMode={timeMode}
              visitors={visitors}
              onReactVisitor={handleReactVisitor}
            />
          </div>

          {/* Barra compacta da aula fixa logo acima da navegação inferior (z-30 < nav z-40) */}
          <div className="fixed inset-x-0 lesson-dock-anchor z-30 pointer-events-none px-2.5 sm:px-5">
            <div className="pointer-events-auto">
              <MapQuestDock
                onSpawnParticle={spawnParticle}
                onGoToGrimoire={() => {
                  setGrimoireInitialTab("builder");
                  setActiveTab("grimoire");
                }}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="min-h-[100dvh] pb-24 md:pb-10">
          <main className="max-w-6xl w-full mx-auto px-3 sm:px-5 pt-safe space-y-3">
            <HudHeader
              activeTab={activeTab}
              onSelectTab={(tab) => {
                if (tab === "grimoire") setGrimoireInitialTab("builder");
                setActiveTab(tab);
              }}
              onOpenSettings={() => setSettingsOpen(true)}
              onSignOut={handleSignOut}
              cloudConnected={cloudConnected}
              visitorsCount={visitors.length}
              receivedReactionsToday={receivedReactionsToday}
            />

            {/* Botão flutuante de Aparência (Personagem & Tema) alinhado no canto superior direito abaixo do HUD */}
            <div className="flex justify-end relative z-30">
              <QuickAppearanceMenu
                lightMode={lightMode}
                onToggleTheme={handleToggleTheme}
                showTimeControl={false}
                timeMode={timeMode}
                onSelectTimeMode={setTimeMode}
              />
            </div>

            {activeTab === "grimoire" && (
              <GrimoirePanel key={grimoireInitialTab} initialSubTab={grimoireInitialTab} />
            )}
            {activeTab === "shop" && <TavernShopPanel onGoToBag={() => setActiveTab("bag")} />}
            {activeTab === "bag" && <TicketsBagPanel onGoToShop={() => setActiveTab("shop")} />}
          </main>
        </div>
      )}

      {/* Tab Bar Inferior Warm Glass para iPhone / Mobile */}
      <nav
        aria-label="Navegação principal mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-safe pt-1 pointer-events-none"
      >
        <div className="warm-glass px-1.5 py-1 grid grid-cols-4 gap-1 max-w-md mx-auto pointer-events-auto">
          {mobileNavItems.map(({ id, label, icon, badge }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (id === "grimoire") setGrimoireInitialTab("builder");
                  setActiveTab(id);
                }}
                aria-current={active ? "page" : undefined}
                className={`relative min-h-[44px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition cursor-pointer ${
                  active ? "pill-nav-active" : "text-[var(--text-secondary)]"
                }`}
              >
                <PixelIcon name={icon} size={24} className="w-5 h-5" />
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
        <div role="status" aria-live="polite" className="fixed top-24 right-3 sm:right-5 z-50 space-y-2 max-w-xs w-full pointer-events-none">
          {toasts.map((t) => {
            const toastIcon: IconName =
              t.kind === "error"
                ? "close"
                : t.kind === "shield"
                  ? "shield"
                  : t.kind === "ticket"
                    ? "tickets"
                    : t.kind === "reward"
                      ? "coin"
                      : "sparkles";
            const toastIconColor =
              t.kind === "error"
                ? "text-rose-400"
                : t.kind === "shield"
                  ? "text-emerald-400"
                  : "text-amber-300";
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => dismissToast(t.id)}
                className={`w-full text-left pointer-events-auto warm-glass p-3.5 cursor-pointer transition flex items-start gap-2.5 ${
                  t.kind === "error"
                    ? "border-rose-400/50"
                    : t.kind === "shield"
                      ? "border-emerald-400/55"
                      : "border-amber-300/55"
                }`}
              >
                <PixelIcon name={toastIcon} size={24} className={`w-4 h-4 mt-0.5 ${toastIconColor}`} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold">{t.title}</div>
                  {t.subtitle && <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{t.subtitle}</div>}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Modal de Level Up */}
      {levelUpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Fechar aviso de novo nível"
            onClick={closeLevelUpModal}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm cursor-default"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="levelup-modal-title"
            className="relative z-10 w-full max-w-sm warm-glass border-amber-300/60 p-6 text-center space-y-4"
          >
            <div className="w-20 h-20 mx-auto rounded-2xl warm-glass-elevated border-amber-400/40 flex items-center justify-center">
              <PixelAvatarCanvas level={levelUpModal.level} className="w-14 h-14" />
            </div>
            <div className="space-y-1">
              <div className="text-xs font-tabular uppercase tracking-widest text-amber-300 font-bold">
                Novo Marco Conquistado
              </div>
              <h3 id="levelup-modal-title" className="text-2xl font-extrabold">
                Nível {levelUpModal.level}
              </h3>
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

      {/* Modal de Login (Google + Magic Link) & Onboarding de Novos Usuários */}
      {showOnboardingOrAuth && (
        <OnboardingAuthModal
          key={`${effectiveModalView}-${userEmail ?? "offline"}`}
          open={showOnboardingOrAuth}
          initialView={effectiveModalView}
          userEmail={userEmail}
          suggestedName={suggestedName}
          canClose={!needsOnboarding}
          onClose={() => setAuthModalOpen(false)}
          onFinishOnboarding={(choice) => {
            setAuthModalOpen(false);
            if (choice === "import") {
              setGrimoireInitialTab("import");
              setActiveTab("grimoire");
            } else if (choice === "empty") {
              setGrimoireInitialTab("builder");
              setActiveTab("grimoire");
            } else {
              setActiveTab("map");
            }
          }}
        />
      )}

      {/* Modal de Push, iPhone, Supabase & Backup */}
      <SettingsSyncModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSimulatedBanner={handleSimulatedBanner}
        onCloudStatusChange={setCloudConnected}
      />
    </div>
    </MotionConfig>
  );
}
