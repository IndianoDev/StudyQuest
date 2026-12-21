// ============================================================================
// StudyQuest — Widget Oficial para iPhone (Scriptable iOS 16+)
// Visual "Cozy Modern 2D": cena pixel-art composta em DrawContext (2x) +
// painéis Warm Glassmorphism + barra de XP Arcane Dawn + Tela de Bloqueio.
//
// Como instalar:
// 1. Baixe o app gratuito Scriptable na App Store.
// 2. Crie um novo script (+), cole este arquivo inteiro e nomeie "StudyQuest".
// 3. No StudyQuest -> Sino -> Widget do iPhone, copie seu Token pessoal.
// 4. Adicione o widget Scriptable na Tela de Início ou Tela de Bloqueio,
//    segure o widget -> Editar Widget -> Script: StudyQuest e cole o token
//    em "Parameter" (ou rode o script 1 vez no app para salvar no Keychain).
// ============================================================================

// --- Constantes de configuração (NUNCA coloque seu token pessoal aqui!) ---
const SUPABASE_URL = "https://lsixkgbnogzggwivtwok.supabase.co";
const ANON_KEY = "sb_publishable_d8hL1KQhzRdprmUAIMW8Sg_tscdgMsb";
const ASSETS_BASE_URL = "https://studyquest-five-gamma.vercel.app/widget";
const ASSETS_VERSION = "v1";
const APP_URL = "https://studyquest-five-gamma.vercel.app";

const KEYCHAIN_TOKEN_KEY = "studyquest_widget_token_v1";
const REFRESH_MINUTES = 15;

// --- Paleta Warm Hearth & Arcane Dawn (espelha DESIGN.md) ---
const PALETTE = {
  abyss: new Color("#12100e"),
  glassBg: new Color("#1e1712", 0.86),
  glassStrong: new Color("#1b140f", 0.91),
  glassChip: new Color("#2c2219", 0.90),
  glassBorder: new Color("#ffe0b2", 0.24),
  glassBorderGold: new Color("#fbbf24", 0.52),
  textPrimary: new Color("#fbf6ee"),
  textSecondary: new Color("#dfd2c0"),
  textMuted: new Color("#b8a895"),
  gold: new Color("#fbbf24"),
  goldSoft: new Color("#fde047"),
  emerald: new Color("#34d399"),
  emeraldDark: new Color("#065f46", 0.90),
  ember: new Color("#fb923c"),
  streakBg: new Color("#7c2d12", 0.82),
  riskBg: new Color("#442419", 0.85),
  danger: new Color("#fda4af"),
};

// Gradiente Arcane Dawn da barra de XP (10 segmentos)
const XP_SEGMENT_COLORS = [
  "#7c3aed",
  "#9333ea",
  "#a855f7",
  "#c026d3",
  "#d946ef",
  "#e15b8c",
  "#ea7b35",
  "#f59e0b",
  "#facc15",
  "#fde047",
];

// Cores dos badges de plataforma (iguais ao app)
const PLATFORM_STYLE = {
  UDEMY: { label: "Udemy", bg: "#6d28d9", fg: "#f5f3ff" },
  DIO: { label: "DIO", bg: "#1d4ed8", fg: "#eff6ff" },
  YOUTUBE: { label: "YouTube", bg: "#be123c", fg: "#fff1f2" },
  DOCS: { label: "Docs", bg: "#b45309", fg: "#fffbeb" },
  OUTRO: { label: "Quest", bg: "#047857", fg: "#ecfdf5" },
};

// ============================================================================
// 1. ARMAZENAMENTO LOCAL (FileManager.local) — Cache de Assets e Payload
// ============================================================================

const fm = FileManager.local();
const CACHE_ROOT = fm.joinPath(fm.documentsDirectory(), "studyquest-widget-cache");
const ASSETS_DIR = fm.joinPath(CACHE_ROOT, "assets-" + ASSETS_VERSION);
const PAYLOAD_CACHE_PATH = fm.joinPath(CACHE_ROOT, "last-payload.json");

function ensureCacheDirectories() {
  if (!fm.fileExists(CACHE_ROOT)) {
    fm.createDirectory(CACHE_ROOT, true);
  }
  // Remove pastas de versões antigas de assets ao subir ASSETS_VERSION
  const entries = fm.listContents(CACHE_ROOT);
  for (const name of entries) {
    if (name.startsWith("assets-") && name !== "assets-" + ASSETS_VERSION) {
      const oldPath = fm.joinPath(CACHE_ROOT, name);
      try {
        fm.remove(oldPath);
      } catch {}
    }
  }
  if (!fm.fileExists(ASSETS_DIR)) {
    fm.createDirectory(ASSETS_DIR, true);
  }
}

function clearAssetsCache() {
  if (fm.fileExists(ASSETS_DIR)) {
    try {
      fm.remove(ASSETS_DIR);
    } catch {}
  }
  ensureCacheDirectories();
}

async function loadAsset(fileName) {
  const localPath = fm.joinPath(ASSETS_DIR, fileName);
  if (fm.fileExists(localPath)) {
    try {
      const cached = fm.readImage(localPath);
      if (cached) return cached;
    } catch {}
  }
  try {
    const req = new Request(ASSETS_BASE_URL + "/" + fileName + "?v=" + ASSETS_VERSION);
    req.timeoutInterval = 10;
    const img = await req.loadImage();
    if (img) {
      fm.writeImage(localPath, img);
      return img;
    }
  } catch {}
  return null;
}

async function loadAssetsForFamily(family, data) {
  ensureCacheDirectories();
  const isFemale = data && data.avatar === "female";
  const isCabin = data && data.campStage && data.campStage !== "tent";
  const lit = Boolean(data && data.studiedToday);

  const list = [
    "grass-meadow.png",
    "grass-autumn.png",
    isCabin ? "cabin.png" : "tent.png",
    lit ? "campfire-lit.png" : "campfire-embers.png",
    isFemale ? "avatar-female.png" : "avatar-male.png",
    "pine-tree.png",
    "autumn-tree.png",
    "logo.png",
    "coin.png",
    "shield.png",
  ];

  if (isFemale) {
    list.push("cat-tabby.png", "cat-black.png");
  }

  if (family === "large") {
    list.push("cobblestone.png", "lantern.png", "fence-bush.png", "signpost.png");
  } else if (family === "medium") {
    list.push("lantern.png", "fence-bush.png");
  }

  const assets = {};
  await Promise.all(
    list.map(async (name) => {
      assets[name] = await loadAsset(name);
    })
  );
  return assets;
}

function savePayloadCache(payload) {
  try {
    ensureCacheDirectories();
    const record = {
      savedAt: Date.now(),
      payload,
    };
    fm.writeString(PAYLOAD_CACHE_PATH, JSON.stringify(record));
  } catch {}
}

function readPayloadCache() {
  try {
    if (!fm.fileExists(PAYLOAD_CACHE_PATH)) return null;
    const raw = fm.readString(PAYLOAD_CACHE_PATH);
    const parsed = JSON.parse(raw);
    if (parsed && parsed.payload) return parsed;
  } catch {}
  return null;
}

// ============================================================================
// 2. TOKEN (args.widgetParameter -> Keychain -> Alerta na primeira execução)
// ============================================================================

async function promptForToken(existing) {
  const alert = new Alert();
  alert.title = "Token do StudyQuest";
  alert.message =
    "Abra o StudyQuest -> toque no sino -> aba Widget do iPhone, copie seu token pessoal e cole abaixo. Ele fica guardado com segurança no Keychain.";
  alert.addTextField("Cole o token de 64 caracteres...", existing || "");
  alert.addAction("Salvar Token");
  alert.addCancelAction("Cancelar");
  const idx = await alert.presentAlert();
  if (idx === 0) {
    const value = (alert.textFieldValue(0) || "").trim();
    if (value) {
      Keychain.set(KEYCHAIN_TOKEN_KEY, value);
      return value;
    }
  }
  return existing || "";
}

