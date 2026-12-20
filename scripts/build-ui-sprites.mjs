// Gera spritesheets PNG pixel-perfect (32x32 medalhões, emblemas técnicos e moedas animadas)
// usando apenas zlib nativo do Node.js -> grava public/assets/map/sprites-emblems.png
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([lenBuf, body, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // Filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, pngChunk("IHDR", ihdr), pngChunk("IDAT", idat), pngChunk("IEND", Buffer.alloc(0))]);
}

function hexToRgba(hex) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const a = clean.length === 8 ? parseInt(clean.slice(6, 8), 16) : 255;
  return [r, g, b, a];
}

class PixelSurface {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.buf = Buffer.alloc(w * h * 4, 0);
  }
  pset(x, y, hex) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    const [r, g, b, a] = typeof hex === "string" ? hexToRgba(hex) : hex;
    const o = (iy * this.w + ix) * 4;
    this.buf[o] = r;
    this.buf[o + 1] = g;
    this.buf[o + 2] = b;
    this.buf[o + 3] = a;
  }
  rect(x, y, w, h, hex) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.pset(x + dx, y + dy, hex);
      }
    }
  }
  circle(cx, cy, r, hex) {
    for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++) {
      for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
        if (Math.hypot(x - cx, y - cy) <= r) this.pset(x, y, hex);
      }
    }
  }
  ring(cx, cy, rInner, rOuter, hex) {
    for (let y = Math.floor(cy - rOuter - 1); y <= Math.ceil(cy + rOuter + 1); y++) {
      for (let x = Math.floor(cx - rOuter - 1); x <= Math.ceil(cx + rOuter + 1); x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d >= rInner && d <= rOuter) this.pset(x, y, hex);
      }
    }
  }
  drawPattern(ox, oy, lines, palette) {
    lines.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch !== "." && palette[ch]) {
          this.pset(ox + x, oy + y, palette[ch]);
        }
      }
    });
  }
}

// Atlas layout (256 x 128):
// Row 0 (y=0..47): 4 Medallion Bases (48x48 each at x=0, 48, 96, 144):
//   0: Active Silver-Gold Carved Stone Medallion
//   1: Completed Emerald-Gold Carved Medallion
//   2: Unlocked Warm Stone Medallion
//   3: Locked Dark Iron Medallion
// Row 1 (y=48..79): 6 Topic Pixel Emblems (24x24 each at x=0, 24, 48, 72, 96, 120):
//   0: Docker Whale & Containers
//   1: Clean Arch Hexagonal Crystal
//   2: Event / Kafka Graph Nodes
//   3: DDD Shield / Domain Bridge
//   4: Cloud / Kubernetes Helm
//   5: Padlock (Locked)
// Row 2 (y=80..99): 4-frame Spinning Gold Coin (20x20 each at x=0, 20, 40, 60) + Flame icon (20x20 at x=80) + Shield icon (20x20 at x=100)

const surf = new PixelSurface(256, 128);

function drawMedallionBase(ox, oy, theme) {
  const cx = ox + 24;
  const cy = oy + 24;
  // Outer dark pixel outline
  surf.circle(cx, cy, 22.2, "#1c1510");
  // Outer carved metal/stone bevel
  surf.circle(cx, cy, 20.6, theme.outerDark);
  surf.ring(cx, cy - 1, 17.5, 20.5, theme.outerLight);
  // Notch carvings around rim (N, S, E, W, diagonals)
  const notches = [
    [cx, oy + 4],
    [cx, oy + 43],
    [ox + 4, cy],
    [ox + 43, cy],
  ];
  for (const [nx, ny] of notches) surf.rect(nx - 1, ny - 1, 2, 2, theme.notch);
  // Inner dark groove
  surf.circle(cx, cy, 17.2, "#211a14");
  // Inner face
  surf.circle(cx, cy, 15.8, theme.innerBase);
  surf.circle(cx - 1, cy - 1, 13.8, theme.innerMid);
  // Top-left specular arc
  for (let a = 200; a <= 255; a += 6) {
    const rad = (a * Math.PI) / 180;
    surf.pset(cx + Math.cos(rad) * 18.8, cy + Math.sin(rad) * 18.8, theme.spark);
  }
}

