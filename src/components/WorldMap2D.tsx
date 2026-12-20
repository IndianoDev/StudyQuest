"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { CheckCircle, LockSimple } from "@phosphor-icons/react";
import {
  campStage,
  completedLessonIds,
  currentRegionIndex,
  isRegionUnlocked,
  levelInfo,
  regionProgress,
  streakStatus,
} from "@/lib/game";
import { useStudyQuestStore } from "@/lib/store";
import type { Platform, RegionModule } from "@/lib/types";
import type { TimeMode } from "./HudHeader";

export interface FloatingMapParticle {
  id: string;
  text: string;
}

const ASSET_URLS = {
  grassMeadow: "/assets/map/tile-grass-meadow.png",
  grassAutumn: "/assets/map/tile-grass-autumn.png",
  cobblestone: "/assets/map/tile-cobblestone.png",
  cliff: "/assets/map/tile-cliff.png",
  pineTree: "/assets/map/prop-pine-tree.png",
  autumnTree: "/assets/map/prop-autumn-tree.png",
  tent: "/assets/map/prop-tent.png",
  cabin: "/assets/map/prop-cabin.png",
  campfire: "/assets/map/prop-campfire.png",
  coderAvatar: "/assets/map/prop-coder-avatar.png",
  lantern: "/assets/map/prop-lantern.png",
  signpostCrate: "/assets/map/prop-signpost-crate.png",
  fenceBush: "/assets/map/prop-fence-bush.png",
  emblems: "/assets/map/sprites-emblems.png",
} as const;

type AssetKey = keyof typeof ASSET_URLS;
type LoadedAssets = Partial<Record<AssetKey, HTMLImageElement>>;

function detectRealTimeOfDay(): "day" | "sunset" | "night" {
  const h = new Date().getHours();
  if (h >= 6 && h < 16) return "day";
  if (h >= 16 && h < 19) return "sunset";
  return "night";
}

/** Escolhe o emblema pixel-art (0..4) no atlas conforme o tema da região */
function pickEmblemIndex(region: RegionModule, idx: number): number {
  const text = `${region.title} ${region.topic}`.toLowerCase();
  if (/docker|container|podman|linux/.test(text)) return 0; // Docker Whale
  if (/clean|solid|hexagonal|arquitetura/.test(text)) return 1; // Hex Gem
  if (/kafka|rabbit|evento|mensageria|fila|stream/.test(text)) return 2; // Event Graph
  if (/ddd|dom[ií]nio|modelagem|t[aá]tica/.test(text)) return 3; // Domain Shield
  if (/cloud|k8s|kubernetes|devops|ci\/cd|deploy|observabilidade/.test(text)) return 4; // Cloud Helm
  return idx % 5;
}

/** Calcula os pontos da estrada sinuosa vertical (S-curve) adaptada à largura/altura do palco */
function computeTrailWaypoints(
  count: number,
  width: number,
  height: number,
  isMobile: boolean,
): Array<{ x: number; y: number; labelSide: "right" | "left" }> {
  if (count === 0) return [];
  const topPad = isMobile ? 168 : 148;
  const bottomPad = isMobile ? 196 : 162;
  const usableH = Math.max(220, height - topPad - bottomPad);

  // No mobile deslocamos levemente os nós para caber a placa Warm Glass ao lado sem cortar
  const centerX = isMobile ? width * 0.44 : width * 0.47;
  const swingX = isMobile ? Math.min(58, width * 0.14) : Math.min(115, width * 0.11);

  return Array.from({ length: count }, (_, idx) => {
    const t = count === 1 ? 0.35 : idx / (count - 1);
    const y = Math.round(topPad + usableH * t);
    const wave = Math.sin(idx * 1.45 - 0.35);
    const x = Math.round(centerX + wave * swingX);
    // Escolhe o lado com mais espaço livre na tela para a placa flutuante
    const labelSide: "right" | "left" = isMobile
      ? x > width * 0.52
        ? "left"
        : "right"
      : "right";
    return { x, y, labelSide };
  });
}

