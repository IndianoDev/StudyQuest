import { headers } from "next/headers";
import { generateRequestDetails, type PushSubscription } from "web-push";

interface PushRequestPayload {
  subscription?: PushSubscription;
  title?: string;
  body?: string;
  restShieldActive?: boolean;
  respectShield?: boolean;
}

function resolveVapidSubject(): string {
  const raw = process.env.VAPID_SUBJECT?.trim();
  if (raw && !raw.endsWith("@localhost")) return raw;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return "https://studyquest-five-gamma.vercel.app";
}

export async function GET() {
  await headers();
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() || null;
  const privateConfigured = Boolean(process.env.VAPID_PRIVATE_KEY?.trim());
  return Response.json({
    configured: Boolean(publicKey && privateConfigured),
    publicKey,
  });
}

export async function POST(request: Request) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = resolveVapidSubject();

  let payload: PushRequestPayload;
  try {
    payload = (await request.json()) as PushRequestPayload;
  } catch {
    return Response.json({ ok: false, error: "Payload JSON inválido." }, { status: 400 });
  }

  // Silêncio Inteligente: respeita o Escudo do Dia Livre
  if (payload.respectShield && payload.restShieldActive) {
    return Response.json({
      ok: true,
      skipped: true,
      reason: "🛡️ Silêncio Inteligente ativo: nenhuma cobrança enviada no seu Dia Livre!",
    });
  }

  if (!publicKey || !privateKey) {
    return Response.json(
      {
        ok: false,
        error: "Chaves VAPID não configuradas no servidor.",
      },
      { status: 503 },
    );
  }

  if (!payload.subscription || !payload.subscription.endpoint) {
    return Response.json(
      { ok: false, error: "Assinatura Web Push ausente. Ative as notificações no aparelho." },
      { status: 400 },
    );
  }

  try {
    const messageJson = JSON.stringify({
      title: payload.title || "⚔️ StudyQuest",
      body: payload.body || "Hora de avançar 1 aula na sua trilha e ganhar Ouro!",
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      url: "/",
    });

    // Usa generateRequestDetails (criptografia RFC 8291 + assinatura VAPID) + fetch nativo com timeout
    // Evita hangs de 300s do node:https legado em serverless Node 26
    const reqDetails = generateRequestDetails(payload.subscription, messageJson, {
      vapidDetails: { subject, publicKey, privateKey },
      TTL: 60 * 60 * 12,
      urgency: "high",
    });

    const outgoingHeaders: Record<string, string> = {};
    for (const [k, v] of Object.entries(reqDetails.headers)) {
      if (v !== undefined && v !== null) {
        outgoingHeaders[k] = String(v);
      }
    }

    const pushRes = await fetch(reqDetails.endpoint, {
      method: reqDetails.method,
      headers: outgoingHeaders,
      body: reqDetails.body ? new Uint8Array(reqDetails.body) : undefined,
      signal: AbortSignal.timeout(12_000),
    });

    if (!pushRes.ok) {
      const upstreamText = await pushRes.text().catch(() => "");
      const status = pushRes.status === 404 || pushRes.status === 410 ? 410 : 502;
      return Response.json(
        {
          ok: false,
          upstreamStatus: pushRes.status,
          expired: status === 410,
          error:
            status === 410
              ? "Assinatura expirada neste navegador. Clique em Ativar Web Push novamente."
              : `Serviço de Push respondeu HTTP ${pushRes.status}${upstreamText ? `: ${upstreamText.slice(0, 140)}` : ""}`,
        },
        { status },
      );
    }

    return Response.json({ ok: true, upstreamStatus: pushRes.status });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Falha ao enviar Web Push.";
    return Response.json({ ok: false, error: msg }, { status: 500 });
  }
}
