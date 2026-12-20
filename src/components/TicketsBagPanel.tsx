"use client";

import { streakStatus } from "@/lib/game";
import { useStudyQuestStore } from "@/lib/store";
import { PixelRewardSprite } from "./PixelSprites";

export function TicketsBagPanel({ onGoToShop }: { onGoToShop: () => void }) {
  const data = useStudyQuestStore((s) => s.data);
  const activateTicket = useStudyQuestStore((s) => s.activateTicket);

  const available = data.tickets.filter((t) => !t.usedAt);
  const used = data.tickets.filter((t) => !!t.usedAt);
  const streak = streakStatus(data);

  return (
    <div className="space-y-4">
      {/* Tickets Dourados Disponíveis */}
      <div className="rounded-2xl bg-card border border-border p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <span>🎟️</span>
              <span>Mochila de Tickets Dourados</span>
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Guarde seus tickets comprados na Taverna e clique em <strong>Usar Ticket</strong> no dia escolhido!
            </p>
          </div>
          {streak.protectedToday && (
            <span className="px-3 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 text-xs font-bold">
              🛡️ Escudo da Fogueira Ativo Hoje
            </span>
          )}
        </div>

        {available.length === 0 ? (
          <div className="p-6 text-center rounded-xl bg-card-elevated/60 border border-border space-y-2.5">
            <p className="text-xs text-muted-foreground">
              Sua mochila está vazia no momento. Conclua aulas para juntar Ouro e resgatar prêmios na Taverna!
            </p>
            <button
              type="button"
              onClick={onGoToShop}
              className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
            >
              🏡 Visitar a Taverna do Descanso
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {available.map((ticket) => (
              <div
                key={ticket.id}
                className="rounded-2xl bg-gradient-to-br from-amber-500/15 via-card-elevated to-card border border-amber-500/45 p-3.5 flex flex-col justify-between gap-3 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-card border border-amber-500/30 flex items-center justify-center shrink-0">
                    <PixelRewardSprite sprite={ticket.sprite} className="w-9 h-9" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-mono uppercase tracking-wider text-amber-400 font-bold">
                      Ticket Dourado
                    </div>
                    <div className="text-sm font-bold truncate">
                      {ticket.icon} {ticket.title}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Adquirido em {new Date(ticket.purchasedAt).toLocaleDateString("pt-BR")}
                    </div>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-dashed border-amber-500/35 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground">
                    {ticket.special === "shield" ? "Ativa 24h de Escudo na Fogueira" : "Pronto para aproveitar"}
                  </span>
                  <button
                    type="button"
                    onClick={() => activateTicket(ticket.id)}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold shadow cursor-pointer"
                  >
                    ✨ Usar Ticket Hoje
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Histórico de Recompensas Aproveitadas */}
      {used.length > 0 && (
        <div className="rounded-2xl bg-card border border-border p-4 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Histórico de Recompensas Aproveitadas ({used.length})
          </h3>
          <div className="space-y-2">
            {used.map((ticket) => (
              <div
                key={ticket.id}
                className="px-3 py-2 rounded-xl bg-card-elevated/50 border border-border flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span>{ticket.icon}</span>
                  <span className="font-semibold text-muted-foreground line-through">{ticket.title}</span>
                  {ticket.shieldDate && (
                    <span className="text-[11px] text-emerald-400 font-mono">🛡️ {ticket.shieldDate}</span>
                  )}
                </div>
                <span className="text-[11px] text-muted-foreground">
                  Usado em {ticket.usedAt ? new Date(ticket.usedAt).toLocaleDateString("pt-BR") : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