async function resolveToken() {
  const fromParam = typeof args.widgetParameter === "string" ? args.widgetParameter.trim() : "";
  if (fromParam) return fromParam;

  if (Keychain.contains(KEYCHAIN_TOKEN_KEY)) {
    const saved = (Keychain.get(KEYCHAIN_TOKEN_KEY) || "").trim();
    if (saved) return saved;
  }

  if (!config.runsInWidget) {
    return await promptForToken("");
  }
  return "";
}

// ============================================================================
// 3. BUSCA NO SUPABASE RPC (POST /rest/v1/rpc/get_widget_snapshot)
// ============================================================================

async function fetchSnapshot(token) {
  if (!token) {
    return { status: "missing_token", data: null, fromCache: false, cacheAgeMin: 0 };
  }

  const endpoint = SUPABASE_URL + "/rest/v1/rpc/get_widget_snapshot";
  try {
    const req = new Request(endpoint);
    req.method = "POST";
    req.timeoutInterval = 10;
    req.headers = {
      apikey: ANON_KEY,
      Authorization: "Bearer " + ANON_KEY,
      "Content-Type": "application/json",
    };
    req.body = JSON.stringify({ p_token: token });

    const rawText = await req.loadString();
    const httpCode = req.response ? req.response.statusCode : 0;

    if (httpCode >= 200 && httpCode < 300) {
      let parsed = null;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = null;
      }
      // RPC devolve null quando o token não existe ou foi invalidado
      if (!parsed || typeof parsed !== "object") {
        return { status: "invalid_token", data: null, fromCache: false, cacheAgeMin: 0 };
      }
      savePayloadCache(parsed);
      return { status: "ok", data: normalizePayload(parsed), fromCache: false, cacheAgeMin: 0 };
    }

    if (httpCode === 400 || httpCode === 404) {
      return { status: "invalid_token", data: null, fromCache: false, cacheAgeMin: 0 };
    }
  } catch {
    // Falha de rede ou timeout -> tenta usar cache local
  }

  const cached = readPayloadCache();
  if (cached && cached.payload) {
    const refTime = cached.payload.updatedAt
      ? new Date(cached.payload.updatedAt).getTime()
      : cached.savedAt;
    const ageMin = Math.max(1, Math.round((Date.now() - (refTime || cached.savedAt)) / 60000));
    return {
      status: "ok",
      data: normalizePayload(cached.payload),
      fromCache: true,
      cacheAgeMin: ageMin,
    };
  }

  return { status: "offline_no_cache", data: null, fromCache: false, cacheAgeMin: 0 };
}

function normalizePayload(raw) {
  const currentLesson =
    raw.currentLesson ||
    (raw.nextLessonTitle
      ? { title: raw.nextLessonTitle, platform: raw.nextLessonPlatform || "OUTRO" }
      : null);

  const xpInto = Number(raw.xpIntoLevel || 0);
  const xpForNext = Math.max(1, Number(raw.xpForNext || 100));
  const xpPct =
    typeof raw.xpPercent === "number"
      ? raw.xpPercent
      : Math.round((xpInto / xpForNext) * 100);

  return {
    displayName: String(raw.displayName || "Aventureiro"),
    avatar: raw.avatar === "female" ? "female" : "male",
    campStage: String(raw.campStage || (Number(raw.level || 1) >= 3 ? "cabin" : "tent")),
    campaignTitle: String(raw.campaignTitle || "StudyQuest"),
    level: Math.max(1, Number(raw.level || 1)),
    levelTitle: String(raw.levelTitle || "Aventureiro"),
    xpIntoLevel: xpInto,
    xpForNext: xpForNext,
    xpPercent: Math.max(0, Math.min(100, xpPct)),
    gold: Math.max(0, Number(raw.gold || 0)),
    streakCount: Math.max(0, Number(raw.streakCount || 0)),
    studiedToday: Boolean(raw.studiedToday),
    protectedToday: Boolean(raw.protectedToday),
    nextRegionTitle: raw.nextRegionTitle || null,
    currentLesson,
    nextReward: raw.nextReward || null,
    upcomingStops: Array.isArray(raw.upcomingStops) ? raw.upcomingStops : [],
    completedLessons: Math.max(0, Number(raw.completedLessons || 0)),
    totalLessons: Math.max(0, Number(raw.totalLessons || 0)),
    friendsStudyingToday: Math.max(0, Number(raw.friendsStudyingToday || 0)),
    updatedAt: raw.updatedAt || null,
  };
}

// ============================================================================
// 4. UTILIDADES DE DESENHO (DrawContext 2x, Ciclo Dia/Noite, Warm Glass, XP)
// ============================================================================

function getTimePhase() {
  const h = new Date().getHours();
  if (h >= 5 && h < 10) return "morning";
  if (h >= 10 && h < 17) return "day";
  if (h >= 17 && h < 20) return "sunset";
  return "night";
}

function createCanvas(w, h) {
  const dc = new DrawContext();
  dc.size = new Size(w, h);
  dc.opaque = true;
  dc.respectScreenScale = true;
  return dc;
}

/** Desenha um sprite 2x pré-ampliado com dimensões inteiras exatas (sem escala fracionária) */
function drawSprite2x(dc, img, x, y) {
  if (!img) return;
  const lw = Math.round(img.size.width / 2);
  const lh = Math.round(img.size.height / 2);
  dc.drawImageInRect(img, new Rect(Math.round(x), Math.round(y), lw, lh));
}

/** Desenha sombra elíptica suave sob props 2D */
function drawShadow(dc, cx, cy, rx, ry) {
  dc.setFillColor(new Color("#0a0805", 0.36));
  dc.fillEllipse(new Rect(Math.round(cx - rx), Math.round(cy - ry), Math.round(rx * 2), Math.round(ry * 2)));
}

/** Desenha um brilho radial suave em camadas concêntricas (sem blur caro) */
function drawSoftGlow(dc, cx, cy, radius, hex, maxAlpha) {
  const rings = 5;
  for (let i = rings; i >= 1; i--) {
    const t = i / rings;
    const r = Math.round(radius * t);
    const alpha = maxAlpha * (1 - t * 0.72) * 0.34;
    dc.setFillColor(new Color(hex, alpha));
    dc.fillEllipse(new Rect(Math.round(cx - r), Math.round(cy - r), r * 2, r * 2));
  }
}

/** Preenchimento do terreno 2D com tilesets de grama verde + clareira outonal */
function drawMeadowGround(dc, x0, y0, w, h, assets, clearingCx, clearingCy, clearingRx, clearingRy) {
  dc.setFillColor(new Color("#566c33"));
  dc.fillRect(new Rect(x0, y0, w, h));

  const meadow = assets["grass-meadow.png"];
  if (meadow) {
    const tw = Math.round(meadow.size.width / 2);
    const th = Math.round(meadow.size.height / 2);
    for (let ty = y0; ty < y0 + h; ty += th) {
      for (let tx = x0; tx < x0 + w; tx += tw) {
        dc.drawImageInRect(meadow, new Rect(tx, ty, tw, th));
      }
    }
  }

  // Clareira quente ao redor do acampamento (efeito outonal suave)
  const autumn = assets["grass-autumn.png"];
  if (autumn && clearingRx > 0) {
    const ax = Math.round(clearingCx - clearingRx);
    const ay = Math.round(clearingCy - clearingRy);
    dc.drawImageInRect(autumn, new Rect(ax, ay, Math.round(clearingRx * 2), Math.round(clearingRy * 2)));
  }
  if (clearingRx > 0) {
    dc.setFillColor(new Color("#b9873d", 0.24));
    dc.fillEllipse(
      new Rect(
        Math.round(clearingCx - clearingRx),
        Math.round(clearingCy - clearingRy),
        Math.round(clearingRx * 2),
        Math.round(clearingRy * 2)
      )
    );
  }
}

