"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { levelInfo, streakStatus, toDateKey } from "./game";
import { normalizeGameData } from "./seed";
import type { AvatarVariant, CampfireVisitor, DateKey, GameData } from "./types";
import { buildWidgetPayload } from "./widget";

const LOCAL_CFG_KEY = "studyquest_supabase_cfg_v1";

export interface SupabaseRuntimeConfig {
  url: string;
  anonKey: string;
}

let cachedClient: SupabaseClient | null = null;
let cachedSignature = "";

export function getSupabaseConfig(): SupabaseRuntimeConfig | null {
  const envUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const envKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (envUrl && envKey) {
    return { url: envUrl, anonKey: envKey };
  }

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(LOCAL_CFG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SupabaseRuntimeConfig>;
        if (parsed.url?.trim() && parsed.anonKey?.trim()) {
          return { url: parsed.url.trim(), anonKey: parsed.anonKey.trim() };
        }
      }
    } catch {
      // ignore invalid local config
    }
  }
  return null;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseConfig());
}

export function saveSupabaseConfigLocal(url: string, anonKey: string) {
  if (typeof window === "undefined") return;
  if (!url.trim() || !anonKey.trim()) {
    localStorage.removeItem(LOCAL_CFG_KEY);
  } else {
    localStorage.setItem(
      LOCAL_CFG_KEY,
      JSON.stringify({ url: url.trim(), anonKey: anonKey.trim() }),
    );
  }
  cachedClient = null;
  cachedSignature = "";
}

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  const sig = `${cfg.url}::${cfg.anonKey}`;
  if (cachedClient && cachedSignature === sig) return cachedClient;

  cachedClient = createClient(cfg.url, cfg.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
  cachedSignature = sig;
  return cachedClient;
}

export async function signInWithGoogle(): Promise<{ error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: "Supabase ainda não configurado." };

  const redirectTo = typeof window !== "undefined" ? window.location.origin : undefined;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });
  if (error) return { error: error.message };
  return {};
}

export async function signInWithMagicLink(email: string): Promise<{ error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: "Supabase ainda não configurado." };

  const redirectTo = typeof window !== "undefined" ? window.location.origin : undefined;
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: { emailRedirectTo: redirectTo },
  });
  if (error) return { error: error.message };
  return {};
}

export async function pullCloudGameData(): Promise<{
  data?: GameData;
  updatedAt?: string;
  error?: string;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: "Supabase ainda não configurado." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Faça login para sincronizar." };

  const { data, error } = await supabase
    .from("studyquest_states")
    .select("game_data, updated_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) return { error: error.message };
  if (!data) return {};
  return {
    data: normalizeGameData(data.game_data as Partial<GameData>),
    updatedAt: data.updated_at as string,
  };
}

export async function pushCloudGameData(
  gameData: GameData,
  pushSub?: PushSubscriptionJSON | null,
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase ainda não configurado." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Usuário não autenticado." };

  const nowIso = gameData.updatedAt || new Date().toISOString();
  const payload: Record<string, unknown> = {
    user_id: user.id,
    game_data: gameData,
    xp: gameData.profile.xp,
    gold: gameData.profile.gold,
    streak_count: gameData.streak.count,
    updated_at: nowIso,
  };
  if (pushSub !== undefined) {
    payload.push_subscription = pushSub;
  }

  const { error } = await supabase
    .from("studyquest_states")
    .upsert(payload, { onConflict: "user_id" });

  if (error) return { ok: false, error: error.message };

  // Atualiza resumo público seguro para a Fogueira Comunitária (sem e-mail, cursos ou notas)
  const lvl = levelInfo(gameData.profile.xp, gameData.campaign.title).level;
  const streak = streakStatus(gameData);
  await supabase
    .from("public_profiles")
    .upsert(
      {
        user_id: user.id,
        display_name: gameData.profile.name.trim().slice(0, 32) || "Aventureiro",
        avatar: gameData.profile.avatar === "female" ? "female" : "male",
        level: lvl,
        streak_count: streak.count,
        last_study_date: gameData.streak.lastStudyDate ?? null,
        updated_at: nowIso,
      },
      { onConflict: "user_id" },
    )
    .then(
      () => {},
      () => {},
    );

  // Atualiza silenciosamente o snapshot do Widget (se a tabela já existir no Supabase)
  syncWidgetSnapshot(gameData).catch(() => {});

  return { ok: true };
}

/** Gera token criptograficamente seguro de 32 bytes aleatórios em hexadecimal (64 caracteres) */
export function generateWidgetToken(): string {
  const bytes = new Uint8Array(32);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Busca o token atual do widget do usuário autenticado sem criar um novo */
export async function getWidgetToken(): Promise<{ token?: string; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: "Supabase ainda não configurado." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return {};

  const { data, error } = await supabase
    .from("widget_snapshots")
    .select("token")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    return {
      error: "Execute o bloco de SQL do Widget no SQL Editor do Supabase (ver supabase/schema.sql).",
    };
  }
  return { token: (data?.token as string | undefined) ?? undefined };
}

