// ⚔️ StudyQuest — Builder de Snapshot do Widget (Scriptable iOS / KWGT Android)
import {
  allLessons,
  campStage,
  completedLessonIds,
  currentRegionIndex,
  levelInfo,
  nextAffordableGoal,
  regionProgress,
  streakStatus,
  type CampStage,
} from "./game";
import type { AvatarVariant, GameData, Platform } from "./types";

export interface WidgetLessonInfo {
  title: string;
  platform: Platform;
}

export interface WidgetRewardInfo {
  title: string;
  cost: number;
  missing: number;
}

export interface WidgetStopSummary {
  title: string;
  topic: string;
  completed: number;
  total: number;
  isComplete: boolean;
  isCurrent: boolean;
}

/**
 * Payload gravado em `widget_snapshots.payload` (sem e-mail, user_id nem dados sensíveis).
 * Mantém compatibilidade com os campos anteriores e adiciona plataforma da aula,
 * próxima recompensa da loja, estágio do acampamento e próximas paradas da trilha.
 */
export interface WidgetSnapshotPayload {
  displayName: string;
  avatar: AvatarVariant;
  campStage: CampStage;
  campaignTitle: string;
  level: number;
  levelTitle: string;
  xpIntoLevel: number;
  xpForNext: number;
  xpPercent: number;
  gold: number;
  streakCount: number;
  studiedToday: boolean;
  protectedToday: boolean;
  nextRegionTitle: string | null;
  nextLessonTitle: string | null;
  nextLessonPlatform: Platform | null;
  currentLesson: WidgetLessonInfo | null;
  nextReward: WidgetRewardInfo | null;
  upcomingStops: WidgetStopSummary[];
  completedLessons: number;
  totalLessons: number;
  friendsStudyingToday: number;
  updatedAt: string;
}

export function buildWidgetPayload(data: GameData, friendsStudyingToday = 0): WidgetSnapshotPayload {
  const lvl = levelInfo(data.profile.xp, data.campaign.title);
  const streak = streakStatus(data);
  const doneSet = completedLessonIds(data.logs);
  const lessons = allLessons(data.campaign);
  const completedLessons = lessons.filter((l) => doneSet.has(l.lesson.id)).length;
  const totalLessons = lessons.length;

  const activeIdx = currentRegionIndex(data);
  const activeRegion = activeIdx >= 0 ? data.campaign.regions[activeIdx] : null;

  // Encontra a aula atual (com plataforma) na região ativa ou na próxima pendente da trilha
  let currentLesson: WidgetLessonInfo | null = null;
  if (activeRegion) {
    for (const course of activeRegion.courses) {
      const pending = course.lessons.find((l) => !doneSet.has(l.id));
      if (pending) {
        currentLesson = { title: pending.title, platform: course.platform };
        break;
      }
    }
  }
  if (!currentLesson) {
    const fallbackRef = lessons.find((l) => !doneSet.has(l.lesson.id));
    if (fallbackRef) {
      currentLesson = { title: fallbackRef.lesson.title, platform: fallbackRef.course.platform };
    }
  }

  // Próxima recompensa da Taverna (ou o item mais barato já liberado para resgate)
  let nextReward: WidgetRewardInfo | null = null;
  const goal = nextAffordableGoal(data);
  if (goal) {
    nextReward = {
      title: goal.item.title,
      cost: goal.item.cost,
      missing: goal.missing,
    };
  } else if (data.shop.length > 0) {
    const cheapest = [...data.shop].sort((a, b) => a.cost - b.cost)[0];
    nextReward = {
      title: cheapest.title,
      cost: cheapest.cost,
      missing: 0,
    };
  }

  // Até 4 paradas ao redor da região atual para o caminho 2D do widget Large
  const regions = data.campaign.regions;
  const startIdx = Math.max(0, Math.min(Math.max(0, activeIdx - 1), Math.max(0, regions.length - 4)));
  const upcomingStops: WidgetStopSummary[] = regions.slice(startIdx, startIdx + 4).map((reg, offset) => {
    const realIdx = startIdx + offset;
    const prog = regionProgress(reg, doneSet);
    return {
      title: reg.title,
      topic: reg.topic || reg.title,
      completed: prog.completed,
      total: prog.total,
      isComplete: prog.isComplete,
      isCurrent: realIdx === activeIdx,
    };
  });

  return {
    displayName: data.profile.name.trim().slice(0, 32) || "Aventureiro",
    avatar: data.profile.avatar === "female" ? "female" : "male",
    campStage: campStage(lvl.level),
    campaignTitle: data.campaign.title,
    level: lvl.level,
    levelTitle: lvl.title,
    xpIntoLevel: lvl.xpIntoLevel,
    xpForNext: lvl.xpForNext,
    xpPercent: Math.max(0, Math.min(100, Math.round(lvl.progress * 100))),
    gold: data.profile.gold,
    streakCount: streak.count,
    studiedToday: streak.studiedToday,
    protectedToday: streak.protectedToday,
    nextRegionTitle: activeRegion ? activeRegion.topic || activeRegion.title : null,
    nextLessonTitle: currentLesson?.title ?? null,
    nextLessonPlatform: currentLesson?.platform ?? null,
    currentLesson,
    nextReward,
    upcomingStops,
    completedLessons,
    totalLessons,
    friendsStudyingToday: Math.max(0, Math.round(friendsStudyingToday)),
    updatedAt: new Date().toISOString(),
  };
}
