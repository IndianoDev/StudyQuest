"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { GameData } from "./types";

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
  if (!user) return { error: "Faça login com seu e-mail para sincronizar." };

  const { data, error } = await supabase
    .from("studyquest_states")
    .select("game_data, updated_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) return { error: error.message };
  if (!data) return {};
  return {
    data: data.game_data as GameData,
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

  const payload: Record<string, unknown> = {
    user_id: user.id,
    game_data: gameData,
    xp: gameData.profile.xp,
    gold: gameData.profile.gold,
    streak_count: gameData.streak.count,
    updated_at: gameData.updatedAt || new Date().toISOString(),
  };
  if (pushSub !== undefined) {
    payload.push_subscription = pushSub;
  }

  const { error } = await supabase
    .from("studyquest_states")
    .upsert(payload, { onConflict: "user_id" });

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
