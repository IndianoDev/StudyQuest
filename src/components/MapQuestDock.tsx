"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowCounterClockwise,
  ArrowRight,
  ArrowSquareOut,
  CaretDown,
  CheckCircle,
  ListChecks,
  LockSimple,
  NotePencil,
  Sparkle,
} from "@phosphor-icons/react";
import {
  completedLessonIds,
  currentRegionIndex,
  hasValidSummary,
  isRegionUnlocked,
  regionProgress,
  SUMMARY_BONUS_RATE,
} from "@/lib/game";
import { useStudyQuestStore } from "@/lib/store";
import type { CourseQuest, LessonStep, Platform } from "@/lib/types";
import { StepTypeBadge } from "./PlatformBadge";

const PLATFORM_BADGE: Record<Platform, { label: string; className: string }> = {
  UDEMY: { label: "Udemy", className: "bg-[#6d28d9] border-[#a78bfa]/60 text-purple-50" },
  DIO: { label: "DIO", className: "bg-[#1d4ed8] border-[#60a5fa]/60 text-blue-50" },
  YOUTUBE: { label: "YouTube", className: "bg-rose-700 border-rose-400/60 text-rose-50" },
  DOCS: { label: "Docs", className: "bg-amber-700 border-amber-400/60 text-amber-50" },
  OUTRO: { label: "Quest", className: "bg-emerald-700 border-emerald-400/60 text-emerald-50" },
};

