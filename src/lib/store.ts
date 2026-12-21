"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  completeLesson,
  DEFAULT_REWARDS,
  purchase,
  uid,
  undoCompletion,
  updateSummary,
  useTicket as redeemTicket,
} from "./game";
import {
  confef2026Campaign,
  createInitialData,
  createStarterData,
  defaultCampaign,
  makeLesson,
  normalizeGameData,
  type StarterMode,
} from "./seed";
import type {
  AvatarVariant,
  Campaign,
  CourseQuest,
  GameData,
  LessonStep,
  NotificationPrefs,
  Platform,
  RegionIconId,
  RegionModule,
  RewardBreakdown,
  RewardTicket,
  ShopItem,
  ShopSpecial,
  SpriteType,
  StepType,
} from "./types";

export interface ToastNotice {
  id: string;
  kind: "reward" | "levelup" | "ticket" | "shield" | "info" | "error";
  title: string;
  subtitle?: string;
}

interface StudyQuestStore {
  data: GameData;
  hydrated: boolean;
  selectedRegionId: string | null;
  toasts: ToastNotice[];
  levelUpModal: { level: number; title: string } | null;

  setHydrated: (v: boolean) => void;
  selectRegion: (regionId: string | null) => void;
  pushToast: (toast: Omit<ToastNotice, "id">) => void;
  dismissToast: (id: string) => void;
  closeLevelUpModal: () => void;

  // Perfil & Configurações
  setProfileName: (name: string) => void;
  setProfileAvatar: (avatar: AvatarVariant) => void;
  toggleProfileAvatar: () => void;
  completeOnboarding: (mode: StarterMode, name: string, avatar: AvatarVariant) => void;
  loadPresetCampaign: (preset: "fullcycle" | "confef2026") => void;
  reopenOnboarding: () => void;
  signOutLocal: () => void;
  toggleFreeRoam: () => void;
  dismissInstallHint: () => void;
  updateNotifications: (patch: Partial<NotificationPrefs>) => void;

  // Gamificação: Aulas
  finishLesson: (lessonId: string, summary?: string) => RewardBreakdown | null;
  revertLesson: (lessonId: string) => void;
  saveLessonSummary: (lessonId: string, summary: string) => void;

  // Grimório: Campanha, Regiões, Cursos e Aulas
  setCampaignTitle: (title: string) => void;
  addRegion: (title: string, topic: string, icon?: RegionIconId) => string;
  updateRegion: (
    regionId: string,
    patch: Partial<Pick<RegionModule, "title" | "topic" | "icon" | "mapX" | "mapY">>,
  ) => void;
  moveRegion: (regionId: string, direction: -1 | 1) => void;
  deleteRegion: (regionId: string) => void;

  addCourse: (regionId: string, platform: Platform, title: string, externalUrl?: string) => string;
  updateCourse: (
    regionId: string,
    courseId: string,
    patch: Partial<Pick<CourseQuest, "platform" | "title" | "externalUrl">>,
  ) => void;
  deleteCourse: (regionId: string, courseId: string) => void;

  addLesson: (
    regionId: string,
    courseId: string,
    title: string,
    stepType?: StepType,
    externalUrl?: string,
    xpReward?: number,
    goldReward?: number,
  ) => void;
  addLessonsBulk: (regionId: string, courseId: string, rawLines: string) => number;
  updateLesson: (
    regionId: string,
    courseId: string,
    lessonId: string,
    patch: Partial<Omit<LessonStep, "id">>,
  ) => void;
  deleteLesson: (regionId: string, courseId: string, lessonId: string) => void;

  // Importação / Exportação & Sync
  importCampaign: (campaignInput: Partial<Campaign>, mode: "replace" | "append") => { ok: boolean; message: string };
  replaceGameData: (incoming: GameData) => void;
  resetAllData: () => void;

  // Taverna & Mochila
  buyShopItem: (shopItemId: string) => { ok: boolean; ticket?: RewardTicket; error?: string };
  addCustomShopItem: (input: {
    title: string;
    description: string;
    cost: number;
    icon: string;
    sprite: SpriteType;
    special: ShopSpecial;
  }) => void;
  updateShopItem: (id: string, patch: Partial<Omit<ShopItem, "id">>) => void;
  deleteShopItem: (id: string) => void;
  activateTicket: (ticketId: string) => { ok: boolean; error?: string };
}