function traceSmoothRoad(ctx: CanvasRenderingContext2D, pts: Array<{ x: number; y: number }>, totalH: number) {
  if (pts.length === 0) return;
  const entry = { x: pts[0].x + 36, y: -30 };
  const exit = { x: pts[pts.length - 1].x - 32, y: totalH + 40 };
  const all = [entry, ...pts, exit];

  ctx.beginPath();
  ctx.moveTo(all[0].x, all[0].y);
  for (let i = 0; i < all.length - 1; i++) {
    const curr = all[i];
    const next = all[i + 1];
    const midY = (curr.y + next.y) / 2;
    ctx.bezierCurveTo(curr.x, midY, next.x, midY, next.x, next.y);
  }
}

interface WorldSpriteInstance {
  key: AssetKey;
  x: number; // centro X da base
  y: number; // Y da base (usado para Y-sorting!)
  w: number;
  h: number;
  shadowRx?: number;
  shadowRy?: number;
  flipX?: boolean;
}

const PLATFORM_PILL_STYLE: Record<Platform, { label: string; bg: string }> = {
  UDEMY: { label: "Udemy", bg: "bg-[#6d28d9]/95 border-[#a78bfa]/55 text-purple-50" },
  DIO: { label: "DIO", bg: "bg-[#1d4ed8]/95 border-[#60a5fa]/55 text-blue-50" },
  YOUTUBE: { label: "YouTube", bg: "bg-rose-700/90 border-rose-400/50 text-rose-50" },
  DOCS: { label: "Docs", bg: "bg-amber-700/90 border-amber-400/50 text-amber-50" },
  OUTRO: { label: "Quest", bg: "bg-emerald-700/90 border-emerald-400/50 text-emerald-50" },
};