/** Aplica a atmosfera do horário real (manhã, dia, pôr do sol, noite + vaga-lumes) */
function drawAtmosphere(dc, x0, y0, w, h, phase, firePos, lanternPositions, data) {
  if (phase === "morning") {
    dc.setFillColor(new Color("#fef08a", 0.08));
    dc.fillRect(new Rect(x0, y0, w, h));
  } else if (phase === "sunset") {
    dc.setFillColor(new Color("#d97706", 0.17));
    dc.fillRect(new Rect(x0, y0, w, h));
  } else if (phase === "night") {
    dc.setFillColor(new Color("#0a1428", 0.42));
    dc.fillRect(new Rect(x0, y0, w, h));
  }

  // Halo da fogueira (acesa = âmbar quente; brasas = brilho mínimo; escudo = aura esmeralda)
  if (firePos) {
    if (data.protectedToday) {
      drawSoftGlow(dc, firePos.x, firePos.y, phase === "night" ? 54 : 44, "#34d399", 0.65);
      // Anel mágico esmeralda do Dia Livre
      const ring = new Path();
      ring.addEllipse(new Rect(firePos.x - 24, firePos.y - 20, 48, 42));
      dc.addPath(ring);
      dc.setStrokeColor(new Color("#6ee7b7", 0.72));
      dc.setLineWidth(1.5);
      dc.strokePath();
    } else if (data.studiedToday) {
      drawSoftGlow(dc, firePos.x, firePos.y, phase === "night" ? 56 : 42, "#fb923c", phase === "night" ? 0.72 : 0.45);
      drawSoftGlow(dc, firePos.x, firePos.y - 3, 20, "#fde047", 0.55);
    } else {
      drawSoftGlow(dc, firePos.x, firePos.y + 4, 16, "#ea580c", 0.25);
    }
  }

  // Luz dos lampiões ao pôr do sol e à noite
  if (lanternPositions && lanternPositions.length > 0 && (phase === "sunset" || phase === "night")) {
    const lRadius = phase === "night" ? 36 : 24;
    const lAlpha = phase === "night" ? 0.62 : 0.36;
    for (const lp of lanternPositions) {
      drawSoftGlow(dc, lp.x, lp.y, lRadius, "#fde047", lAlpha);
    }
  }

  // Vaga-lumes dourados à noite
  if (phase === "night") {
    const spots = [
      [0.14, 0.22],
      [0.28, 0.48],
      [0.42, 0.16],
      [0.64, 0.28],
      [0.78, 0.18],
      [0.86, 0.44],
      [0.22, 0.72],
      [0.54, 0.62],
      [0.74, 0.74],
    ];
    for (let i = 0; i < spots.length; i++) {
      const fx = Math.round(x0 + w * spots[i][0]);
      const fy = Math.round(y0 + h * spots[i][1]);
      dc.setFillColor(new Color("#fde047", 0.28));
      dc.fillEllipse(new Rect(fx - 3, fy - 3, 6, 6));
      dc.setFillColor(new Color("#fef9c3", 0.92));
      dc.fillEllipse(new Rect(fx - 1, fy - 1, 2.5, 2.5));
    }
  }

  // Vinheta quente sutil nas bordas para destacar a cena
  const borderPath = new Path();
  borderPath.addRect(new Rect(x0, y0, w, h));
  dc.addPath(borderPath);
  dc.setStrokeColor(new Color("#0a0805", 0.28));
  dc.setLineWidth(6);
  dc.strokePath();
}

/** Painel Warm Glassmorphism (marrom escuro translúcido + borda suave + reflexo superior) */
function drawGlassPanel(dc, x, y, w, h, radius, strong) {
  const panel = new Path();
  panel.addRoundedRect(new Rect(x, y, w, h), radius, radius);
  dc.addPath(panel);
  dc.setFillColor(strong ? PALETTE.glassStrong : PALETTE.glassBg);
  dc.fillPath();

  // Reflexo superior sutil
  const shine = new Path();
  shine.move(new Point(x + radius, y + 1));
  shine.addLine(new Point(x + w - radius, y + 1));
  dc.addPath(shine);
  dc.setStrokeColor(new Color("#fff3d6", 0.15));
  dc.setLineWidth(1);
  dc.strokePath();

  // Borda suave quente
  const stroke = new Path();
  stroke.addRoundedRect(new Rect(x + 0.5, y + 0.5, w - 1, h - 1), radius, radius);
  dc.addPath(stroke);
  dc.setStrokeColor(PALETTE.glassBorder);
  dc.setLineWidth(1);
  dc.strokePath();
}

/** Barra de XP segmentada com o gradiente Arcane Dawn do app */
function drawSegmentedXpBar(dc, x, y, w, h, percent, segments) {
  const count = segments || 10;
  const gap = 2;
  const segW = (w - gap * (count - 1)) / count;
  const filledExact = (Math.max(0, Math.min(100, percent)) / 100) * count;

  for (let i = 0; i < count; i++) {
    const sx = x + i * (segW + gap);
    const bgPath = new Path();
    bgPath.addRoundedRect(new Rect(sx, y, segW, h), h / 2, h / 2);
    dc.addPath(bgPath);
    dc.setFillColor(new Color("#ffffff", 0.13));
    dc.fillPath();

    const segFill = Math.max(0, Math.min(1, filledExact - i));
    if (segFill > 0.04) {
      const colHex = XP_SEGMENT_COLORS[Math.min(XP_SEGMENT_COLORS.length - 1, Math.round((i / (count - 1)) * (XP_SEGMENT_COLORS.length - 1)))];
      const fw = Math.max(2, segW * segFill);
      const fgPath = new Path();
      fgPath.addRoundedRect(new Rect(sx, y, fw, h), h / 2, h / 2);
      dc.addPath(fgPath);
      dc.setFillColor(new Color(colHex));
      dc.fillPath();
    }
  }
}

/** Desenha ícone de fogueira/escudo minimalista em vetor nítido dentro do DrawContext */
function drawStatusGlyph(dc, x, y, size, kind) {
  if (kind === "shield") {
    const p = new Path();
    p.move(new Point(x + size * 0.5, y));
    p.addLine(new Point(x + size, y + size * 0.22));
    p.addLine(new Point(x + size * 0.88, y + size * 0.72));
    p.addLine(new Point(x + size * 0.5, y + size));
    p.addLine(new Point(x + size * 0.12, y + size * 0.72));
    p.addLine(new Point(x, y + size * 0.22));
    p.closeSubpath();
    dc.addPath(p);
    dc.setFillColor(PALETTE.emerald);
    dc.fillPath();
    return;
  }
  if (kind === "flame" || kind === "ember") {
    const p = new Path();
    p.move(new Point(x + size * 0.52, y));
    p.addQuadCurve(new Point(x + size * 0.95, y + size * 0.58), new Point(x + size * 0.9, y + size * 0.22));
    p.addQuadCurve(new Point(x + size * 0.5, y + size), new Point(x + size * 0.9, y + size * 0.94));
    p.addQuadCurve(new Point(x + size * 0.06, y + size * 0.58), new Point(x + size * 0.1, y + size * 0.94));
    p.addQuadCurve(new Point(x + size * 0.52, y), new Point(x + size * 0.15, y + size * 0.25));
    p.closeSubpath();
    dc.addPath(p);
    dc.setFillColor(kind === "flame" ? PALETTE.ember : new Color("#9a3412", 0.85));
    dc.fillPath();
    if (kind === "flame") {
      dc.setFillColor(PALETTE.goldSoft);
      dc.fillEllipse(new Rect(x + size * 0.34, y + size * 0.48, size * 0.32, size * 0.38));
    }
    return;
  }
  if (kind === "book") {
    const left = new Path();
    left.addRoundedRect(new Rect(x, y + size * 0.12, size * 0.46, size * 0.76), 1.5, 1.5);
    dc.addPath(left);
    dc.setFillColor(PALETTE.emerald);
    dc.fillPath();
    const right = new Path();
    right.addRoundedRect(new Rect(x + size * 0.54, y + size * 0.12, size * 0.46, size * 0.76), 1.5, 1.5);
    dc.addPath(right);
    dc.setFillColor(new Color("#6ee7b7"));
    dc.fillPath();
  }
}

