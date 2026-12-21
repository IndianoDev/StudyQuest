"use client";

import { useEffect, useState } from "react";
import { nextAffordableGoal, streakStatus } from "@/lib/game";
import { useStudyQuestStore } from "@/lib/store";
import {
  getSupabaseClient,
  getSupabaseConfig,
  pullCloudGameData,
  pushCloudGameData,
  saveSupabaseConfigLocal,
  signInWithGoogle,
  signInWithMagicLink,
  syncWidgetSnapshot,
} from "@/lib/supabase";
import type { AvatarVariant, GameData } from "@/lib/types";
import { buildScriptableWidgetCode, buildWidgetPayload } from "@/lib/widget";
import { PixelIcon } from "./ui/icons";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function SettingsSyncModal({
  open,
  onClose,
  onSimulatedBanner,
  onCloudStatusChange,
}: {
  open: boolean;
  onClose: () => void;
  onSimulatedBanner: (title: string, body: string) => void;
  onCloudStatusChange: (connected: boolean) => void;
}) {
  const data = useStudyQuestStore((s) => s.data);
  const setProfileAvatar = useStudyQuestStore((s) => s.setProfileAvatar);
  const reopenOnboarding = useStudyQuestStore((s) => s.reopenOnboarding);
  const signOutLocal = useStudyQuestStore((s) => s.signOutLocal);
  const updateNotifications = useStudyQuestStore((s) => s.updateNotifications);
  const replaceGameData = useStudyQuestStore((s) => s.replaceGameData);
  const resetAllData = useStudyQuestStore((s) => s.resetAllData);
  const pushToast = useStudyQuestStore((s) => s.pushToast);

  const [tab, setTab] = useState<"push" | "widget" | "cloud" | "backup">("push");

  // Push states
  const swSupported = typeof window !== "undefined" && "serviceWorker" in navigator;
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushTestBusy, setPushTestBusy] = useState(false);
  const [respectShieldTest, setRespectShieldTest] = useState(true);

  // Widget states (Scriptable iOS / KWGT Android)
  const [widgetToken, setWidgetToken] = useState<string | null>(null);
  const [widgetBusy, setWidgetBusy] = useState(false);
  const [widgetError, setWidgetError] = useState<string | null>(null);
  const [widgetCopied, setWidgetCopied] = useState(false);

  // Supabase states
  const existingCfg = getSupabaseConfig();
  const [sbUrl, setSbUrl] = useState(existingCfg?.url ?? "");
  const [sbKey, setSbKey] = useState(existingCfg?.anonKey ?? "");
  const [email, setEmail] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [cloudFeedback, setCloudFeedback] = useState<string | null>(null);

  // Backup JSON import
  const [backupInput, setBackupInput] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then((reg) => reg.pushManager?.getSubscription())
        .then((sub) => {
          if (sub) setSubscription(sub);
        })
        .catch(() => {
          // SW optional in restricted webviews
        });
    }

    const client = getSupabaseClient();
    if (client) {
      client.auth.getUser().then(({ data: authData }) => {
        const mail = authData.user?.email ?? null;
        setUserEmail(mail);
        onCloudStatusChange(Boolean(mail));
      });
    }
  }, [open, onCloudStatusChange]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const streak = streakStatus(data);
  const goal = nextAffordableGoal(data);

  function buildContextualMessage() {
    if (goal) {
      return {
        title: "⚔️ StudyQuest · Meta da Taverna",
        body: `Faltam apenas ${goal.missing} Ouro (~${goal.lessons} ${
          goal.lessons === 1 ? "aula" : "aulas"
        }) para liberar "${goal.item.icon} ${goal.item.title}"!`,
      };
    }
    return {
      title: "🔥 Fogueira Acesa no StudyQuest!",
      body: `Você tem ${data.profile.gold} Ouro acumulado para trocar por prêmios na Taverna do Descanso!`,
    };
  }

  async function handleSubscribePush() {
    if (!swSupported || !("PushManager" in window)) {
      pushToast({
        kind: "error",
        title: "No iPhone, adicione primeiro à Tela de Início pelo Safari!",
      });
      return;
    }
    setPushBusy(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        pushToast({ kind: "error", title: "Permissão de notificação negada no navegador." });
        return;
      }

      const res = await fetch("/api/push");
      const info = (await res.json()) as { publicKey: string | null };
      const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || info.publicKey;
      if (!vapidPublic) {
        pushToast({ kind: "error", title: "Chave pública VAPID ausente." });
        return;
      }

      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublic),
      });

      setSubscription(sub);
      updateNotifications({ enabled: true });
      if (userEmail) {
        await pushCloudGameData(data, sub.toJSON());
      }
      pushToast({
        kind: "reward",
        title: "Notificações Push ativadas neste aparelho!",
      });
    } catch (err) {
      pushToast({
        kind: "error",
        title: "Não foi possível assinar Web Push",
        subtitle: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setPushBusy(false);
    }
  }

  async function handleUnsubscribePush() {
    await subscription?.unsubscribe();
    setSubscription(null);
    updateNotifications({ enabled: false });
    pushToast({ kind: "info", title: "Notificações Push desativadas neste aparelho." });
  }

  async function handleTestPush() {
    if (pushTestBusy) return;
    if (respectShieldTest && streak.protectedToday) {
      pushToast({
        kind: "shield",
        title: "Silêncio Inteligente Funcionando!",
        subtitle: "Como seu Escudo de Dia Livre está ativo hoje, a cobrança foi bloqueada automaticamente.",
      });
      return;
    }

    const msg = buildContextualMessage();
    onSimulatedBanner(msg.title, msg.body);

    if (subscription) {
      setPushTestBusy(true);
      try {
        const res = await fetch("/api/push", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subscription: subscription.toJSON(),
            title: msg.title,
            body: msg.body,
            restShieldActive: streak.protectedToday,
            respectShield: respectShieldTest,
          }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          expired?: boolean;
          error?: string;
        };
        if (res.ok && json.ok) {
          pushToast({
            kind: "reward",
            title: "Push enviado ao aparelho!",
            subtitle: "Se não aparecer na tela, confira se as notificações do navegador/app estão liberadas no sistema.",
          });
        } else {
          if (json.expired) {
            await subscription.unsubscribe().catch(() => {});
            setSubscription(null);
          }
          pushToast({
            kind: "error",
            title: "Falha no envio do Web Push",
            subtitle: json.error || `HTTP ${res.status}`,
          });
        }
      } catch (err) {
        pushToast({
          kind: "error",
          title: "Erro de rede ao enviar Web Push",
          subtitle: err instanceof Error ? err.message : undefined,
        });
      } finally {
        setPushTestBusy(false);
      }
    } else if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      new Notification(msg.title, { body: msg.body, icon: "/icons/icon-192.png" });
      pushToast({
        kind: "info",
        title: "Notificação local disparada",
        subtitle: "Clique em Ativar Web Push acima para receber notificações mesmo com o app fechado.",
      });
    } else {
      pushToast({
        kind: "info",
        title: "Prévia exibida no app",
        subtitle: "Para receber notificação real do aparelho, clique primeiro em Ativar Web Push acima!",
      });
    }
  }

  function handleSaveSupabaseKeys(e: React.FormEvent) {
    e.preventDefault();
    saveSupabaseConfigLocal(sbUrl, sbKey);
    setCloudFeedback("Chaves salvas neste navegador! Agora envie o link mágico para seu e-mail.");
  }

  async function handleGoogleLogin() {
    setSyncBusy(true);
    setCloudFeedback(null);
    const res = await signInWithGoogle();
    if (res.error) {
      setCloudFeedback(`Erro no Login Google: ${res.error}`);
      setSyncBusy(false);
    }
  }

  async function handleSendMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setSyncBusy(true);
    setCloudFeedback(null);
    try {
      const res = await signInWithMagicLink(email);
      if (res.error) {
        setCloudFeedback(`Erro: ${res.error}`);
      } else {
        setCloudFeedback("Link mágico enviado! Abra seu e-mail no PC ou iPhone para conectar.");
      }
    } finally {
      setSyncBusy(false);
    }
  }

  async function handleSyncNow() {
    setSyncBusy(true);
    setCloudFeedback(null);
    try {
      const pulled = await pullCloudGameData();
      if (pulled.error) {
        setCloudFeedback(`Erro ao sincronizar: ${pulled.error}`);
        return;
      }

      if (pulled.data) {
        const remoteTime = new Date(pulled.data.updatedAt || pulled.updatedAt || 0).getTime();
        const localTime = new Date(data.updatedAt || 0).getTime();
        if (remoteTime > localTime) {
          replaceGameData(pulled.data);
          setCloudFeedback("Dados mais recentes baixados da nuvem com sucesso!");
          pushToast({ kind: "reward", title: "Progresso sincronizado da nuvem!" });
          return;
        }
      }

      const pushed = await pushCloudGameData(data, subscription?.toJSON() ?? undefined);
      if (!pushed.ok) {
        setCloudFeedback(`Erro ao salvar na nuvem: ${pushed.error}`);
      } else {
        setCloudFeedback("Progresso local salvo no Supabase com sucesso!");
        pushToast({ kind: "info", title: "Sincronizado com o Supabase!" });
      }
    } finally {
      setSyncBusy(false);
    }
  }

  async function handleSignOut() {
    await pushCloudGameData(data, subscription?.toJSON() ?? undefined).catch(() => {});
    const client = getSupabaseClient();
    await client?.auth.signOut();
    setUserEmail(null);
    onCloudStatusChange(false);
    signOutLocal();
    onClose();
    pushToast({ kind: "info", title: "Sessão encerrada (progresso salvo na nuvem)." });
  }

  function handleDownloadFullBackup() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `studyquest-backup-completo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleRestoreBackup() {
    try {
      const parsed = JSON.parse(backupInput) as GameData;
      if (!parsed || typeof parsed !== "object" || !parsed.profile || !parsed.campaign) {
        pushToast({ kind: "error", title: "Arquivo de backup inválido." });
        return;
      }
      replaceGameData(parsed);
      setBackupInput("");
      pushToast({ kind: "reward", title: "Backup completo restaurado com sucesso!" });
      onClose();
    } catch {
      pushToast({ kind: "error", title: "JSON inválido." });
    }
  }

  async function handleGenerateWidget() {
    setWidgetBusy(true);
    setWidgetError(null);
    try {
      const res = await syncWidgetSnapshot(data);
      if (res.error || !res.token) {
        setWidgetError(res.error || "Não foi possível gerar o token do widget.");
      } else {
        setWidgetToken(res.token);
        pushToast({ kind: "reward", title: "Widget sincronizado com a nuvem!" });
      }
    } finally {
      setWidgetBusy(false);
    }
  }

  async function handleCopyScriptable() {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://studyquest-five-gamma.vercel.app";
    const endpoint = widgetToken
      ? `${origin}/api/widget?token=${encodeURIComponent(widgetToken)}`
      : `${origin}/api/widget?demo=1`;
    const script = buildScriptableWidgetCode(endpoint, origin);
    try {
      await navigator.clipboard.writeText(script);
      setWidgetCopied(true);
      pushToast({
        kind: "reward",
        title: "Script do Scriptable copiado!",
        subtitle: "Cole no app Scriptable no iPhone e adicione o widget na Tela de Início.",
      });
      window.setTimeout(() => setWidgetCopied(false), 3000);
    } catch {
      pushToast({ kind: "error", title: "Não foi possível copiar automaticamente." });
    }
  }

  const widgetPreview = buildWidgetPayload(data);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 overflow-y-auto">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Fechar janela de configurações"
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm cursor-default"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="relative z-10 w-full max-w-xl rounded-2xl bg-card border border-border p-4 sm:p-5 shadow-2xl space-y-4 my-auto max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-border">
          <h2 id="settings-modal-title" className="text-base font-bold flex items-center gap-2">
            <PixelIcon name="settings" size={24} className="w-5 h-5 text-amber-400" />
            <span>Notificações iPhone, Nuvem & Backup</span>
          </h2>
          <button
            type="button"
            aria-label="Fechar configurações"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-card-elevated cursor-pointer flex items-center justify-center"
          >
            <PixelIcon name="close" size={24} className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-abas */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setTab("push")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              tab === "push" ? "bg-emerald-700 text-white" : "bg-card-elevated text-muted-foreground"
            }`}
          >
            <PixelIcon name="bell" size={24} className="w-4 h-4" />
            <span>Push & Guia iPhone</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("widget")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              tab === "widget" ? "bg-emerald-700 text-white" : "bg-card-elevated text-muted-foreground"
            }`}
          >
            <PixelIcon name="smartphone" size={24} className="w-4 h-4" />
            <span>Widget iPhone</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("cloud")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              tab === "cloud" ? "bg-emerald-700 text-white" : "bg-card-elevated text-muted-foreground"
            }`}
          >
            <PixelIcon name="cloud" size={24} className="w-4 h-4" />
            <span>Supabase (PC / iPhone)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("backup")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              tab === "backup" ? "bg-emerald-700 text-white" : "bg-card-elevated text-muted-foreground"
            }`}
          >
            <PixelIcon name="save" size={24} className="w-4 h-4" />
            <span>Backup Local</span>
          </button>
        </div>

        {/* ABA 1: PUSH & GUIA IPHONE */}
        {tab === "push" && (
          <div className="space-y-3.5 text-xs">
            {/* Guia especial iPhone (iOS 16.4+) */}
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1.5">
              <div className="font-bold text-emerald-400 flex items-center gap-1.5">
                <PixelIcon name="smartphone" size={24} className="w-4 h-4" />
                <span>Passo a passo para o seu iPhone (iOS):</span>
              </div>
              <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
                <li>
                  Abra o link do StudyQuest no <strong>Safari</strong> do iPhone.
                </li>
                <li>
                  Toque no botão <strong>Compartilhar</strong> e escolha{" "}
                  <strong className="text-foreground inline-flex items-center gap-1">
                    <span>&ldquo;Adicionar à Tela de Início&rdquo;</span>
                    <PixelIcon name="addHome" size={24} className="w-3.5 h-3.5" />
                  </strong>.
                </li>
                <li>
                  Abra o ícone <strong>StudyQuest</strong> criado na sua Tela de Início e toque em{" "}
                  <strong className="text-foreground">&ldquo;Ativar Web Push&rdquo;</strong> abaixo!
                </li>
              </ol>
            </div>

            {/* Status & Assinatura Web Push VAPID */}
            <div className="p-3.5 rounded-xl bg-card-elevated border border-border space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold">Web Push Nativo (VAPID R$ 0/mês)</div>
                  <div className="text-muted-foreground inline-flex items-center gap-1.5 mt-0.5">
                    <span>Status:</span>
                    {subscription ? (
                      <>
                        <PixelIcon name="checkCircle" size={24} className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Assinado neste aparelho</span>
                      </>
                    ) : (
                      <>
                        <PixelIcon name="circle" size={24} className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>Ainda não assinado neste navegador</span>
                      </>
                    )}
                  </div>
                </div>

                {subscription ? (
                  <button
                    type="button"
                    onClick={handleUnsubscribePush}
                    className="px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-400 border border-rose-500/30 font-semibold cursor-pointer"
                  >
                    Desativar Push
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={handleSubscribePush}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold cursor-pointer"
                  >
                    {pushBusy ? "Ativando..." : "Ativar Web Push"}
                  </button>
                )}
              </div>

              {/* Horários preferidos */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-border">
                <label className="space-y-1">
                  <span className="text-muted-foreground inline-flex items-center gap-1.5">
                    <PixelIcon name="quest" size={24} className="w-3.5 h-3.5 text-amber-400" />
                    <span>Lembrete Motivacional:</span>
                  </span>
                  <input
                    type="time"
                    value={data.settings.notifications.motivationalTime}
                    onChange={(e) => updateNotifications({ motivationalTime: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-card border border-border font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-muted-foreground inline-flex items-center gap-1.5">
                    <PixelIcon name="flame" size={24} className="w-3.5 h-3.5 text-orange-400" />
                    <span>Alerta da Fogueira (se não estudou):</span>
                  </span>
                  <input
                    type="time"
                    value={data.settings.notifications.campfireAlertTime}
                    onChange={(e) => updateNotifications({ campfireAlertTime: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-card border border-border font-mono"
                  />
                </label>
              </div>

              {/* Botão de Teste Instantâneo + Silêncio Inteligente */}
              <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={respectShieldTest}
                    onChange={(e) => setRespectShieldTest(e.target.checked)}
                    className="accent-emerald-500"
                  />
                  <span>Respeitar Silêncio Inteligente (Dia Livre)</span>
                </label>

                <button
                  type="button"
                  disabled={pushTestBusy}
                  onClick={handleTestPush}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <PixelIcon name="bell" size={24} className="w-4 h-4" />
                  <span>{pushTestBusy ? "Enviando Push..." : "Disparar Push de Teste Agora"}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ABA 2: SUPABASE CLOUD SYNC */}
        {tab === "cloud" && (
          <div className="space-y-3.5 text-xs">
            <div className="p-3.5 rounded-xl bg-card-elevated border border-border space-y-2">
              <div className="font-bold flex items-center gap-1.5">
                <PixelIcon name="cloud" size={24} className="w-4 h-4 text-sky-400" />
                <span>Sincronização Gratuita PC / iPhone (Supabase)</span>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                O StudyQuest funciona 100% offline primeiro. Quando você criar seu projeto gratuito no Supabase, rode o arquivo{" "}
                <code className="text-emerald-400">supabase/schema.sql</code> no SQL Editor e cole a URL + Anon Key abaixo (ou no{" "}
                <code>.env.local</code>).
              </p>
            </div>

            <form onSubmit={handleSaveSupabaseKeys} className="space-y-2.5">
              <input
                type="url"
                placeholder="Project URL (https://xxxx.supabase.co)"
                value={sbUrl}
                onChange={(e) => setSbUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-card-elevated border border-border font-mono"
              />
              <input
                type="password"
                placeholder="Anon Public Key (eyJhbGci...)"
                value={sbKey}
                onChange={(e) => setSbKey(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-card-elevated border border-border font-mono"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-xl bg-card-elevated border border-emerald-500/40 text-emerald-400 font-semibold cursor-pointer"
                >
                  Salvar Chaves do Projeto
                </button>
              </div>
            </form>

            {userEmail ? (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span>
                    Conectado como <strong>{userEmail}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="text-rose-400 hover:underline cursor-pointer"
                  >
                    Sair
                  </button>
                </div>
                <button
                  type="button"
                  disabled={syncBusy}
                  onClick={handleSyncNow}
                  className="w-full py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <PixelIcon name="sync" size={24} className="w-4 h-4" />
                  <span>{syncBusy ? "Sincronizando..." : "Sincronizar Agora (PC / iPhone)"}</span>
                </button>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-card-elevated border border-border space-y-3">
                <div className="font-bold">Entrar na sua conta (Multi-usuário + Fogueira Comunitária)</div>

                <button
                  type="button"
                  disabled={syncBusy}
                  onClick={handleGoogleLogin}
                  className="w-full py-2.5 px-3 rounded-xl bg-white hover:bg-stone-100 text-stone-900 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
                >
                  <span>G</span>
                  <span>Continuar com Google</span>
                </button>

                <form onSubmit={handleSendMagicLink} className="space-y-2 pt-2 border-t border-border">
                  <div className="text-muted-foreground">Ou entrar com E-mail Mágico (sem senha):</div>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      required
                      placeholder="seu-email@exemplo.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl bg-card border border-border"
                    />
                    <button
                      type="submit"
                      disabled={syncBusy}
                      className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white font-bold shrink-0 cursor-pointer"
                    >
                      Enviar Link
                    </button>
                  </div>
                </form>
              </div>
            )}

            {cloudFeedback && (
              <div className="p-2.5 rounded-xl bg-card-elevated border border-border text-amber-300">
                {cloudFeedback}
              </div>
            )}
          </div>
        )}

        {/* ABA 3: BACKUP LOCAL COMPLETO & PERFIL */}
        {tab === "backup" && (
          <div className="space-y-3.5 text-xs">
            {/* Seletor de Personagem & Onboarding */}
            <div className="p-3.5 rounded-xl bg-card-elevated border border-border space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold">Personagem na Fogueira</div>
                <button
                  type="button"
                  onClick={() => {
                    reopenOnboarding();
                    onClose();
                  }}
                  className="text-amber-400 hover:underline font-semibold cursor-pointer"
                >
                  Reabrir Boas-vindas
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: "male" as AvatarVariant, label: "Dev Masculino", src: "/assets/map/prop-coder-avatar.png" },
                    {
                      id: "female" as AvatarVariant,
                      label: "Dev Feminina",
                      src: "/assets/map/prop-coder-avatar-female.png",
                    },
                  ] as const
                ).map((opt) => {
                  const active = data.profile.avatar === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setProfileAvatar(opt.id)}
                      className={`p-2 rounded-xl border flex items-center gap-2.5 cursor-pointer transition ${
                        active
                          ? "bg-emerald-500/15 border-emerald-400/60 font-bold"
                          : "bg-card border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={opt.src} alt="" className="w-8 h-8 object-contain pixel-canvas" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-card-elevated border border-border flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold">Exportar Backup Completo (.json)</div>
                <div className="text-muted-foreground">
                  Inclui Nível, XP, Ouro, Trilha, Caderno de Revisão e Tickets.
                </div>
              </div>
              <button
                type="button"
                onClick={handleDownloadFullBackup}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PixelIcon name="download" size={24} className="w-4 h-4" />
                <span>Baixar Backup</span>
              </button>
            </div>

            <div className="space-y-2">
              <div className="font-bold">Restaurar de um JSON</div>
              <textarea
                rows={5}
                value={backupInput}
                onChange={(e) => setBackupInput(e.target.value)}
                placeholder="Cole aqui o conteúdo do arquivo studyquest-backup-completo.json..."
                className="w-full p-2.5 rounded-xl bg-card-elevated border border-border font-mono"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Tem certeza que deseja resetar o progresso local para a trilha inicial de exemplo?",
                      )
                    ) {
                      resetAllData();
                      onClose();
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-400 border border-rose-500/30 font-semibold cursor-pointer"
                >
                  Resetar Dados Locais
                </button>

                <button
                  type="button"
                  disabled={!backupInput.trim()}
                  onClick={handleRestoreBackup}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-500 disabled:opacity-40 text-slate-950 font-bold cursor-pointer"
                >
                  Restaurar Backup
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ABA 4: WIDGET IPHONE (SCRIPTABLE) & ANDROID (KWGT) */}
        {tab === "widget" && (
          <div className="space-y-3.5 text-xs">
            {/* Prévia ao vivo do Widget */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#231b14] to-[#120e0b] border border-amber-400/35 text-[#fbf6ee] space-y-2.5 shadow-lg">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold tracking-widest text-amber-400 uppercase">
                  STUDYQUEST · PRÉVIA DO WIDGET
                </span>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      widgetPreview.protectedToday
                        ? "bg-emerald-800/80 text-emerald-100"
                        : "bg-orange-900/80 text-amber-100"
                    }`}
                  >
                    {widgetPreview.protectedToday ? "Escudo" : "Fogueira"} {widgetPreview.streakCount}d
                  </span>
                  <span className="font-mono text-[11px] font-bold text-amber-300">
                    {widgetPreview.gold} Ouro
                  </span>
                </div>
              </div>

              <div className="text-sm font-extrabold truncate">
                Nv.{widgetPreview.level} · {widgetPreview.levelTitle}
              </div>

              <div className="space-y-1">
                <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full xp-bar-arcane"
                    style={{ width: `${Math.max(4, widgetPreview.xpPercent)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between font-mono text-[10px] text-[#c4b5a3]">
                  <span>
                    {widgetPreview.xpIntoLevel}/{widgetPreview.xpForNext} XP
                  </span>
                  <span className="text-emerald-300">
                    {widgetPreview.completedLessons}/{widgetPreview.totalLessons} aulas
                  </span>
                </div>
              </div>

              <div className="text-[11px] text-[#dfd2c0] truncate">
                Próx: {widgetPreview.nextLessonTitle ?? "Trilha concluída!"}
              </div>
            </div>

            {/* Ações: Gerar/Sincronizar Token + Copiar Script do Scriptable */}
            <div className="p-3.5 rounded-xl bg-card-elevated border border-border space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold">Ativar Widget na Tela de Início (iPhone)</div>
                  <div className="text-muted-foreground">
                    {userEmail
                      ? widgetToken
                        ? "Token ativo! Seu widget atualiza automaticamente quando você estuda."
                        : "Clique em Gerar Meu Widget para criar seu link exclusivo da conta."
                      : "Entre na sua conta (aba Supabase) para vincular o widget aos seus dados."}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={widgetBusy || !userEmail}
                  onClick={handleGenerateWidget}
                  className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-45 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <PixelIcon name="sync" size={24} className="w-4 h-4" />
                  <span>{widgetBusy ? "Gerando..." : widgetToken ? "Atualizar Widget" : "Gerar Meu Widget"}</span>
                </button>

                <button
                  type="button"
                  disabled={!widgetToken}
                  onClick={handleCopyScriptable}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <PixelIcon name="clipboard" size={24} className="w-4 h-4" />
                  <span>{widgetCopied ? "Script Copiado!" : "Copiar Script do Scriptable"}</span>
                </button>
              </div>

              {widgetError && (
                <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300">
                  {widgetError}
                </div>
              )}
            </div>

            {/* Passo a passo Scriptable no iPhone */}
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1.5">
              <div className="font-bold text-emerald-400 flex items-center gap-1.5">
                <PixelIcon name="smartphone" size={24} className="w-4 h-4" />
                <span>Como colocar na Tela de Início do iPhone (grátis):</span>
              </div>
              <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
                <li>
                  Baixe o app gratuito <strong className="text-foreground">Scriptable</strong> na App Store.
                </li>
                <li>
                  Toque em <strong className="text-foreground">Gerar Meu Widget</strong> e depois em{" "}
                  <strong className="text-foreground">Copiar Script do Scriptable</strong> acima.
                </li>
                <li>
                  Abra o Scriptable, toque em <strong className="text-foreground">+</strong>, cole o código e renomeie
                  para <strong className="text-foreground">StudyQuest</strong>.
                </li>
                <li>
                  Na Tela de Início do iPhone, segure o fundo → <strong className="text-foreground">+</strong> →
                  adicione o widget <strong className="text-foreground">Scriptable</strong> (Pequeno ou Médio) → segure o
                  widget → <strong className="text-foreground">Editar Widget</strong> → selecione{" "}
                  <strong className="text-foreground">StudyQuest</strong>!
                </li>
              </ol>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
