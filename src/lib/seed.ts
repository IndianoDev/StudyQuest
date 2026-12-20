// ⚔️ StudyQuest — Dados iniciais (trilhas pré-definidas FullCycle & CONFEF 2026 + trilha vazia + Taverna)
import { DEFAULT_REWARDS, uid } from "./game";
import { confef2026Campaign } from "./presets/confef2026";
import type {
  AvatarVariant,
  Campaign,
  CourseQuest,
  GameData,
  LessonStep,
  Platform,
  RegionIconId,
  RegionModule,
  ShopItem,
  StepType,
} from "./types";

export type StarterMode = "fullcycle" | "confef2026" | "empty";
export { confef2026Campaign };

export function makeLesson(title: string, stepType: StepType = "LESSON", externalUrl?: string): LessonStep {
  const r = DEFAULT_REWARDS[stepType];
  return { id: uid(), title, stepType, xpReward: r.xp, goldReward: r.gold, externalUrl };
}

function course(platform: Platform, title: string, lessons: Array<string | [string, StepType]>): CourseQuest {
  return {
    id: uid(),
    platform,
    title,
    lessons: lessons.map((l) => (typeof l === "string" ? makeLesson(l) : makeLesson(l[0], l[1]))),
  };
}

/** Trilha de exemplo — totalmente editável no Grimório (ou substituível via importação JSON). */
export function defaultCampaign(): Campaign {
  return {
    id: uid(),
    title: "Jornada Arquiteto FullCycle",
    theme2d: "forest_valley",
    regions: [
      {
        id: uid(),
        title: "Vila dos Containers",
        topic: "Docker & Docker Compose",
        icon: "server",
        courses: [
          course("UDEMY", "Docker do Zero ao Compose", [
            "Imagens, Containers e Volumes na prática",
            "Redes Docker e Multi-stage Builds",
            ["Desafio Boss: App + Postgres via Compose", "BOSS_PROJECT"],
          ]),
        ],
      },
      {
        id: uid(),
        title: "Bosque Clean Arch",
        topic: "SOLID & Clean Architecture",
        icon: "blocks",
        courses: [
          course("UDEMY", "Clean Architecture na Prática", [
            "Entidades, Casos de Uso e Regra de Dependência",
            "Adapters, Controllers e Presenters",
            ["Quiz: princípios SOLID", "QUIZ"],
            ["Desafio: Refatorando API para Clean Arch", "BOSS_PROJECT"],
          ]),
        ],
      },
      {
        id: uid(),
        title: "Ponte do Domínio",
        topic: "DDD — Modelagem Tática & Estratégica",
        icon: "gitBranch",
        courses: [
          course("DIO", "Domain-Driven Design", [
            "Bounded Contexts e Linguagem Ubíqua",
            "Aggregates, Value Objects e Domain Events",
          ]),
        ],
      },
      {
        id: uid(),
        title: "Moinho de Eventos",
        topic: "Mensageria com RabbitMQ & Kafka",
        icon: "zap",
        courses: [
          course("UDEMY", "Mensageria e Event-Driven", [
            "Filas, Exchanges e Dead Letter Queues",
            "Event-Driven Microservices com Kafka",
          ]),
        ],
      },
      {
        id: uid(),
        title: "Castelo Cloud Native",
        topic: "Kubernetes, CI/CD & Observabilidade",
        icon: "cloudServer",
        courses: [
          course("DIO", "Kubernetes e DevOps", [
            "Pods, Deployments, Services e Ingress",
            ["Boss Final: Deploy + Prometheus/Grafana", "BOSS_PROJECT"],
          ]),
        ],
      },
    ],
  };
}

/** Trilha limpa para quem escolhe começar do zero no onboarding */
export function emptyCampaign(): Campaign {
  return {
    id: uid(),
    title: "Minha Trilha de Estudos",
    theme2d: "forest_valley",
    regions: [],
  };
}

/** Taverna do Descanso — custos da tabela de balanceamento do plano */
export function defaultShop(): ShopItem[] {
  return [
    {
      id: "game",
      icon: "🎮",
      sprite: "gamepad",
      title: "2h de Gameplay Livre",
      description: "Hora de jogar Stardew Valley ou seu jogo favorito com a mente tranquila.",
      cost: 100,
      special: "normal",
    },
    {
      id: "movie",
      icon: "🍿",
      sprite: "movie",
      title: "Sessão Filme / Série",
      description: "Noite de cinema em casa ou maratona de episódios totalmente merecida.",
      cost: 150,
      special: "normal",
    },
    {
      id: "burger",
      icon: "🍔",
      sprite: "burger",
      title: "Pedir um Lanche Especial",
      description: "Delivery liberado (hambúrguer artesanal, pizza ou açaí) para comemorar seus estudos!",
      cost: 220,
      special: "normal",
    },
    {
      id: "rest_day",
      icon: "🛋️",
      sprite: "hammock",
      title: "Dia Livre + Escudo de Fogueira",
      description: "1 dia inteiro de descanso sem culpa. Ativa o Escudo (não perde a sequência e pausa as cobranças).",
      cost: 300,
      special: "shield",
    },
  ];
}