/** Desenha o logo discreto do StudyQuest no canto superior esquerdo */
function drawLogoBadge(dc, assets, x, y, size) {
  const pad = 3;
  drawGlassPanel(dc, x, y, size + pad * 2, size + pad * 2, 7, false);
  const logo = assets["logo.png"];
  if (logo) {
    dc.drawImageInRect(logo, new Rect(x + pad, y + pad, size, size));
  }
}

function truncateText(str, maxLen) {
  const clean = String(str || "").trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, Math.max(1, maxLen - 3)).trim() + "...";
}

function formatPtBr(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function drawPill(dc, x, y, w, h, bgColor, borderColor) {
  const p = new Path();
  p.addRoundedRect(new Rect(x, y, w, h), h / 2, h / 2);
  dc.addPath(p);
  dc.setFillColor(bgColor);
  dc.fillPath();
  if (borderColor) {
    const s = new Path();
    s.addRoundedRect(new Rect(x + 0.5, y + 0.5, w - 1, h - 1), h / 2, h / 2);
    dc.addPath(s);
    dc.setStrokeColor(borderColor);
    dc.setLineWidth(1);
    dc.strokePath();
  }
}

function finalizeImageWidget(img) {
  const w = new ListWidget();
  w.url = APP_URL;
  w.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);
  w.setPadding(0, 0, 0, 0);
  w.backgroundImage = img;
  return w;
}

// ============================================================================
// 5. WIDGET SMALL (170x170) — Cena completa + logo + HUD inferior
// ============================================================================

function buildSmallWidget(data, assets, meta) {
  const W = 170;
  const H = 170;
  const dc = createCanvas(W, H);
  const phase = getTimePhase();

  // 1. Terreno e clareira centralizada
  drawMeadowGround(dc, 0, 0, W, H, assets, 88, 72, 62, 44);

  // 2. Vegetação nas bordas
  drawShadow(dc, 12, 54, 16, 6);
  drawSprite2x(dc, assets["pine-tree.png"], -14, -14);
  drawShadow(dc, 160, 56, 18, 6);
  drawSprite2x(dc, assets["autumn-tree.png"], 124, -12);

  // 3. Acampamento (barraca ou cabana) ao fundo esquerdo
  const campImg = data.campStage === "tent" ? assets["tent.png"] : assets["cabin.png"];
  if (campImg) {
    drawShadow(dc, 48, 78, 28, 10);
    drawSprite2x(dc, campImg, 8, data.campStage === "tent" ? 20 : 8);
  }

  // 4. Fogueira (acesa ou brasas) + Avatar sentado no tronco
  const fireImg = data.studiedToday ? assets["campfire-lit.png"] : assets["campfire-embers.png"];
  drawShadow(dc, 74, 96, 14, 5);
  drawSprite2x(dc, fireImg, 57, 62);

  const avatarImg = data.avatar === "female" ? assets["avatar-female.png"] : assets["avatar-male.png"];
  drawShadow(dc, 118, 96, 14, 6);
  drawSprite2x(dc, avatarImg, data.avatar === "female" ? 100 : 96, 50);

  // Gatinho rajadinho no tema feminino
  if (data.avatar === "female" && assets["cat-tabby.png"]) {
    drawShadow(dc, 148, 98, 9, 3);
    drawSprite2x(dc, assets["cat-tabby.png"], 136, 66);
  }

  // 5. Atmosfera do horário real + brilho da fogueira/escudo
  drawAtmosphere(dc, 0, 0, W, H, phase, { x: 74, y: 80 }, [], data);

  // 6. Logo discreto no canto superior esquerdo
  drawLogoBadge(dc, assets, 10, 10, 18);

  // Badge de escudo no canto superior direito quando ativo
  if (data.protectedToday && assets["shield.png"]) {
    drawGlassPanel(dc, W - 34, 10, 24, 24, 7, false);
    drawSprite2x(dc, assets["shield.png"], W - 30, 14);
  }

  // 7. Painel inferior Warm Glass: Nível, Barra de XP segmentada e Sequência
  const px = 9;
  const py = 108;
  const pw = W - 18;
  const ph = 53;
  drawGlassPanel(dc, px, py, pw, ph, 12, true);

  // Linha superior do painel: Nv.X à esquerda + Sequência à direita
  dc.setFont(Font.boldRoundedSystemFont(13));
  dc.setTextColor(PALETTE.textPrimary);
  dc.setTextAlignedLeft();
  dc.drawTextInRect("Nv." + data.level, new Rect(px + 9, py + 7, 56, 16));

  // Pílula de sequência / escudo
  const pillW = 54;
  const pillX = px + pw - pillW - 8;
  drawPill(
    dc,
    pillX,
    py + 6,
    pillW,
    17,
    data.protectedToday ? PALETTE.emeraldDark : data.studiedToday ? PALETTE.streakBg : PALETTE.riskBg,
    data.protectedToday ? new Color("#34d399", 0.5) : new Color("#fb923c", 0.45)
  );
  drawStatusGlyph(
    dc,
    pillX + 7,
    py + 9.5,
    10,
    data.protectedToday ? "shield" : data.studiedToday ? "flame" : "ember"
  );
  dc.setFont(Font.boldMonospacedSystemFont(10.5));
  dc.setTextColor(PALETTE.textPrimary);
  dc.setTextAlignedRight();
  dc.drawTextInRect(data.streakCount + "d", new Rect(pillX + 18, py + 8, pillW - 24, 14));

  // Barra de XP segmentada Arcane Dawn
  drawSegmentedXpBar(dc, px + 9, py + 28, pw - 18, 6, data.xpPercent, 10);

  // Rodapé do painel: XP ou aviso de cache
  dc.setFont(Font.boldMonospacedSystemFont(9));
  dc.setTextColor(meta.fromCache ? PALETTE.gold : PALETTE.textMuted);
  dc.setTextAlignedLeft();
  const subTxt = meta.fromCache
    ? "atualizado ha " + meta.cacheAgeMin + " min"
    : formatPtBr(data.xpIntoLevel) + "/" + formatPtBr(data.xpForNext) + " XP";
  dc.drawTextInRect(subTxt, new Rect(px + 9, py + 38, pw - 18, 12));

  return finalizeImageWidget(dc.getImage());
}

// ============================================================================
// 6. WIDGET MEDIUM (360x170) — Cena à esquerda + Painel HUD à direita
// ============================================================================

