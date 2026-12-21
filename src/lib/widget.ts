// ⚔️ StudyQuest — Builder de Snapshot & Script do Widget (Scriptable iOS / KWGT Android)
import { allLessons, completedLessonIds, currentRegionIndex, levelInfo, streakStatus } from "./game";
import type { AvatarVariant, GameData } from "./types";

export interface WidgetSnapshotPayload {
  displayName: string;
  avatar: AvatarVariant;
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
  const nextInRegion = activeRegion
    ? activeRegion.courses.flatMap((c) => c.lessons).find((l) => !doneSet.has(l.id))
    : null;
  const fallbackNext = lessons.find((l) => !doneSet.has(l.lesson.id))?.lesson ?? null;

  return {
    displayName: data.profile.name.trim().slice(0, 32) || "Aventureiro",
    avatar: data.profile.avatar === "female" ? "female" : "male",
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
    nextLessonTitle: (nextInRegion ?? fallbackNext)?.title ?? null,
    completedLessons,
    totalLessons,
    friendsStudyingToday: Math.max(0, Math.round(friendsStudyingToday)),
    updatedAt: new Date().toISOString(),
  };
}

/** Gera código JavaScript pronto para colar no app gratuito Scriptable (iPhone) */
export function buildScriptableWidgetCode(endpointUrl: string, appUrl: string): string {
  const safeEndpoint = JSON.stringify(endpointUrl);
  const safeAppUrl = JSON.stringify(appUrl);

  return `// StudyQuest — Widget Oficial para iPhone (Scriptable)
// 1) Cole este código em um novo script no app Scriptable (grátis na App Store)
// 2) Na Tela de Início do iPhone, adicione o widget "Scriptable" (Pequeno ou Médio)
// 3) Segure o widget -> Editar Widget -> Script: StudyQuest

const API_URL = ${safeEndpoint};
const APP_URL = ${safeAppUrl};

async function fetchStats() {
  try {
    const req = new Request(API_URL);
    req.timeoutInterval = 10;
    const res = await req.loadJSON();
    if (res && res.ok && res.widget) return res.widget;
  } catch (e) {}
  return null;
}

function makeBar(pct, width) {
  const ctx = new DrawContext();
  ctx.size = new Size(width, 8);
  ctx.opaque = false;
  ctx.respectScreenScale = true;

  const bg = new Path();
  bg.addRoundedRect(new Rect(0, 0, width, 8), 4, 4);
  ctx.setFillColor(new Color("#ffffff", 0.14));
  ctx.addPath(bg);
  ctx.fillPath();

  const fillW = Math.max(10, Math.round((width * Math.min(100, Math.max(4, pct))) / 100));
  const fg = new Path();
  fg.addRoundedRect(new Rect(0, 0, fillW, 8), 4, 4);
  ctx.setFillColor(new Color("#f59e0b"));
  ctx.addPath(fg);
  ctx.fillPath();

  return ctx.getImage();
}

const data = await fetchStats();
const w = new ListWidget();
w.url = APP_URL;
w.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000);
w.setPadding(14, 15, 14, 15);

const bgGrad = new LinearGradient();
bgGrad.colors = [new Color("#231b14"), new Color("#120e0b")];
bgGrad.locations = [0, 1];
bgGrad.startPoint = new Point(0, 0);
bgGrad.endPoint = new Point(1, 1);
w.backgroundGradient = bgGrad;

if (!data) {
  const t = w.addText("StudyQuest");
  t.textColor = new Color("#fbbf24");
  t.font = Font.boldSystemFont(15);
  w.addSpacer(6);
  const m = w.addText("Abra o StudyQuest e sincronize sua conta para ativar o widget.");
  m.textColor = new Color("#dfd2c0");
  m.font = Font.systemFont(12);
} else {
  const isSmall = config.widgetFamily === "small";

  // Topo: Marca + Fogueira + Ouro
  const top = w.addStack();
  top.centerAlignContent();
  const brand = top.addText("STUDYQUEST");
  brand.textColor = new Color("#fbbf24");
  brand.font = Font.boldSystemFont(10);

  top.addSpacer();

  const statusText = data.protectedToday
    ? "Escudo " + data.streakCount + "d"
    : (data.studiedToday ? "Fogo " : "Risco ") + data.streakCount + "d";
  const pill = top.addStack();
  pill.backgroundColor = data.protectedToday
    ? new Color("#065f46", 0.85)
    : data.studiedToday
      ? new Color("#9a3412", 0.85)
      : new Color("#7f1d1d", 0.85);
  pill.cornerRadius = 8;
  pill.setPadding(2, 6, 2, 6);
  const pillTxt = pill.addText(statusText);
  pillTxt.textColor = new Color("#fef3c7");
  pillTxt.font = Font.boldSystemFont(10);

  if (!isSmall) {
    top.addSpacer(6);
    const goldTxt = top.addText(data.gold + " Ouro");
    goldTxt.textColor = new Color("#fcd34d");
    goldTxt.font = Font.boldMonospacedSystemFont(11);
  }

  w.addSpacer(6);

  // Nível + Título divertido
  const lvlLine = w.addText("Nv." + data.level + " · " + data.levelTitle);
  lvlLine.textColor = new Color("#fbf6ee");
  lvlLine.font = Font.boldSystemFont(isSmall ? 13 : 15);
  lvlLine.lineLimit = 1;

  w.addSpacer(4);

  // Barra de XP
  const barImg = w.addImage(makeBar(data.xpPercent, isSmall ? 130 : 280));
  barImg.imageSize = new Size(isSmall ? 130 : 280, 8);

  const xpRow = w.addStack();
  xpRow.setPadding(3, 0, 0, 0);
  const xpTxt = xpRow.addText(data.xpIntoLevel + "/" + data.xpForNext + " XP");
  xpTxt.textColor = new Color("#b8a895");
  xpTxt.font = Font.mediumMonospacedSystemFont(10);
  xpRow.addSpacer();
  const progTxt = xpRow.addText(data.completedLessons + "/" + data.totalLessons + " aulas");
  progTxt.textColor = new Color("#34d399");
  progTxt.font = Font.mediumMonospacedSystemFont(10);

  w.addSpacer();

  // Próxima aula + amigos na fogueira
  const nextLabel = w.addText(
    data.nextLessonTitle
      ? "Prox: " + data.nextLessonTitle
      : "Trilha concluida! Crie novas etapas no Grimorio."
  );
  nextLabel.textColor = new Color("#dfd2c0");
  nextLabel.font = Font.mediumSystemFont(isSmall ? 11 : 12);
  nextLabel.lineLimit = isSmall ? 2 : 1;

  if (!isSmall && data.friendsStudyingToday > 0) {
    w.addSpacer(3);
    const fr = w.addText(
      data.friendsStudyingToday +
        (data.friendsStudyingToday === 1
          ? " amigo estudando na fogueira hoje"
          : " amigos estudando na fogueira hoje")
    );
    fr.textColor = new Color("#6ee7b7");
    fr.font = Font.semiboldSystemFont(10);
  }
}

if (config.runsInWidget) {
  Script.setWidget(w);
} else {
  await w.presentMedium();
}
Script.complete();
`;
}
