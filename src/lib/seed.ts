// ⚔️ StudyQuest — Dados iniciais (trilha exemplo estilo FullCycle + Taverna balanceada)
import { DEFAULT_REWARDS, uid } from "./game";
import type { Campaign, CourseQuest, GameData, LessonStep, Platform, ShopItem, StepType } from "./types";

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
    profile: { name: "Aventureiro", xp: 0, gold: 0 },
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