function buildMediumWidget(data, assets, meta) {
  const W = 360;
  const H = 170;
  const dc = createCanvas(W, H);
  const phase = getTimePhase();

  // 1. Terreno completo cobrindo todo o fundo (cena viva atrás do vidro)
  drawMeadowGround(dc, 0, 0, W, H, assets, 76, 102, 66, 48);

  // 2. Cenário à esquerda (acampamento, árvores, cerca, lampião, fogueira, avatar)
  drawShadow(dc, 12, 66, 16, 6);
  drawSprite2x(dc, assets["pine-tree.png"], -14, -4);
  drawShadow(dc, 146, 56, 16, 6);
  drawSprite2x(dc, assets["autumn-tree.png"], 114, -14);

  const campImg = data.campStage === "tent" ? assets["tent.png"] : assets["cabin.png"];
  if (campImg) {
    drawShadow(dc, 56, 86, 28, 10);
    drawSprite2x(dc, campImg, 16, data.campStage === "tent" ? 28 : 16);
  }

  if (assets["lantern.png"]) {
    drawShadow(dc, 126, 98, 7, 3);
    drawSprite2x(dc, assets["lantern.png"], 115, 50);
  }

  const fireImg = data.studiedToday ? assets["campfire-lit.png"] : assets["campfire-embers.png"];
  drawShadow(dc, 56, 134, 14, 5);
  drawSprite2x(dc, fireImg, 39, 100);

  const avatarImg = data.avatar === "female" ? assets["avatar-female.png"] : assets["avatar-male.png"];
  drawShadow(dc, 102, 136, 15, 6);
  drawSprite2x(dc, avatarImg, data.avatar === "female" ? 84 : 80, 90);

  if (data.avatar === "female" && assets["cat-tabby.png"]) {
    drawShadow(dc, 136, 146, 9, 3);
    drawSprite2x(dc, assets["cat-tabby.png"], 124, 114);
  }

  // 3. Atmosfera dia/noite + halos de luz
  drawAtmosphere(
    dc,
    0,
    0,
    W,
    H,
    phase,
    { x: 56, y: 118 },
    [{ x: 126, y: 62 }],
    data
  );

  // 4. Logo discreto no canto superior esquerdo
  drawLogoBadge(dc, assets, 10, 10, 18);

  // 5. Painel HUD direito em Warm Glassmorphism
  const px = 152;
  const py = 10;
  const pw = W - px - 10;
  const ph = H - 20;
  drawGlassPanel(dc, px, py, pw, ph, 14, true);

  // Nome da trilha
  dc.setFont(Font.boldRoundedSystemFont(10.5));
  dc.setTextColor(PALETTE.gold);
  dc.setTextAlignedLeft();
  dc.drawTextInRect(truncateText(data.campaignTitle, 28), new Rect(px + 11, py + 9, pw - 22, 13));

  // Nível + Título do nível
  dc.setFont(Font.boldRoundedSystemFont(13.5));
  dc.setTextColor(PALETTE.textPrimary);
  dc.drawTextInRect(
    truncateText("Nv." + data.level + " · " + data.levelTitle, 26),
    new Rect(px + 11, py + 23, pw - 22, 17)
  );

  // Barra de XP segmentada + leitura numérica
  drawSegmentedXpBar(dc, px + 11, py + 45, pw - 22, 7, data.xpPercent, 10);

  dc.setFont(Font.boldMonospacedSystemFont(9.5));
  dc.setTextColor(PALETTE.textMuted);
  dc.setTextAlignedLeft();
  dc.drawTextInRect(
    formatPtBr(data.xpIntoLevel) + "/" + formatPtBr(data.xpForNext) + " XP",
    new Rect(px + 11, py + 55, 110, 12)
  );
  dc.setTextAlignedRight();
  dc.setTextColor(meta.fromCache ? PALETTE.gold : PALETTE.emerald);
  dc.drawTextInRect(
    meta.fromCache ? "ha " + meta.cacheAgeMin + " min" : data.xpPercent + "%",
    new Rect(px + pw - 74, py + 55, 63, 12)
  );

  // 3 Estatísticas em chips (Ouro, Sequência, Aulas)
  const chipY = py + 72;
  const chipH = 34;
  const chipGap = 5;
  const chipW = Math.floor((pw - 22 - chipGap * 2) / 3);

  // Chip 1: Ouro
  const c1x = px + 11;
  drawGlassPanel(dc, c1x, chipY, chipW, chipH, 9, false);
  if (assets["coin.png"]) {
    dc.drawImageInRect(assets["coin.png"], new Rect(c1x + 6, chipY + 5, 11, 11));
  }
  dc.setFont(Font.boldRoundedSystemFont(8.5));
  dc.setTextColor(PALETTE.textMuted);
  dc.setTextAlignedLeft();
  dc.drawTextInRect("Ouro", new Rect(c1x + 20, chipY + 5, chipW - 22, 11));
  dc.setFont(Font.boldMonospacedSystemFont(11));
  dc.setTextColor(PALETTE.gold);
  dc.drawTextInRect(formatPtBr(data.gold), new Rect(c1x + 7, chipY + 18, chipW - 10, 14));

  // Chip 2: Sequência / Escudo
  const c2x = c1x + chipW + chipGap;
  drawGlassPanel(dc, c2x, chipY, chipW, chipH, 9, false);
  drawStatusGlyph(
    dc,
    c2x + 6,
    chipY + 6,
    10,
    data.protectedToday ? "shield" : data.studiedToday ? "flame" : "ember"
  );
  dc.setFont(Font.boldRoundedSystemFont(8.5));
  dc.setTextColor(PALETTE.textMuted);
  dc.drawTextInRect(data.protectedToday ? "Escudo" : "Fogo", new Rect(c2x + 19, chipY + 5, chipW - 21, 11));
  dc.setFont(Font.boldMonospacedSystemFont(11));
  dc.setTextColor(data.protectedToday ? PALETTE.emerald : PALETTE.ember);
  dc.drawTextInRect(data.streakCount + "d", new Rect(c2x + 7, chipY + 18, chipW - 10, 14));

  // Chip 3: Aulas
  const c3x = c2x + chipW + chipGap;
  drawGlassPanel(dc, c3x, chipY, chipW, chipH, 9, false);
  drawStatusGlyph(dc, c3x + 6, chipY + 6, 10, "book");
  dc.setFont(Font.boldRoundedSystemFont(8.5));
  dc.setTextColor(PALETTE.textMuted);
  dc.drawTextInRect("Aulas", new Rect(c3x + 19, chipY + 5, chipW - 21, 11));
  dc.setFont(Font.boldMonospacedSystemFont(10.5));
  dc.setTextColor(PALETTE.textPrimary);
  dc.drawTextInRect(data.completedLessons + "/" + data.totalLessons, new Rect(c3x + 7, chipY + 18, chipW - 10, 14));

  // Rodapé: Aula atual em 1 linha com badge de plataforma
  const rowY = py + 114;
  drawGlassPanel(dc, px + 11, rowY, pw - 22, 26, 9, false);
  const lesson = data.currentLesson;
  if (lesson) {
    const pStyle = PLATFORM_STYLE[lesson.platform] || PLATFORM_STYLE.OUTRO;
    const badgeW = 38;
    drawPill(dc, px + 16, rowY + 5, badgeW, 16, new Color(pStyle.bg), null);
    dc.setFont(Font.boldRoundedSystemFont(8.5));
    dc.setTextColor(new Color(pStyle.fg));
    dc.setTextAlignedCenter();
    dc.drawTextInRect(pStyle.label, new Rect(px + 16, rowY + 7.5, badgeW, 12));

    dc.setFont(Font.boldRoundedSystemFont(10.5));
    dc.setTextColor(PALETTE.textPrimary);
    dc.setTextAlignedLeft();
    dc.drawTextInRect(truncateText(lesson.title, 22), new Rect(px + 59, rowY + 6.5, pw - 74, 14));
  } else {
    dc.setFont(Font.boldRoundedSystemFont(10.5));
    dc.setTextColor(PALETTE.emerald);
    dc.setTextAlignedLeft();
    dc.drawTextInRect("Trilha concluida! Crie novas aulas", new Rect(px + 18, rowY + 6.5, pw - 36, 14));
  }

  return finalizeImageWidget(dc.getImage());
}

// ============================================================================
// 7. WIDGET LARGE (360x360) — Vale panorâmico + paradas + HUD + Meta da Loja
// ============================================================================

