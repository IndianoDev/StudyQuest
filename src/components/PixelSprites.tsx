"use client";

import { useEffect, useRef } from "react";
import type { SpriteType } from "@/lib/types";

const INK = "#1c130d";

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function PixelAvatarCanvas({ level, className = "w-9 h-9" }: { level: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 32, 32);

    // Contorno escuro 16-bit
    rect(ctx, 8, 4, 16, 16, INK);
    rect(ctx, 6, 7, 20, 9, INK);
    rect(ctx, 6, 18, 20, 12, INK);

    // Cabelo com luz e sombra
    rect(ctx, 9, 5, 14, 6, "#6b3e22");
    rect(ctx, 10, 5, 10, 2, "#8c5330");
    rect(ctx, 7, 8, 3, 6, "#542f18");
    rect(ctx, 22, 8, 3, 6, "#542f18");

    // Coroa / Tiara Dourada no Nv >= 15
    if (level >= 15) {
      rect(ctx, 9, 7, 14, 2, "#fbbf24");
      rect(ctx, 15, 6, 2, 3, "#34d399");
    }

    // Rosto
    rect(ctx, 10, 10, 12, 9, "#f8cfa6");
    rect(ctx, 10, 17, 12, 2, "#e4af82");

    // Olhos expressivos com brilho
    rect(ctx, 12, 13, 2, 3, "#1e1b2e");
    rect(ctx, 18, 13, 2, 3, "#1e1b2e");
    rect(ctx, 12, 13, 1, 1, "#ffffff");
    rect(ctx, 18, 13, 1, 1, "#ffffff");

    // Manto esmeralda vibrante
    rect(ctx, 7, 19, 18, 10, level >= 8 ? "#059669" : "#10b981");
    rect(ctx, 8, 20, 5, 8, "#34d399");
    rect(ctx, 19, 20, 5, 8, "#047857");

    // Ombreira dourada no Nv >= 8
    if (level >= 8) {
      rect(ctx, 7, 19, 18, 2, "#fde047");
    }

    // Broche dourado no Nv >= 3
    if (level >= 3) {
      rect(ctx, 14, 21, 4, 3, "#f59e0b");
      rect(ctx, 15, 21, 2, 1, "#fef08a");
    }
  }, [level]);

  return <canvas ref={ref} width={32} height={32} className={`pixel-canvas ${className}`} />;
}

