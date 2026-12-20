"use client";

import { useEffect, useRef } from "react";
import type { SpriteType } from "@/lib/types";

export function PixelAvatarCanvas({ level, className = "w-9 h-9" }: { level: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 32, 32);

    // Hair
    ctx.fillStyle = "#5c3a21";
    ctx.fillRect(9, 5, 14, 6);
    ctx.fillRect(7, 8, 3, 6);
    ctx.fillRect(22, 8, 3, 6);

    // Architect Circlet / Headband at Lv >= 15
    if (level >= 15) {
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(9, 7, 14, 2);
      ctx.fillStyle = "#34d399";
      ctx.fillRect(15, 6, 2, 3);
    }

    // Face
    ctx.fillStyle = "#f6c89f";
    ctx.fillRect(10, 10, 12, 9);

    // Eyes
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(12, 13, 2, 3);
    ctx.fillRect(18, 13, 2, 3);

    // Cloak
    ctx.fillStyle = level >= 8 ? "#059669" : "#10b981";
    ctx.fillRect(7, 19, 18, 10);

    // Shoulder trim at Lv >= 8
    if (level >= 8) {
      ctx.fillStyle = "#fde047";
      ctx.fillRect(7, 19, 18, 2);
    }

    // Golden clasp at Lv >= 3
    if (level >= 3) {
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(14, 21, 4, 3);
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
    ctx.clearRect(0, 0, 32, 32);

    switch (sprite) {
      case "burger": {
        // Top bun
        ctx.fillStyle = "#d97706";
        ctx.fillRect(7, 7, 18, 5);
        ctx.fillRect(9, 5, 14, 3);
        // Sesame seeds
        ctx.fillStyle = "#fef3c7";
        ctx.fillRect(11, 7, 2, 1);
        ctx.fillRect(16, 6, 2, 1);
        ctx.fillRect(20, 8, 2, 1);
        // Lettuce & tomato
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(6, 12, 20, 2);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(8, 14, 16, 2);
        // Cheese + Patty
        ctx.fillStyle = "#facc15";
        ctx.fillRect(7, 16, 18, 2);
        ctx.fillStyle = "#78350f";
        ctx.fillRect(7, 18, 18, 4);
        // Bottom bun
        ctx.fillStyle = "#d97706";
        ctx.fillRect(8, 22, 16, 4);
        break;
      }
      case "gamepad": {
        // Controller body
        ctx.fillStyle = "#475569";
        ctx.fillRect(5, 10, 22, 11);
        ctx.fillRect(4, 13, 5, 11);
        ctx.fillRect(23, 13, 5, 11);
        ctx.fillStyle = "#64748b";
        ctx.fillRect(7, 11, 18, 8);
        // D-pad
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(8, 14, 5, 2);
        ctx.fillRect(9.5, 12.5, 2, 5);
        // Colored buttons
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(20, 16, 2, 2);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(22, 14, 2, 2);
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(18, 14, 2, 2);
        ctx.fillStyle = "#eab308";
        ctx.fillRect(20, 12, 2, 2);
        break;
      }
      case "movie": {
        // Popcorn kernels
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(9, 6, 14, 7);
        ctx.fillStyle = "#fde047";
        ctx.fillRect(11, 4, 4, 4);
        ctx.fillRect(17, 5, 4, 4);
        // Striped bucket
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(8, 12, 16, 15);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(11, 12, 3, 15);
        ctx.fillRect(18, 12, 3, 15);
        break;
      }
      case "hammock": {
        // Shield + cozy pillow/moon emblem for Dia Livre
        ctx.fillStyle = "#10b981";
        ctx.fillRect(7, 5, 18, 16);
        ctx.fillRect(9, 21, 14, 4);
        ctx.fillRect(12, 25, 8, 3);
        ctx.fillStyle = "#a7f3d0";
        ctx.fillRect(9, 7, 14, 12);
        // Cozy crescent moon inside shield
        ctx.fillStyle = "#065f46";
        ctx.fillRect(13, 9, 6, 8);
        ctx.fillStyle = "#a7f3d0";
        ctx.fillRect(15, 10, 4, 6);
        break;
      }
      case "book": {
        ctx.fillStyle = "#7c2d12";
        ctx.fillRect(6, 5, 20, 22);
        ctx.fillStyle = "#fef3c7";
        ctx.fillRect(9, 7, 15, 18);
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(13, 11, 7, 7);
        break;
      }
      case "coffee": {
        // Steam
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.fillRect(12, 4, 2, 4);
        ctx.fillRect(17, 5, 2, 3);
        // Mug
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(8, 10, 13, 15);
        ctx.fillRect(21, 13, 4, 8);
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(21, 15, 2, 4);
        // Coffee stripe
        ctx.fillStyle = "#78350f";
        ctx.fillRect(9, 11, 11, 3);
        break;
      }
      default: {
        // Golden gift chest
        ctx.fillStyle = "#b45309";
        ctx.fillRect(6, 10, 20, 16);
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(6, 15, 20, 3);
        ctx.fillRect(14, 10, 4, 16);
        break;
      }
    }
  }, [sprite]);

  return <canvas ref={ref} width={32} height={32} className={`pixel-canvas ${className}`} />;
}
