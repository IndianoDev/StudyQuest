// ⚔️ StudyQuest — Modelo de dados (espelha o diagrama ER do plano + camada social)

export type Platform = "UDEMY" | "DIO" | "YOUTUBE" | "DOCS" | "OUTRO";
export type StepType = "LESSON" | "QUIZ" | "BOSS_PROJECT";
export type AvatarVariant = "male" | "female";

export type RegionIconId =
  | "grimoire"
  | "fileText"
  | "calculator"
  | "monitor"
  | "scale"
  | "building"
  | "briefcase"
  | "pencil"
  | "globe"
  | "compass"
  | "flag"
  | "trophy"
  | "server"
  | "blocks"
  | "gitBranch"
  | "zap"
  | "cloudServer";

/** Data local no formato YYYY-MM-DD */
export type DateKey = string;

export interface LessonStep {
  id: string;
  title: string;
  stepType: StepType;
  xpReward: number;
  goldReward: number;
  externalUrl?: string;
}

export interface CourseQuest {
  id: string;
  platform: Platform;
  title: string;
  externalUrl?: string;
  lessons: LessonStep[];
}

export interface RegionModule {
  id: string;
  title: string;
  topic: string;
  /** Ícone opcional (pixelarticons) exibido na parada do mapa 2D e no Grimório. */
  icon?: RegionIconId;
  /** Posição opcional no mapa 2D. Se ausente, é calculada automaticamente. */
  mapX?: number;
  mapY?: number;
  courses: CourseQuest[];
}

export interface Campaign {
  id: string;
  title: string;
  theme2d: "forest_valley";
  regions: RegionModule[];
}

export interface LessonLog {
  id: string;
  lessonId: string;
  regionId: string;
  courseId: string;
  lessonTitle: string;
  courseTitle: string;
  completedAt: string; // ISO
  dateKey: DateKey;
  summary?: string;
  xpEarned: number;
  goldEarned: number;
}

export type ShopSpecial = "normal" | "shield";
export type SpriteType = "hammock" | "burger" | "movie" | "gamepad" | "book" | "coffee" | "gift";

export interface ShopItem {
  id: string;
  icon: string;
  sprite: SpriteType;
  title: string;
  description: string;
  cost: number;
  special: ShopSpecial;
}

export interface RewardTicket {
  id: string;
  shopItemId: string;
  icon: string;
  sprite: SpriteType;
  title: string;
  special: ShopSpecial;
  cost: number;
  purchasedAt: string;
  usedAt?: string;
  /** Para o Dia Livre: data protegida pelo escudo */
  shieldDate?: DateKey;
}

export interface StreakState {
  /** Dias de estudo seguidos (dias com Escudo preservam, mas não somam) */
  count: number;
  best: number;
  lastStudyDate?: DateKey;
}

export interface NotificationPrefs {
  enabled: boolean;
  motivationalTime: string; // "19:30"
  campfireAlertTime: string; // "21:45"
  timezone: string;
}

export interface Profile {
  name: string;
  avatar: AvatarVariant;
  xp: number; // total permanente — nunca diminui por compras
  gold: number;
}

export interface Settings {
  freeRoam: boolean; // desbloqueia todas as regiões
  notifications: NotificationPrefs;
  installHintDismissed: boolean;
  onboardingDone: boolean;
}

export interface GameData {
  version: 1;
  profile: Profile;
  campaign: Campaign;
  logs: LessonLog[];
  shop: ShopItem[];
  tickets: RewardTicket[];
  streak: StreakState;
  shieldDates: DateKey[];
  /** Bônus semanais já concedidos (chave: data em que o marco foi atingido) */
  weeklyBonusDates: DateKey[];
  settings: Settings;
  updatedAt: string; // ISO — usado na sincronização (last-write-wins)
}

export interface RewardBreakdown {
  baseXp: number;
  baseGold: number;
  summaryXp: number;
  summaryGold: number;
  streakGold: number;
  weeklyXp: number;
  weeklyGold: number;
  totalXp: number;
  totalGold: number;
  leveledUp: boolean;
  newLevel: number;
  streakCount: number;
}

/** Resumo público seguro de outro usuário visitando a Fogueira Comunitária */
export interface CampfireVisitor {
  userId: string;
  displayName: string;
  avatar: AvatarVariant;
  level: number;
  streakCount: number;
  lastStudyDate: DateKey;
  reactionCount: number;
  reactedByMe: boolean;
}
