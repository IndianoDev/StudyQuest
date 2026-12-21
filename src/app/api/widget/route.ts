import { headers } from "next/headers";

const DEMO_WIDGET = {
  displayName: "Juan",
  avatar: "female",
  campaignTitle: "CONFEF 2026 — Assistente Administrativo",
  level: 3,
  levelTitle: "Caçador de Crase",
  xpIntoLevel: 95,
  xpForNext: 200,
  xpPercent: 48,
  gold: 210,
  streakCount: 5,
  studiedToday: true,
  protectedToday: false,
  nextRegionTitle: "Língua Portuguesa",
  nextLessonTitle: "4.4 Regência verbal e nominal + uso da crase",
  completedLessons: 14,
  totalLessons: 74,
  friendsStudyingToday: 2,
  updatedAt: new Date().toISOString(),
};

export async function GET(request: Request) {
  await headers();
  const url = new URL(request.url);
  const demo = url.searchParams.get("demo") === "1";
  const token = url.searchParams.get("token")?.trim() ?? "";

  const cacheHeaders = {
    "Cache-Control": "no-store, max-age=0",
  };

  if (demo) {
    return Response.json({ ok: true, demo: true, widget: DEMO_WIDGET }, { headers: cacheHeaders });
  }

  if (!token || !/^sq_[a-zA-Z0-9_-]{12,64}$/.test(token)) {
    return Response.json(
      { ok: false, error: "Token de widget inválido ou ausente." },
      { status: 400, headers: cacheHeaders },
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabaseKey) {
    return Response.json(
      { ok: false, error: "Supabase não configurado no servidor." },
      { status: 503, headers: cacheHeaders },
    );
  }

  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/get_widget_snapshot`, {
      method: "POST",
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_token: token }),
      signal: AbortSignal.timeout(8_000),
    });

    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      return Response.json(
        {
          ok: false,
          error: `Tabela/função de widget ainda não criada no Supabase (HTTP ${res.status}).`,
          detail: txt.slice(0, 140),
        },
        { status: 502, headers: cacheHeaders },
      );
    }

    const payload = (await res.json()) as Record<string, unknown> | null;
    if (!payload) {
      return Response.json(
        { ok: false, error: "Widget ainda não sincronizado para este token." },
        { status: 404, headers: cacheHeaders },
      );
    }

    return Response.json({ ok: true, widget: payload }, { headers: cacheHeaders });
  } catch (err) {
    return Response.json(
      { ok: false, error: err instanceof Error ? err.message : "Erro ao consultar widget." },
      { status: 500, headers: cacheHeaders },
    );
  }
}