function buildLargeWidget(data, assets, meta) {
  const W = 360;
  const H = 360;
  const sceneH = 192;
  const dc = createCanvas(W, H);
  const phase = getTimePhase();

  // 1. Terreno completo (topo panorâmico + base atrás do HUD)
  drawMeadowGround(dc, 0, 0, W, H, assets, 88, 108, 72, 52);

  // 2. Estrada sinuosa de pedras na metade direita da cena superior com as próximas paradas
  const stops = data.upcomingStops.length > 0
    ? data.upcomingStops.slice(0, 4)
    : [{ title: data.nextRegionTitle || "Inicio", topic: data.nextRegionTitle || "Trilha", completed: data.completedLessons, total: data.totalLessons, isComplete: false, isCurrent: true }];

  const roadPts = [
    new Point(176, 184),
    new Point(206, 134),
    new Point(256, 98),
    new Point(304, 58),
  ];

  // Traçado da estrada de pedras (borda escura + terra + pedra)
  const roadPath = new Path();
  roadPath.move(new Point(162, 198));
  roadPath.addCurve(roadPts[1], new Point(182, 166), new Point(192, 148));
  roadPath.addCurve(roadPts[2], new Point(224, 118), new Point(240, 108));
  roadPath.addCurve(new Point(328, 22), new Point(280, 82), new Point(306, 52));

  dc.addPath(roadPath);
  dc.setStrokeColor(new Color("#261e14", 0.65));
  dc.setLineWidth(30);
  dc.strokePath();

  dc.addPath(roadPath);
  dc.setStrokeColor(new Color("#6e5539"));
  dc.setLineWidth(25);
  dc.strokePath();

  dc.addPath(roadPath);
  dc.setStrokeColor(new Color("#9e9485"));
  dc.setLineWidth(20);
  dc.strokePath();

  // Pedrinhas sutis ao longo do caminho
  const cobble = assets["cobblestone.png"];
  if (cobble) {
    for (let i = 0; i < roadPts.length; i++) {
      dc.drawImageInRect(cobble, new Rect(roadPts[i].x - 10, roadPts[i].y - 10, 20, 20));
    }
  }

  // 3. Vegetação, cercas, placa, lampiões e acampamento
  drawShadow(dc, 18, 60, 18, 6);
  drawSprite2x(dc, assets["pine-tree.png"], -10, -10);
  drawShadow(dc, 152, 54, 18, 6);
  drawSprite2x(dc, assets["autumn-tree.png"], 120, -14);
  drawShadow(dc, 344, 138, 18, 6);
  drawSprite2x(dc, assets["pine-tree.png"], 318, 68);
  drawShadow(dc, 224, 38, 16, 6);
  drawSprite2x(dc, assets["autumn-tree.png"], 194, -28);

  if (assets["fence-bush.png"]) {
    drawShadow(dc, 38, 164, 22, 6);
    drawSprite2x(dc, assets["fence-bush.png"], 8, 132);
  }

  if (assets["signpost.png"]) {
    drawShadow(dc, 124, 88, 11, 4);
    drawSprite2x(dc, assets["signpost.png"], 108, 52);
  }

  // Acampamento (barraca ou cabana)
  const campImg = data.campStage === "tent" ? assets["tent.png"] : assets["cabin.png"];
  if (campImg) {
    drawShadow(dc, 62, 92, 30, 10);
    drawSprite2x(dc, campImg, 22, data.campStage === "tent" ? 34 : 22);
  }

  // Dois lampiões iluminando o acampamento e a trilha
  const lanternCoords = [];
  if (assets["lantern.png"]) {
    drawShadow(dc, 148, 118, 7, 3);
    drawSprite2x(dc, assets["lantern.png"], 137, 70);
    lanternCoords.push({ x: 148, y: 82 });

    drawShadow(dc, 286, 136, 7, 3);
    drawSprite2x(dc, assets["lantern.png"], 275, 88);
    lanternCoords.push({ x: 286, y: 100 });
  }

  // Fogueira + Avatar + Gatinhos (tema feminino)
  const fireImg = data.studiedToday ? assets["campfire-lit.png"] : assets["campfire-embers.png"];
  drawShadow(dc, 72, 138, 14, 5);
  drawSprite2x(dc, fireImg, 55, 104);

  const avatarImg = data.avatar === "female" ? assets["avatar-female.png"] : assets["avatar-male.png"];
  drawShadow(dc, 116, 140, 15, 6);
  drawSprite2x(dc, avatarImg, data.avatar === "female" ? 98 : 94, 94);

  if (data.avatar === "female") {
    if (assets["cat-tabby.png"]) {
      drawShadow(dc, 154, 154, 9, 3);
      drawSprite2x(dc, assets["cat-tabby.png"], 142, 122);
    }
    if (assets["cat-black.png"]) {
      drawShadow(dc, 240, 148, 9, 3);
      drawSprite2x(dc, assets["cat-black.png"], 227, 116);
    }
  }

  // Medalhões das próximas paradas ao longo do caminho
  for (let i = 0; i < stops.length && i < roadPts.length; i++) {
    const st = stops[i];
    const pt = roadPts[i];
    if (st.isCurrent) {
      drawSoftGlow(dc, pt.x, pt.y, 20, "#fde047", 0.72);
    }
    const r = st.isCurrent ? 11 : 9;
    dc.setFillColor(new Color("#1a130d"));
    dc.fillEllipse(new Rect(pt.x - r - 2, pt.y - r - 2, (r + 2) * 2, (r + 2) * 2));
    dc.setFillColor(
      st.isComplete ? PALETTE.emerald : st.isCurrent ? PALETTE.gold : new Color("#574c41")
    );
    dc.fillEllipse(new Rect(pt.x - r, pt.y - r, r * 2, r * 2));
    dc.setFillColor(new Color("#1f1710"));
    dc.fillEllipse(new Rect(pt.x - r + 3, pt.y - r + 3, (r - 3) * 2, (r - 3) * 2));

    // Etiqueta discreta na parada atual
    if (st.isCurrent) {
      const lbl = truncateText(st.topic, 16);
      const lx = Math.min(W - 108, Math.max(166, pt.x - 42));
      const ly = Math.max(10, pt.y - 28);
      drawGlassPanel(dc, lx, ly, 98, 16, 6, true);
      dc.setFont(Font.boldRoundedSystemFont(8.5));
      dc.setTextColor(PALETTE.goldSoft);
      dc.setTextAlignedCenter();
      dc.drawTextInRect(lbl, new Rect(lx + 4, ly + 2.5, 90, 12));
    }
  }

  // 4. Atmosfera dia/noite + vaga-lumes + brilho da fogueira/lampiões
  drawAtmosphere(dc, 0, 0, W, H, phase, { x: 72, y: 122 }, lanternCoords, data);

  // 5. Logo discreto + tag de amigos estudando hoje no topo
  drawLogoBadge(dc, assets, 10, 10, 20);

  if (data.friendsStudyingToday > 0) {
    const fLabel =
      data.friendsStudyingToday + (data.friendsStudyingToday === 1 ? " amigo hoje" : " amigos hoje");
    drawGlassPanel(dc, W - 96, 10, 86, 22, 8, false);
    dc.setFont(Font.boldRoundedSystemFont(9.5));
    dc.setTextColor(PALETTE.emerald);
    dc.setTextAlignedCenter();
    dc.drawTextInRect(fLabel, new Rect(W - 92, 15, 78, 13));
  }

  // 6. Painel HUD Inferior (Warm Glassmorphism)
  const px = 10;
  const py = sceneH - 6;
  const pw = W - 20;
  const ph = H - py - 10;
  drawGlassPanel(dc, px, py, pw, ph, 16, true);

  // Cabeçalho: Trilha + Nível/Título
  dc.setFont(Font.boldRoundedSystemFont(10.5));
  dc.setTextColor(PALETTE.gold);
  dc.setTextAlignedLeft();
  dc.drawTextInRect(truncateText(data.campaignTitle, 44), new Rect(px + 13, py + 10, pw - 26, 13));

  dc.setFont(Font.boldRoundedSystemFont(15));
  dc.setTextColor(PALETTE.textPrimary);
  dc.drawTextInRect(
    truncateText("Nv." + data.level + " · " + data.levelTitle, 36),
    new Rect(px + 13, py + 24, pw - 96, 18)
  );

  // XP alinhado à direita
  dc.setFont(Font.boldMonospacedSystemFont(10));
  dc.setTextColor(PALETTE.textSecondary);
  dc.setTextAlignedRight();
  dc.drawTextInRect(
    formatPtBr(data.xpIntoLevel) + "/" + formatPtBr(data.xpForNext) + " XP",
    new Rect(px + pw - 108, py + 28, 95, 13)
  );

  // Barra de XP segmentada Arcane Dawn
  drawSegmentedXpBar(dc, px + 13, py + 47, pw - 26, 8, data.xpPercent, 14);

  // Linha de 3 estatísticas (Ouro, Sequência/Escudo, Aulas)
  const statY = py + 62;
  const statH = 30;
  const statGap = 7;
  const statW = Math.floor((pw - 26 - statGap * 2) / 3);

  // Stat 1: Ouro
  const s1x = px + 13;
  drawGlassPanel(dc, s1x, statY, statW, statH, 10, false);
  if (assets["coin.png"]) {
    dc.drawImageInRect(assets["coin.png"], new Rect(s1x + 8, statY + 8, 14, 14));
  }
  dc.setFont(Font.boldMonospacedSystemFont(12));
  dc.setTextColor(PALETTE.gold);
  dc.setTextAlignedLeft();
  dc.drawTextInRect(formatPtBr(data.gold) + " Ouro", new Rect(s1x + 26, statY + 8, statW - 30, 15));

  // Stat 2: Sequência / Escudo
  const s2x = s1x + statW + statGap;
  drawGlassPanel(dc, s2x, statY, statW, statH, 10, false);
  drawStatusGlyph(
    dc,
    s2x + 8,
    statY + 9,
    12,
    data.protectedToday ? "shield" : data.studiedToday ? "flame" : "ember"
  );
  dc.setFont(Font.boldMonospacedSystemFont(11.5));
  dc.setTextColor(data.protectedToday ? PALETTE.emerald : PALETTE.ember);
  dc.drawTextInRect(
    data.protectedToday ? "Escudo " + data.streakCount + "d" : data.streakCount + " dias",
    new Rect(s2x + 24, statY + 8, statW - 28, 15)
  );

  // Stat 3: Aulas
  const s3x = s2x + statW + statGap;
  drawGlassPanel(dc, s3x, statY, statW, statH, 10, false);
  drawStatusGlyph(dc, s3x + 8, statY + 9, 12, "book");
  dc.setFont(Font.boldMonospacedSystemFont(11.5));
  dc.setTextColor(PALETTE.textPrimary);
  dc.drawTextInRect(
    data.completedLessons + "/" + data.totalLessons + " aulas",
    new Rect(s3x + 24, statY + 8, statW - 28, 15)
  );

  // Aula atual em destaque
  const lesY = py + 99;
  drawGlassPanel(dc, px + 13, lesY, pw - 26, 26, 9, false);
  if (data.currentLesson) {
    const pStyle = PLATFORM_STYLE[data.currentLesson.platform] || PLATFORM_STYLE.OUTRO;
    drawPill(dc, px + 19, lesY + 5, 44, 16, new Color(pStyle.bg), null);
    dc.setFont(Font.boldRoundedSystemFont(9));
    dc.setTextColor(new Color(pStyle.fg));
    dc.setTextAlignedCenter();
    dc.drawTextInRect(pStyle.label, new Rect(px + 19, lesY + 7.5, 44, 12));

    dc.setFont(Font.boldRoundedSystemFont(11));
    dc.setTextColor(PALETTE.textPrimary);
    dc.setTextAlignedLeft();
    dc.drawTextInRect(
      truncateText(data.currentLesson.title, 38),
      new Rect(px + 68, lesY + 6.5, pw - 86, 14)
    );
  } else {
    dc.setFont(Font.boldRoundedSystemFont(11));
    dc.setTextColor(PALETTE.emerald);
    dc.setTextAlignedLeft();
    dc.drawTextInRect("Trilha concluida! Crie novas paradas no Grimorio", new Rect(px + 20, lesY + 6.5, pw - 40, 14));
  }

  // Barra de Meta da Taverna ("Faltam X de ouro para [recompensa]")
  const rewY = py + 132;
  const rew = data.nextReward;
  const rewText = rew
    ? rew.missing > 0
      ? "Faltam " + formatPtBr(rew.missing) + " de ouro para " + truncateText(rew.title, 24)
      : "Pronto para resgatar: " + truncateText(rew.title, 26)
    : "Cadastre recompensas na Taverna";

  dc.setFont(Font.boldRoundedSystemFont(10));
  dc.setTextColor(rew && rew.missing === 0 ? PALETTE.emerald : PALETTE.textSecondary);
  dc.setTextAlignedLeft();
  dc.drawTextInRect(rewText, new Rect(px + 13, rewY, pw - 78, 13));

  if (meta.fromCache) {
    dc.setFont(Font.boldMonospacedSystemFont(8.5));
    dc.setTextColor(PALETTE.gold);
    dc.setTextAlignedRight();
    dc.drawTextInRect("ha " + meta.cacheAgeMin + " min", new Rect(px + pw - 74, rewY + 1, 61, 12));
  } else if (rew) {
    dc.setFont(Font.boldMonospacedSystemFont(9.5));
    dc.setTextColor(PALETTE.gold);
    dc.setTextAlignedRight();
    dc.drawTextInRect(formatPtBr(data.gold) + "/" + formatPtBr(rew.cost), new Rect(px + pw - 78, rewY, 65, 13));
  }

  const rewBarY = rewY + 16;
  const rewBarW = pw - 26;
  const rewBg = new Path();
  rewBg.addRoundedRect(new Rect(px + 13, rewBarY, rewBarW, 6), 3, 3);
  dc.addPath(rewBg);
  dc.setFillColor(new Color("#ffffff", 0.12));
  dc.fillPath();

  const rewPct = rew && rew.cost > 0 ? Math.min(1, data.gold / rew.cost) : 0;
  if (rewPct > 0.02) {
    const rewFg = new Path();
    rewFg.addRoundedRect(new Rect(px + 13, rewBarY, Math.max(8, rewBarW * rewPct), 6), 3, 3);
    dc.addPath(rewFg);
    dc.setFillColor(rewPct >= 1 ? PALETTE.emerald : PALETTE.gold);
    dc.fillPath();
  }

  return finalizeImageWidget(dc.getImage());
}

