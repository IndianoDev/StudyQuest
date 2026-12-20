import { headers } from "next/headers";
import { sendNotification, setVapidDetails, type PushSubscription } from "web-push";

interface PushRequestPayload {
  subscription?: PushSubscription;
  title?: string;
  body?: string;
  restShieldActive?: boolean;
  respectShield?: boolean;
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
  const subject = process.env.VAPID_SUBJECT?.trim() || "mailto:studyquest@localhost";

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
        error: "Chaves VAPID não configuradas no servidor (.env.local).",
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
    setVapidDetails(subject, publicKey, privateKey);
    await sendNotification(
      payload.subscription,
      JSON.stringify({
        title: payload.title || "⚔️ StudyQuest",
        body: payload.body || "Hora de avançar 1 aula na sua trilha e ganhar Ouro!",
        icon: "/icons/icon-192.png",
        badge: "/icons/badge-96.png",
        url: "/",
      }),
    );
    return Response.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Falha ao enviar Web Push.";
    return Response.json({ ok: false, error: msg }, { status: 500 });
  }
}
