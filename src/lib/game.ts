// ⚔️ StudyQuest — Motor de Gamificação (funções puras, fáceis de testar)
import type {
  Campaign,
  CourseQuest,
  DateKey,
  GameData,
  LessonLog,
  LessonStep,
  RegionModule,
  RewardBreakdown,
  RewardTicket,
  StepType,
} from "./types";

// ---------------------------------------------------------------------------
// Balanceamento da economia (seção 3 do plano)
// ---------------------------------------------------------------------------
export const DEFAULT_REWARDS: Record<StepType, { xp: number; gold: number }> = {
  LESSON: { xp: 40, gold: 30 },
  QUIZ: { xp: 25, gold: 20 },
  BOSS_PROJECT: { xp: 150, gold: 120 },
};

export const STEP_TYPE_LABEL: Record<StepType, string> = {
  LESSON: "Aula",
  QUIZ: "Quiz",
  BOSS_PROJECT: "Desafio Boss",
};

/** Bônus de Aprendizado Real ao escrever o resumo */
export const SUMMARY_BONUS_RATE = 0.25;
/** Bônus semanal: a cada 5 dias de fogueira */
export const WEEKLY_BONUS = { everyDays: 5, xp: 100, gold: 80 };
/** Bônus progressivo de Ouro da fogueira (1ª aula do dia) */
export const STREAK_GOLD_PER_DAY = 2;
export const STREAK_GOLD_CAP = 20;

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------
export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function toDateKey(date: Date = new Date()): DateKey {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(key: DateKey, days: number): DateKey {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

function touch(data: GameData): GameData {
  return { ...data, updatedAt: new Date().toISOString() };
}

// ---------------------------------------------------------------------------
// Níveis de Arquiteto (XP permanente)
// ---------------------------------------------------------------------------
export function xpToNextLevel(level: number): number {
  return 100 + (level - 1) * 50;
}

const LEVEL_TITLES_TECH: Array<[number, string]> = [
  [1, "Aprendiz de Código"],
  [3, "Escudeiro dos Algoritmos"],
  [5, "Construtor de Containers"],
  [8, "Guardião do Domínio"],
  [12, "Mestre dos Eventos"],
  [15, "Arquiteto Distribuído"],
  [20, "Arquimago Cloud Native"],
];

const LEVEL_TITLES_CONCURSO: Array<[number, string]> = [
  [1, "Pagador de Inscrição"],
  [3, "Caçador de Crase"],
  [5, "Domador da Regra de 3"],
  [8, "Fiscal do LIMPE"],
  [12, "Marombeiro da Lei 9.696"],
  [15, "Terror da Banca"],
  [20, "Nomeado no Diário Oficial"],
];

export function isConcursoCampaign(campaignTitle?: string): boolean {
  if (!campaignTitle) return false;
  return /confef|concurso|edital|assistente adm/i.test(campaignTitle);
}

export function levelTitle(level: number, campaignTitle?: string): string {
  const table = isConcursoCampaign(campaignTitle) ? LEVEL_TITLES_CONCURSO : LEVEL_TITLES_TECH;
  let title = table[0][1];
  for (const [min, t] of table) if (level >= min) title = t;
  return title;
}

export interface LevelInfo {
  level: number;
  xpIntoLevel: number;
  xpForNext: number;
  progress: number; // 0..1
  title: string;
}

export function levelInfo(totalXp: number, campaignTitle?: string): LevelInfo {
  let level = 1;
  let remaining = Math.max(0, totalXp);
  while (remaining >= xpToNextLevel(level)) {
    remaining -= xpToNextLevel(level);
    level++;
  }
  const xpForNext = xpToNextLevel(level);
  return {
    level,
    xpIntoLevel: remaining,
    xpForNext,
    progress: remaining / xpForNext,
    title: levelTitle(level, campaignTitle),
  };
}

/** Estágio visual do acampamento 2D conforme o nível */
export type CampStage = "tent" | "cabin" | "house" | "manor";
export function campStage(level: number): CampStage {
  if (level >= 15) return "manor";
  if (level >= 8) return "house";
  if (level >= 3) return "cabin";
  return "tent";
}

// ---------------------------------------------------------------------------
// Trilha: progresso e desbloqueio
// ---------------------------------------------------------------------------
export interface LessonRef {
  lesson: LessonStep;
  course: CourseQuest;
  region: RegionModule;
  regionIndex: number;
}

export function allLessons(campaign: Campaign): LessonRef[] {
  const out: LessonRef[] = [];
  campaign.regions.forEach((region, regionIndex) =>
    region.courses.forEach((course) =>
      course.lessons.forEach((lesson) => out.push({ lesson, course, region, regionIndex })),
    ),
  );
  return out;
}

export function findLesson(campaign: Campaign, lessonId: string): LessonRef | undefined {
  return allLessons(campaign).find((r) => r.lesson.id === lessonId);
}

export function completedLessonIds(logs: LessonLog[]): Set<string> {
  return new Set(logs.map((l) => l.lessonId));
}

export function regionLessons(region: RegionModule): LessonStep[] {
  return region.courses.flatMap((c) => c.lessons);
}

export function regionProgress(region: RegionModule, done: Set<string>) {
  const lessons = regionLessons(region);
  const completed = lessons.filter((l) => done.has(l.id)).length;
  return { completed, total: lessons.length, isComplete: lessons.length > 0 && completed === lessons.length };
}

export function isRegionUnlocked(data: GameData, regionIndex: number, done?: Set<string>): boolean {
  if (regionIndex <= 0 || data.settings.freeRoam) return true;
  const doneSet = done ?? completedLessonIds(data.logs);
  for (let i = 0; i < regionIndex; i++) {
    const p = regionProgress(data.campaign.regions[i], doneSet);
    if (p.total > 0 && !p.isComplete) return false;
  }
  return true;
}

/** Região onde o avatar está: a primeira desbloqueada ainda não concluída */
export function currentRegionIndex(data: GameData): number {
  const done = completedLessonIds(data.logs);
  const regions = data.campaign.regions;
  if (regions.length === 0) return -1;
  for (let i = 0; i < regions.length; i++) {
    const p = regionProgress(regions[i], done);
    if (!p.isComplete && isRegionUnlocked(data, i, done)) return i;
  }
  return regions.length - 1;
}

// ---------------------------------------------------------------------------
// Fogueira (Streak) + Escudo do Dia Livre
// ---------------------------------------------------------------------------
export function isShieldActive(data: GameData, today: DateKey = toDateKey()): boolean {
  return data.shieldDates.includes(today);
}

/** Os dias entre o último estudo e hoje (exclusivos) estão todos protegidos? */
function gapIsProtected(data: GameData, today: DateKey): boolean {
  const last = data.streak.lastStudyDate;
  if (!last) return false;
  if (last >= today) return true;
  let cursor = addDays(last, 1);
  while (cursor < today) {
    if (!data.shieldDates.includes(cursor)) return false;
    cursor = addDays(cursor, 1);
  }
  return true;
}

export interface StreakStatus {
  count: number; // contagem viva exibida
  alive: boolean;
  studiedToday: boolean;
  protectedToday: boolean;
  atRisk: boolean; // viva, mas ainda sem estudo hoje e sem escudo
}

export function streakStatus(data: GameData, today: DateKey = toDateKey()): StreakStatus {
  const studiedToday = data.streak.lastStudyDate === today;
  const protectedToday = isShieldActive(data, today);
  const alive = studiedToday || gapIsProtected(data, today);
  const count = alive ? data.streak.count : 0;
  return { count, alive, studiedToday, protectedToday, atRisk: !studiedToday && !protectedToday };
}

// ---------------------------------------------------------------------------
// Conclusão de aula
// ---------------------------------------------------------------------------
export function hasValidSummary(summary?: string): boolean {
  return !!summary && summary.trim().length >= 3;
}

export function completeLesson(
  data: GameData,
  lessonId: string,
  summary?: string,
  now: Date = new Date(),
): { data: GameData; reward: RewardBreakdown } | null {
  const ref = findLesson(data.campaign, lessonId);
  if (!ref) return null;
  if (data.logs.some((l) => l.lessonId === lessonId)) return null;
  const today = toDateKey(now);

  const baseXp = ref.lesson.xpReward;
  const baseGold = ref.lesson.goldReward;
  const withSummary = hasValidSummary(summary);
  const summaryXp = withSummary ? Math.round(baseXp * SUMMARY_BONUS_RATE) : 0;
  const summaryGold = withSummary ? Math.round(baseGold * SUMMARY_BONUS_RATE) : 0;

  // Fogueira
  let streak = { ...data.streak };
  let streakGold = 0;
  let weeklyXp = 0;
  let weeklyGold = 0;
  let weeklyBonusDates = data.weeklyBonusDates;
  if (streak.lastStudyDate !== today) {
    const alive = gapIsProtected(data, today);
    const count = alive ? streak.count + 1 : 1;
    streak = { count, best: Math.max(streak.best, count), lastStudyDate: today };
    streakGold = Math.min(count * STREAK_GOLD_PER_DAY, STREAK_GOLD_CAP);
    if (count % WEEKLY_BONUS.everyDays === 0 && !weeklyBonusDates.includes(today)) {
      weeklyXp = WEEKLY_BONUS.xp;
      weeklyGold = WEEKLY_BONUS.gold;
      weeklyBonusDates = [...weeklyBonusDates, today];
    }
  }

  const totalXp = baseXp + summaryXp + weeklyXp;
  const totalGold = baseGold + summaryGold + streakGold + weeklyGold;
  const before = levelInfo(data.profile.xp).level;
  const newXp = data.profile.xp + totalXp;
  const after = levelInfo(newXp).level;

  const log: LessonLog = {
    id: uid(),
    lessonId,
    regionId: ref.region.id,
    courseId: ref.course.id,
    lessonTitle: ref.lesson.title,
    courseTitle: ref.course.title,
    completedAt: now.toISOString(),
    dateKey: today,
    summary: withSummary ? summary!.trim() : undefined,
    xpEarned: totalXp,
    goldEarned: totalGold,
  };

  return {
    data: touch({
      ...data,
      profile: { ...data.profile, xp: newXp, gold: data.profile.gold + totalGold },
      logs: [...data.logs, log],
      streak,
      weeklyBonusDates,
    }),
    reward: {
      baseXp,
      baseGold,
      summaryXp,
      summaryGold,
      streakGold,
      weeklyXp,
      weeklyGold,
      totalXp,
      totalGold,
      leveledUp: after > before,
      newLevel: after,
      streakCount: streak.count,
    },
  };
}

/** Desfaz uma conclusão marcada por engano (remove o XP/Ouro concedido) */
export function undoCompletion(data: GameData, lessonId: string): GameData {
  const log = data.logs.find((l) => l.lessonId === lessonId);
  if (!log) return data;
  return touch({
    ...data,
    profile: {
      ...data.profile,
      xp: Math.max(0, data.profile.xp - log.xpEarned),
      gold: Math.max(0, data.profile.gold - log.goldEarned),
    },
    logs: data.logs.filter((l) => l.id !== log.id),
  });
}

/** Adiciona ou edita o resumo depois da conclusão (concede o bônus se ainda não tinha) */
export function updateSummary(data: GameData, lessonId: string, summary: string): GameData {
  const log = data.logs.find((l) => l.lessonId === lessonId);
  if (!log) return data;
  const ref = findLesson(data.campaign, lessonId);
  let xp = 0;
  let gold = 0;
  if (!hasValidSummary(log.summary) && hasValidSummary(summary) && ref) {
    xp = Math.round(ref.lesson.xpReward * SUMMARY_BONUS_RATE);
    gold = Math.round(ref.lesson.goldReward * SUMMARY_BONUS_RATE);
  }
  return touch({
    ...data,
    profile: { ...data.profile, xp: data.profile.xp + xp, gold: data.profile.gold + gold },
    logs: data.logs.map((l) =>
      l.id === log.id
        ? { ...l, summary: summary.trim() || undefined, xpEarned: l.xpEarned + xp, goldEarned: l.goldEarned + gold }
        : l,
    ),
  });
}

// ---------------------------------------------------------------------------
// Taverna (Loja) e Mochila de Tickets
// ---------------------------------------------------------------------------
export function purchase(
  data: GameData,
  shopItemId: string,
  now: Date = new Date(),
): { data: GameData; ticket: RewardTicket } | { error: string } {
  const item = data.shop.find((s) => s.id === shopItemId);
  if (!item) return { error: "Item não encontrado na Taverna." };
  if (data.profile.gold < item.cost) {
    return { error: `Faltam ${item.cost - data.profile.gold} Ouro para este prêmio.` };
  }
  const ticket: RewardTicket = {
    id: uid(),
    shopItemId: item.id,
    icon: item.icon,
    sprite: item.sprite,
    title: item.title,
    special: item.special,
    cost: item.cost,
    purchasedAt: now.toISOString(),
  };
  return {
    data: touch({
      ...data,
      profile: { ...data.profile, gold: data.profile.gold - item.cost },
      tickets: [ticket, ...data.tickets],
    }),
    ticket,
  };
}

export function useTicket(
  data: GameData,
  ticketId: string,
  now: Date = new Date(),
): { data: GameData } | { error: string } {
  const ticket = data.tickets.find((t) => t.id === ticketId);
  if (!ticket) return { error: "Ticket não encontrado." };
  if (ticket.usedAt) return { error: "Este ticket já foi usado." };
  const today = toDateKey(now);
  if (ticket.special === "shield" && data.shieldDates.includes(today)) {
    return { error: "O Escudo da Fogueira já está ativo hoje. Guarde este ticket para outro dia!" };
  }
  const shieldDate = ticket.special === "shield" ? today : undefined;
  return {
    data: touch({
      ...data,
      tickets: data.tickets.map((t) => (t.id === ticketId ? { ...t, usedAt: now.toISOString(), shieldDate } : t)),
      shieldDates: shieldDate ? [...data.shieldDates, shieldDate] : data.shieldDates,
    }),
  };
}

/** Quanto falta para o prêmio mais barato ainda não alcançado */
export function nextAffordableGoal(data: GameData) {
  const sorted = [...data.shop].sort((a, b) => a.cost - b.cost);
  const target = sorted.find((s) => s.cost > data.profile.gold);
  if (!target) return null;
  const missing = target.cost - data.profile.gold;
  const lessons = Math.ceil(missing / DEFAULT_REWARDS.LESSON.gold);
  return { item: target, missing, lessons };
}
