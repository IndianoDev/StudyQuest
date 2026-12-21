"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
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
import type { CampfireVisitor, Platform } from "@/lib/types";
import type { TimeMode } from "./HudHeader";
import { PixelAtlasIcon } from "./PixelAtlasIcon";
import { PixelIcon, resolveRegionIcon } from "./ui/icons";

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
  coderAvatarFemale: "/assets/map/prop-coder-avatar-female.png",
  lantern: "/assets/map/prop-lantern.png",
  signpostCrate: "/assets/map/prop-signpost-crate.png",
  fenceBush: "/assets/map/prop-fence-bush.png",
  emblems: "/assets/map/sprites-emblems.png",
  catTabby: "/assets/map/prop-cat-tabby.png",
  catBlack: "/assets/map/prop-cat-black.png",
  catGrayTabby: "/assets/map/prop-cat-gray-tabby.png",
} as const;

type AssetKey = keyof typeof ASSET_URLS;
type LoadedAssets = Partial<Record<AssetKey, HTMLImageElement>>;

function detectRealTimeOfDay(): "day" | "sunset" | "night" {
  const h = new Date().getHours();
  if (h >= 6 && h < 16) return "day";
  if (h >= 16 && h < 19) return "sunset";
  return "night";
}

/** Calcula os pontos da estrada sinuosa vertical (S-curve) adaptada à largura/altura do palco */
function computeTrailWaypoints(
  count: number,
  width: number,
  height: number,
  isMobile: boolean,
): Array<{ x: number; y: number; labelSide: "right" | "left" }> {
  if (count === 0) return [];
  const topPad = isMobile ? 96 : 92;
  const bottomPad = isMobile ? 240 : 176;
  const usableH = Math.max(220, height - topPad - bottomPad);

  const centerX = isMobile ? width * 0.44 : width * 0.47;
  const swingX = isMobile ? Math.min(58, width * 0.14) : Math.min(115, width * 0.11);

  return Array.from({ length: count }, (_, idx) => {
    const t = count === 1 ? 0.35 : idx / (count - 1);
    const y = Math.round(topPad + usableH * t);
    const wave = Math.sin(idx * 1.45 - 0.35);
    const x = Math.round(centerX + wave * swingX);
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
  const entry = { x: pts[0].x + 14, y: Math.max(24, pts[0].y - 38) };
  const exit = { x: pts[pts.length - 1].x - 24, y: Math.min(totalH - 28, pts[pts.length - 1].y + 52) };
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
  catId?: string;
  x: number; // centro X da base
  y: number; // Y da base (usado para Y-sorting!)
  w: number;
  h: number;
  shadowRx?: number;
  shadowRy?: number;
  flipX?: boolean;
  bobPhase?: number;
}

interface PositionedCat {
  id: string;
  label: string;
  phrase: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface CatHeartBurst {
  id: string;
  x: number;
  y: number;
  phrase: string;
}

interface PositionedVisitor {
  visitor: CampfireVisitor;
  x: number;
  y: number;
  w: number;
  h: number;
}

const PLATFORM_PILL_STYLE: Record<Platform, { label: string; bg: string }> = {
  UDEMY: { label: "Udemy", bg: "bg-[#6d28d9]/95 border-[#a78bfa]/55 text-purple-50" },
  DIO: { label: "DIO", bg: "bg-[#1d4ed8]/95 border-[#60a5fa]/55 text-blue-50" },
  YOUTUBE: { label: "YouTube", bg: "bg-rose-700/90 border-rose-400/50 text-rose-50" },
  DOCS: { label: "Docs", bg: "bg-amber-700/90 border-amber-400/50 text-amber-50" },
  OUTRO: { label: "Quest", bg: "bg-emerald-700/90 border-emerald-400/50 text-emerald-50" },
};

const DESKTOP_VISITOR_SLOTS = [
  { dx: -56, dy: 8, flipX: false },
  { dx: -38, dy: 52, flipX: false },
  { dx: 34, dy: 56, flipX: true },
  { dx: -92, dy: 44, flipX: false },
  { dx: -6, dy: 82, flipX: false },
];

const MOBILE_VISITOR_SLOTS = [
  { dx: -38, dy: 12, flipX: false },
  { dx: -24, dy: 52, flipX: false },
  { dx: 28, dy: 54, flipX: true },
  { dx: -40, dy: 84, flipX: false },
  { dx: 12, dy: 88, flipX: true },
];

export function WorldMap2D({
  particles,
  timeMode,
  visitors = [],
  onReactVisitor,
}: {
  particles: FloatingMapParticle[];
  timeMode: TimeMode;
  visitors?: CampfireVisitor[];
  onReactVisitor?: (visitor: CampfireVisitor) => void;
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
  const [selectedVisitorId, setSelectedVisitorId] = useState<string | null>(null);
  const [catBursts, setCatBursts] = useState<CatHeartBurst[]>([]);
  const catHappyFramesRef = useRef<Record<string, number>>({});
  const burstSeqRef = useRef(0);

  const handlePetCat = useCallback((cat: PositionedCat) => {
    // 56 frames (~930ms a 60fps) de animação feliz no canvas
    catHappyFramesRef.current[cat.id] = 56;
    burstSeqRef.current += 1;
    const burstId = `${cat.id}-${burstSeqRef.current}`;
    setCatBursts((prev) => [
      ...prev.slice(-6),
      { id: burstId, x: cat.x, y: cat.y - cat.h, phrase: cat.phrase },
    ]);
    window.setTimeout(() => {
      setCatBursts((prev) => prev.filter((b) => b.id !== burstId));
    }, 1250);
  }, []);

  const regions = data.campaign.regions;
  const doneSet = useMemo(() => completedLessonIds(data.logs), [data.logs]);
  const activeIdx = useMemo(() => currentRegionIndex(data), [data]);
  const effectiveSelectedId = selectedRegionId ?? regions[Math.max(0, activeIdx)]?.id ?? null;

  const lvl = levelInfo(data.profile.xp, data.campaign.title);
  const stage = campStage(lvl.level);
  const streak = streakStatus(data);
  const resolvedScene = timeMode === "auto" ? detectRealTimeOfDay() : timeMode;
  const userAvatar = data.profile.avatar === "female" ? "female" : "male";

  const isMobile = viewportSize.w < 680;
  const worldHeight = Math.max(viewportSize.h, (isMobile ? 370 : 290) + regions.length * (isMobile ? 128 : 114));
  const worldWidth = viewportSize.w;

  const waypoints = useMemo(
    () => computeTrailWaypoints(regions.length, worldWidth, worldHeight, isMobile),
    [regions.length, worldWidth, worldHeight, isMobile],
  );

  // Carrega todos os tilesets e sprites PNG reais (incluindo avatar feminino)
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
        patternsRef.current = {};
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

  // Monta a decoração rica da floresta outonal + acampamento base + visitantes da Fogueira Comunitária
  const sceneLayout = useMemo(() => {
    const w = worldWidth;
    const h = worldHeight;
    const firstNode = waypoints[0] ?? { x: w * 0.5, y: 180 };

    const campX = isMobile ? Math.max(76, firstNode.x - 108) : Math.max(205, firstNode.x - 215);
    const campY = isMobile ? Math.max(120, firstNode.y + 42) : Math.max(166, firstNode.y + 62);

    const props: WorldSpriteInstance[] = [];
    const lanterns: Array<{ x: number; y: number }> = [];
    const coins: Array<{ x: number; y: number }> = [];
    const catSpots: Array<{ x: number; y: number }> = [];
    const positionedCats: PositionedCat[] = [];
    const positionedVisitors: PositionedVisitor[] = [];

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

    // 2. Fogueira em anel de pedras + Personagem principal sentado no tronco com notebook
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

    const mainH = isMobile ? 64 : 80;
    const mainAspect = userAvatar === "female" ? 168 / 230 : 200 / 230;
    const mainW = Math.round(mainH * mainAspect);
    props.push({
      key: userAvatar === "female" ? "coderAvatarFemale" : "coderAvatar",
      x: fireX + (isMobile ? 42 : 56),
      y: fireY + 4,
      w: mainW,
      h: mainH,
      shadowRx: isMobile ? 20 : 25,
      shadowRy: 10,
      flipX: true, // virado para a fogueira com o notebook iluminado
      bobPhase: 0,
    });

    // 2b. Visitantes da Fogueira Comunitária (até 5 usuários reais que estudaram hoje)
    const slots = isMobile ? MOBILE_VISITOR_SLOTS : DESKTOP_VISITOR_SLOTS;
    visitors.slice(0, 5).forEach((visitor, idx) => {
      const slot = slots[idx];
      if (!slot) return;
      const vh = isMobile ? 52 : 66;
      const vAspect = visitor.avatar === "female" ? 168 / 230 : 200 / 230;
      const vw = Math.round(vh * vAspect);
      const vx = Math.max(36, Math.min(w - 36, fireX + slot.dx));
      const vy = fireY + slot.dy;

      props.push({
        key: visitor.avatar === "female" ? "coderAvatarFemale" : "coderAvatar",
        x: vx,
        y: vy,
        w: vw,
        h: vh,
        shadowRx: isMobile ? 17 : 21,
        shadowRy: 8,
        flipX: slot.flipX,
        bobPhase: (idx + 1) * 1.4,
      });

      positionedVisitors.push({ visitor, x: vx, y: vy, w: vw, h: vh });
    });

    // 2c. Gatinhos em pixel art pelo trajeto (rajadinho, preto e rajado cinza) — somente no tema feminino
    if (userAvatar === "female") {
      const catH = isMobile ? 42 : 52;
      const wp0 = waypoints[0] ?? { x: w * 0.45, y: 120 };
      const wp1 = waypoints[1] ?? { x: wp0.x + 20, y: wp0.y + 120 };
      const wp2 = waypoints[2] ?? { x: wp1.x - 16, y: wp1.y + 120 };
      const wp3 = waypoints[3] ?? { x: wp2.x + 18, y: wp2.y + 120 };

      // 1) Gato rajadinho laranja acompanhando o início da estrada
      const tabbyX = isMobile
        ? Math.min(w - 46, Math.round((wp0.x + wp1.x) * 0.5) + 60)
        : Math.max(96, Math.round((wp0.x + wp1.x) * 0.5) - 82);
      const tabbyY = Math.round((wp0.y + wp1.y) * 0.5) + 14;
      const tabbyW = Math.round(catH * (158 / 220));
      props.push({
        key: "catTabby",
        catId: "cat-tabby",
        x: tabbyX,
        y: tabbyY,
        w: tabbyW,
        h: catH,
        shadowRx: isMobile ? 15 : 19,
        shadowRy: 6,
        flipX: isMobile,
        bobPhase: 0.7,
      });
      catSpots.push({ x: tabbyX, y: tabbyY });
      positionedCats.push({
        id: "cat-tabby",
        label: "Fazer carinho no gato rajadinho",
        phrase: "miau!",
        x: tabbyX,
        y: tabbyY,
        w: tabbyW,
        h: catH,
      });

      // 2) Gato preto acompanhando o trecho seguinte (livre do poste de lampião)
      const blackX = isMobile
        ? Math.max(44, Math.round((wp1.x + wp2.x) * 0.5) - 106)
        : Math.max(96, Math.round((wp1.x + wp2.x) * 0.5) - 156);
      const blackY = Math.round((wp1.y + wp2.y) * 0.5) + (isMobile ? 22 : 24);
      const blackW = Math.round(catH * (171 / 220));
      props.push({
        key: "catBlack",
        catId: "cat-black",
        x: blackX,
        y: blackY,
        w: blackW,
        h: catH,
        shadowRx: isMobile ? 15 : 19,
        shadowRy: 6,
        flipX: !isMobile,
        bobPhase: 2.3,
      });
      catSpots.push({ x: blackX, y: blackY });
      positionedCats.push({
        id: "cat-black",
        label: "Fazer carinho no gato preto",
        phrase: "ronrom~",
        x: blackX,
        y: blackY,
        w: blackW,
        h: catH,
      });

      // 3) Gato rajado cinza acompanhando o trecho médio da estrada
      const grayX = isMobile
        ? Math.min(w - 46, Math.round((wp2.x + wp3.x) * 0.5) + 62)
        : Math.max(96, Math.round((wp2.x + wp3.x) * 0.5) - 96);
      const grayY = Math.round((wp2.y + wp3.y) * 0.5) + (isMobile ? 22 : 18);
      const grayW = Math.round(catH * (164 / 220));
      props.push({
        key: "catGrayTabby",
        catId: "cat-gray",
        x: grayX,
        y: grayY,
        w: grayW,
        h: catH,
        shadowRx: isMobile ? 15 : 19,
        shadowRy: 6,
        flipX: isMobile,
        bobPhase: 3.9,
      });
      catSpots.push({ x: grayX, y: grayY });
      positionedCats.push({
        id: "cat-gray",
        label: "Fazer carinho no gato rajado cinza",
        phrase: "purr~",
        x: grayX,
        y: grayY,
        w: grayW,
        h: catH,
      });
    }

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
          { x: Math.max(120, campX - 115), y: campY + 122 },
          { x: Math.min(w - 165, firstNode.x + 250), y: firstNode.y + 92 },
          { x: Math.max(145, campX - 40), y: Math.min(h - 140, campY + 265) },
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
    const campClearRadius = visitors.length > 0 ? (isMobile ? 128 : 185) : isMobile ? 102 : 155;
    const nearRoadOrCamp = (px: number, py: number) => {
      if (Math.hypot(px - campX, py - (campY + 22)) < campClearRadius) return true;
      for (const cs of catSpots) {
        if (Math.hypot(px - cs.x, py - cs.y) < (isMobile ? 64 : 84)) return true;
      }
      for (const wp of waypoints) {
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

    // Painter's algorithm Y-sort
    props.sort((a, b) => a.y - b.y);

    return { props, lanterns, coins, fireX, fireY, campX, campY, positionedVisitors, positionedCats };
  }, [worldWidth, worldHeight, waypoints, isMobile, stage, userAvatar, visitors]);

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
      const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
      const targetW = Math.round(w * dpr);
      const targetH = Math.round(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      // 1. TILESET DE CHÃO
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
        ctx.beginPath();
        ctx.ellipse(snap.sceneLayout.campX, snap.sceneLayout.campY + 20, 175, 118, 0, 0, Math.PI * 2);
        ctx.ellipse(w * 0.14, h * 0.72, 180, 140, 0.2, 0, Math.PI * 2);
        ctx.ellipse(w * 0.86, h * 0.36, 190, 145, -0.2, 0, Math.PI * 2);
        ctx.ellipse(w * 0.82, h * 0.82, 175, 130, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 2. FALÉSIAS / BARRANCOS DE ROCHA NAS EXTREMIDADES DO VALE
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

      // 3. ESTRADA SINUOSA DE PEDRAS REAIS
      if (snap.waypoints.length > 0) {
        const roadWidth = snap.isMobile ? 44 : 58;
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        ctx.strokeStyle = "rgba(32, 26, 16, 0.58)";
        ctx.lineWidth = roadWidth + 14;
        traceSmoothRoad(ctx, snap.waypoints, h);
        ctx.stroke();

        ctx.strokeStyle = "#6e5539";
        ctx.lineWidth = roadWidth + 7;
        traceSmoothRoad(ctx, snap.waypoints, h);
        ctx.stroke();

        const cobblePat = getTilePattern(ctx, "cobble", assets.cobblestone, 128);
        ctx.strokeStyle = cobblePat ?? "#968c7e";
        ctx.lineWidth = roadWidth;
        traceSmoothRoad(ctx, snap.waypoints, h);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 240, 205, 0.12)";
        ctx.lineWidth = roadWidth * 0.52;
        traceSmoothRoad(ctx, snap.waypoints, h);
        ctx.stroke();
        ctx.restore();
      }

      // 4. MOEDAS DE OURO PIXELADAS GIRANDO NA ESTRADA
      if (assets.emblems) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        const coinFrame = Math.floor(tick / 9) % 4;
        snap.sceneLayout.coins.forEach((coin, idx) => {
          const bob = Math.sin(tick * 0.08 + idx * 1.7) * 2.5;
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
        ctx.restore();
      }

      // 5. PROPS Y-SORTED (incluindo personagem principal, gatinhos e visitantes da fogueira)
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      for (const prop of snap.sceneLayout.props) {
        const img = assets[prop.key];
        if (!img) continue;

        if (prop.shadowRx && prop.shadowRy) {
          ctx.fillStyle = "rgba(14, 11, 7, 0.36)";
          ctx.beginPath();
          ctx.ellipse(prop.x, prop.y - 3, prop.shadowRx, prop.shadowRy, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        let dy = 0;
        let scaleX = 1;
        let scaleY = 1;
        let happyGlow = 0;
        if (
          prop.key === "coderAvatar" ||
          prop.key === "coderAvatarFemale" ||
          prop.key === "catTabby" ||
          prop.key === "catBlack" ||
          prop.key === "catGrayTabby"
        ) {
          dy = Math.sin(tick * 0.07 + (prop.bobPhase ?? 0)) * 1.1;
        } else if (prop.key === "campfire") {
          scaleY = 1 + Math.sin(tick * 0.22) * 0.035;
        }

        // Animação feliz do gatinho ao receber carinho (2 pulinhos + squash/stretch + brilho rosado)
        if (prop.catId) {
          const framesLeft = catHappyFramesRef.current[prop.catId] ?? 0;
          if (framesLeft > 0) {
            catHappyFramesRef.current[prop.catId] = framesLeft - 1;
            const progress = 1 - framesLeft / 56; // 0..1
            happyGlow = Math.sin(progress * Math.PI);
            if (!reducedMotion) {
              const hop = Math.abs(Math.sin(progress * Math.PI * 2));
              dy -= hop * 11;
              scaleX = 1 + (0.5 - hop) * 0.14;
              scaleY = 1 + (hop - 0.5) * 0.16;
            }
          }
        }

        if (happyGlow > 0.02) {
          ctx.save();
          const hg = ctx.createRadialGradient(prop.x, prop.y - prop.h * 0.45, 4, prop.x, prop.y - prop.h * 0.45, prop.w * 0.95);
          hg.addColorStop(0, `rgba(251, 113, 133, ${0.42 * happyGlow})`);
          hg.addColorStop(0.6, `rgba(253, 224, 71, ${0.22 * happyGlow})`);
          hg.addColorStop(1, "rgba(251, 113, 133, 0)");
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.arc(prop.x, prop.y - prop.h * 0.45, prop.w * 0.95, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        const drawW = Math.round(prop.w * scaleX);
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

        ctx.fillStyle = "rgba(10, 8, 5, 0.48)";
        ctx.beginPath();
        ctx.ellipse(wp.x, wp.y + half * 0.72, half * 0.88, half * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();

        if (assets.emblems) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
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
          ctx.restore();
        }
      });

      // 7. ILUMINAÇÃO AMBIENTE (suave para manter as cores dos sprites pixel-art vivas)
      const scene = snap.resolvedScene;
      if (scene === "sunset") {
        ctx.fillStyle = "rgba(217, 119, 6, 0.11)";
        ctx.fillRect(0, 0, w, h);
      } else if (scene === "night") {
        ctx.fillStyle = "rgba(12, 22, 44, 0.28)";
        ctx.fillRect(0, 0, w, h);
      }

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      const flicker = Math.sin(tick * 0.19) * 5;
      const fireR = (scene === "night" ? 145 : 102) + flicker;
      const fireGrad = ctx.createRadialGradient(
        snap.sceneLayout.fireX,
        snap.sceneLayout.fireY - 14,
        6,
        snap.sceneLayout.fireX,
        snap.sceneLayout.fireY - 14,
        fireR,
      );
      if (snap.streak.protectedToday) {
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

      const laptopX = snap.sceneLayout.fireX + (snap.isMobile ? 32 : 44);
      const laptopY = snap.sceneLayout.fireY - 14;
      const lapGrad = ctx.createRadialGradient(laptopX, laptopY, 2, laptopX, laptopY, 28);
      lapGrad.addColorStop(0, "rgba(186, 230, 253, 0.28)");
      lapGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = lapGrad;
      ctx.beginPath();
      ctx.arc(laptopX, laptopY, 28, 0, Math.PI * 2);
      ctx.fill();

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

      // 8. VINHETA QUENTE SUAVE NAS BORDAS
      const vig = ctx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        Math.min(w, h) * 0.38,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.8,
      );
      vig.addColorStop(0, "rgba(0, 0, 0, 0)");
      vig.addColorStop(1, "rgba(12, 9, 6, 0.34)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [assetsReady]);

  const activeVisitor = useMemo(
    () => sceneLayout.positionedVisitors.find((pv) => pv.visitor.userId === selectedVisitorId) ?? null,
    [sceneLayout.positionedVisitors, selectedVisitorId],
  );

  useEffect(() => {
    if (!selectedVisitorId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedVisitorId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedVisitorId]);

  const mapAccessibleDescription = `Mapa 2D interativo da trilha ${data.campaign.title} com ${regions.length} paradas, nível ${lvl.level}, fogueira de ${streak.count} ${
    streak.count === 1 ? "dia" : "dias"
  }${streak.protectedToday ? " protegida por Escudo" : ""} e ${visitors.length} visitante(s) na fogueira hoje. Use Tab para navegar pelas paradas e visitantes.`;

  return (
    <div
      ref={stageRef}
      className="relative w-full h-full overflow-y-auto overflow-x-hidden select-none"
    >
      {/* Alternativa textual equivalente ao Canvas 2D para leitores de tela (WCAG 1.1.1) */}
      <div data-a11y="map-summary" className="sr-only">
        <h1>{data.campaign.title}</h1>
        <p>{mapAccessibleDescription}</p>
        <ul>
          {regions.map((r, i) => {
            const p = regionProgress(r, doneSet);
            return (
              <li key={r.id}>
                Parada {i + 1}: {r.title} ({r.topic}) — {p.completed} de {p.total} etapas concluídas.
              </li>
            );
          })}
        </ul>
      </div>

      <div className="relative w-full" style={{ height: `${worldHeight}px` }}>
        <canvas
          ref={canvasRef}
          width={worldWidth}
          height={worldHeight}
          role="img"
          aria-label={mapAccessibleDescription}
          className="block w-full h-full pixel-canvas"
        />

        {/* Camada Interativa: Gatinhos clicáveis (carinho + coração flutuante) */}
        {sceneLayout.positionedCats.length > 0 && (
          <div className="absolute inset-0 pointer-events-none z-20">
            {sceneLayout.positionedCats.map((cat) => (
              <div
                key={cat.id}
                style={{ left: `${cat.x}px`, top: `${cat.y - cat.h / 2}px` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
              >
                <button
                  type="button"
                  onClick={() => handlePetCat(cat)}
                  aria-label={cat.label}
                  title={cat.label}
                  style={{ width: `${Math.max(46, cat.w + 12)}px`, height: `${Math.max(46, cat.h + 8)}px` }}
                  className="rounded-2xl transition hover:bg-rose-300/15 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 cursor-pointer"
                />
              </div>
            ))}

            {catBursts.map((burst) => (
              <div
                key={burst.id}
                style={{ left: `${burst.x}px`, top: `${burst.y}px` }}
                className="animate-cat-heart absolute pointer-events-none z-30 flex flex-col items-center gap-0.5"
              >
                <div className="flex items-center gap-0.5 drop-shadow-[0_2px_6px_rgba(244,63,94,0.8)]">
                  <PixelIcon name="heart" size={24} className="w-6 h-6 text-rose-400" />
                  <PixelIcon name="heart" size={24} className="w-3.5 h-3.5 text-pink-300 -mt-3" />
                  <PixelIcon name="sparkles" size={24} className="w-3.5 h-3.5 text-amber-300 -mt-1" />
                </div>
                <span className="px-2 py-0.5 rounded-full warm-glass-chip border-rose-300/60 text-[10px] font-extrabold text-rose-100 whitespace-nowrap leading-none shadow-md">
                  {burst.phrase}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Camada Interativa: Visitantes da Fogueira Comunitária */}
        <div className="absolute inset-0 pointer-events-none">
          {sceneLayout.positionedVisitors.map((pv) => {
            const isPicked = selectedVisitorId === pv.visitor.userId;
            const firstName = pv.visitor.displayName.split(" ")[0];
            return (
              <div
                key={pv.visitor.userId}
                style={{ left: `${pv.x}px`, top: `${pv.y - pv.h / 2}px` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
              >
                <button
                  type="button"
                  onClick={() =>
                    setSelectedVisitorId((curr) => (curr === pv.visitor.userId ? null : pv.visitor.userId))
                  }
                  aria-label={`Ver aventureiro ${pv.visitor.displayName}, nível ${pv.visitor.level}, fogueira de ${pv.visitor.streakCount} dias`}
                  aria-expanded={isPicked}
                  style={{ width: `${Math.max(46, pv.w)}px`, height: `${Math.max(48, pv.h)}px` }}
                  className={`rounded-2xl transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 cursor-pointer flex items-end justify-center ${
                    isPicked ? "ring-2 ring-amber-300/75 bg-amber-300/10" : "hover:bg-amber-200/10"
                  }`}
                >
                  <span className="translate-y-2.5 px-2 py-0.5 rounded-full warm-glass-chip text-[10px] font-bold text-amber-100 whitespace-nowrap leading-none">
                    {firstName}
                    {pv.visitor.reactionCount > 0 ? ` · ${pv.visitor.reactionCount}` : ""}
                  </span>
                </button>
              </div>
            );
          })}

          {/* Card Flutuante Warm Glass do Visitante Selecionado */}
          <AnimatePresence>
            {activeVisitor && (
              <motion.div
                key={activeVisitor.visitor.userId}
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.95 }}
                transition={{ type: "spring", stiffness: 380, damping: 28 }}
                onClick={(e) => e.stopPropagation()}
                style={{
                  left: `${Math.max(122, Math.min(worldWidth - 122, activeVisitor.x))}px`,
                  top: `${Math.max(132, activeVisitor.y - activeVisitor.h - 14)}px`,
                }}
                className="absolute -translate-x-1/2 -translate-y-full z-20 w-[236px] warm-glass border-[var(--glass-border-strong)] p-3 space-y-2.5 pointer-events-auto"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl warm-glass-elevated flex items-center justify-center shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={
                          activeVisitor.visitor.avatar === "female"
                            ? "/assets/map/prop-coder-avatar-female.png"
                            : "/assets/map/prop-coder-avatar.png"
                        }
                        alt=""
                        className="w-8 h-8 object-contain pixel-canvas"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                        {activeVisitor.visitor.displayName}
                      </div>
                      <div className="text-[11px] font-tabular text-amber-300 font-semibold">
                        Nível {activeVisitor.visitor.level}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedVisitorId(null)}
                    aria-label="Fechar card do amigo"
                    className="w-7 h-7 rounded-lg warm-glass-elevated flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                  >
                    <PixelIcon name="close" size={24} className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-black/25 border border-[var(--glass-border)] text-[11px]">
                  <span className="flex items-center gap-1.5 font-semibold text-orange-200">
                    <PixelAtlasIcon kind="flame" size={14} />
                    <span className="font-tabular">
                      {activeVisitor.visitor.streakCount}{" "}
                      {activeVisitor.visitor.streakCount === 1 ? "dia" : "dias"}
                    </span>
                  </span>
                  <span className="text-emerald-300 font-semibold">Estudou hoje</span>
                </div>

                <button
                  type="button"
                  disabled={activeVisitor.visitor.reactedByMe}
                  onClick={() => onReactVisitor?.(activeVisitor.visitor)}
                  className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    activeVisitor.visitor.reactedByMe
                      ? "bg-emerald-950/65 border border-emerald-400/40 text-emerald-300 cursor-default"
                      : "bg-gradient-to-b from-orange-500 to-amber-600 hover:brightness-105 text-white border border-amber-300/50 shadow-md active:scale-[0.98]"
                  }`}
                >
                  {activeVisitor.visitor.reactedByMe ? (
                    <>
                      <PixelIcon name="check" size={24} className="w-4 h-4" />
                      <span>Incentivado hoje</span>
                    </>
                  ) : (
                    <>
                      <PixelIcon name="flame" size={24} className="w-4 h-4" />
                      <span>Incentivar Fogueira</span>
                    </>
                  )}
                  {activeVisitor.visitor.reactionCount > 0 && (
                    <span className="ml-1 px-1.5 py-0.2 rounded-full bg-black/25 font-tabular text-[10px]">
                      {activeVisitor.visitor.reactionCount}
                    </span>
                  )}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Camada Interativa: Botões dos Medalhões + Placas Warm Glassmorphism c/ Badges Udemy & DIO */}
        <div className="absolute inset-0 pointer-events-none">
          {regions.map((region, idx) => {
            const wp = waypoints[idx];
            if (!wp) return null;

            const unlocked = isRegionUnlocked(data, idx, doneSet);
            const prog = regionProgress(region, doneSet);
            const isSelected = effectiveSelectedId === region.id;
            const isActiveStop = idx === activeIdx;
            const platforms = Array.from(new Set(region.courses.map((c) => c.platform)));
            const medHit = isMobile ? 58 : 68;
            const stopIcon = unlocked ? resolveRegionIcon(region.icon, idx) : "lock";
            const stopIconColor = !unlocked
              ? "text-stone-300/85"
              : prog.isComplete
                ? "text-emerald-200"
                : isSelected || isActiveStop
                  ? "text-amber-100"
                  : "text-amber-200/95";

            return (
              <div
                key={region.id}
                style={{ left: `${wp.x}px`, top: `${wp.y}px` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedVisitorId(null);
                    selectRegion(region.id);
                  }}
                  aria-label={`Selecionar região ${region.title}: ${region.topic} (${prog.completed} de ${prog.total} concluídas)`}
                  aria-pressed={isSelected}
                  style={{ width: `${medHit}px`, height: `${medHit}px` }}
                  className="rounded-full flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 cursor-pointer"
                >
                  <PixelIcon
                    name={stopIcon}
                    size={24}
                    className={`${isMobile ? "w-6 h-6" : "w-7 h-7"} ${stopIconColor} drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)]`}
                  />
                </button>

                <motion.button
                  type="button"
                  onClick={() => {
                    setSelectedVisitorId(null);
                    selectRegion(region.id);
                  }}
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
                      <PixelIcon name="checkCircle" size={24} className="w-4 h-4 text-emerald-400" />
                    ) : !unlocked ? (
                      <PixelIcon name="lock" size={24} className="w-3.5 h-3.5 text-stone-400" />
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

        {/* Partículas flutuantes (+XP / +Ouro / Reações) */}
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