// ============================================================================
// 8. WIDGETS DE TELA DE BLOQUEIO (iOS 16+ — Accessory Rectangular, Circular, Inline)
// ============================================================================

function buildAccessoryRectangular(data, meta) {
  const w = new ListWidget();
  w.url = APP_URL;
  w.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);
  w.setPadding(2, 2, 2, 2);

  // Linha 1: Nível + Título
  const titleTxt = w.addText("Nv." + data.level + " · " + truncateText(data.levelTitle, 18));
  titleTxt.font = Font.boldRoundedSystemFont(12);
  titleTxt.lineLimit = 1;

  w.addSpacer(3);

  // Linha 2: Barra de XP segmentada (DrawContext transparente para combinar com a Tela de Bloqueio)
  const barW = 148;
  const barH = 7;
  const dc = new DrawContext();
  dc.size = new Size(barW, barH);
  dc.opaque = false;
  dc.respectScreenScale = true;
  const segs = 10;
  const gap = 2;
  const sw = (barW - gap * (segs - 1)) / segs;
  const filled = (data.xpPercent / 100) * segs;
  for (let i = 0; i < segs; i++) {
    const sx = i * (sw + gap);
    const p = new Path();
    p.addRoundedRect(new Rect(sx, 0, sw, barH), 3, 3);
    dc.addPath(p);
    dc.setFillColor(new Color("#ffffff", i < filled ? 0.95 : 0.25));
    dc.fillPath();
  }
  const barImg = w.addImage(dc.getImage());
  barImg.imageSize = new Size(barW, barH);

  w.addSpacer(3);

  // Linha 3: SF Symbol (fogo/escudo) + Sequência + XP/cache
  const row = w.addStack();
  row.centerAlignContent();
  const symName = data.protectedToday ? "shield.fill" : data.studiedToday ? "flame.fill" : "flame";
  const sym = SFSymbol.named(symName);
  if (sym) {
    sym.applyFont(Font.boldSystemFont(11));
    const icon = row.addImage(sym.image);
    icon.imageSize = new Size(11, 11);
    row.addSpacer(4);
  }
  const info = row.addText(
    data.streakCount + "d · " + (meta.fromCache ? "ha " + meta.cacheAgeMin + "m" : data.xpPercent + "% XP")
  );
  info.font = Font.boldMonospacedSystemFont(10.5);
  info.lineLimit = 1;

  return w;
}