/**
 * Cria ou atualiza o snapshot do Widget iPhone/Android em `widget_snapshots`.
 * Passe `forceNewToken = true` para gerar um novo token de 32 bytes e invalidar o anterior.
 */
export async function syncWidgetSnapshot(
  gameData: GameData,
  options?: { friendsStudyingToday?: number; forceNewToken?: boolean },
): Promise<{ token?: string; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: "Supabase ainda não configurado." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Faça login na nuvem primeiro para ativar o widget." };

  let friendsCount = options?.friendsStudyingToday;
  if (typeof friendsCount !== "number") {
    const { count } = await supabase
      .from("public_profiles")
      .select("user_id", { count: "exact", head: true })
      .eq("last_study_date", toDateKey())
      .neq("user_id", user.id);
    friendsCount = count ?? 0;
  }

  let token: string | undefined;
  if (!options?.forceNewToken) {
    const { data: existing, error: selErr } = await supabase
      .from("widget_snapshots")
      .select("token")
      .eq("user_id", user.id)
      .maybeSingle();

    if (selErr) {
      return {
        error: "Execute o bloco de SQL do Widget no SQL Editor do Supabase (ver supabase/schema.sql).",
      };
    }
    token = existing?.token as string | undefined;
  }

  if (!token) {
    token = generateWidgetToken();
  }

  const payload = buildWidgetPayload(gameData, friendsCount);

  const { error: upErr } = await supabase.from("widget_snapshots").upsert(
    {
      user_id: user.id,
      token,
      payload,
      updated_at: payload.updatedAt,
    },
    { onConflict: "user_id" },
  );

  if (upErr) return { error: upErr.message };
  return { token };
}

interface PublicProfileRow {
  user_id: string;
  display_name: string;
  avatar: string;
  level: number;
  streak_count: number;
  last_study_date: string;
}

interface ReactionRow {
  from_user_id: string;
  to_user_id: string;
}

/**
 * Busca até 5 visitantes reais da comunidade que estudaram hoje para sentarem ao redor da fogueira,
 * além da contagem de reações 🔥 enviadas e recebidas hoje.
 */
export async function fetchCampfireVisitors(
  todayKey: DateKey = toDateKey(),
): Promise<{ visitors: CampfireVisitor[]; receivedReactionsToday: number; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { visitors: [], receivedReactionsToday: 0 };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { visitors: [], receivedReactionsToday: 0 };

  const { data: rows, error } = await supabase
    .from("public_profiles")
    .select("user_id, display_name, avatar, level, streak_count, last_study_date")
    .eq("last_study_date", todayKey)
    .neq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(5);

  if (error) {
    return { visitors: [], receivedReactionsToday: 0, error: error.message };
  }

  const profileRows = (rows ?? []) as PublicProfileRow[];
  const targetIds = [...profileRows.map((r) => r.user_id), user.id];

  const { data: reactionRows } = await supabase
    .from("campfire_reactions")
    .select("from_user_id, to_user_id")
    .eq("date_key", todayKey)
    .in("to_user_id", targetIds);

  const reactions = (reactionRows ?? []) as ReactionRow[];

  const countMap = new Map<string, number>();
  const reactedByMeSet = new Set<string>();
  let receivedReactionsToday = 0;

  for (const r of reactions) {
    if (r.to_user_id === user.id) {
      receivedReactionsToday += 1;
    } else {
      countMap.set(r.to_user_id, (countMap.get(r.to_user_id) ?? 0) + 1);
      if (r.from_user_id === user.id) {
        reactedByMeSet.add(r.to_user_id);
      }
    }
  }

  const visitors: CampfireVisitor[] = profileRows.map((row) => ({
    userId: row.user_id,
    displayName: row.display_name || "Aventureiro",
    avatar: (row.avatar === "female" ? "female" : "male") as AvatarVariant,
    level: Math.max(1, Number(row.level) || 1),
    streakCount: Math.max(0, Number(row.streak_count) || 0),
    lastStudyDate: row.last_study_date,
    reactionCount: countMap.get(row.user_id) ?? 0,
    reactedByMe: reactedByMeSet.has(row.user_id),
  }));

  return { visitors, receivedReactionsToday };
}

/** Envia uma reação rápida 🔥 para outro aventureiro na fogueira (limite de 1 por dia/amigo) */
export async function sendCampfireReaction(
  toUserId: string,
  todayKey: DateKey = toDateKey(),
): Promise<{ ok: boolean; alreadyReacted?: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: false, error: "Supabase não configurado." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Faça login para reagir na fogueira." };

  const { error } = await supabase.from("campfire_reactions").insert({
    from_user_id: user.id,
    to_user_id: toUserId,
    date_key: todayKey,
    emoji: "🔥",
  });

  if (error) {
    if (error.code === "23505") {
      return { ok: true, alreadyReacted: true };
    }
    return { ok: false, error: error.message };
  }

  return { ok: true };
}
