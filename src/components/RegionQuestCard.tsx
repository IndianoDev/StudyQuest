"use client";

import { useMemo, useState } from "react";
import {
  completedLessonIds,
  currentRegionIndex,
  hasValidSummary,
  isRegionUnlocked,
  regionProgress,
  SUMMARY_BONUS_RATE,
} from "@/lib/game";
import { useStudyQuestStore } from "@/lib/store";
import { PlatformBadge, StepTypeBadge } from "./PlatformBadge";
import { PixelIcon } from "./ui/icons";

export function RegionQuestCard({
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

  const [activeLessonPrompt, setActiveLessonPrompt] = useState<string | null>(null);
  const [summaryDraft, setSummaryDraft] = useState("");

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
      <div className="rounded-2xl bg-card border border-border p-5 text-center space-y-2">
        <p className="text-sm font-bold">Sua trilha ainda não possui regiões cadastradas.</p>
        <button
          type="button"
          onClick={onGoToGrimoire}
          className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
        >
          Abrir Grimório para Criar Trilha
        </button>
      </div>
    );
  }

  const region = regions[regionIdx];
  const unlocked = isRegionUnlocked(data, regionIdx, doneSet);
  const prog = regionProgress(region, doneSet);

  function handleConfirmCompletion(lessonId: string) {
    const reward = finishLesson(lessonId, summaryDraft);
    if (reward) {
      onSpawnParticle(`+${reward.totalXp} XP  ·  +${reward.totalGold} Ouro`);
    }
    setActiveLessonPrompt(null);
    setSummaryDraft("");
  }

  return (
    <section className="rounded-2xl bg-card border border-border p-4 shadow-sm space-y-3.5">
      {/* Seletor rápido de paradas no celular + Cabeçalho da Região */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-card-elevated border border-border text-muted-foreground">
              Parada {regionIdx + 1}/{regions.length}
            </span>
            <h2 className="text-sm sm:text-base font-bold">
              {region.title}: <span className="text-muted-foreground font-medium">{region.topic}</span>
            </h2>
            {prog.isComplete && (
              <span className="text-xs px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold inline-flex items-center gap-1">
                <PixelIcon name="sparkles" size={24} className="w-3.5 h-3.5" />
                <span>Região Dominada</span>
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            {!unlocked && <PixelIcon name="lock" size={24} className="w-3.5 h-3.5 text-muted-foreground" />}
            <span>
              {unlocked
                ? "Assista na plataforma, anote 2 linhas do que aprendeu para ganhar +25% de bônus e avance pelo vale!"
                : "Conclua a parada anterior da estrada (ou ative Exploração Livre no Grimório) para liberar esta região."}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={regionIdx <= 0}
            onClick={() => selectRegion(regions[regionIdx - 1]?.id ?? null)}
            className="px-2.5 py-1 rounded-lg bg-card-elevated border border-border text-xs disabled:opacity-35 cursor-pointer"
          >
            ←
          </button>
          <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-card-elevated border border-border">
            {prog.completed}/{prog.total} aulas
          </span>
          <button
            type="button"
            disabled={regionIdx >= regions.length - 1}
            onClick={() => selectRegion(regions[regionIdx + 1]?.id ?? null)}
            className="px-2.5 py-1 rounded-lg bg-card-elevated border border-border text-xs disabled:opacity-35 cursor-pointer"
          >
            →
          </button>
        </div>
      </div>

      {/* Cursos e Aulas da Região */}
      {region.courses.length === 0 ? (
        <div className="p-4 rounded-xl bg-card-elevated border border-border text-xs text-muted-foreground flex items-center justify-between gap-2">
          <span>Nenhum curso cadastrado nesta parada ainda.</span>
          <button
            type="button"
            onClick={onGoToGrimoire}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
          >
            + Adicionar no Grimório
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {region.courses.map((course) => (
            <div key={course.id} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <PlatformBadge platform={course.platform} />
                  <span className="text-xs font-bold">{course.title}</span>
                </div>
                {course.externalUrl && (
                  <a
                    href={course.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-emerald-400 hover:underline font-semibold inline-flex items-center gap-1"
                  >
                    <span>Ir para Curso</span>
                    <PixelIcon name="externalLink" size={24} className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              <div className="space-y-2">
                {course.lessons.map((lesson) => {
                  const log = data.logs.find((l) => l.lessonId === lesson.id);
                  const done = !!log;
                  const isPromptOpen = activeLessonPrompt === lesson.id;
                  const deepLink = lesson.externalUrl || course.externalUrl;

                  const withBonus = hasValidSummary(summaryDraft);
                  const previewXp =
                    lesson.xpReward + (withBonus ? Math.round(lesson.xpReward * SUMMARY_BONUS_RATE) : 0);
                  const previewGold =
                    lesson.goldReward + (withBonus ? Math.round(lesson.goldReward * SUMMARY_BONUS_RATE) : 0);

                  return (
                    <div
                      key={lesson.id}
                      className={`rounded-xl border transition ${
                        done
                          ? "bg-card-elevated/50 border-border/70"
                          : isPromptOpen
                            ? "bg-card-elevated border-emerald-500/60"
                            : "bg-card-elevated border-border"
                      } p-3 space-y-2.5`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <span className="mt-0.5">
                            {done ? (
                              <PixelIcon name="checkCircle" size={24} className="w-4 h-4 text-emerald-400" />
                            ) : unlocked ? (
                              <PixelIcon name="quest" size={24} className="w-4 h-4 text-amber-400" />
                            ) : (
                              <PixelIcon name="lock" size={24} className="w-4 h-4 text-muted-foreground" />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`text-xs sm:text-sm font-semibold ${
                                  done ? "line-through text-muted-foreground" : ""
                                }`}
                              >
                                {lesson.title}
                              </span>
                              <StepTypeBadge stepType={lesson.stepType} />
                            </div>

                            <div className="text-xs text-muted-foreground mt-0.5 flex flex-wrap items-center gap-2">
                              <span className="text-emerald-400 font-mono font-semibold">
                                +{done && log ? log.xpEarned : lesson.xpReward} XP
                              </span>
                              <span>·</span>
                              <span className="text-amber-400 font-mono font-semibold inline-flex items-center gap-1">
                                <span>+{done && log ? log.goldEarned : lesson.goldReward} Ouro</span>
                                <PixelIcon name="coin" size={24} className="w-3.5 h-3.5" />
                              </span>
                              {deepLink && (
                                <>
                                  <span>·</span>
                                  <a
                                    href={deepLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-sky-400 hover:underline font-medium inline-flex items-center gap-1"
                                  >
                                    <span>Abrir aula</span>
                                    <PixelIcon name="externalLink" size={24} className="w-3 h-3" />
                                  </a>
                                </>
                              )}
                            </div>

                            {done && log?.summary && (
                              <p className="mt-1.5 text-xs text-muted-foreground bg-card/80 border border-border/60 rounded-lg px-2.5 py-1.5 italic">
                                &ldquo;{log.summary}&rdquo;
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0">
                          {done ? (
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs px-2.5 py-1 rounded-lg bg-card text-muted-foreground font-medium">
                                Concluída
                              </span>
                              <button
                                type="button"
                                title="Desfazer conclusão"
                                onClick={() => revertLesson(lesson.id)}
                                className="text-xs px-2 py-1 rounded-lg text-muted-foreground hover:text-rose-400 cursor-pointer"
                              >
                                ↺
                              </button>
                            </div>
                          ) : unlocked ? (
                            <button
                              type="button"
                              onClick={() => {
                                if (isPromptOpen) {
                                  setActiveLessonPrompt(null);
                                } else {
                                  setActiveLessonPrompt(lesson.id);
                                  setSummaryDraft("");
                                }
                              }}
                              className="text-xs px-3.5 py-1.5 rounded-xl font-bold text-white bg-emerald-600 hover:bg-emerald-500 transition shadow-sm cursor-pointer"
                            >
                              {isPromptOpen ? "Fechar" : "Concluir Aula"}
                            </button>
                          ) : (
                            <span className="text-xs text-muted-foreground">Bloqueada</span>
                          )}
                        </div>
                      </div>

                      {/* Gaveta rápida de Conclusão + Bônus de Aprendizado Real (+25%) */}
                      {isPromptOpen && !done && (
                        <div className="pt-2.5 border-t border-border space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                            <span className="font-semibold text-emerald-400 inline-flex items-center gap-1.5">
                              <PixelIcon name="pencil" size={24} className="w-4 h-4" />
                              <span>Bônus de Aprendizado Real (+25% XP & Ouro):</span>
                            </span>
                            <span className="font-mono text-[11px] inline-flex items-center gap-1">
                              <span>Ganho:</span>
                              <strong className="text-emerald-400">+{previewXp} XP</strong>
                              <span>·</span>
                              <strong className="text-amber-400 inline-flex items-center gap-0.5">
                                <span>+{previewGold}</span>
                                <PixelIcon name="coin" size={24} className="w-3.5 h-3.5" />
                              </strong>
                            </span>
                          </div>
                          <textarea
                            rows={2}
                            value={summaryDraft}
                            onChange={(e) => setSummaryDraft(e.target.value)}
                            placeholder="Opcional: resuma em 1 ou 2 linhas o que você aprendeu (vai para o seu Caderno de Revisão)..."
                            className="w-full p-2.5 rounded-xl bg-card border border-border text-xs focus:outline-none focus:border-emerald-500"
                          />
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveLessonPrompt(null)}
                              className="px-3 py-1.5 rounded-lg text-xs text-muted-foreground cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleConfirmCompletion(lesson.id)}
                              className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              {withBonus && <PixelIcon name="sparkles" size={24} className="w-3.5 h-3.5" />}
                              <span>{withBonus ? "Confirmar com Bônus (+25%)" : "Concluir Rápido"}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