function buildAccessoryCircular(data) {
  const w = new ListWidget();
  w.url = APP_URL;
  w.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);
  w.setPadding(0, 0, 0, 0);

  const S = 64;
  const dc = new DrawContext();
  dc.size = new Size(S, S);
  dc.opaque = false;
  dc.respectScreenScale = true;

  const cx = S / 2;
  const cy = S / 2;
  const r = 26;
  const strokeW = 5;

  // Trilha do anel completo
  const track = new Path();
  track.addEllipse(new Rect(cx - r, cy - r, r * 2, r * 2));
  dc.addPath(track);
  dc.setStrokeColor(new Color("#ffffff", 0.24));
  dc.setLineWidth(strokeW);
  dc.strokePath();

  // Arco de progresso de XP desenhado por segmentos suaves a partir do topo (-90 graus)
  const pct = Math.max(0.03, Math.min(1, data.xpPercent / 100));
  const steps = Math.max(4, Math.round(48 * pct));
  const arc = new Path();
  for (let i = 0; i <= steps; i++) {
    const angle = -Math.PI / 2 + (i / steps) * (Math.PI * 2 * pct);
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) arc.move(new Point(px, py));
    else arc.addLine(new Point(px, py));
  }
  dc.addPath(arc);
  dc.setStrokeColor(new Color("#ffffff", 0.98));
  dc.setLineWidth(strokeW);
  dc.strokePath();

  // Número do nível centralizado
  dc.setFont(Font.boldMonospacedSystemFont(18));
  dc.setTextColor(Color.white());
  dc.setTextAlignedCenter();
  dc.drawTextInRect(String(data.level), new Rect(6, 16, S - 12, 22));

  dc.setFont(Font.boldRoundedSystemFont(8));
  dc.setTextColor(new Color("#ffffff", 0.78));
  dc.drawTextInRect("NIVEL", new Rect(6, 38, S - 12, 12));

  const img = w.addImage(dc.getImage());
  img.imageSize = new Size(S, S);
  return w;
}

function buildAccessoryInline(data) {
  const w = new ListWidget();
  w.url = APP_URL;
  w.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);

  const symName = data.protectedToday ? "shield.fill" : data.studiedToday ? "flame.fill" : "flame";
  const sym = SFSymbol.named(symName);
  if (sym) {
    sym.applyFont(Font.boldSystemFont(12));
    const icon = w.addImage(sym.image);
    icon.imageSize = new Size(12, 12);
  }

  const label = w.addText("Nv." + data.level + " · " + data.streakCount + "d · " + formatPtBr(data.gold) + " Ouro");
  label.font = Font.boldRoundedSystemFont(12);
  return w;
}

// ============================================================================
// 9. CARTÃO DE ERRO / TOKEN INVÁLIDO (sem emojis, instrução clara)
// ============================================================================

function buildStatusCard(title, message, family) {
  const isAccessory =
    family === "accessoryRectangular" ||
    family === "accessoryCircular" ||
    family === "accessoryInline";

  const w = new ListWidget();
  w.url = APP_URL;
  w.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);

  if (isAccessory) {
    const t = w.addText(title);
    t.font = Font.boldRoundedSystemFont(11);
    t.lineLimit = 2;
    return w;
  }

  w.setPadding(14, 14, 14, 14);
  const grad = new LinearGradient();
  grad.colors = [new Color("#241b14"), new Color("#120e0b")];
  grad.locations = [0, 1];
  grad.startPoint = new Point(0, 0);
  grad.endPoint = new Point(1, 1);
  w.backgroundGradient = grad;

  const top = w.addStack();
  top.centerAlignContent();
  const sym = SFSymbol.named("exclamationmark.triangle.fill");
  if (sym) {
    sym.applyFont(Font.boldSystemFont(14));
    const icon = top.addImage(sym.image);
    icon.imageSize = new Size(14, 14);
    icon.tintColor = PALETTE.gold;
    top.addSpacer(6);
  }
  const head = top.addText(title);
  head.font = Font.boldRoundedSystemFont(14);
  head.textColor = PALETTE.gold;

  w.addSpacer(8);
  const body = w.addText(message);
  body.font = Font.boldRoundedSystemFont(11.5);
  body.textColor = PALETTE.textSecondary;
  body.lineLimit = 5;

  return w;
}

// ============================================================================
// 10. ORQUESTRADOR PRINCIPAL & MENU DE PRÉ-VISUALIZAÇÃO
// ============================================================================

async function renderForFamily(family, result) {
  if (result.status === "missing_token") {
    return buildStatusCard(
      "Token ausente",
      "Abra o StudyQuest -> Sino -> Widget do iPhone, copie seu token e cole em Parameter (Editar Widget).",
      family
    );
  }
  if (result.status === "invalid_token") {
    return buildStatusCard(
      "Token invalido",
      "Abra o StudyQuest -> Sino -> Widget do iPhone, gere/copie o token atual e cole em Parameter (Editar Widget).",
      family
    );
  }
  if (result.status !== "ok" || !result.data) {
    return buildStatusCard(
      "Sem conexao",
      "Nao foi possivel consultar o StudyQuest agora. Tente novamente em instantes.",
      family
    );
  }

  const data = result.data;
  const meta = { fromCache: result.fromCache, cacheAgeMin: result.cacheAgeMin };

  if (family === "accessoryRectangular") return buildAccessoryRectangular(data, meta);
  if (family === "accessoryCircular") return buildAccessoryCircular(data);
  if (family === "accessoryInline") return buildAccessoryInline(data);

  const assets = await loadAssetsForFamily(family, data);
  if (family === "small") return buildSmallWidget(data, assets, meta);
  if (family === "large") return buildLargeWidget(data, assets, meta);
  return buildMediumWidget(data, assets, meta);
}

async function main() {
  let token = await resolveToken();

  if (config.runsInWidget) {
    const family = config.widgetFamily || "medium";
    const result = await fetchSnapshot(token);
    const widget = await renderForFamily(family, result);
    Script.setWidget(widget);
    Script.complete();
    return;
  }

  // Execução dentro do app Scriptable: menu interativo para testar todos os tamanhos
  const menu = new Alert();
  menu.title = "StudyQuest — Pre-visualizar Widget";
  menu.message = token
    ? "Escolha o formato do widget para testar com seus dados reais:"
    : "Nenhum token salvo ainda. Configure seu token para testar.";
  menu.addAction("Small (Tela de Inicio)");
  menu.addAction("Medium (Tela de Inicio)");
  menu.addAction("Large (Tela de Inicio)");
  menu.addAction("Tela de Bloqueio — Retangular");
  menu.addAction("Tela de Bloqueio — Circular");
  menu.addAction("Tela de Bloqueio — Inline");
  menu.addAction("Trocar Token Salvo");
  menu.addAction("Limpar Cache de Assets");
  menu.addCancelAction("Fechar");

  const choice = await menu.presentSheet();
  if (choice === -1) {
    Script.complete();
    return;
  }

  if (choice === 6) {
    token = await promptForToken(token);
    Script.complete();
    return;
  }

  if (choice === 7) {
    clearAssetsCache();
    const ok = new Alert();
    ok.title = "Cache limpo";
    ok.message = "Os sprites pixel-art serao baixados novamente na proxima exibicao.";
    ok.addAction("OK");
    await ok.presentAlert();
    Script.complete();
    return;
  }

  const families = [
    "small",
    "medium",
    "large",
    "accessoryRectangular",
    "accessoryCircular",
    "accessoryInline",
  ];
  const chosenFamily = families[choice] || "medium";
  const result = await fetchSnapshot(token);
  const widget = await renderForFamily(chosenFamily, result);

  if (chosenFamily === "small") await widget.presentSmall();
  else if (chosenFamily === "medium") await widget.presentMedium();
  else if (chosenFamily === "large") await widget.presentLarge();
  else if (chosenFamily === "accessoryRectangular") await widget.presentAccessoryRectangular();
  else if (chosenFamily === "accessoryCircular") await widget.presentAccessoryCircular();
  else if (chosenFamily === "accessoryInline") await widget.presentAccessoryInline();

  Script.complete();
}

await main();