drawMedallionBase(0, 0, {
  outerDark: "#94a3b8",
  outerLight: "#e2e8f0",
  notch: "#fbbf24",
  innerBase: "#334155",
  innerMid: "#475569",
  spark: "#ffffff",
});
drawMedallionBase(48, 0, {
  outerDark: "#059669",
  outerLight: "#6ee7b7",
  notch: "#fde047",
  innerBase: "#064e3b",
  innerMid: "#065f46",
  spark: "#ecfdf5",
});
drawMedallionBase(96, 0, {
  outerDark: "#78716c",
  outerLight: "#d6d3d1",
  notch: "#a8a29e",
  innerBase: "#292524",
  innerMid: "#44403c",
  spark: "#f5f5f4",
});
drawMedallionBase(144, 0, {
  outerDark: "#44403c",
  outerLight: "#78716c",
  notch: "#292524",
  innerBase: "#1c1917",
  innerMid: "#292524",
  spark: "#a8a29e",
});

// Emblem 0: Docker Whale & Containers (24x24 at 0,48)
surf.drawPattern(
  2,
  50,
  [
    ".......###.###..........",
    ".......#C#.#C#..........",
    "....###.###.###.........",
    "....#B#.#C#.#B#...##....",
    ".###############.##W#...",
    ".#D#B#C#B#D#B#C###WW#...",
    ".###################....",
    "..#WWWWWWWWWWWWWWW#.....",
    "..#WWWWWWWWWW#E#WW#.....",
    "...#WWWWWWWWWWWWWW#.....",
    "....##LLLLLLLLLL##......",
    "......##########........",
  ],
  {
    "#": "#0f172a",
    B: "#38bdf8",
    C: "#7dd3fc",
    D: "#0284c7",
    W: "#0ea5e9",
    L: "#bae6fd",
    E: "#0f172a",
  },
);

// Emblem 1: Clean Architecture Hexagonal Gem Rings (24x24 at 24,48)
{
  const cx = 24 + 12;
  const cy = 48 + 12;
  const pts = [
    [0, -8],
    [7, -4],
    [7, 4],
    [0, 8],
    [-7, 4],
    [-7, -4],
  ];
  const nodeCols = ["#60a5fa", "#34d399", "#fbbf24", "#f87171", "#c084fc", "#38bdf8"];
  // Center core
  surf.circle(cx, cy, 4.2, "#0f172a");
  surf.circle(cx, cy, 3.0, "#fde047");
  pts.forEach(([dx, dy], i) => {
    surf.circle(cx + dx, cy + dy, 3.2, "#0f172a");
    surf.circle(cx + dx, cy + dy, 2.1, nodeCols[i]);
  });
}

// Emblem 2: Kafka / Event-Driven Graph (24x24 at 48,48)
{
  const ox = 48;
  const oy = 48;
  // Connecting lines
  for (let i = 0; i <= 8; i++) {
    surf.rect(ox + 9 + Math.round((i * 7) / 8), oy + 12 - Math.round((i * 5) / 8), 2, 2, "#0f172a");
    surf.rect(ox + 9 + Math.round((i * 7) / 8), oy + 12 + Math.round((i * 5) / 8), 2, 2, "#0f172a");
  }
  surf.rect(ox + 8, oy + 6, 2, 12, "#0f172a");
  // Hub nodes
  const hubs = [
    [9, 12, "#f8fafc"],
    [9, 5, "#fbbf24"],
    [9, 19, "#38bdf8"],
    [17, 7, "#c084fc"],
    [17, 17, "#34d399"],
  ];
  for (const [hx, hy, col] of hubs) {
    surf.circle(ox + hx, oy + hy, 3.3, "#0f172a");
    surf.circle(ox + hx, oy + hy, 2.1, col);
  }
}

// Emblem 3: DDD Domain Shield & Crown (24x24 at 72,48)
surf.drawPattern(
  76,
  51,
  [
    "..############..",
    ".#GGGGGGGGGGGG#.",
    ".#G##########G#.",
    ".#G#BBBBBBBB#G#.",
    ".#G#BB#YY#BB#G#.",
    ".#G#B#YYYY#B#G#.",
    "..#G#BB##BB#G#..",
    "..#G#BBBBBB#G#..",
    "...#G######G#...",
    "....#GGGGGG#....",
    ".....##GG##.....",
    ".......##.......",
  ],
  {
    "#": "#0f172a",
    G: "#fbbf24",
    B: "#3b82f6",
    Y: "#fef08a",
  },
);