export function MapQuestDock({
  onSpawnParticle,
  onGoToGrimoire,
}: {
  onSpawnParticle: (text: string) => void;
  onGoToGrimoire: () => void;
}) {
  const data = useStudyQuestStore((s) => s.data);
  const selectedRegionId = useStudyQuestStore((s) => s.selectedRegionId);
  const selectRegion = useStudyQuestStore((s) => s.selectRegion);
  const finishLesson = useStudyQuestStore((s) => s.finishLesson);
  const revertLesson = useStudyQuestStore((s) => s.revertLesson);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [summaryDraft, setSummaryDraft] = useState("");
  const [overrideLessonId, setOverrideLessonId] = useState<string | null>(null);

  const regions = data.campaign.regions;
  const doneSet = useMemo(() => completedLessonIds(data.logs), [data.logs]);
  const activeIdx = useMemo(() => currentRegionIndex(data), [data]);

  const regionIdx = useMemo(() => {
    if (regions.length === 0) return -1;
    const found = regions.findIndex((r) => r.id === selectedRegionId);
    return found >= 0 ? found : Math.max(0, activeIdx);
  }, [regions, selectedRegionId, activeIdx]);

  if (regionIdx < 0 || !regions[regionIdx]) {
    return (
      <div className="warm-glass p-3.5 sm:p-4 flex items-center justify-between gap-3">
        <span className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
          Nenhuma parada cadastrada na trilha ainda.
        </span>
        <button
          type="button"
          onClick={onGoToGrimoire}
          className="btn-quest-emerald px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
        >
          Criar Trilha no Grimório
        </button>
      </div>
    );
  }

  const region = regions[regionIdx];
  const unlocked = isRegionUnlocked(data, regionIdx, doneSet);
  const prog = regionProgress(region, doneSet);

  // Achata as aulas da região mantendo referência ao curso e número sequencial
  const flatLessons: Array<{ lesson: LessonStep; course: CourseQuest; order: number }> = [];
  region.courses.forEach((course) => {
    course.lessons.forEach((lesson) => {
      flatLessons.push({ lesson, course, order: flatLessons.length + 1 });
    });
  });

  const focusedEntry =
    flatLessons.find((e) => e.lesson.id === overrideLessonId && !doneSet.has(e.lesson.id)) ??
    flatLessons.find((e) => !doneSet.has(e.lesson.id)) ??
    flatLessons[flatLessons.length - 1];

  const withBonus = hasValidSummary(summaryDraft);
  const activeXp = focusedEntry
    ? focusedEntry.lesson.xpReward +
      (withBonus ? Math.round(focusedEntry.lesson.xpReward * SUMMARY_BONUS_RATE) : 0)
    : 0;
  const activeGold = focusedEntry
    ? focusedEntry.lesson.goldReward +
      (withBonus ? Math.round(focusedEntry.lesson.goldReward * SUMMARY_BONUS_RATE) : 0)
    : 0;

  function handleComplete(lessonId: string) {
    const reward = finishLesson(lessonId, summaryDraft);
    if (reward) {
      onSpawnParticle(`+${reward.totalXp} XP  ·  +${reward.totalGold} Ouro`);
    }
    setSummaryDraft("");
    setNoteOpen(false);
    setOverrideLessonId(null);
  }

  const nextRegion = regions[regionIdx + 1];

  return (
    <div className="w-full max-w-3xl mx-auto space-y-2">
      {/* GAVETA EXPANSÍVEL WARM GLASS (Resumo +25% ou Lista Completa de Aulas da Parada) */}
      <AnimatePresence>
        {(noteOpen || drawerOpen) && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.985 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="warm-glass p-3.5 sm:p-4 max-h-[52vh] overflow-y-auto space-y-3"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--glass-border)]">
              <div className="min-w-0">
                <div className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                  Parada {regionIdx + 1}/{regions.length} · {region.title}
                </div>
                <div className="text-sm font-bold truncate">{region.topic}</div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setNoteOpen(false);
                }}
                aria-label="Fechar detalhes da região"
                className="w-8 h-8 rounded-xl warm-glass-elevated flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <CaretDown size={16} weight="bold" />
              </button>
            </div>

            {/* Campo rápido de Resumo (+25% XP e Ouro) */}
            {noteOpen && focusedEntry && !doneSet.has(focusedEntry.lesson.id) && unlocked && (
              <div className="p-3 rounded-xl warm-glass-elevated space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                  <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                    <Sparkle size={14} weight="fill" />
                    <span>Resumo de Aprendizado (+25% XP e Ouro no Caderno)</span>
                  </span>
                  <span className="font-tabular text-[11px] text-amber-300">
                    +{activeXp} XP / +{activeGold} Ouro
                  </span>
                </div>
                <textarea
                  rows={2}
                  aria-label="Resumo de aprendizado em 1 ou 2 linhas"
                  value={summaryDraft}
                  onChange={(e) => setSummaryDraft(e.target.value)}
                  placeholder="Em 1 ou 2 linhas: qual foi a ideia principal desta aula?"
                  className="w-full p-2.5 rounded-xl bg-black/30 border border-[var(--glass-border)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-amber-300"
                />
              </div>
            )}

            {/* Lista de todas as aulas da região */}
            {drawerOpen && (
              <div className="space-y-1.5">
                {flatLessons.length === 0 ? (
                  <div className="text-xs text-[var(--text-secondary)] flex items-center justify-between gap-2 py-2">
                    <span>Nenhuma aula cadastrada nesta parada.</span>
                    <button
                      type="button"
                      onClick={onGoToGrimoire}
                      className="px-3 py-1.5 rounded-xl warm-glass-elevated font-semibold cursor-pointer"
                    >
                      Editar no Grimório
                    </button>
                  </div>
                ) : (
                  flatLessons.map(({ lesson, course, order }) => {
                    const log = data.logs.find((l) => l.lessonId === lesson.id);
                    const done = Boolean(log);
                    const isCurrent = focusedEntry?.lesson.id === lesson.id && !done;
                    const deepLink = lesson.externalUrl || course.externalUrl;
                    const pBadge = PLATFORM_BADGE[course.platform] ?? PLATFORM_BADGE.OUTRO;

                    return (
                      <div
                        key={lesson.id}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 transition ${
                          isCurrent
                            ? "warm-glass-elevated border-amber-300/45"
                            : "bg-black/20 border-[var(--glass-border)] hover:bg-black/30"
                        }`}
                      >
                        <button
                          type="button"
                          disabled={done || !unlocked}
                          onClick={() => {
                            if (!done && unlocked) setOverrideLessonId(lesson.id);
                          }}
                          className={`flex items-center gap-2.5 min-w-0 flex-1 text-left ${
                            !done && unlocked ? "cursor-pointer" : "cursor-default"
                          }`}
                        >
                          {done ? (
                            <CheckCircle size={17} weight="fill" className="text-emerald-400 shrink-0" aria-hidden="true" />
                          ) : unlocked ? (
                            <span className="w-4 h-4 rounded-full border border-amber-300/60 text-[10px] font-tabular flex items-center justify-center text-amber-200 shrink-0">
                              {order}
                            </span>
                          ) : (
                            <LockSimple size={16} weight="fill" className="text-stone-400 shrink-0" aria-hidden="true" />
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`text-xs font-semibold truncate ${
                                  done ? "line-through text-[var(--text-muted)]" : "text-[var(--text-primary)]"
                                }`}
                              >
                                {lesson.title}
                              </span>
                              <StepTypeBadge stepType={lesson.stepType} />
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-[var(--text-secondary)] mt-0.5">
                              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${pBadge.className}`}>
                                {pBadge.label}
                              </span>
                              <span className="font-tabular text-emerald-300">+{lesson.xpReward} XP</span>
                              <span className="font-tabular text-amber-300">+{lesson.goldReward} Ouro</span>
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          {deepLink && (
                            <a
                              href={deepLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Abrir ${lesson.title} na plataforma externa`}
                              className="h-8 px-2 rounded-lg warm-glass-elevated text-[11px] font-semibold text-amber-200 inline-flex items-center gap-1 hover:underline"
                            >
                              <span>Abrir</span>
                              <ArrowSquareOut size={12} aria-hidden="true" />
                            </a>
                          )}

                          {done && (
                            <button
                              type="button"
                              title="Desfazer conclusão"
                              aria-label={`Desfazer conclusão de ${lesson.title}`}
                              onClick={() => revertLesson(lesson.id)}
                              className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-[var(--text-muted)] hover:text-rose-300 cursor-pointer"
                            >
                              <ArrowCounterClockwise size={15} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* DOCK PRINCIPAL WARM GLASSMORPHISM (16px radius, fiel à base da referência) */}
      <div className="warm-glass px-3.5 py-3 sm:px-4 sm:py-3.5">
        {prog.isComplete ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
                  Região Dominada
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen((v) => !v)}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline cursor-pointer"
                >
                  Revisar {prog.total} etapas
                </button>
              </div>
              <div className="text-sm font-bold">
                {region.title}: {region.topic} concluída!
              </div>
            </div>

            {nextRegion ? (
              <button
                type="button"
                onClick={() => selectRegion(nextRegion.id)}
                className="btn-quest-emerald px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Avançar para {nextRegion.title}</span>
                <ArrowRight size={16} weight="bold" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoToGrimoire}
                className="btn-quest-emerald px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
              >
                Adicionar Novos Módulos
              </button>
            )}
          </div>
        ) : !unlocked ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-stone-500/25 border border-stone-400/30 text-stone-300">
                <LockSimple size={12} weight="fill" />
                <span>Parada Bloqueada</span>
              </div>
              <div className="text-sm font-semibold text-[var(--text-secondary)]">
                Conclua a região anterior na estrada para liberar <strong>{region.topic || region.title}</strong>.
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setDrawerOpen((v) => !v)}
                className="px-3 py-2 rounded-xl warm-glass-elevated text-xs font-semibold cursor-pointer"
              >
                Espiar Aulas ({prog.total})
              </button>
              {regions[Math.max(0, activeIdx)] && (
                <button
                  type="button"
                  onClick={() => selectRegion(regions[Math.max(0, activeIdx)].id)}
                  className="btn-quest-emerald px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Ir para Parada Atual
                </button>
              )}
            </div>
          </div>
        ) : focusedEntry ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Esquerda: Pílula Udemy/DIO + Título da Aula Atual + Ações Rápidas */}
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                {(() => {
                  const pCfg = PLATFORM_BADGE[focusedEntry.course.platform] ?? PLATFORM_BADGE.OUTRO;
                  return (
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border leading-tight ${pCfg.className}`}>
                      {pCfg.label}
                    </span>
                  );
                })()}

                <span className="text-xs text-[var(--text-secondary)] truncate">
                  {region.topic || region.title}
                </span>

                <div className="flex items-center gap-1 ml-auto sm:ml-1">
                  {(focusedEntry.lesson.externalUrl || focusedEntry.course.externalUrl) && (
                    <a
                      href={focusedEntry.lesson.externalUrl || focusedEntry.course.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Abrir aula na plataforma"
                      aria-label="Abrir aula na plataforma externa"
                      className="h-7 px-2 rounded-lg warm-glass-elevated text-[11px] font-semibold text-amber-200 inline-flex items-center gap-1 hover:border-amber-300/50 transition"
                    >
                      <ArrowSquareOut size={13} weight="bold" />
                      <span className="hidden xs:inline">Abrir</span>
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => setNoteOpen((v) => !v)}
                    title="Escrever resumo em 2 linhas para ganhar +25% XP e Ouro"
                    aria-expanded={noteOpen}
                    className={`h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition cursor-pointer ${
                      noteOpen || withBonus
                        ? "bg-emerald-500/25 border border-emerald-400/50 text-emerald-200"
                        : "warm-glass-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <NotePencil size={13} weight="bold" />
                    <span>+25%</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDrawerOpen((v) => !v)}
                    title="Ver todas as aulas desta parada"
                    aria-expanded={drawerOpen}
                    className={`h-7 px-2 rounded-lg text-[11px] font-tabular font-semibold inline-flex items-center gap-1 transition cursor-pointer ${
                      drawerOpen
                        ? "bg-amber-400/20 border border-amber-300/50 text-amber-200"
                        : "warm-glass-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <ListChecks size={14} weight="bold" />
                    <span>
                      {prog.completed}/{prog.total}
                    </span>
                  </button>
                </div>
              </div>

              <div className="text-sm sm:text-[15px] font-bold text-[var(--text-primary)] leading-snug line-clamp-2">
                Aula {String(focusedEntry.order).padStart(2, "0")}: {focusedEntry.lesson.title}
              </div>
            </div>

            {/* Direita: Botão Esmeralda Tátil "Concluir Aula (+XP / +Ouro)" */}
            <button
              type="button"
              onClick={() => handleComplete(focusedEntry.lesson.id)}
              className="btn-quest-emerald w-full sm:w-auto shrink-0 px-4 py-2.5 sm:px-5 sm:py-3 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer flex items-center justify-center gap-1.5 min-h-[44px]"
            >
              <span>Concluir Aula</span>
              <span className="font-tabular opacity-95">
                (+{activeXp} XP / +{activeGold} Ouro)
              </span>
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-[var(--text-secondary)]">
              Adicione aulas em <strong>{region.title}</strong> para começar.
            </span>
            <button
              type="button"
              onClick={onGoToGrimoire}
              className="btn-quest-emerald px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              Abrir Grimório
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