function stamp(data: GameData): GameData {
  return { ...data, updatedAt: new Date().toISOString() };
}

/**
 * Faz parse de múltiplas linhas para cadastro rápido de aulas:
 * Formatos aceitos por linha:
 * - "Introdução ao Docker"
 * - "[BOSS] Desafio Compose App + Banco | https://udemy.com/..."
 * - "[QUIZ] Revisão de Comandos"
 */
export function parseBulkLessonLines(rawLines: string): LessonStep[] {
  const lines = rawLines
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  return lines.map((raw) => {
    // Remove marcadores iniciais comuns (-, *, 1., etc.)
    let cleaned = raw.replace(/^([-*•]|\d+[.)])\s*/, "").trim();
    let stepType: StepType = "LESSON";

    if (/^\[(BOSS|PROJETO|DESAFIO)\]/i.test(cleaned)) {
      stepType = "BOSS_PROJECT";
      cleaned = cleaned.replace(/^\[(BOSS|PROJETO|DESAFIO)\]\s*/i, "");
    } else if (/^\[(QUIZ|TESTE)\]/i.test(cleaned)) {
      stepType = "QUIZ";
      cleaned = cleaned.replace(/^\[(QUIZ|TESTE)\]\s*/i, "");
    } else if (/^(desafio|projeto boss|boss:)/i.test(cleaned)) {
      stepType = "BOSS_PROJECT";
    }

    let externalUrl: string | undefined;
    const pipeIdx = cleaned.lastIndexOf("|");
    if (pipeIdx > 0) {
      const maybeUrl = cleaned.slice(pipeIdx + 1).trim();
      if (/^https?:\/\//i.test(maybeUrl)) {
        externalUrl = maybeUrl;
        cleaned = cleaned.slice(0, pipeIdx).trim();
      }
    }

    return makeLesson(cleaned || "Nova Aula", stepType, externalUrl);
  });
}

const VALID_REGION_ICONS = new Set<RegionIconId>([
  "grimoire",
  "fileText",
  "calculator",
  "monitor",
  "scale",
  "building",
  "briefcase",
  "pencil",
  "globe",
  "compass",
  "flag",
  "trophy",
  "server",
  "blocks",
  "gitBranch",
  "zap",
  "cloudServer",
]);

/** Normaliza um JSON de campanha importado garantindo IDs e recompensas válidas */
function normalizeImportedRegions(regions: unknown): RegionModule[] {
  if (!Array.isArray(regions)) return [];
  const validPlatforms: Platform[] = ["UDEMY", "DIO", "YOUTUBE", "DOCS", "OUTRO"];
  const validTypes: StepType[] = ["LESSON", "QUIZ", "BOSS_PROJECT"];

  return regions
    .filter((r): r is Record<string, unknown> => !!r && typeof r === "object")
    .map((r) => {
      const rawCourses = Array.isArray(r.courses) ? r.courses : [];
      const courses: CourseQuest[] = rawCourses
        .filter((c): c is Record<string, unknown> => !!c && typeof c === "object")
        .map((c) => {
          const platUpper = String(c.platform ?? "UDEMY").toUpperCase() as Platform;
          const platform: Platform = validPlatforms.includes(platUpper) ? platUpper : "OUTRO";
          const rawLessons = Array.isArray(c.lessons) ? c.lessons : [];
          const lessons: LessonStep[] = rawLessons
            .map((l): LessonStep | null => {
              if (typeof l === "string") return makeLesson(l);
              if (!l || typeof l !== "object") return null;
              const obj = l as Record<string, unknown>;
              const stUpper = String(obj.stepType ?? "LESSON").toUpperCase() as StepType;
              const stepType: StepType = validTypes.includes(stUpper) ? stUpper : "LESSON";
              const def = DEFAULT_REWARDS[stepType];
              return {
                id: typeof obj.id === "string" && obj.id ? obj.id : uid(),
                title: String(obj.title ?? "Aula"),
                stepType,
                xpReward: typeof obj.xpReward === "number" && obj.xpReward > 0 ? obj.xpReward : def.xp,
                goldReward: typeof obj.goldReward === "number" && obj.goldReward > 0 ? obj.goldReward : def.gold,
                externalUrl: typeof obj.externalUrl === "string" && obj.externalUrl ? obj.externalUrl : undefined,
              };
            })
            .filter((x): x is LessonStep => x !== null);

          return {
            id: typeof c.id === "string" && c.id ? c.id : uid(),
            platform,
            title: String(c.title ?? "Curso"),
            externalUrl: typeof c.externalUrl === "string" && c.externalUrl ? c.externalUrl : undefined,
            lessons,
          };
        });

      const rawIcon = typeof r.icon === "string" && VALID_REGION_ICONS.has(r.icon as RegionIconId)
        ? (r.icon as RegionIconId)
        : undefined;

      return {
        id: typeof r.id === "string" && r.id ? r.id : uid(),
        title: String(r.title ?? "Nova Região"),
        topic: String(r.topic ?? "Estudos"),
        icon: rawIcon,
        mapX: typeof r.mapX === "number" ? r.mapX : undefined,
        mapY: typeof r.mapY === "number" ? r.mapY : undefined,
        courses,
      };
    });
}

