"use client";

import { useMemo, useState } from "react";
import { completedLessonIds, DEFAULT_REWARDS, regionProgress, STEP_TYPE_LABEL } from "@/lib/game";
import { useStudyQuestStore } from "@/lib/store";
import type { Campaign, Platform, RegionIconId, StepType } from "@/lib/types";
import { PlatformBadge, StepTypeBadge } from "./PlatformBadge";
import { PixelIcon, REGION_ICON_OPTIONS, resolveRegionIcon } from "./ui/icons";

const SAMPLE_JSON_TEMPLATE = JSON.stringify(
  {
    title: "Jornada Arquiteto FullCycle (Udemy & DIO)",
    regions: [
      {
        title: "1. Fundamentos & Containers",
        topic: "Docker, Redes & Linux",
        icon: "server",
        courses: [
          {
            platform: "UDEMY",
            title: "Docker Completo do Zero",
            externalUrl: "https://www.udemy.com/",
            lessons: [
              "Imagens, Layers e Containers",
              "Volumes e Bind Mounts",
              { title: "Desafio Boss: App Node + Postgres no Compose", stepType: "BOSS_PROJECT" },
            ],
          },
        ],
      },
    ],
  },
  null,
  2,
);

export function GrimoirePanel({
  initialSubTab = "builder",
}: {
  initialSubTab?: "builder" | "notebook" | "import";
} = {}) {
  const data = useStudyQuestStore((s) => s.data);
  const setCampaignTitle = useStudyQuestStore((s) => s.setCampaignTitle);
  const toggleFreeRoam = useStudyQuestStore((s) => s.toggleFreeRoam);
  const addRegion = useStudyQuestStore((s) => s.addRegion);
  const updateRegion = useStudyQuestStore((s) => s.updateRegion);
  const moveRegion = useStudyQuestStore((s) => s.moveRegion);
  const deleteRegion = useStudyQuestStore((s) => s.deleteRegion);
  const addCourse = useStudyQuestStore((s) => s.addCourse);
  const updateCourse = useStudyQuestStore((s) => s.updateCourse);
  const deleteCourse = useStudyQuestStore((s) => s.deleteCourse);
  const addLesson = useStudyQuestStore((s) => s.addLesson);
  const addLessonsBulk = useStudyQuestStore((s) => s.addLessonsBulk);
  const deleteLesson = useStudyQuestStore((s) => s.deleteLesson);
  const importCampaign = useStudyQuestStore((s) => s.importCampaign);
  const loadPresetCampaign = useStudyQuestStore((s) => s.loadPresetCampaign);
  const saveLessonSummary = useStudyQuestStore((s) => s.saveLessonSummary);
  const pushToast = useStudyQuestStore((s) => s.pushToast);

  const [subTab, setSubTab] = useState<"builder" | "notebook" | "import">(initialSubTab);
  const [expandedRegionId, setExpandedRegionId] = useState<string | null>(
    data.campaign.regions[0]?.id ?? null,
  );

  // Novo módulo / região
  const [showNewRegion, setShowNewRegion] = useState(false);
  const [regTitle, setRegTitle] = useState("");
  const [regTopic, setRegTopic] = useState("");
  const [regIcon, setRegIcon] = useState<RegionIconId>("grimoire");

  // Novo curso por região
  const [courseFormRegion, setCourseFormRegion] = useState<string | null>(null);
  const [coursePlatform, setCoursePlatform] = useState<Platform>("UDEMY");
  const [courseTitle, setCourseTitle] = useState("");
  const [courseUrl, setCourseUrl] = useState("");

  // Nova aula individual ou em lote por curso
  const [lessonFormCourse, setLessonFormCourse] = useState<string | null>(null);
  const [bulkMode, setBulkMode] = useState(false);
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonType, setLessonType] = useState<StepType>("LESSON");
  const [lessonUrl, setLessonUrl] = useState("");
  const [bulkText, setBulkText] = useState("");

  // Importador JSON
  const [jsonInput, setJsonInput] = useState("");
  const [importMode, setImportMode] = useState<"replace" | "append">("replace");

  // Caderno de Revisão
  const [searchQuery, setSearchQuery] = useState("");
  const [editingLogLessonId, setEditingLogLessonId] = useState<string | null>(null);
  const [editingSummaryText, setEditingSummaryText] = useState("");

  const doneSet = useMemo(() => completedLessonIds(data.logs), [data.logs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const reversed = [...data.logs].reverse();
    if (!q) return reversed;
    return reversed.filter(
      (l) =>
        l.lessonTitle.toLowerCase().includes(q) ||
        l.courseTitle.toLowerCase().includes(q) ||
        (l.summary && l.summary.toLowerCase().includes(q)),
    );
  }, [data.logs, searchQuery]);

  function handleCreateRegion(e: React.FormEvent) {
    e.preventDefault();
    if (!regTitle.trim()) return;
    const id = addRegion(regTitle, regTopic || "Módulo da Trilha", regIcon);
    setRegTitle("");
    setRegTopic("");
    setRegIcon("grimoire");
    setShowNewRegion(false);
    setExpandedRegionId(id);
    pushToast({ kind: "info", title: "Nova região adicionada ao Mapa 2D!" });
  }

  function handleCreateCourse(e: React.FormEvent, regionId: string) {
    e.preventDefault();
    if (!courseTitle.trim()) return;
    addCourse(regionId, coursePlatform, courseTitle, courseUrl);
    setCourseTitle("");
    setCourseUrl("");
    setCourseFormRegion(null);
    pushToast({ kind: "info", title: "Curso cadastrado na região!" });
  }

  function handleAddLesson(e: React.FormEvent, regionId: string, courseId: string) {
    e.preventDefault();
    if (bulkMode) {
      const count = addLessonsBulk(regionId, courseId, bulkText);
      if (count > 0) {
        setBulkText("");
        setLessonFormCourse(null);
        pushToast({ kind: "info", title: `${count} aulas adicionadas em lote!` });
      }
      return;
    }
    if (!lessonTitle.trim()) return;
    addLesson(regionId, courseId, lessonTitle, lessonType, lessonUrl);
    setLessonTitle("");
    setLessonUrl("");
    setLessonType("LESSON");
  }

  function handleExportCampaign() {
    const blob = new Blob([JSON.stringify(data.campaign, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `studyquest-trilha-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleRunImport() {
    try {
      const parsed = JSON.parse(jsonInput) as Partial<Campaign>;
      const res = importCampaign(parsed, importMode);
      if (res.ok) {
        pushToast({ kind: "reward", title: "Trilha importada!", subtitle: res.message });
        setJsonInput("");
        setSubTab("builder");
      } else {
        pushToast({ kind: "error", title: res.message });
      }
    } catch {
      pushToast({ kind: "error", title: "JSON inválido. Verifique as chaves e vírgulas." });
    }
  }

  return (
    <div className="space-y-4">
      {/* Cabeçalho do Grimório + Sub-abas */}
      <div className="rounded-2xl bg-card border border-border p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <PixelIcon name="grimoire" size={24} className="w-5 h-5 text-amber-400" />
              <span>Grimório de Trilhas & Caderno do Arquiteto</span>
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Monte sua trilha personalizada com cursos da Udemy, DIO ou concursos, cole aulas em lote e revise seus aprendizados.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 text-xs bg-card-elevated border border-border px-3 py-1.5 rounded-xl cursor-pointer select-none">
            <input
              type="checkbox"
              checked={data.settings.freeRoam}
              onChange={toggleFreeRoam}
              className="accent-emerald-500 rounded"
            />
            <PixelIcon name="compass" size={24} className="w-4 h-4 text-emerald-400" />
            <span>Exploração Livre (destravar todas as regiões)</span>
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-border">
          <button
            type="button"
            onClick={() => setSubTab("builder")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === "builder"
                ? "bg-emerald-700 text-white shadow-sm"
                : "bg-card-elevated text-muted-foreground hover:text-foreground"
            }`}
          >
            <PixelIcon name="tools" size={24} className="w-4 h-4" />
            <span>Editor da Trilha ({data.campaign.regions.length} paradas)</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab("notebook")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === "notebook"
                ? "bg-emerald-700 text-white shadow-sm"
                : "bg-card-elevated text-muted-foreground hover:text-foreground"
            }`}
          >
            <PixelIcon name="pencil" size={24} className="w-4 h-4" />
            <span>Caderno de Revisão ({data.logs.filter((l) => l.summary).length} resumos)</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab("import")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === "import"
                ? "bg-emerald-700 text-white shadow-sm"
                : "bg-card-elevated text-muted-foreground hover:text-foreground"
            }`}
          >
            <PixelIcon name="archive" size={24} className="w-4 h-4" />
            <span>Importar / Exportar JSON</span>
          </button>
        </div>
      </div>

      {/* SUB-ABA 1: EDITOR DINÂMICO DE TRILHA */}
      {subTab === "builder" && (
        <div className="space-y-3">
          {/* Título da Campanha + Botão Nova Região */}
          <div className="rounded-2xl bg-card border border-border p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                <label htmlFor="grimoire-campaign-title" className="text-xs font-semibold text-muted-foreground shrink-0">
                  Campanha:
                </label>
                <input
                  id="grimoire-campaign-title"
                  type="text"
                  value={data.campaign.title}
                  onChange={(e) => setCampaignTitle(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-card-elevated border border-border text-xs font-bold focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowNewRegion((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold transition cursor-pointer"
              >
                + Nova Região no Mapa
              </button>
            </div>

            {/* Trilhas Pré-definidas (1 clique) */}
            <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-border text-xs">
              <span className="text-muted-foreground font-semibold">Trilhas prontas (1 clique):</span>
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      "Carregar a trilha pré-definida CONFEF 2026 — Assistente Administrativo (7 paradas · 74 etapas)? Seu XP, Ouro e Tickets serão mantidos.",
                    )
                  ) {
                    loadPresetCampaign("confef2026");
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-400/40 font-semibold transition inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PixelIcon name="grimoire" size={24} className="w-4 h-4" />
                <span>CONFEF 2026 — Assistente Adm. (Do Zero)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      "Carregar a trilha pré-definida Arquiteto FullCycle (5 paradas)? Seu XP, Ouro e Tickets serão mantidos.",
                    )
                  ) {
                    loadPresetCampaign("fullcycle");
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-card-elevated hover:border-emerald-500/40 text-foreground border border-border font-semibold transition inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PixelIcon name="quest" size={24} className="w-4 h-4 text-emerald-400" />
                <span>Arquiteto FullCycle (Dev)</span>
              </button>
            </div>
          </div>

          {showNewRegion && (
            <form
              onSubmit={handleCreateRegion}
              className="rounded-2xl bg-card border border-emerald-500/40 p-4 space-y-3"
            >
              <div className="text-xs font-bold text-emerald-400">Adicionar Parada na Estrada 2D</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="Nome da Região (ex: 1. Vila das Letras)"
                  value={regTitle}
                  onChange={(e) => setRegTitle(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-card-elevated border border-border text-xs"
                />
                <input
                  type="text"
                  placeholder="Assunto / Matéria (ex: Língua Portuguesa)"
                  value={regTopic}
                  onChange={(e) => setRegTopic(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-card-elevated border border-border text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-muted-foreground">Ícone da parada no Mapa 2D:</div>
                <div className="flex flex-wrap gap-1.5">
                  {REGION_ICON_OPTIONS.map((opt) => {
                    const active = regIcon === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRegIcon(opt.id)}
                        aria-label={`Escolher ícone ${opt.label}`}
                        aria-pressed={active}
                        title={opt.label}
                        className={`px-2 py-1.5 rounded-lg border text-[11px] inline-flex items-center gap-1.5 transition cursor-pointer ${
                          active
                            ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-300 font-semibold"
                            : "bg-card-elevated border-border text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <PixelIcon name={opt.id} size={24} className="w-4 h-4" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewRegion(false)}
                  className="px-3 py-1.5 rounded-lg text-xs text-muted-foreground cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Criar Região
                </button>
              </div>
            </form>
          )}

          {/* Lista de Regiões */}
          {data.campaign.regions.map((region, idx) => {
            const prog = regionProgress(region, doneSet);
            const isOpen = expandedRegionId === region.id;

            return (
              <div key={region.id} className="rounded-2xl bg-card border border-border overflow-hidden shadow-sm">
                {/* Barra da Região */}
                <div className="p-3.5 flex flex-wrap items-center justify-between gap-2 hover:bg-card-elevated/60 transition">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedRegionId(isOpen ? null : region.id)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span className="w-7 h-7 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center shrink-0">
                      <PixelIcon name={resolveRegionIcon(region.icon, idx)} size={24} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">
                        <span className="text-xs font-mono text-muted-foreground mr-1.5">#{idx + 1}</span>
                        {region.title}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">{region.topic}</div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-card-elevated text-muted-foreground">
                      {prog.completed}/{prog.total}
                    </span>
                    <button
                      type="button"
                      title="Mover para cima"
                      aria-label={`Mover ${region.title} para cima`}
                      disabled={idx === 0}
                      onClick={() => moveRegion(region.id, -1)}
                      className="px-2 py-1 rounded-lg bg-card-elevated text-xs disabled:opacity-30 cursor-pointer"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      title="Mover para baixo"
                      aria-label={`Mover ${region.title} para baixo`}
                      disabled={idx === data.campaign.regions.length - 1}
                      onClick={() => moveRegion(region.id, 1)}
                      className="px-2 py-1 rounded-lg bg-card-elevated text-xs disabled:opacity-30 cursor-pointer"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      title="Remover região"
                      aria-label={`Remover região ${region.title}`}
                      onClick={() => {
                        if (window.confirm(`Remover a região "${region.title}" e suas aulas?`)) {
                          deleteRegion(region.id);
                        }
                      }}
                      className="px-2 py-1 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 text-xs cursor-pointer"
                    >
                      ✕
                    </button>
                    <button
                      type="button"
                      aria-label={isOpen ? `Recolher ${region.title}` : `Expandir ${region.title}`}
                      onClick={() => setExpandedRegionId(isOpen ? null : region.id)}
                      className="text-xs text-muted-foreground px-1.5 py-1 cursor-pointer"
                    >
                      {isOpen ? "▾" : "▸"}
                    </button>
                  </div>
                </div>

                {/* Conteúdo Expandido da Região */}
                {isOpen && (
                  <div className="p-3.5 pt-2 border-t border-border bg-card-elevated/30 space-y-3">
                    {/* Edição rápida de nome/tópico + seletor de ícone */}
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          aria-label={`Nome da região ${idx + 1}`}
                          value={region.title}
                          onChange={(e) => updateRegion(region.id, { title: e.target.value })}
                          placeholder="Nome da região"
                          className="px-2.5 py-1.5 rounded-lg bg-card border border-border text-xs font-semibold"
                        />
                        <input
                          type="text"
                          aria-label={`Assunto da região ${idx + 1}`}
                          value={region.topic}
                          onChange={(e) => updateRegion(region.id, { topic: e.target.value })}
                          placeholder="Assunto / Matéria"
                          className="px-2.5 py-1.5 rounded-lg bg-card border border-border text-xs"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold text-muted-foreground">Ícone da parada no Mapa 2D:</div>
                        <div className="flex flex-wrap gap-1.5">
                          {REGION_ICON_OPTIONS.map((opt) => {
                            const currentIcon = resolveRegionIcon(region.icon, idx);
                            const active = currentIcon === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => updateRegion(region.id, { icon: opt.id })}
                                aria-label={`Definir ícone ${opt.label} para ${region.title}`}
                                aria-pressed={active}
                                title={opt.label}
                                className={`px-2 py-1 rounded-lg border text-[11px] inline-flex items-center gap-1 transition cursor-pointer ${
                                  active
                                    ? "bg-amber-500/20 border-amber-400/60 text-amber-300 font-semibold"
                                    : "bg-card border-border text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                <PixelIcon name={opt.id} size={24} className="w-3.5 h-3.5" />
                                <span>{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Cursos desta região */}
                    <div className="space-y-2.5">
                      {region.courses.map((course) => (
                        <div key={course.id} className="rounded-xl bg-card border border-border p-3 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap min-w-0 flex-1">
                              <PlatformBadge platform={course.platform} />
                              <input
                                type="text"
                                aria-label={`Título do curso ${course.title}`}
                                value={course.title}
                                onChange={(e) => updateCourse(region.id, course.id, { title: e.target.value })}
                                className="text-xs font-bold bg-transparent border-b border-transparent focus:border-emerald-500 focus:outline-none min-w-[160px] flex-1"
                              />
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setLessonFormCourse(lessonFormCourse === course.id ? null : course.id);
                                  setBulkMode(false);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-xs font-semibold cursor-pointer"
                              >
                                + Aulas
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`Remover o curso "${course.title}"?`)) {
                                    deleteCourse(region.id, course.id);
                                  }
                                }}
                                className="px-2 py-1 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                              >
                                Excluir
                              </button>
                            </div>
                          </div>

                          {/* Link externo do curso (Udemy / DIO) */}
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-muted-foreground shrink-0 inline-flex items-center gap-1">
                              <PixelIcon name="link" size={24} className="w-3.5 h-3.5" />
                              <span>Link do curso:</span>
                            </span>
                            <input
                              type="url"
                              aria-label={`Link externo do curso ${course.title}`}
                              placeholder="https://www.udemy.com/course/... ou https://web.dio.me/..."
                              value={course.externalUrl ?? ""}
                              onChange={(e) =>
                                updateCourse(region.id, course.id, {
                                  externalUrl: e.target.value.trim() || undefined,
                                })
                              }
                              className="w-full px-2 py-1 rounded-md bg-card-elevated border border-border text-[11px] font-mono"
                            />
                          </div>

                          {/* Formulário de adicionar aula individual ou em lote */}
                          {lessonFormCourse === course.id && (
                            <form
                              onSubmit={(e) => handleAddLesson(e, region.id, course.id)}
                              className="p-3 rounded-xl bg-card-elevated border border-emerald-500/35 space-y-2.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold">Adicionar ao curso</span>
                                <button
                                  type="button"
                                  onClick={() => setBulkMode((v) => !v)}
                                  className="text-[11px] text-amber-400 underline inline-flex items-center gap-1 cursor-pointer"
                                >
                                  {!bulkMode && <PixelIcon name="clipboard" size={24} className="w-3.5 h-3.5" />}
                                  <span>{bulkMode ? "Mudar para aula única" : "Colar várias aulas em lote"}</span>
                                </button>
                              </div>

                              {bulkMode ? (
                                <div className="space-y-1.5">
                                  <textarea
                                    rows={5}
                                    value={bulkText}
                                    onChange={(e) => setBulkText(e.target.value)}
                                    placeholder={
                                      "Cole 1 aula por linha! Dicas:\nIntrodução a Containers\nRedes Bridge e Host\n[QUIZ] Comandos essenciais\n[BOSS] Subindo API + Banco com Docker Compose"
                                    }
                                    className="w-full p-2.5 rounded-lg bg-card border border-border text-xs font-mono"
                                  />
                                  <p className="text-[11px] text-muted-foreground">
                                    Use <code className="text-amber-400">[BOSS]</code> para Projetos (+150 XP / +120 Ouro)
                                    ou <code className="text-teal-400">[QUIZ]</code> para Quizzes.
                                  </p>
                                </div>
                              ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  <input
                                    type="text"
                                    required
                                    placeholder="Título da aula ou desafio"
                                    value={lessonTitle}
                                    onChange={(e) => setLessonTitle(e.target.value)}
                                    className="px-2.5 py-1.5 rounded-lg bg-card border border-border text-xs sm:col-span-2"
                                  />
                                  <select
                                    aria-label="Tipo de etapa"
                                    value={lessonType}
                                    onChange={(e) => setLessonType(e.target.value as StepType)}
                                    className="px-2.5 py-1.5 rounded-lg bg-card border border-border text-xs"
                                  >
                                    {(["LESSON", "QUIZ", "BOSS_PROJECT"] as StepType[]).map((st) => (
                                      <option key={st} value={st}>
                                        {STEP_TYPE_LABEL[st]} (+{DEFAULT_REWARDS[st].xp} XP / +{DEFAULT_REWARDS[st].gold} Ouro)
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    type="url"
                                    placeholder="Link direto da aula (opcional)"
                                    value={lessonUrl}
                                    onChange={(e) => setLessonUrl(e.target.value)}
                                    className="px-2.5 py-1.5 rounded-lg bg-card border border-border text-xs sm:col-span-3 font-mono"
                                  />
                                </div>
                              )}

                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setLessonFormCourse(null)}
                                  className="px-2.5 py-1 text-xs text-muted-foreground cursor-pointer"
                                >
                                  Fechar
                                </button>
                                <button
                                  type="submit"
                                  className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                                >
                                  {bulkMode ? "Adicionar Lote" : "Salvar Aula"}
                                </button>
                              </div>
                            </form>
                          )}

                          {/* Lista de aulas do curso */}
                          <div className="space-y-1.5">
                            {course.lessons.length === 0 ? (
                              <p className="text-xs text-muted-foreground italic">
                                Nenhuma aula cadastrada neste curso ainda.
                              </p>
                            ) : (
                              course.lessons.map((lesson) => {
                                const done = doneSet.has(lesson.id);
                                return (
                                  <div
                                    key={lesson.id}
                                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-card-elevated/70 text-xs"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      {done ? (
                                        <PixelIcon name="checkCircle" size={24} className="w-4 h-4 text-emerald-400" />
                                      ) : (
                                        <PixelIcon name="quest" size={24} className="w-4 h-4 text-amber-400" />
                                      )}
                                      <span className={`truncate ${done ? "line-through text-muted-foreground" : ""}`}>
                                        {lesson.title}
                                      </span>
                                      <StepTypeBadge stepType={lesson.stepType} />
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <span className="font-mono text-[11px] text-emerald-400">+{lesson.xpReward}XP</span>
                                      <span className="font-mono text-[11px] text-amber-400 inline-flex items-center gap-0.5">
                                        <span>+{lesson.goldReward}</span>
                                        <PixelIcon name="coin" size={24} className="w-3.5 h-3.5" />
                                      </span>
                                      <button
                                        type="button"
                                        title="Remover aula"
                                        aria-label={`Remover aula ${lesson.title}`}
                                        onClick={() => deleteLesson(region.id, course.id, lesson.id)}
                                        className="text-muted-foreground hover:text-rose-400 p-1 cursor-pointer flex items-center justify-center"
                                      >
                                        <PixelIcon name="close" size={24} className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      ))}

                      {/* Botão / Formulário Novo Curso na Região */}
                      {courseFormRegion === region.id ? (
                        <form
                          onSubmit={(e) => handleCreateCourse(e, region.id)}
                          className="rounded-xl bg-card border border-emerald-500/40 p-3 space-y-2.5"
                        >
                          <div className="text-xs font-bold">Novo Curso nesta Região</div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <select
                              aria-label="Plataforma do curso"
                              value={coursePlatform}
                              onChange={(e) => setCoursePlatform(e.target.value as Platform)}
                              className="px-2.5 py-1.5 rounded-lg bg-card-elevated border border-border text-xs font-semibold"
                            >
                              <option value="UDEMY">Udemy</option>
                              <option value="DIO">DIO</option>
                              <option value="YOUTUBE">YouTube</option>
                              <option value="DOCS">Docs / Livro</option>
                              <option value="OUTRO">Outro</option>
                            </select>
                            <input
                              type="text"
                              required
                              placeholder="Nome do curso (ex: Formação Docker Specialist)"
                              value={courseTitle}
                              onChange={(e) => setCourseTitle(e.target.value)}
                              className="px-2.5 py-1.5 rounded-lg bg-card-elevated border border-border text-xs sm:col-span-2"
                            />
                            <input
                              type="url"
                              placeholder="URL do curso no app/site (opcional)"
                              value={courseUrl}
                              onChange={(e) => setCourseUrl(e.target.value)}
                              className="px-2.5 py-1.5 rounded-lg bg-card-elevated border border-border text-xs sm:col-span-3 font-mono"
                            />
                          </div>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setCourseFormRegion(null)}
                              className="px-2.5 py-1 text-xs text-muted-foreground cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="submit"
                              className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              Adicionar Curso
                            </button>
                          </div>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setCourseFormRegion(region.id)}
                          className="w-full py-2 rounded-xl border border-dashed border-border hover:border-emerald-500/50 text-xs text-muted-foreground hover:text-foreground transition cursor-pointer"
                        >
                          + Cadastrar Curso (Udemy / DIO) em &ldquo;{region.title}&rdquo;
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* SUB-ABA 2: CADERNO DE REVISÃO */}
      {subTab === "notebook" && (
        <div className="rounded-2xl bg-card border border-border p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <PixelIcon name="pencil" size={24} className="w-4 h-4 text-amber-400" />
                <span>Diário de Aprendizado & Revisão</span>
              </h3>
              <p className="text-xs text-muted-foreground">
                Escrever 2 linhas sobre cada aula garante <strong>+25% de XP e Ouro</strong> — mesmo se você adicionar depois!
              </p>
            </div>
            <input
              type="search"
              placeholder="Buscar no caderno..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-card-elevated border border-border text-xs w-full sm:w-56"
            />
          </div>

          {filteredLogs.length === 0 ? (
            <div className="p-6 text-center rounded-xl bg-card-elevated/50 border border-border text-xs text-muted-foreground">
              Nenhuma aula concluída encontrada ainda. Conclua sua primeira aula no <strong>Vale 2D</strong> para inaugurar o caderno!
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredLogs.map((log) => {
                const isEditing = editingLogLessonId === log.lessonId;
                return (
                  <div key={log.id} className="p-3 rounded-xl bg-card-elevated border border-border space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold">{log.lessonTitle}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {log.courseTitle} · {new Date(log.completedAt).toLocaleDateString("pt-BR")}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] font-mono">
                        <span className="text-emerald-400">+{log.xpEarned} XP</span>
                        <span className="text-amber-400 inline-flex items-center gap-0.5">
                          <span>+{log.goldEarned}</span>
                          <PixelIcon name="coin" size={24} className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={editingSummaryText}
                          onChange={(e) => setEditingSummaryText(e.target.value)}
                          placeholder="O que você aprendeu de mais importante nesta aula?"
                          className="w-full p-2 rounded-lg bg-card border border-border text-xs"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingLogLessonId(null)}
                            className="px-2.5 py-1 text-xs text-muted-foreground cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              saveLessonSummary(log.lessonId, editingSummaryText);
                              setEditingLogLessonId(null);
                            }}
                            className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            Salvar Resumo
                          </button>
                        </div>
                      </div>
                    ) : log.summary ? (
                      <div className="flex items-start justify-between gap-2 p-2.5 rounded-lg bg-card border border-border/70 text-xs">
                        <p className="whitespace-pre-line leading-relaxed">{log.summary}</p>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingLogLessonId(log.lessonId);
                            setEditingSummaryText(log.summary ?? "");
                          }}
                          className="text-[11px] text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
                        >
                          Editar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingLogLessonId(log.lessonId);
                          setEditingSummaryText("");
                        }}
                        className="text-xs text-amber-400 hover:underline cursor-pointer"
                      >
                        + Escrever resumo agora e resgatar +25% XP & Ouro
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-ABA 3: IMPORTAR / EXPORTAR TRILHA JSON */}
      {subTab === "import" && (
        <div className="rounded-2xl bg-card border border-border p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <PixelIcon name="archive" size={24} className="w-4 h-4 text-amber-400" />
                <span>Importador Rápido de Ementa (JSON)</span>
              </h3>
              <p className="text-xs text-muted-foreground">
                Cole o JSON da sua trilha personalizada abaixo para carregar todas as paradas e aulas em 1 clique!
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setJsonInput(SAMPLE_JSON_TEMPLATE)}
                className="px-3 py-1.5 rounded-xl bg-card-elevated border border-border text-xs font-medium cursor-pointer"
              >
                Ver Modelo JSON
              </button>
              <button
                type="button"
                onClick={handleExportCampaign}
                className="px-3 py-1.5 rounded-xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PixelIcon name="download" size={24} className="w-4 h-4" />
                <span>Baixar Trilha Atual</span>
              </button>
            </div>
          </div>

          <textarea
            rows={10}
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder="Cole aqui o JSON da trilha..."
            className="w-full p-3 rounded-xl bg-card-elevated border border-border text-xs font-mono"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="importMode"
                  checked={importMode === "replace"}
                  onChange={() => setImportMode("replace")}
                  className="accent-emerald-500"
                />
                <span>Substituir trilha atual</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="importMode"
                  checked={importMode === "append"}
                  onChange={() => setImportMode("append")}
                  className="accent-emerald-500"
                />
                <span>Adicionar regiões ao final</span>
              </label>
            </div>

            <button
              type="button"
              disabled={!jsonInput.trim()}
              onClick={handleRunImport}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 text-white text-xs font-bold transition cursor-pointer"
            >
              Importar Trilha para o Mapa 2D
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