export function WorldMap2D({
  particles,
  timeMode,
}: {
  particles: FloatingMapParticle[];
  timeMode: TimeMode;
}) {
  const data = useStudyQuestStore((s) => s.data);
  const selectedRegionId = useStudyQuestStore((s) => s.selectedRegionId);
  const selectRegion = useStudyQuestStore((s) => s.selectRegion);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const assetsRef = useRef<LoadedAssets>({});
  const patternsRef = useRef<{
    meadow?: CanvasPattern | null;
    autumn?: CanvasPattern | null;
    cobble?: CanvasPattern | null;
  }>({});

  const [assetsReady, setAssetsReady] = useState(0);
  const [viewportSize, setViewportSize] = useState({ w: 1120, h: 720 });

  const regions = data.campaign.regions;
  const doneSet = useMemo(() => completedLessonIds(data.logs), [data.logs]);
  const activeIdx = useMemo(() => currentRegionIndex(data), [data]);
  const effectiveSelectedId = selectedRegionId ?? regions[Math.max(0, activeIdx)]?.id ?? null;

  const lvl = levelInfo(data.profile.xp);
  const stage = campStage(lvl.level);
  const streak = streakStatus(data);
  const resolvedScene = timeMode === "auto" ? detectRealTimeOfDay() : timeMode;

  const isMobile = viewportSize.w < 680;
  // Altura mínima ocupa todo o viewport; cresce suavemente se houver muitas regiões
  const worldHeight = Math.max(viewportSize.h, (isMobile ? 310 : 260) + regions.length * (isMobile ? 124 : 112));
  const worldWidth = viewportSize.w;

  const waypoints = useMemo(
    () => computeTrailWaypoints(regions.length, worldWidth, worldHeight, isMobile),
    [regions.length, worldWidth, worldHeight, isMobile],
  );

  // Carrega todos os tilesets e sprites PNG reais
  useEffect(() => {
    let cancelled = false;
    const entries = Object.entries(ASSET_URLS) as Array<[AssetKey, string]>;
    entries.forEach(([key, url]) => {
      if (assetsRef.current[key]) return;
      const img = new Image();
      img.decoding = "async";
      img.src = url;
      img.onload = () => {
        if (cancelled) return;
        assetsRef.current[key] = img;
        patternsRef.current = {}; // recria patterns com novo tile carregado
        setAssetsReady((n) => n + 1);
      };
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Mede o container real para renderização full-stage responsiva
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({
          w: Math.round(rect.width),
          h: Math.round(rect.height),
        });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Monta a decoração rica da floresta outonal + acampamento base evitando colisão com a estrada
  const sceneLayout = useMemo(() => {
    const w = worldWidth;
    const h = worldHeight;
    const firstNode = waypoints[0] ?? { x: w * 0.5, y: 180 };

    // Posição do Acampamento Base (à esquerda da curva superior da estrada, fiel à referência)
    const campX = isMobile ? Math.max(76, firstNode.x - 108) : Math.max(205, firstNode.x - 215);
    const campY = isMobile ? Math.max(198, firstNode.y + 44) : Math.max(245, firstNode.y + 52);

    const props: WorldSpriteInstance[] = [];
    const lanterns: Array<{ x: number; y: number }> = [];
    const coins: Array<{ x: number; y: number }> = [];

    // 1. Barraca (Lv 1-2) ou Cabana de Troncos (Lv 3+)
    if (stage === "tent") {
      props.push({
        key: "tent",
        x: campX - (isMobile ? 22 : 48),
        y: campY - 12,
        w: isMobile ? 96 : 138,
        h: isMobile ? 76 : 110,
        shadowRx: isMobile ? 42 : 62,
        shadowRy: 16,
      });
    } else {
      props.push({
        key: "cabin",
        x: campX - (isMobile ? 24 : 54),
        y: campY - 6,
        w: isMobile ? 108 : 154,
        h: isMobile ? 104 : 148,
        shadowRx: isMobile ? 48 : 70,
        shadowRy: 20,
      });
    }

    // 2. Fogueira em anel de pedras + Avatar Dev de capuz sentado no tronco com notebook
    const fireX = campX + (isMobile ? 16 : 24);
    const fireY = campY + (isMobile ? 26 : 30);
    props.push({
      key: "campfire",
      x: fireX,
      y: fireY,
      w: isMobile ? 46 : 58,
      h: isMobile ? 52 : 65,
      shadowRx: 22,
      shadowRy: 9,
    });

    props.push({
      key: "coderAvatar",
      x: fireX + (isMobile ? 42 : 56),
      y: fireY + 4,
      w: isMobile ? 56 : 72,
      h: isMobile ? 62 : 79,
      shadowRx: 24,
      shadowRy: 10,
      flipX: true, // virado para a fogueira com o notebook iluminado!
    });

    // Placa + caixote perto do acampamento
    if (!isMobile) {
      props.push({
        key: "signpostCrate",
        x: campX + 34,
        y: campY - 46,
        w: 58,
        h: 62,
        shadowRx: 20,
        shadowRy: 8,
      });
    }

    // 3. Postes de lampião de ferro forjado & moedas pixeladas ao longo da estrada
    waypoints.forEach((wp, i) => {
      if (i % 2 === 0) {
        const lx = wp.x - (isMobile ? 62 : 84);
        const ly = wp.y - 18;
        if (Math.hypot(lx - fireX, ly - fireY) > 74) {
          lanterns.push({ x: lx, y: ly });
          props.push({
            key: "lantern",
            x: lx,
            y: ly + 22,
            w: isMobile ? 34 : 42,
            h: isMobile ? 74 : 92,
            shadowRx: 12,
            shadowRy: 5,
          });
        }
      }
      if (i < waypoints.length - 1) {
        const next = waypoints[i + 1];
        coins.push({
          x: Math.round((wp.x + next.x) * 0.5 + (i % 2 === 0 ? 34 : -34)),
          y: Math.round((wp.y + next.y) * 0.5),
        });
      }
    });

    // 4. Cercas rústicas com arbustos floridos nas bordas da clareira
    const fenceSpots = isMobile
      ? [{ x: w - 62, y: Math.min(h - 160, firstNode.y + 135) }]
      : [
          { x: Math.max(120, campX - 95), y: campY + 86 },
          { x: Math.min(w - 165, firstNode.x + 250), y: firstNode.y + 92 },
          { x: Math.max(145, campX - 40), y: Math.min(h - 140, campY + 255) },
        ];
    fenceSpots.forEach((fs) => {
      props.push({
        key: "fenceBush",
        x: fs.x,
        y: fs.y,
        w: isMobile ? 74 : 96,
        h: isMobile ? 48 : 62,
        shadowRx: 34,
        shadowRy: 9,
      });
    });

    // 5. Cinturão denso de Pinheiros & Árvores Outonais nas margens esquerda e direita do vale
    const nearRoadOrCamp = (px: number, py: number) => {
      if (Math.hypot(px - campX, py - campY) < (isMobile ? 102 : 155)) return true;
      for (const wp of waypoints) {
        // Evita cobrir tanto o medalhão quanto a placa Warm Glass ao lado dele
        const plaqueOffset = wp.labelSide === "right" ? 115 : -115;
        if (Math.hypot(px - wp.x, py - wp.y) < (isMobile ? 86 : 112)) return true;
        if (Math.hypot(px - (wp.x + plaqueOffset), py - wp.y) < (isMobile ? 82 : 118)) return true;
      }
      return false;
    };

    const rowStep = isMobile ? 96 : 88;
    let seed = 17;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let y = 78; y < h + 45; y += rowStep) {
      // Margem florestal esquerda (2 camadas de profundidade no desktop)
      const leftCols = isMobile ? [26] : [38, 122, 204];
      leftCols.forEach((baseX, colIdx) => {
        const px = baseX + Math.round((rand() - 0.5) * 38);
        const py = y + Math.round((rand() - 0.5) * 34);
        if (!nearRoadOrCamp(px, py)) {
          const isAutumn = (Math.floor(y / rowStep) + colIdx) % 3 === 1;
          const scale = isMobile ? 0.76 : colIdx === 0 ? 1.05 : 0.92;
          props.push({
            key: isAutumn ? "autumnTree" : "pineTree",
            x: px,
            y: py,
            w: Math.round((isAutumn ? 116 : 104) * scale),
            h: Math.round((isAutumn ? 132 : 138) * scale),
            shadowRx: Math.round(36 * scale),
            shadowRy: Math.round(13 * scale),
          });
        }
      });

      // Margem florestal direita
      const rightCols = isMobile ? [w - 26] : [w - 38, w - 124, w - 210];
      rightCols.forEach((baseX, colIdx) => {
        const px = baseX + Math.round((rand() - 0.5) * 38);
        const py = y + Math.round((rand() - 0.5) * 34);
        if (!nearRoadOrCamp(px, py)) {
          const isAutumn = (Math.floor(y / rowStep) + colIdx + 1) % 3 === 0;
          const scale = isMobile ? 0.76 : colIdx === 0 ? 1.05 : 0.92;
          props.push({
            key: isAutumn ? "autumnTree" : "pineTree",
            x: px,
            y: py,
            w: Math.round((isAutumn ? 116 : 104) * scale),
            h: Math.round((isAutumn ? 132 : 138) * scale),
            shadowRx: Math.round(36 * scale),
            shadowRy: Math.round(13 * scale),
          });
        }
      });
    }

    // Painter's algorithm Y-sort: objetos mais ao norte são desenhados antes dos objetos ao sul
    props.sort((a, b) => a.y - b.y);

    return { props, lanterns, coins, fireX, fireY, campX, campY };
  }, [worldWidth, worldHeight, waypoints, isMobile, stage]);

  const latestRef = useRef({
    regions,
    waypoints,
    doneSet,
    effectiveSelectedId,
    activeIdx,
    lvl,
    stage,
    streak,
    resolvedScene,
    worldWidth,
    worldHeight,
    isMobile,
    sceneLayout,
    data,
  });

  useEffect(() => {
    latestRef.current = {
      regions,
      waypoints,
      doneSet,
      effectiveSelectedId,
      activeIdx,
      lvl,
      stage,
      streak,
      resolvedScene,
      worldWidth,
      worldHeight,
      isMobile,
      sceneLayout,
      data,
    };
  });

  // Loop de renderização 2D a 60fps com tilesets e sprites reais
  useEffect(() => {
    let rafId = 0;
    let tick = 0;
    const reducedMotion =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const getTilePattern = (
      ctx: CanvasRenderingContext2D,
      cacheKey: "meadow" | "autumn" | "cobble",
      img: HTMLImageElement | undefined,
      tileSize: number,
    ) => {
      if (!img) return null;
      if (patternsRef.current[cacheKey]) return patternsRef.current[cacheKey]!;
      const off = document.createElement("canvas");
      off.width = tileSize;
      off.height = tileSize;
      const octx = off.getContext("2d");
      if (!octx) return null;
      octx.imageSmoothingEnabled = false;
      octx.drawImage(img, 0, 0, tileSize, tileSize);
      const pat = ctx.createPattern(off, "repeat");
      patternsRef.current[cacheKey] = pat;
      return pat;
    };

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const snap = latestRef.current;
      const assets = assetsRef.current;
      if (!reducedMotion) tick += 1;

      const w = snap.worldWidth;
      const h = snap.worldHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.imageSmoothingEnabled = false;

      // 1. TILESET DE CHÃO: Grama musgo principal + manchas orgânicas de grama outonal
      const meadowPat = getTilePattern(ctx, "meadow", assets.grassMeadow, 160);
      if (meadowPat) {
        ctx.fillStyle = meadowPat;
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.fillStyle = "#5f7438";
        ctx.fillRect(0, 0, w, h);
      }

      const autumnPat = getTilePattern(ctx, "autumn", assets.grassAutumn, 160);
      if (autumnPat) {
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = autumnPat;
        // Manchas outonais orgânicas nas laterais e clareira do acampamento
        ctx.beginPath();
        ctx.ellipse(snap.sceneLayout.campX, snap.sceneLayout.campY + 12, 165, 105, 0, 0, Math.PI * 2);
        ctx.ellipse(w * 0.14, h * 0.72, 180, 140, 0.2, 0, Math.PI * 2);
        ctx.ellipse(w * 0.86, h * 0.36, 190, 145, -0.2, 0, Math.PI * 2);
        ctx.ellipse(w * 0.82, h * 0.82, 175, 130, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 2. FALÉSIAS / BARRANCOS DE ROCHA NAS EXTREMIDADES DO VALE (tile-cliff.png)
      if (assets.cliff && !snap.isMobile) {
        ctx.save();
        ctx.globalAlpha = 0.82;
        for (let cy = -20; cy < h; cy += 220) {
          ctx.drawImage(assets.cliff, 0, 0, assets.cliff.width, assets.cliff.height, -110, cy, 200, 220);
          ctx.save();
          ctx.translate(w + 110, cy);
          ctx.scale(-1, 1);
          ctx.drawImage(assets.cliff, 0, 0, assets.cliff.width, assets.cliff.height, 0, 0, 200, 220);
          ctx.restore();
        }
        ctx.restore();
      }

      // 3. ESTRADA SINUOSA DE PEDRAS REAIS (tile-cobblestone.png aplicado na S-curve)
      if (snap.waypoints.length > 0) {
        const roadWidth = snap.isMobile ? 44 : 58;
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // Sombra externa de grama/terra úmida
        ctx.strokeStyle = "rgba(32, 26, 16, 0.58)";
        ctx.lineWidth = roadWidth + 14;
        traceSmoothRoad(ctx, snap.waypoints, h);
        ctx.stroke();

        // Borda de terra quente
        ctx.strokeStyle = "#6e5539";
        ctx.lineWidth = roadWidth + 7;
        traceSmoothRoad(ctx, snap.waypoints, h);
        ctx.stroke();

        // Pavimento real de pedras pixel-art!
        const cobblePat = getTilePattern(ctx, "cobble", assets.cobblestone, 128);
        ctx.strokeStyle = cobblePat ?? "#968c7e";
        ctx.lineWidth = roadWidth;
        traceSmoothRoad(ctx, snap.waypoints, h);
        ctx.stroke();

        // Luz suave no centro da estrada
        ctx.strokeStyle = "rgba(255, 240, 205, 0.12)";
        ctx.lineWidth = roadWidth * 0.52;
        traceSmoothRoad(ctx, snap.waypoints, h);
        ctx.stroke();
        ctx.restore();
      }

      // 4. MOEDAS DE OURO PIXELADAS GIRANDO NA ESTRADA
      if (assets.emblems) {
        const coinFrame = Math.floor(tick / 9) % 4;
        snap.sceneLayout.coins.forEach((coin, idx) => {
          const bob = Math.sin(tick * 0.08 + idx * 1.7) * 2.5;
          // Sombra da moeda
          ctx.fillStyle = "rgba(15, 12, 8, 0.35)";
          ctx.beginPath();
          ctx.ellipse(coin.x, coin.y + 11, 8, 3.5, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.drawImage(
            assets.emblems!,
            coinFrame * 20,
            80,
            20,
            20,
            Math.round(coin.x - 11),
            Math.round(coin.y - 11 + bob),
            22,
            22,
          );
        });
      }

      // 5. PROPS Y-SORTED (Pinheiros, Árvores Outonais, Barraca/Cabana, Fogueira, Avatar Dev, Lampiões, Cercas)
      for (const prop of snap.sceneLayout.props) {
        const img = assets[prop.key];
        if (!img) continue;

        // Sombra elíptica orgânica no chão
        if (prop.shadowRx && prop.shadowRy) {
          ctx.fillStyle = "rgba(14, 11, 7, 0.36)";
          ctx.beginPath();
          ctx.ellipse(prop.x, prop.y - 3, prop.shadowRx, prop.shadowRy, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Micro-animação sutil de respiração/digitação para o dev e tremular da fogueira
        let dy = 0;
        let scaleY = 1;
        if (prop.key === "coderAvatar") {
          dy = Math.sin(tick * 0.07) * 1.1;
        } else if (prop.key === "campfire") {
          scaleY = 1 + Math.sin(tick * 0.22) * 0.035;
        }

        const drawW = prop.w;
        const drawH = Math.round(prop.h * scaleY);
        const drawX = Math.round(prop.x - drawW / 2);
        const drawY = Math.round(prop.y - drawH + dy);

        if (prop.flipX) {
          ctx.save();
          ctx.translate(drawX + drawW, drawY);
          ctx.scale(-1, 1);
          ctx.drawImage(img, 0, 0, drawW, drawH);
          ctx.restore();
        } else {
          ctx.drawImage(img, drawX, drawY, drawW, drawH);
        }

        // Fumaça aconchegante saindo da chaminé quando a Cabana está desbloqueada
        if (prop.key === "cabin") {
          const chimX = drawX + drawW * 0.24;
          const chimY = drawY + drawH * 0.08;
          for (let p = 0; p < 3; p++) {
            const age = ((tick * 0.45 + p * 22) % 66) / 66;
            const px = chimX + Math.sin(age * 5 + p) * 6 - age * 8;
            const py = chimY - age * 28;
            ctx.fillStyle = `rgba(245, 238, 228, ${(1 - age) * 0.38})`;
            ctx.beginPath();
            ctx.arc(px, py, 4 + age * 6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 6. MEDALHÕES ESCULPIDOS DAS REGIÕES NA ESTRADA
      snap.regions.forEach((region, idx) => {
        const wp = snap.waypoints[idx];
        if (!wp) return;
        const unlocked = isRegionUnlocked(snap.data, idx, snap.doneSet);
        const prog = regionProgress(region, snap.doneSet);
        const completed = prog.isComplete;
        const isSelected = snap.effectiveSelectedId === region.id;
        const isActiveStop = idx === snap.activeIdx;

        const medSize = snap.isMobile ? 54 : 64;
        const half = medSize / 2;

        // Halo mágico dourado (ativo/selecionado) ou esmeralda (concluído)
        if (isSelected || isActiveStop || completed) {
          const pulse = 1 + Math.sin(tick * 0.1) * 0.08;
          const grad = ctx.createRadialGradient(wp.x, wp.y, half * 0.45, wp.x, wp.y, half * 1.65 * pulse);
          if (completed && !isSelected) {
            grad.addColorStop(0, "rgba(52, 211, 153, 0.55)");
            grad.addColorStop(1, "rgba(16, 185, 129, 0)");
          } else {
            grad.addColorStop(0, "rgba(253, 224, 71, 0.72)");
            grad.addColorStop(0.55, "rgba(245, 158, 11, 0.32)");
            grad.addColorStop(1, "rgba(245, 158, 11, 0)");
          }
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(wp.x, wp.y, half * 1.65 * pulse, 0, Math.PI * 2);
          ctx.fill();
        }

        // Sombra do medalhão na pedra
        ctx.fillStyle = "rgba(10, 8, 5, 0.48)";
        ctx.beginPath();
        ctx.ellipse(wp.x, wp.y + half * 0.72, half * 0.88, half * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();

        if (assets.emblems) {
          const baseIdx = completed ? 1 : isSelected || isActiveStop ? 0 : unlocked ? 2 : 3;
          ctx.drawImage(
            assets.emblems,
            baseIdx * 48,
            0,
            48,
            48,
            Math.round(wp.x - half),
            Math.round(wp.y - half),
            medSize,
            medSize,
          );

          const emblemIdx = unlocked ? pickEmblemIndex(region, idx) : 5; // 5 = cadeado pixelado
          const embSize = Math.round(medSize * 0.52);
          ctx.drawImage(
            assets.emblems,
            emblemIdx * 24,
            48,
            24,
            24,
            Math.round(wp.x - embSize / 2),
            Math.round(wp.y - embSize / 2),
            embSize,
            embSize,
          );
        }
      });

      // 7. ILUMINAÇÃO AMBIENTE (Ciclo Dia / Pôr do Sol / Noite + Fogueira + Lampiões + Vaga-lumes)
      const scene = snap.resolvedScene;
      if (scene === "sunset") {
        ctx.fillStyle = "rgba(217, 119, 6, 0.16)";
        ctx.fillRect(0, 0, w, h);
      } else if (scene === "night") {
        ctx.fillStyle = "rgba(10, 18, 34, 0.46)";
        ctx.fillRect(0, 0, w, h);
      }

      // Halos quentes aditivos da fogueira e dos postes de lampião
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      const flicker = Math.sin(tick * 0.19) * 5;
      const fireR = (scene === "night" ? 135 : 95) + flicker;
      const fireGrad = ctx.createRadialGradient(
        snap.sceneLayout.fireX,
        snap.sceneLayout.fireY - 14,
        6,
        snap.sceneLayout.fireX,
        snap.sceneLayout.fireY - 14,
        fireR,
      );
      if (snap.streak.protectedToday) {
        // Escudo Mágico do Dia Livre na Fogueira
        fireGrad.addColorStop(0, "rgba(110, 231, 183, 0.45)");
        fireGrad.addColorStop(0.5, "rgba(16, 185, 129, 0.18)");
        fireGrad.addColorStop(1, "rgba(16, 185, 129, 0)");
      } else {
        fireGrad.addColorStop(0, scene === "night" ? "rgba(253, 224, 71, 0.46)" : "rgba(251, 146, 60, 0.28)");
        fireGrad.addColorStop(0.55, "rgba(234, 88, 12, 0.14)");
        fireGrad.addColorStop(1, "rgba(234, 88, 12, 0)");
      }
      ctx.fillStyle = fireGrad;
      ctx.beginPath();
      ctx.arc(snap.sceneLayout.fireX, snap.sceneLayout.fireY - 14, fireR, 0, Math.PI * 2);
      ctx.fill();

      // Brilho da tela do notebook do dev no acampamento
      const laptopX = snap.sceneLayout.fireX + (snap.isMobile ? 32 : 44);
      const laptopY = snap.sceneLayout.fireY - 14;
      const lapGrad = ctx.createRadialGradient(laptopX, laptopY, 2, laptopX, laptopY, 28);
      lapGrad.addColorStop(0, "rgba(186, 230, 253, 0.28)");
      lapGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = lapGrad;
      ctx.beginPath();
      ctx.arc(laptopX, laptopY, 28, 0, Math.PI * 2);
      ctx.fill();

      // Halos de luz âmbar dos postes de lampião
      const lanternStrength = scene === "night" ? 0.42 : scene === "sunset" ? 0.28 : 0.14;
      const lanternRadius = scene === "night" ? 96 : 68;
      for (const lt of snap.sceneLayout.lanterns) {
        const lg = ctx.createRadialGradient(lt.x + 9, lt.y - 26, 3, lt.x + 9, lt.y - 26, lanternRadius);
        lg.addColorStop(0, `rgba(253, 224, 71, ${lanternStrength})`);
        lg.addColorStop(0.55, `rgba(245, 158, 11, ${lanternStrength * 0.38})`);
        lg.addColorStop(1, "rgba(245, 158, 11, 0)");
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lt.x + 9, lt.y - 26, lanternRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fagulhas subindo da fogueira & Vaga-lumes no vale
      for (let e = 0; e < 5; e++) {
        const life = ((tick * 0.8 + e * 17) % 55) / 55;
        const ex = snap.sceneLayout.fireX + Math.sin(tick * 0.08 + e * 2) * 8;
        const ey = snap.sceneLayout.fireY - 22 - life * 34;
        ctx.fillStyle = snap.streak.protectedToday
          ? `rgba(167, 243, 208, ${(1 - life) * 0.75})`
          : `rgba(253, 224, 71, ${(1 - life) * 0.8})`;
        ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2);
      }

      if (scene !== "day") {
        for (let f = 0; f < 16; f++) {
          const fx = (f * 137 + Math.sin(tick * 0.025 + f) * 34 + w) % w;
          const fy = 95 + ((f * 89 + Math.cos(tick * 0.03 + f) * 26) % Math.max(180, h - 190));
          const alpha = 0.25 + 0.55 * Math.max(0, Math.sin(tick * 0.08 + f * 1.9));
          ctx.fillStyle = `rgba(254, 240, 138, ${alpha})`;
          ctx.beginPath();
          ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // 8. VINHETA QUENTE NAS BORDAS ENQUADRANDO O PALCO (como na arte conceitual)
      const vig = ctx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        Math.min(w, h) * 0.34,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.76,
      );
      vig.addColorStop(0, "rgba(0, 0, 0, 0)");
      vig.addColorStop(1, "rgba(12, 9, 6, 0.52)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [assetsReady]);

  return (
    <div
      ref={stageRef}
      className="relative w-full h-full min-h-[100dvh] overflow-y-auto overflow-x-hidden select-none"
    >
      <div className="relative w-full" style={{ height: `${worldHeight}px` }}>
        <canvas
          ref={canvasRef}
          width={worldWidth}
          height={worldHeight}
          className="block w-full h-full pixel-canvas"
        />

        {/* Camada Interativa: Botões dos Medalhões + Placas Warm Glassmorphism c/ Badges Udemy & DIO */}
        <div className="absolute inset-0 pointer-events-none">
          {regions.map((region, idx) => {
            const wp = waypoints[idx];
            if (!wp) return null;

            const unlocked = isRegionUnlocked(data, idx, doneSet);
            const prog = regionProgress(region, doneSet);
            const isSelected = effectiveSelectedId === region.id;
            const platforms = Array.from(new Set(region.courses.map((c) => c.platform)));
            const medHit = isMobile ? 58 : 68;

            return (
              <div
                key={region.id}
                style={{ left: `${wp.x}px`, top: `${wp.y}px` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
              >
                {/* Área clicável exata sobre o medalhão 2D (>=44x44pt iOS) */}
                <button
                  type="button"
                  onClick={() => selectRegion(region.id)}
                  aria-label={`Selecionar região ${region.title}: ${region.topic} (${prog.completed} de ${prog.total} concluídas)`}
                  aria-pressed={isSelected}
                  style={{ width: `${medHit}px`, height: `${medHit}px` }}
                  className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 cursor-pointer"
                />

                {/* Placa Flutuante Warm Glassmorphism ao lado do Medalhão */}
                <motion.button
                  type="button"
                  onClick={() => selectRegion(region.id)}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 380, damping: 26 }}
                  className={`absolute top-1/2 -translate-y-1/2 text-left rounded-2xl px-3 py-2 cursor-pointer transition-colors ${
                    wp.labelSide === "right" ? "left-full ml-2.5" : "right-full mr-2.5"
                  } ${
                    isSelected
                      ? "warm-glass border-[var(--glass-border-strong)] ring-1 ring-amber-300/35"
                      : "warm-glass-chip hover:border-amber-200/35"
                  }`}
                  style={{
                    minWidth: isMobile ? "138px" : "172px",
                    maxWidth: isMobile ? "174px" : "235px",
                  }}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs sm:text-[13px] font-bold text-[var(--text-primary)] leading-tight line-clamp-2">
                      {region.topic || region.title}
                    </span>
                    {prog.isComplete ? (
                      <CheckCircle size={15} weight="fill" className="text-emerald-400 shrink-0" aria-hidden="true" />
                    ) : !unlocked ? (
                      <LockSimple size={14} weight="fill" className="text-stone-400 shrink-0" aria-hidden="true" />
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-1 mt-1.5">
                    {platforms.length > 0 ? (
                      platforms.map((plat) => {
                        const cfg = PLATFORM_PILL_STYLE[plat] ?? PLATFORM_PILL_STYLE.OUTRO;
                        return (
                          <span
                            key={plat}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border leading-none ${cfg.bg}`}
                          >
                            {cfg.label}
                          </span>
                        );
                      })
                    ) : (
                      <span className="text-[10px] text-[var(--text-secondary)]">{region.title}</span>
                    )}

                    {prog.total > 0 && (
                      <span className="ml-auto font-tabular text-[10px] text-[var(--text-secondary)] pl-1">
                        {prog.completed}/{prog.total}
                      </span>
                    )}
                  </div>
                </motion.button>
              </div>
            );
          })}
        </div>

        {/* Partículas flutuantes (+XP / +Ouro) */}
        <div className="fixed inset-0 pointer-events-none z-30 overflow-hidden">
          {particles.map((p) => (
            <div
              key={p.id}
              className="animate-float-reward absolute left-1/2 top-1/2 px-4 py-2 rounded-2xl warm-glass border-amber-300/50 text-amber-200 text-sm font-extrabold shadow-2xl whitespace-nowrap font-tabular"
            >
              {p.text}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