// Emblem 4: Cloud Native / Kubernetes Helm (24x24 at 96,48)
{
  const cx = 96 + 12;
  const cy = 48 + 12;
  surf.circle(cx, cy, 8.2, "#0f172a");
  surf.ring(cx, cy, 5.2, 7.2, "#38bdf8");
  surf.circle(cx, cy, 3.0, "#bae6fd");
  for (let a = 0; a < 360; a += 45) {
    const r = (a * Math.PI) / 180;
    surf.pset(cx + Math.cos(r) * 9, cy + Math.sin(r) * 9, "#e0f2fe");
    surf.pset(cx + Math.cos(r) * 4, cy + Math.sin(r) * 4, "#38bdf8");
  }
}

// Emblem 5: Crisp Pixel Padlock (24x24 at 120,48)
surf.drawPattern(
  125,
  51,
  [
    "....######....",
    "...#SSSSSS#...",
    "..#SS####SS#..",
    "..#SS#..#SS#..",
    "..#SS#..#SS#..",
    ".############.",
    ".#GGGGGGGGGG#.",
    ".#GGGG##GGGG#.",
    ".#GGGG##GGGG#.",
    ".#GGGGGGGGGG#.",
    ".############.",
  ],
  {
    "#": "#0f172a",
    S: "#cbd5e1",
    G: "#94a3b8",
  },
);

// Row 2: 4-Frame Spinning Pixel Gold Coin (20x20 each at y=80, x=0, 20, 40, 60)
function drawCoinFrame(ox, oy, rx) {
  const cx = ox + 10;
  const cy = oy + 10;
  for (let y = -8; y <= 8; y++) {
    for (let x = -rx - 1; x <= rx + 1; x++) {
      const norm = (x * x) / Math.max(1, (rx + 0.6) * (rx + 0.6)) + (y * y) / (8.2 * 8.2);
      if (norm <= 1.0) {
        let col = "#f59e0b";
        if (norm > 0.74) col = "#1c140d";
        else if (norm > 0.52) col = x + y < 0 ? "#fef08a" : "#b45309";
        else if (rx >= 4 && Math.abs(x) <= 1 && Math.abs(y) <= 3) col = "#fef08a";
        surf.pset(cx + x, cy + y, col);
      }
    }
  }
}
drawCoinFrame(0, 80, 7);
drawCoinFrame(20, 80, 5);
drawCoinFrame(40, 80, 2);
drawCoinFrame(60, 80, 5);

// Pixel Flame Icon (20x20 at 80,80)
surf.drawPattern(
  83,
  81,
  [
    "......##......",
    ".....#OO#.....",
    "....#OOOO#....",
    "...#OOYYOO#...",
    "..#OOYYYYOO#..",
    ".#OOYYWWYYOO#.",
    ".#OYYWWWWYYO#.",
    ".#OYYWWWWYYO#.",
    "..#OOYYYYOO#..",
    "...########...",
  ],
  {
    "#": "#2a1205",
    O: "#f97316",
    Y: "#fbbf24",
    W: "#fef9c3",
  },
);

// Pixel Emerald Shield Icon (20x20 at 100,80)
surf.drawPattern(
  103,
  82,
  [
    ".############.",
    "#LLLLLLLLLLLL#",
    "#L##########L#",
    "#L#EEEEEEEE#L#",
    "#L#EE#WW#EE#L#",
    ".#L#E#WW#E#L#.",
    ".#L#EEEEEE#L#.",
    "..#L######L#..",
    "...#LLLLLL#...",
    "....######....",
  ],
  {
    "#": "#052e16",
    L: "#6ee7b7",
    E: "#10b981",
    W: "#ecfdf5",
  },
);

const outDir = path.resolve("public/assets/map");
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, "sprites-emblems.png");
fs.writeFileSync(outPath, encodePng(surf.w, surf.h, surf.buf));
console.log("Wrote", outPath);