export function PixelRewardSprite({ sprite, className = "w-10 h-10" }: { sprite: SpriteType; className?: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 32, 32);

    switch (sprite) {
      case "burger": {
        // Contorno escuro 16-bit
        rect(ctx, 8, 4, 16, 3, INK);
        rect(ctx, 6, 6, 20, 6, INK);
        rect(ctx, 5, 11, 22, 11, INK);
        rect(ctx, 7, 21, 18, 6, INK);
        // Pão superior dourado com brilho e gergelim
        rect(ctx, 9, 5, 14, 3, "#f59e0b");
        rect(ctx, 7, 7, 18, 5, "#d97706");
        rect(ctx, 10, 6, 10, 2, "#fbbf24");
        rect(ctx, 11, 7, 2, 1, "#fef3c7");
        rect(ctx, 16, 6, 2, 1, "#fef3c7");
        rect(ctx, 20, 8, 2, 1, "#fef3c7");
        // Alface + Tomate + Queijo + Carne
        rect(ctx, 6, 12, 20, 2, "#22c55e");
        rect(ctx, 8, 12, 12, 1, "#86efac");
        rect(ctx, 7, 14, 18, 2, "#ef4444");
        rect(ctx, 7, 16, 18, 2, "#facc15");
        rect(ctx, 7, 18, 18, 4, "#7c2d12");
        rect(ctx, 9, 18, 12, 1, "#9a3412");
        // Pão inferior
        rect(ctx, 8, 22, 16, 4, "#d97706");
        rect(ctx, 9, 22, 14, 1, "#f59e0b");
        break;
      }
      case "gamepad": {
        // Contorno escuro
        rect(ctx, 4, 9, 24, 13, INK);
        rect(ctx, 3, 12, 7, 13, INK);
        rect(ctx, 22, 12, 7, 13, INK);
        // Corpo vibrante em azul-ardósia com luz no topo
        rect(ctx, 5, 10, 22, 11, "#475569");
        rect(ctx, 4, 13, 5, 11, "#334155");
        rect(ctx, 23, 13, 5, 11, "#334155");
        rect(ctx, 6, 11, 20, 7, "#64748b");
        rect(ctx, 7, 11, 18, 2, "#94a3b8");
        // D-pad nítido
        rect(ctx, 7, 14, 6, 2, "#0f172a");
        rect(ctx, 9, 12, 2, 6, "#0f172a");
        rect(ctx, 9, 14, 2, 2, "#334155");
        // Botões coloridos luminosos
        rect(ctx, 20, 16, 2, 2, "#4ade80");
        rect(ctx, 23, 14, 2, 2, "#f87171");
        rect(ctx, 18, 14, 2, 2, "#38bdf8");
        rect(ctx, 20, 11, 2, 2, "#fde047");
        break;
      }
      case "movie": {
        // Contorno
        rect(ctx, 8, 4, 16, 9, INK);
        rect(ctx, 7, 11, 18, 17, INK);
        // Pipocas amarelas brilhantes
        rect(ctx, 9, 6, 14, 6, "#fef08a");
        rect(ctx, 11, 4, 4, 4, "#fde047");
        rect(ctx, 17, 5, 4, 4, "#fde047");
        rect(ctx, 13, 6, 3, 3, "#ffffff");
        // Balde listrado vermelho & creme
        rect(ctx, 8, 12, 16, 15, "#dc2626");
        rect(ctx, 11, 12, 3, 15, "#fef3c7");
        rect(ctx, 18, 12, 3, 15, "#fef3c7");
        rect(ctx, 8, 12, 16, 2, "#f87171");
        break;
      }
      case "hammock": {
        // Escudo esmeralda brilhante com contorno escuro + lua crescente dourada
        rect(ctx, 6, 4, 20, 18, INK);
        rect(ctx, 8, 21, 16, 5, INK);
        rect(ctx, 11, 25, 10, 4, INK);
        // Borda metálica dourada
        rect(ctx, 7, 5, 18, 16, "#fbbf24");
        rect(ctx, 9, 21, 14, 4, "#d97706");
        rect(ctx, 12, 25, 8, 3, "#b45309");
        // Núcleo esmeralda luminoso
        rect(ctx, 9, 7, 14, 13, "#10b981");
        rect(ctx, 10, 8, 12, 4, "#34d399");
        rect(ctx, 11, 20, 10, 3, "#059669");
        // Lua crescente dourada
        rect(ctx, 13, 10, 6, 8, "#fef08a");
        rect(ctx, 15, 11, 4, 6, "#10b981");
        break;
      }
      case "book": {
        rect(ctx, 5, 4, 22, 24, INK);
        rect(ctx, 6, 5, 20, 22, "#9a3412");
        rect(ctx, 6, 5, 4, 22, "#7c2d12");
        rect(ctx, 10, 7, 15, 18, "#fef3c7");
        rect(ctx, 10, 7, 15, 2, "#fde68a");
        rect(ctx, 14, 11, 7, 7, "#f59e0b");
        rect(ctx, 15, 12, 5, 5, "#fde047");
        break;
      }
      case "coffee": {
        // Vapor quentinho
        rect(ctx, 11, 3, 2, 4, "#fef3c7");
        rect(ctx, 16, 4, 2, 4, "#fde68a");
        // Contorno da caneca
        rect(ctx, 7, 9, 15, 17, INK);
        rect(ctx, 21, 12, 5, 10, INK);
        // Caneca creme vibrante
        rect(ctx, 8, 10, 13, 15, "#f8fafc");
        rect(ctx, 9, 11, 3, 13, "#e2e8f0");
        rect(ctx, 21, 13, 4, 8, "#f8fafc");
        rect(ctx, 21, 15, 2, 4, INK);
        // Café quente
        rect(ctx, 9, 11, 11, 3, "#92400e");
        rect(ctx, 10, 11, 8, 1, "#d97706");
        break;
      }
      default: {
        // Baú / presente dourado com contorno escuro
        rect(ctx, 5, 9, 22, 18, INK);
        rect(ctx, 10, 6, 12, 4, INK);
        rect(ctx, 11, 7, 4, 3, "#fde047");
        rect(ctx, 17, 7, 4, 3, "#fde047");
        rect(ctx, 6, 10, 20, 16, "#ea580c");
        rect(ctx, 7, 11, 18, 4, "#f97316");
        rect(ctx, 6, 16, 20, 3, "#fde047");
        rect(ctx, 14, 10, 4, 16, "#fde047");
        rect(ctx, 15, 10, 2, 16, "#fef9c3");
        break;
      }
    }
  }, [sprite]);

  return <canvas ref={ref} width={32} height={32} className={`pixel-canvas ${className}`} />;
}
