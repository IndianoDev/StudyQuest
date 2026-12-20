"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  BookBookmark,
  CheckCircle,
  Compass,
  EnvelopeSimple,
  FileCode,
  Sparkle,
  UserCircle,
  X,
} from "@phosphor-icons/react";
import { useStudyQuestStore } from "@/lib/store";
import { isSupabaseConfigured, signInWithGoogle, signInWithMagicLink } from "@/lib/supabase";
import type { AvatarVariant } from "@/lib/types";

type StarterChoice = "confef2026" | "fullcycle" | "import" | "empty";

interface OnboardingAuthModalProps {
  open: boolean;
  initialView: "auth" | "onboarding";
  userEmail: string | null;
  suggestedName?: string;
  canClose: boolean;
  onClose: () => void;
  onFinishOnboarding: (choice: StarterChoice) => void;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.2-1.4 3.6-5.4 3.6-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.3 7.3l3.2 2.4c.9-2.2 3-3.8 5.5-3.8 1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2.2 12 2.2 8.2 2.2 4.9 4.3 3.3 7.3z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.8c2.6 0 4.8-.9 6.4-2.4l-3-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.6 3.2 4.9 5.4 8.8 5.4z"
      />
      <path
        fill="#4285F4"
        d="M21.4 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.3-1 2.4-2 3.1l3 2.4c1.8-1.6 3-4.1 3-7.8z"
      />
    </svg>
  );
}