export const useStudyQuestStore = create<StudyQuestStore>()(
  persist(
    (set, get) => ({
      data: createInitialData(),
      hydrated: false,
      selectedRegionId: null,
      toasts: [],
      levelUpModal: null,

      setHydrated: (v) => set({ hydrated: v }),
      selectRegion: (regionId) => set({ selectedRegionId: regionId }),

      pushToast: (toast) => {
        const id = uid();
        set((s) => ({ toasts: [...s.toasts.slice(-3), { ...toast, id }] }));
        if (typeof window !== "undefined") {
          window.setTimeout(() => {
            set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
          }, 3600);
        }
      },

      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
      closeLevelUpModal: () => set({ levelUpModal: null }),

      setProfileName: (name) =>
        set((s) => ({
          data: stamp({ ...s.data, profile: { ...s.data.profile, name: name.trim() || "Aventureiro" } }),
        })),

      setProfileAvatar: (avatar) =>
        set((s) => ({
          data: stamp({ ...s.data, profile: { ...s.data.profile, avatar } }),
        })),

      toggleProfileAvatar: () =>
        set((s) => {
          const next: AvatarVariant = s.data.profile.avatar === "female" ? "male" : "female";
          return {
            data: stamp({ ...s.data, profile: { ...s.data.profile, avatar: next } }),
          };
        }),

      completeOnboarding: (mode, name, avatar) => {
        const starter = createStarterData(mode, name, avatar);
        set({ data: starter, selectedRegionId: starter.campaign.regions[0]?.id ?? null });
      },

      loadPresetCampaign: (preset) => {
        const campaign = preset === "confef2026" ? confef2026Campaign() : defaultCampaign();
        set((s) => ({
          selectedRegionId: campaign.regions[0]?.id ?? null,
          data: stamp({
            ...s.data,
            campaign,
            settings: {
              ...s.data.settings,
              freeRoam: preset === "confef2026" ? true : s.data.settings.freeRoam,
            },
          }),
        }));
        get().pushToast({
          kind: "reward",
          title:
            preset === "confef2026"
              ? "Trilha CONFEF 2026 carregada!"
              : "Trilha Arquiteto FullCycle carregada!",
          subtitle:
            preset === "confef2026"
              ? "7 paradas · 74 etapas · Exploração Livre ativada para ciclo de matérias."
              : "5 paradas mapeadas prontas no Vale 2D.",
        });
      },

      reopenOnboarding: () =>
        set((s) => ({
          data: stamp({
            ...s.data,
            settings: { ...s.data.settings, onboardingDone: false },
          }),
        })),

      signOutLocal: () => {
        set({
          data: createInitialData(),
          selectedRegionId: null,
          levelUpModal: null,
        });
      },

      toggleFreeRoam: () =>
        set((s) => ({
          data: stamp({
            ...s.data,
            settings: { ...s.data.settings, freeRoam: !s.data.settings.freeRoam },
          }),
        })),

      dismissInstallHint: () =>
        set((s) => ({
          data: stamp({
            ...s.data,
            settings: { ...s.data.settings, installHintDismissed: true },
          }),
        })),

      updateNotifications: (patch) =>
        set((s) => ({
          data: stamp({
            ...s.data,
            settings: {
              ...s.data.settings,
              notifications: { ...s.data.settings.notifications, ...patch },
            },
          }),
        })),

      finishLesson: (lessonId, summary) => {
        const res = completeLesson(get().data, lessonId, summary);
        if (!res) return null;
        const { data, reward } = res;
        set({ data });

        const bonusParts: string[] = [];
        if (reward.summaryXp > 0) bonusParts.push("Bônus Resumo +25%");
        if (reward.streakGold > 0) bonusParts.push(`Fogueira +${reward.streakGold} Ouro`);
        if (reward.weeklyXp > 0) bonusParts.push("Marco 5 dias!");

        get().pushToast({
          kind: "reward",
          title: `+${reward.totalXp} XP · +${reward.totalGold} Ouro`,
          subtitle: bonusParts.length > 0 ? bonusParts.join(" · ") : "Progresso salvo na jornada!",
        });

        if (reward.leveledUp) {
          const campaignTitle = data.campaign.title;
          import("./game").then(({ levelTitle }) => {
            set({ levelUpModal: { level: reward.newLevel, title: levelTitle(reward.newLevel, campaignTitle) } });
          });
        }

        // Grava snapshot do Widget imediatamente ao concluir aula (sem bloquear UI)
        import("./supabase").then(({ syncWidgetSnapshot }) => {
          syncWidgetSnapshot(data).catch(() => {});
        });

        return reward;
      },

      revertLesson: (lessonId) => {
        set((s) => ({ data: undoCompletion(s.data, lessonId) }));
        get().pushToast({ kind: "info", title: "Conclusão desfeita", subtitle: "XP e Ouro ajustados." });
      },

      saveLessonSummary: (lessonId, summary) => {
        const prevXp = get().data.profile.xp;
        const next = updateSummary(get().data, lessonId, summary);
        set({ data: next });
        const diffXp = next.profile.xp - prevXp;
        if (diffXp > 0) {
          get().pushToast({
            kind: "reward",
            title: `Resumo salvo! +${diffXp} XP de bônus`,
            subtitle: "Adicionado ao seu Caderno de Revisão.",
          });
        } else {
          get().pushToast({ kind: "info", title: "Resumo atualizado no Caderno" });
        }
      },

      setCampaignTitle: (title) =>
        set((s) => ({
          data: stamp({
            ...s.data,
            campaign: { ...s.data.campaign, title: title.trim() || "Minha Trilha" },
          }),
        })),

      addRegion: (title, topic, icon) => {
        const id = uid();
        const region: RegionModule = {
          id,
          title: title.trim() || "Nova Parada",
          topic: topic.trim() || "Tópico de Estudo",
          icon,
          courses: [],
        };
        set((s) => ({
          selectedRegionId: id,
          data: stamp({
            ...s.data,
            campaign: { ...s.data.campaign, regions: [...s.data.campaign.regions, region] },
          }),
        }));
        return id;
      },

      updateRegion: (regionId, patch) =>
        set((s) => ({
          data: stamp({
            ...s.data,
            campaign: {
              ...s.data.campaign,
              regions: s.data.campaign.regions.map((r) => (r.id === regionId ? { ...r, ...patch } : r)),
            },
          }),
        })),

      moveRegion: (regionId, direction) =>
        set((s) => {
          const list = [...s.data.campaign.regions];
          const idx = list.findIndex((r) => r.id === regionId);
          const target = idx + direction;
          if (idx < 0 || target < 0 || target >= list.length) return s;
          [list[idx], list[target]] = [list[target], list[idx]];
          return {
            data: stamp({
              ...s.data,
              campaign: { ...s.data.campaign, regions: list },
            }),
          };
        }),

      deleteRegion: (regionId) =>
        set((s) => ({
          selectedRegionId: s.selectedRegionId === regionId ? null : s.selectedRegionId,
          data: stamp({
            ...s.data,
            campaign: {
              ...s.data.campaign,
              regions: s.data.campaign.regions.filter((r) => r.id !== regionId),
            },
          }),
        })),

      addCourse: (regionId, platform, title, externalUrl) => {
        const id = uid();
        const course: CourseQuest = {
          id,
          platform,
          title: title.trim() || "Novo Curso",
          externalUrl: externalUrl?.trim() || undefined,
          lessons: [],
        };
        set((s) => ({
          data: stamp({
            ...s.data,
            campaign: {
              ...s.data.campaign,
              regions: s.data.campaign.regions.map((r) =>
                r.id === regionId ? { ...r, courses: [...r.courses, course] } : r,
              ),
            },
          }),
        }));
        return id;
      },

      updateCourse: (regionId, courseId, patch) =>
        set((s) => ({
          data: stamp({
            ...s.data,
            campaign: {
              ...s.data.campaign,
              regions: s.data.campaign.regions.map((r) =>
                r.id === regionId
                  ? {
                      ...r,
                      courses: r.courses.map((c) => (c.id === courseId ? { ...c, ...patch } : c)),
                    }
                  : r,
              ),
            },
          }),
        })),

      deleteCourse: (regionId, courseId) =>
        set((s) => ({
          data: stamp({
            ...s.data,
            campaign: {
              ...s.data.campaign,
              regions: s.data.campaign.regions.map((r) =>
                r.id === regionId ? { ...r, courses: r.courses.filter((c) => c.id !== courseId) } : r,
              ),
            },
          }),
        })),

      addLesson: (regionId, courseId, title, stepType = "LESSON", externalUrl, xpReward, goldReward) => {
        const base = makeLesson(title.trim() || "Nova Aula", stepType, externalUrl?.trim() || undefined);
        const lesson: LessonStep = {
          ...base,
          xpReward: typeof xpReward === "number" && xpReward > 0 ? xpReward : base.xpReward,
          goldReward: typeof goldReward === "number" && goldReward > 0 ? goldReward : base.goldReward,
        };
        set((s) => ({
          data: stamp({
            ...s.data,
            campaign: {
              ...s.data.campaign,
              regions: s.data.campaign.regions.map((r) =>
                r.id === regionId
                  ? {
                      ...r,
                      courses: r.courses.map((c) =>
                        c.id === courseId ? { ...c, lessons: [...c.lessons, lesson] } : c,
                      ),
                    }
                  : r,
              ),
            },
          }),
        }));
      },

      addLessonsBulk: (regionId, courseId, rawLines) => {
        const parsed = parseBulkLessonLines(rawLines);
        if (parsed.length === 0) return 0;
        set((s) => ({
          data: stamp({
            ...s.data,
            campaign: {
              ...s.data.campaign,
              regions: s.data.campaign.regions.map((r) =>
                r.id === regionId
                  ? {
                      ...r,
                      courses: r.courses.map((c) =>
                        c.id === courseId ? { ...c, lessons: [...c.lessons, ...parsed] } : c,
                      ),
                    }
                  : r,
              ),
            },
          }),
        }));
        return parsed.length;
      },

      updateLesson: (regionId, courseId, lessonId, patch) =>
        set((s) => ({
          data: stamp({
            ...s.data,
            campaign: {
              ...s.data.campaign,
              regions: s.data.campaign.regions.map((r) =>
                r.id === regionId
                  ? {
                      ...r,
                      courses: r.courses.map((c) =>
                        c.id === courseId
                          ? {
                              ...c,
                              lessons: c.lessons.map((l) => (l.id === lessonId ? { ...l, ...patch } : l)),
                            }
                          : c,
                      ),
                    }
                  : r,
              ),
            },
          }),
        })),

      deleteLesson: (regionId, courseId, lessonId) =>
        set((s) => ({
          data: stamp({
            ...s.data,
            campaign: {
              ...s.data.campaign,
              regions: s.data.campaign.regions.map((r) =>
                r.id === regionId
                  ? {
                      ...r,
                      courses: r.courses.map((c) =>
                        c.id === courseId ? { ...c, lessons: c.lessons.filter((l) => l.id !== lessonId) } : c,
                      ),
                    }
                  : r,
              ),
            },
          }),
        })),

      importCampaign: (campaignInput, mode) => {
        const regions = normalizeImportedRegions(campaignInput.regions);
        if (regions.length === 0) {
          return { ok: false, message: "Nenhuma região válida encontrada no JSON." };
        }
        set((s) => ({
          selectedRegionId: regions[0]?.id ?? null,
          data: stamp({
            ...s.data,
            campaign: {
              id: mode === "replace" ? uid() : s.data.campaign.id,
              title:
                typeof campaignInput.title === "string" && campaignInput.title.trim()
                  ? campaignInput.title.trim()
                  : s.data.campaign.title,
              theme2d: "forest_valley",
              regions: mode === "replace" ? regions : [...s.data.campaign.regions, ...regions],
            },
          }),
        }));
        const totalLessons = regions.reduce(
          (acc, r) => acc + r.courses.reduce((ca, c) => ca + c.lessons.length, 0),
          0,
        );
        return {
          ok: true,
          message: `${regions.length} regiões e ${totalLessons} aulas importadas com sucesso!`,
        };
      },

      replaceGameData: (incoming) => set({ data: normalizeGameData(incoming), selectedRegionId: null }),

      resetAllData: () => {
        const fresh = stamp(createInitialData());
        set({ data: fresh, selectedRegionId: null });
        get().pushToast({ kind: "info", title: "Progresso reiniciado para trilha padrão" });
      },

      buyShopItem: (shopItemId) => {
        const res = purchase(get().data, shopItemId);
        if ("error" in res) {
          get().pushToast({ kind: "error", title: res.error });
          return { ok: false, error: res.error };
        }
        set({ data: res.data });
        get().pushToast({
          kind: "ticket",
          title: `Ticket resgatado: ${res.ticket.title}`,
          subtitle: "Disponível na sua Mochila para usar quando quiser!",
        });
        // Grava snapshot do Widget imediatamente ao comprar na Taverna
        import("./supabase").then(({ syncWidgetSnapshot }) => {
          syncWidgetSnapshot(res.data).catch(() => {});
        });
        return { ok: true, ticket: res.ticket };
      },

      addCustomShopItem: ({ title, description, cost, icon, sprite, special }) => {
        const item: ShopItem = {
          id: uid(),
          title: title.trim() || "Recompensa Especial",
          description: description.trim() || "Prêmio merecido pelos estudos!",
          cost: Math.max(10, Math.round(cost)),
          icon: icon.trim() || "🎁",
          sprite,
          special,
        };
        set((s) => ({ data: stamp({ ...s.data, shop: [...s.data.shop, item] }) }));
        get().pushToast({ kind: "info", title: `Prêmio "${item.title}" adicionado à Taverna!` });
      },

      updateShopItem: (id, patch) =>
        set((s) => ({
          data: stamp({
            ...s.data,
            shop: s.data.shop.map((item) => (item.id === id ? { ...item, ...patch } : item)),
          }),
        })),

      deleteShopItem: (id) =>
        set((s) => ({
          data: stamp({
            ...s.data,
            shop: s.data.shop.filter((item) => item.id !== id),
          }),
        })),

      activateTicket: (ticketId) => {
        const ticket = get().data.tickets.find((t) => t.id === ticketId);
        const res = redeemTicket(get().data, ticketId);
        if ("error" in res) {
          get().pushToast({ kind: "error", title: res.error });
          return { ok: false, error: res.error };
        }
        set({ data: res.data });
        // Grava snapshot do Widget imediatamente ao ativar ticket/escudo
        import("./supabase").then(({ syncWidgetSnapshot }) => {
          syncWidgetSnapshot(res.data).catch(() => {});
        });
        if (ticket?.special === "shield") {
          get().pushToast({
            kind: "shield",
            title: "Escudo da Fogueira Ativado!",
            subtitle: "Bom descanso! Sua sequência está protegida hoje e as cobranças foram pausadas.",
          });
        } else {
          get().pushToast({
            kind: "ticket",
            title: `Aproveite: ${ticket?.title ?? "Recompensa"}!`,
            subtitle: "Descanso sem culpa — você conquistou cada moeda.",
          });
        }
        return { ok: true };
      },
    }),
    {
      name: "studyquest_state_v1",
      storage: createJSONStorage(() =>
        typeof window !== "undefined"
          ? window.localStorage
          : {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            },
      ),
      partialize: (state) => ({ data: state.data }),
      merge: (persisted, current) => {
        const p = persisted as { data?: Partial<GameData> } | undefined;
        return {
          ...current,
          data: p?.data ? normalizeGameData(p.data) : current.data,
        };
      },
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