export function createInitialData(): GameData {
  return {
    version: 1,
    profile: { name: "Aventureiro", avatar: "male", xp: 0, gold: 0 },
    campaign: defaultCampaign(),
    logs: [],
    shop: defaultShop(),
    tickets: [],
    streak: { count: 0, best: 0 },
    shieldDates: [],
    weeklyBonusDates: [],
    settings: {
      freeRoam: false,
      installHintDismissed: false,
      onboardingDone: false,
      notifications: {
        enabled: false,
        motivationalTime: "19:30",
        campfireAlertTime: "21:45",
        timezone:
          typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "America/Sao_Paulo",
      },
    },
    updatedAt: new Date(0).toISOString(),
  };
}

export function createStarterData(
  mode: StarterMode,
  name?: string,
  avatar: AvatarVariant = "male",
): GameData {
  const base = createInitialData();
  const campaign =
    mode === "empty"
      ? emptyCampaign()
      : mode === "confef2026"
        ? confef2026Campaign()
        : defaultCampaign();

  return {
    ...base,
    profile: {
      ...base.profile,
      name: name?.trim() || "Aventureiro",
      avatar,
    },
    campaign,
    settings: {
      ...base.settings,
      // Na trilha de concurso (CONFEF 2026), Exploração Livre já vem ativa para ciclo de matérias
      freeRoam: mode === "confef2026",
      onboardingDone: true,
    },
    updatedAt: new Date().toISOString(),
  };
}

/** Mapeamento de migração para saves antigos das trilhas pré-definidas sem o campo icon */
const LEGACY_PRESET_REGION_ICONS: Record<string, RegionIconId> = {
  // Trilha FullCycle
  "vila dos containers": "server",
  "bosque clean arch": "blocks",
  "ponte do domínio": "gitBranch",
  "moinho de eventos": "zap",
  "castelo cloud native": "cloudServer",
  // Trilha CONFEF 2026
  "1. vila digital": "monitor",
  "2. bosque das palavras": "grimoire",
  "3. ponte da lógica": "calculator",
  "4. portal do serviço público": "scale",
  "5. fortaleza confef": "building",
  "6. castelo da gestão": "briefcase",
  "7. torre da discursiva": "pencil",
};

function migrateRegionIcons(campaign: Campaign): Campaign {
  if (!Array.isArray(campaign.regions)) return campaign;
  let changed = false;
  const regions: RegionModule[] = campaign.regions.map((region) => {
    if (region.icon) return region;
    const migrated = LEGACY_PRESET_REGION_ICONS[region.title.trim().toLowerCase()];
    if (!migrated) return region;
    changed = true;
    return { ...region, icon: migrated };
  });
  return changed ? { ...campaign, regions } : campaign;
}

/** Migração segura para saves antigos no localStorage ou nuvem sem avatar / onboardingDone / region.icon */
export function normalizeGameData(incoming?: Partial<GameData> | null): GameData {
  const base = createInitialData();
  if (!incoming || typeof incoming !== "object") return base;

  const logs = Array.isArray(incoming.logs) ? incoming.logs : base.logs;
  const rawProfile = incoming.profile ?? base.profile;
  const avatar: AvatarVariant = rawProfile.avatar === "female" ? "female" : "male";
  const name = typeof rawProfile.name === "string" && rawProfile.name.trim() ? rawProfile.name : base.profile.name;

  const rawSettings = incoming.settings ?? base.settings;
  const inferredDone =
    typeof rawSettings.onboardingDone === "boolean"
      ? rawSettings.onboardingDone
      : logs.length > 0 || name !== "Aventureiro";

  const campaign = migrateRegionIcons(incoming.campaign ?? base.campaign);

  return {
    ...base,
    ...incoming,
    version: 1,
    profile: {
      name,
      avatar,
      xp: typeof rawProfile.xp === "number" ? rawProfile.xp : 0,
      gold: typeof rawProfile.gold === "number" ? rawProfile.gold : 0,
    },
    campaign,
    logs,
    shop: Array.isArray(incoming.shop) && incoming.shop.length > 0 ? incoming.shop : base.shop,
    tickets: Array.isArray(incoming.tickets) ? incoming.tickets : [],
    streak: incoming.streak ?? base.streak,
    shieldDates: Array.isArray(incoming.shieldDates) ? incoming.shieldDates : [],
    weeklyBonusDates: Array.isArray(incoming.weeklyBonusDates) ? incoming.weeklyBonusDates : [],
    settings: {
      ...base.settings,
      ...rawSettings,
      onboardingDone: inferredDone,
      notifications: {
        ...base.settings.notifications,
        ...(rawSettings.notifications ?? {}),
      },
    },
    updatedAt: typeof incoming.updatedAt === "string" ? incoming.updatedAt : base.updatedAt,
  };
}
