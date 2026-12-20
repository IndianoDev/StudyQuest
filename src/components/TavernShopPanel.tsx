"use client";

import { useState } from "react";
import { useStudyQuestStore } from "@/lib/store";
import type { ShopSpecial, SpriteType } from "@/lib/types";
import { PixelRewardSprite } from "./PixelSprites";
import { PixelIcon } from "./ui/icons";

const SPRITE_OPTIONS: Array<{ sprite: SpriteType; icon: string; label: string }> = [
  { sprite: "burger", icon: "food", label: "Lanche / Delivery" },
  { sprite: "gamepad", icon: "gamepad", label: "Gameplay" },
  { sprite: "movie", icon: "movie", label: "Filme / Série" },
  { sprite: "hammock", icon: "rest", label: "Dia Livre / Descanso" },
  { sprite: "book", icon: "grimoire", label: "Livro / Mangá" },
  { sprite: "coffee", icon: "coffee", label: "Café / Saída" },
  { sprite: "gift", icon: "gift", label: "Prêmio Especial" },
];

export function TavernShopPanel({ onGoToBag }: { onGoToBag: () => void }) {
  const data = useStudyQuestStore((s) => s.data);
  const buyShopItem = useStudyQuestStore((s) => s.buyShopItem);
  const addCustomShopItem = useStudyQuestStore((s) => s.addCustomShopItem);
  const updateShopItem = useStudyQuestStore((s) => s.updateShopItem);
  const deleteShopItem = useStudyQuestStore((s) => s.deleteShopItem);

  const [showNewForm, setShowNewForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [cost, setCost] = useState(180);
  const [spriteIdx, setSpriteIdx] = useState(0);
  const [special, setSpecial] = useState<ShopSpecial>("normal");
  const [editingCostId, setEditingCostId] = useState<string | null>(null);
  const [draftCost, setDraftCost] = useState(100);

  const activeTicketsCount = data.tickets.filter((t) => !t.usedAt).length;

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const chosen = SPRITE_OPTIONS[spriteIdx] ?? SPRITE_OPTIONS[0];
    addCustomShopItem({
      title,
      description,
      cost,
      icon: chosen.icon,
      sprite: chosen.sprite,
      special,
    });
    setTitle("");
    setDescription("");
    setCost(180);
    setSpecial("normal");
    setShowNewForm(false);
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-card border border-border p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <PixelIcon name="tavern" size={24} className="w-5 h-5 text-amber-400" />
              <span>Taverna do Descanso · Recompensas Reais</span>
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5 flex flex-wrap items-center gap-1">
              <span>Troque seu</span>
              <strong className="inline-flex items-center gap-1 text-foreground">
                <PixelIcon name="coin" size={24} className="w-3.5 h-3.5 text-amber-400" />
                <span>Ouro</span>
              </strong>
              <span>por prêmios sem culpa — seu <strong>XP e Nível</strong> nunca diminuem!</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            {activeTicketsCount > 0 && (
              <button
                type="button"
                onClick={onGoToBag}
                className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/35 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PixelIcon name="tickets" size={24} className="w-4 h-4" />
                <span>Ver Mochila ({activeTicketsCount})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowNewForm((v) => !v)}
              className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold transition cursor-pointer"
            >
              {showNewForm ? "Fechar" : "+ Novo Prêmio"}
            </button>
          </div>
        </div>

        {/* Formulário de Criar Recompensa Personalizada */}
        {showNewForm && (
          <form
            onSubmit={handleCreate}
            className="p-3.5 rounded-xl bg-card-elevated border border-emerald-500/40 space-y-3"
          >
            <div className="text-xs font-bold text-emerald-400">Cadastrar Novo Prêmio na Taverna</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                placeholder="Nome (ex: Comprar um Mangá / Pizza Sexta)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="px-3 py-2 rounded-xl bg-card border border-border text-xs sm:col-span-2"
              />
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={10}
                  step={10}
                  required
                  value={cost}
                  onChange={(e) => setCost(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs font-mono"
                />
                <span className="text-xs text-amber-400 font-semibold shrink-0 inline-flex items-center gap-1">
                  <PixelIcon name="coin" size={24} className="w-4 h-4" />
                  <span>Ouro</span>
                </span>
              </div>
              <input
                type="text"
                placeholder="Descrição curta (ex: Comemoração após fechar módulo)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="px-3 py-2 rounded-xl bg-card border border-border text-xs sm:col-span-2"
              />
              <select
                aria-label="Arte do prêmio"
                value={spriteIdx}
                onChange={(e) => setSpriteIdx(Number(e.target.value))}
                className="px-3 py-2 rounded-xl bg-card border border-border text-xs"
              >
                {SPRITE_OPTIONS.map((opt, idx) => (
                  <option key={opt.sprite} value={idx}>
                    Arte: {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={special === "shield"}
                  onChange={(e) => setSpecial(e.target.checked ? "shield" : "normal")}
                  className="accent-emerald-500"
                />
                <PixelIcon name="shield" size={24} className="w-4 h-4 text-emerald-400" />
                <span>Este prêmio ativa o Escudo da Fogueira por 24h (Dia Livre)</span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewForm(false)}
                  className="px-3 py-1.5 text-xs text-muted-foreground cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  Salvar na Taverna
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Grade de Prêmios da Loja */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {data.shop.map((item) => {
            const canAfford = data.profile.gold >= item.cost;
            const progressPct = Math.min(100, Math.round((data.profile.gold / item.cost) * 100));

            return (
              <div
                key={item.id}
                className={`rounded-2xl p-3.5 border transition flex flex-col justify-between gap-3 ${
                  canAfford
                    ? "bg-card-elevated border-amber-500/40 shadow-sm"
                    : "bg-card-elevated/60 border-border"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-14 h-14 rounded-xl bg-card border border-border flex items-center justify-center shrink-0">
                    <PixelRewardSprite sprite={item.sprite} className="w-11 h-11" />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-1.5">
                      <div className="text-sm font-bold leading-snug">{item.title}</div>
                      <button
                        type="button"
                        title="Remover item da loja"
                        aria-label={`Remover ${item.title} da Taverna`}
                        onClick={() => {
                          if (window.confirm(`Remover "${item.title}" da Taverna?`)) {
                            deleteShopItem(item.id);
                          }
                        }}
                        className="text-muted-foreground hover:text-rose-400 p-1 cursor-pointer flex items-center justify-center"
                      >
                        <PixelIcon name="close" size={24} className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {item.special === "shield" && (
                      <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold">
                        <PixelIcon name="shield" size={24} className="w-3 h-3" />
                        <span>Protege Fogueira + Pausa Cobranças</span>
                      </span>
                    )}

                    <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
                  </div>
                </div>

                {/* Barra de Progresso até o Prêmio + Botão de Compra */}
                <div className="space-y-2 pt-2 border-t border-border/70">
                  {!canAfford && (
                    <div className="w-full h-1.5 rounded-full bg-card overflow-hidden">
                      <div
                        className="h-full bg-amber-500/70 rounded-full transition-all"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    {editingCostId === item.id ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          aria-label={`Novo custo em Ouro para ${item.title}`}
                          min={10}
                          step={10}
                          value={draftCost}
                          onChange={(e) => setDraftCost(Number(e.target.value))}
                          onBlur={() => {
                            updateShopItem(item.id, { cost: Math.max(10, draftCost) });
                            setEditingCostId(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              updateShopItem(item.id, { cost: Math.max(10, draftCost) });
                              setEditingCostId(null);
                            }
                          }}
                          className="w-20 px-2 py-1 rounded bg-card border border-amber-500 text-xs font-mono"
                        />
                        <PixelIcon name="coin" size={24} className="w-4 h-4 text-amber-400" />
                      </div>
                    ) : (
                      <button
                        type="button"
                        title="Clique para ajustar o custo deste prêmio"
                        onClick={() => {
                          setDraftCost(item.cost);
                          setEditingCostId(item.id);
                        }}
                        className="text-xs font-mono font-bold text-amber-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <PixelIcon name="coin" size={24} className="w-4 h-4" />
                        <span>{item.cost} Ouro</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => buyShopItem(item.id)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer ${
                        canAfford
                          ? "bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-sm"
                          : "bg-card text-muted-foreground opacity-60 cursor-not-allowed"
                      }`}
                    >
                      {canAfford ? (
                        <>
                          <PixelIcon name="tickets" size={24} className="w-4 h-4" />
                          <span>Comprar Ticket</span>
                        </>
                      ) : (
                        <>
                          <PixelIcon name="coin" size={24} className="w-3.5 h-3.5" />
                          <span>Faltam {item.cost - data.profile.gold} Ouro</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