export function OnboardingAuthModal({
  open,
  initialView,
  userEmail,
  suggestedName,
  canClose,
  onClose,
  onFinishOnboarding,
}: OnboardingAuthModalProps) {
  const data = useStudyQuestStore((s) => s.data);
  const completeOnboarding = useStudyQuestStore((s) => s.completeOnboarding);
  const pushToast = useStudyQuestStore((s) => s.pushToast);

  const supabaseReady = isSupabaseConfigured();
  const [view, setView] = useState<"auth" | "onboarding">(
    initialView === "auth" && supabaseReady && !userEmail ? "auth" : "onboarding",
  );

  // Auth form states
  const [email, setEmail] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  // Onboarding states
  const defaultName =
    suggestedName?.trim() || (data.profile.name !== "Aventureiro" ? data.profile.name : "");
  const [name, setName] = useState(defaultName);
  const [avatar, setAvatar] = useState<AvatarVariant>(data.profile.avatar ?? "male");
  const [starterChoice, setStarterChoice] = useState<StarterChoice>("confef2026");

  useEffect(() => {
    if (!open || !canClose) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, canClose, onClose]);

  if (!open) return null;

  async function handleGoogleLogin() {
    setAuthBusy(true);
    setAuthMessage(null);
    const res = await signInWithGoogle();
    if (res.error) {
      setAuthMessage(`Erro no login Google: ${res.error}`);
      setAuthBusy(false);
    }
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setAuthBusy(true);
    setAuthMessage(null);
    const res = await signInWithMagicLink(email);
    setAuthBusy(false);
    if (res.error) {
      setAuthMessage(`Erro ao enviar link: ${res.error}`);
    } else {
      setAuthMessage("Link mágico enviado! Confira seu e-mail para entrar na sua conta.");
    }
  }

  function handleConfirmOnboarding(e: React.FormEvent) {
    e.preventDefault();
    const finalName = name.trim() || "Aventureiro";
    const mode =
      starterChoice === "confef2026"
        ? "confef2026"
        : starterChoice === "fullcycle"
          ? "fullcycle"
          : "empty";
    completeOnboarding(mode, finalName, avatar);

    pushToast({
      kind: "reward",
      title: `Bem-vindo(a) ao Vale, ${finalName}!`,
      subtitle:
        starterChoice === "confef2026"
          ? "Edital CONFEF 2026 pronto (7 paradas · 74 etapas · Exploração Livre ativa)!"
          : starterChoice === "import"
            ? "Cole o JSON da sua trilha no Grimório para começar."
            : starterChoice === "empty"
              ? "Crie sua primeira parada no Grimório."
              : "Sua trilha FullCycle já está pronta no mapa 2D!",
    });

    onFinishOnboarding(starterChoice);
  }

  const starterOptions: Array<{
    id: StarterChoice;
    title: string;
    desc: string;
    Icon: typeof Compass;
  }> = [
    {
      id: "confef2026",
      title: "CONFEF 2026 — Assistente Administrativo (Do Zero)",
      desc: "Edital verticalizado completo em 7 paradas (74 etapas + questões + simulados).",
      Icon: BookBookmark,
    },
    {
      id: "fullcycle",
      title: "Trilha FullCycle (Arquitetura & Dev)",
      desc: "Docker, Clean Arch, DDD, Kafka e Kubernetes já mapeados (Udemy & DIO).",
      Icon: Compass,
    },
    {
      id: "import",
      title: "Importar JSON",
      desc: "Abre direto o importador do Grimório para colar sua própria grade.",
      Icon: FileCode,
    },
    {
      id: "empty",
      title: "Começar do zero",
      desc: "Mapa limpo para criar suas próprias paradas, matérias e cursos.",
      Icon: Sparkle,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Fechar janela"
        disabled={!canClose}
        onClick={canClose ? onClose : undefined}
        className="fixed inset-0 bg-black/75 backdrop-blur-sm cursor-default"
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-modal-title"
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 340, damping: 28 }}
        className="relative z-10 w-full max-w-lg warm-glass border-[var(--glass-border-strong)] p-5 sm:p-6 space-y-5 my-auto max-h-[92dvh] overflow-y-auto"
      >
        {/* Cabeçalho */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-tabular uppercase tracking-widest text-amber-300 font-bold">
              {view === "auth" ? "Conta & Fogueira Comunitária" : "Preparar Acampamento"}
            </div>
            <h2 id="onboarding-modal-title" className="text-lg sm:text-xl font-extrabold tracking-tight mt-0.5">
              {view === "auth" ? "Entrar no StudyQuest" : "Monte seu perfil no Vale 2D"}
            </h2>
          </div>

          {canClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar janela"
              className="w-9 h-9 rounded-xl warm-glass-elevated flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
            >
              <X size={17} weight="bold" />
            </button>
          )}
        </div>

        {/* PASSO 1: LOGIN MULTI-USUÁRIO (GOOGLE + E-MAIL MÁGICO) */}
        {view === "auth" ? (
          <div className="space-y-4">
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              Sincronize seu progresso entre PC e iPhone e sente ao redor da{" "}
              <strong className="text-[var(--text-primary)]">Fogueira Comunitária</strong> com amigos que estudaram hoje.
            </p>

            <button
              type="button"
              disabled={authBusy}
              onClick={handleGoogleLogin}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white hover:bg-stone-100 text-stone-900 font-bold text-sm flex items-center justify-center gap-2.5 shadow-md transition active:scale-[0.985] cursor-pointer disabled:opacity-60"
            >
              <GoogleIcon />
              <span>Continuar com Google</span>
            </button>

            <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
              <span className="h-px flex-1 bg-[var(--glass-border)]" />
              <span>ou entre sem senha</span>
              <span className="h-px flex-1 bg-[var(--glass-border)]" />
            </div>

            <form onSubmit={handleMagicLink} className="space-y-2.5">
              <div className="space-y-1">
                <label htmlFor="auth-magic-email" className="block text-xs font-semibold text-[var(--text-secondary)]">
                  E-mail Mágico
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <EnvelopeSimple
                      size={16}
                      weight="duotone"
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-magic-email"
                      type="email"
                      required
                      placeholder="seu-email@exemplo.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl bg-black/35 border border-[var(--glass-border)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-amber-300"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="btn-quest-emerald min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {authBusy ? "Enviando..." : "Enviar Link"}
                  </button>
                </div>
              </div>
            </form>

            {authMessage && (
              <div className="p-3 rounded-xl warm-glass-elevated border-amber-300/40 text-xs text-amber-200">
                {authMessage}
              </div>
            )}

            <div className="pt-2 border-t border-[var(--glass-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[var(--text-muted)]">
                Prefere testar antes sem conta?
              </span>
              <button
                type="button"
                onClick={() => {
                  if (!data.settings.onboardingDone) {
                    setView("onboarding");
                  } else {
                    onClose();
                  }
                }}
                className="font-semibold text-amber-300 hover:text-amber-200 underline cursor-pointer min-h-[36px] px-1"
              >
                Continuar offline neste aparelho
              </button>
            </div>
          </div>
        ) : (
          /* PASSO 2: ONBOARDING DE NOVO USUÁRIO */
          <form onSubmit={handleConfirmOnboarding} className="space-y-4">
            {/* Nome */}
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[var(--text-secondary)] flex items-center gap-1.5">
                <UserCircle size={15} weight="duotone" className="text-amber-300" />
                <span>Como você quer aparecer na fogueira?</span>
              </span>
              <input
                type="text"
                maxLength={32}
                placeholder="Ex: Juan, Ana, DevFullCycle..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-black/35 border border-[var(--glass-border)] text-sm font-semibold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-amber-300"
              />
            </label>

            {/* Seletor visual de personagem (sprites pixel art HD reais) */}
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[var(--text-secondary)]">
                Escolha seu personagem sentado na fogueira
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    {
                      id: "male" as AvatarVariant,
                      label: "Dev Masculino",
                      src: "/assets/map/prop-coder-avatar.png",
                    },
                    {
                      id: "female" as AvatarVariant,
                      label: "Dev Feminina",
                      src: "/assets/map/prop-coder-avatar-female.png",
                    },
                  ] as const
                ).map((opt) => {
                  const selected = avatar === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAvatar(opt.id)}
                      aria-pressed={selected}
                      className={`relative p-3 rounded-2xl border transition flex flex-col items-center gap-2 cursor-pointer ${
                        selected
                          ? "warm-glass-elevated border-amber-300/75 ring-1 ring-amber-300/40"
                          : "bg-black/25 border-[var(--glass-border)] hover:border-amber-200/35"
                      }`}
                    >
                      {selected && (
                        <CheckCircle
                          size={17}
                          weight="fill"
                          className="absolute top-2.5 right-2.5 text-emerald-400"
                          aria-hidden="true"
                        />
                      )}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={opt.src}
                        alt={opt.label}
                        className="h-20 w-auto object-contain pixel-canvas drop-shadow-md"
                      />
                      <span className="text-xs font-bold text-[var(--text-primary)]">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3 opções de trilha inicial */}
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[var(--text-secondary)]">
                Como deseja iniciar sua trilha no mapa 2D?
              </div>
              <div className="space-y-2">
                {starterOptions.map(({ id, title, desc, Icon }) => {
                  const selected = starterChoice === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setStarterChoice(id)}
                      aria-pressed={selected}
                      className={`w-full p-3 rounded-xl border text-left flex items-start gap-3 transition cursor-pointer ${
                        selected
                          ? "warm-glass-elevated border-emerald-400/65"
                          : "bg-black/25 border-[var(--glass-border)] hover:border-amber-200/35"
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                          selected
                            ? "bg-emerald-500/20 border-emerald-400/45 text-emerald-300"
                            : "bg-black/30 border-[var(--glass-border)] text-amber-300"
                        }`}
                      >
                        <Icon size={18} weight="duotone" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">{title}</div>
                        <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                          {desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-1 flex flex-col sm:flex-row items-center justify-between gap-2.5">
              {supabaseReady && !userEmail ? (
                <button
                  type="button"
                  onClick={() => setView("auth")}
                  className="text-xs font-semibold text-amber-300 hover:underline cursor-pointer min-h-[36px]"
                >
                  ← Entrar com Google / E-mail
                </button>
              ) : (
                <span className="text-[11px] text-[var(--text-muted)]">
                  {userEmail ? `Conectado: ${userEmail}` : "Modo offline pronto para ativar nuvem depois"}
                </span>
              )}

              <button
                type="submit"
                className="btn-quest-emerald w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
              >
                Começar Jornada
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
}
