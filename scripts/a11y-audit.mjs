// Auditoria automatizada WCAG 2.2 AA com Playwright + @axe-core/playwright
// Uso: node scripts/a11y-audit.mjs [before|after]
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

const BASE_URL = process.env.AUDIT_URL || "http://localhost:3000";
const LABEL = process.argv[2] || "audit";

const VIEWPORTS = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "mobile", width: 390, height: 844 },
];

const THEMES = ["dark", "light"];

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

// Estado inicial limpo já com onboardingDone=true para auditar as 4 telas principais
const SEED_STORAGE_STATE = {
  state: {
    data: {
      version: 1,
      profile: { name: "Juan", avatar: "male", xp: 140, gold: 240 },
      campaign: {
        id: "camp-audit",
        title: "Jornada Arquiteto FullCycle",
        theme2d: "forest_valley",
        regions: [
          {
            id: "reg-1",
            title: "Vila dos Containers",
            topic: "Docker & Docker Compose",
            courses: [
              {
                id: "c-1",
                platform: "UDEMY",
                title: "Docker do Zero ao Compose",
                externalUrl: "https://www.udemy.com/",
                lessons: [
                  { id: "l-1", title: "Imagens, Containers e Volumes", stepType: "LESSON", xpReward: 40, goldReward: 30 },
                  { id: "l-2", title: "Redes Docker e Multi-stage", stepType: "LESSON", xpReward: 40, goldReward: 30 },
                ],
              },
            ],
          },
          {
            id: "reg-2",
            title: "Bosque Clean Arch",
            topic: "SOLID & Clean Architecture",
            courses: [
              {
                id: "c-2",
                platform: "DIO",
                title: "Clean Architecture na Prática",
                lessons: [
                  { id: "l-3", title: "Entidades e Casos de Uso", stepType: "LESSON", xpReward: 40, goldReward: 30 },
                ],
              },
            ],
          },
        ],
      },
      logs: [
        {
          id: "log-1",
          lessonId: "l-1",
          regionId: "reg-1",
          courseId: "c-1",
          lessonTitle: "Imagens, Containers e Volumes",
          courseTitle: "Docker do Zero ao Compose",
          completedAt: "2026-12-20T12:00:00.000Z",
          dateKey: "2026-12-20",
          summary: "Aprendi camadas de imagens e volumes persistentes.",
          xpEarned: 50,
          goldEarned: 38,
        },
      ],
      shop: [
        {
          id: "game",
          icon: "🎮",
          sprite: "gamepad",
          title: "2h de Gameplay Livre",
          description: "Hora de jogar Stardew Valley com a mente tranquila.",
          cost: 100,
          special: "normal",
        },
        {
          id: "rest_day",
          icon: "🛋️",
          sprite: "hammock",
          title: "Dia Livre + Escudo de Fogueira",
          description: "1 dia inteiro de descanso sem culpa.",
          cost: 300,
          special: "shield",
        },
      ],
      tickets: [
        {
          id: "t-1",
          shopItemId: "game",
          icon: "🎮",
          sprite: "gamepad",
          title: "2h de Gameplay Livre",
          special: "normal",
          cost: 100,
          purchasedAt: "2026-12-20T12:05:00.000Z",
        },
      ],
      streak: { count: 3, best: 3, lastStudyDate: "2026-12-20" },
      shieldDates: [],
      weeklyBonusDates: [],
      settings: {
        freeRoam: false,
        installHintDismissed: true,
        onboardingDone: true,
        notifications: {
          enabled: false,
          motivationalTime: "19:30",
          campfireAlertTime: "21:45",
          timezone: "America/Sao_Paulo",
        },
      },
      updatedAt: "2026-12-20T12:10:00.000Z",
    },
  },
  version: 0,
};

async function runAxe(page, screen, viewport, theme) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return {
    screen,
    viewport,
    theme,
    violationCount: results.violations.length,
    violations: results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      tags: v.tags.filter((t) => t.startsWith("wcag")),
      nodes: v.nodes.map((n) => ({
        target: n.target.join(" "),
        html: n.html.slice(0, 180),
        failureSummary: n.failureSummary,
      })),
    })),
  };
}

async function clickNav(page, label, isMobile) {
  const navSelector = isMobile
    ? 'nav[aria-label="Navegação principal mobile"]'
    : 'nav[aria-label="Seções principais"]';
  const btn = page.locator(`${navSelector} button`, { hasText: label }).first();
  await btn.click();
  await page.waitForTimeout(350);
}

async function runKeyboardAudit(page) {
  const findings = [];

  // 1. Checar indicador de foco visível nos primeiros 12 tabs na tela do Mapa
  const tabSamples = [];
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const st = window.getComputedStyle(el);
      const hasOutline = st.outlineStyle !== "none" && parseFloat(st.outlineWidth) > 0;
      const hasRing = st.boxShadow && st.boxShadow !== "none";
      const rect = el.getBoundingClientRect();
      return {
        tag: el.tagName.toLowerCase(),
        text: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 50),
        hasVisibleFocus: hasOutline || hasRing,
        outline: `${st.outlineWidth} ${st.outlineStyle}`,
        offscreen: rect.width === 0 || rect.height === 0,
      };
    });
    if (info) tabSamples.push(info);
  }

  const missingFocus = tabSamples.filter((s) => !s.hasVisibleFocus);
  if (missingFocus.length > 0) {
    findings.push({
      severity: "serious",
      wcag: "2.4.7 Focus Visible / 2.4.11 Focus Not Obscured",
      issue: `${missingFocus.length}/${tabSamples.length} elementos tabulados no Mapa não exibiram indicador visual de foco (:focus-visible)`,
      examples: missingFocus.slice(0, 4).map((m) => `${m.tag}("${m.text}")`),
    });
  }

  // 2. Checar alternativa de texto no Canvas 2D do Mapa
  const canvasInfo = await page.evaluate(() => {
    const c = document.querySelector("canvas");
    if (!c) return null;
    return {
      role: c.getAttribute("role"),
      ariaLabel: c.getAttribute("aria-label"),
      ariaDescribedBy: c.getAttribute("aria-describedby"),
      ariaHidden: c.getAttribute("aria-hidden"),
      srSummaryExists: Boolean(document.querySelector('[data-a11y="map-summary"]')),
    };
  });
  if (canvasInfo && !canvasInfo.ariaLabel && !canvasInfo.srSummaryExists && canvasInfo.ariaHidden !== "true") {
    findings.push({
      severity: "serious",
      wcag: "1.1.1 Non-text Content",
      issue: "O <canvas> principal do Mapa 2D não possui role/aria-label nem resumo textual equivalente para leitores de tela.",
    });
  }

  // 3. Checar overflow horizontal (WCAG 1.4.10 Reflow) e abrir Modal de Configurações
  const overflowInfo = await page.evaluate(() => {
    const header = document.querySelector("header");
    const hRect = header?.getBoundingClientRect();
    const btns = Array.from(document.querySelectorAll("header button")).filter((b) => {
      const r = b.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    const clipped = btns
      .filter((b) => b.getBoundingClientRect().right > window.innerWidth - 2)
      .map((b) => b.getAttribute("aria-label") || b.textContent?.trim());
    return {
      docOverflow: document.documentElement.scrollWidth > window.innerWidth,
      headerRight: hRect?.right ?? 0,
      viewportW: window.innerWidth,
      clippedButtons: clipped,
    };
  });
  if (overflowInfo.docOverflow || overflowInfo.clippedButtons.length > 0) {
    findings.push({
      severity: "serious",
      wcag: "1.4.10 Reflow",
      issue: `HUD superior sofre overflow horizontal em ${overflowInfo.viewportW}px; botões fora da tela: ${overflowInfo.clippedButtons.join(", ") || "overflow horizontal"}`,
    });
  }

  const settingsBtn = page.locator('button[aria-label*="Notificações Push"]').first();
  if (await settingsBtn.isVisible()) {
    await settingsBtn.click({ force: true, timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(300);
    const modalInfo = await page.evaluate(() => {
      const dialog = document.querySelector('[role="dialog"]');
      return {
        hasDialogRole: Boolean(dialog),
        ariaModal: dialog?.getAttribute("aria-modal"),
        ariaLabelledBy: dialog?.getAttribute("aria-labelledby"),
      };
    });
    if (!modalInfo.hasDialogRole || modalInfo.ariaModal !== "true") {
      findings.push({
        severity: "serious",
        wcag: "4.1.2 Name, Role, Value / 2.1.2 No Keyboard Trap",
        issue: "Modal aberto pelo topo não declara role='dialog' e aria-modal='true'.",
      });
    }

    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);
    const stillOpen = await page
      .locator("text=Notificações iPhone, Nuvem & Backup, text=Entrar no StudyQuest")
      .first()
      .isVisible()
      .catch(() => false);
    if (stillOpen) {
      findings.push({
        severity: "serious",
        wcag: "2.1.1 Keyboard / 1.4.13",
        issue: "Pressionar Escape (Esc) não fecha o modal aberto.",
      });
      await page.locator('button[aria-label*="Fechar"], button:has-text("✕")').first().click({ force: true }).catch(() => {});
    }
  }

  // 4. Checar prefers-reduced-motion no CSS e animações
  await page.emulateMedia({ reducedMotion: "reduce" });
  const rmCheck = await page.evaluate(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return { matches: mq };
  });

  return { tabSamplesCount: tabSamples.length, missingFocusCount: missingFocus.length, canvasInfo, rmCheck, findings };
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const report = {
    label: LABEL,
    timestamp: new Date().toISOString(),
    baseUrl: BASE_URL,
    axeResults: [],
    keyboardAudit: null,
  };

  for (const vp of VIEWPORTS) {
    const isMobile = vp.name === "mobile";
    for (const theme of THEMES) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      await context.addInitScript(
        ({ stateJson, themeVal }) => {
          window.localStorage.setItem("studyquest_state_v1", stateJson);
          window.localStorage.setItem("studyquest_theme", themeVal);
        },
        { stateJson: JSON.stringify(SEED_STORAGE_STATE), themeVal: theme },
      );

      const page = await context.newPage();
      await page.goto(BASE_URL, { waitUntil: "networkidle" });
      await page.waitForTimeout(450);

      // 1. Mapa 2D
      report.axeResults.push(await runAxe(page, "map", vp.name, theme));

      // Roda auditoria de teclado em Desktop Dark
      if (vp.name === "desktop" && theme === "dark") {
        report.keyboardAudit = await runKeyboardAudit(page);
      }

      // 2. Grimório
      await clickNav(page, "Grimório", isMobile);
      report.axeResults.push(await runAxe(page, "grimoire", vp.name, theme));

      // 3. Taverna (Loja)
      await clickNav(page, "Taverna", isMobile);
      report.axeResults.push(await runAxe(page, "shop", vp.name, theme));

      // 4. Mochila (Tickets)
      await clickNav(page, "Tickets", isMobile);
      report.axeResults.push(await runAxe(page, "bag", vp.name, theme));

      // 5. Modal de Configurações (na aba Grimório onde o sino sempre abre Settings)
      await clickNav(page, "Grimório", isMobile);
      const settingsBtn = page
        .locator(isMobile ? 'button[aria-label*="Abrir configurações"]' : 'button[aria-label*="Notificações Push"]')
        .first();
      await settingsBtn.click({ force: true, timeout: 4000 }).catch(() => {});
      await page.waitForTimeout(300);
      report.axeResults.push(await runAxe(page, "modal-settings", vp.name, theme));
      await context.close();

      // 6. Modal de Onboarding (estado novo com onboardingDone=false)
      const onbCtx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const freshState = JSON.parse(JSON.stringify(SEED_STORAGE_STATE));
      freshState.state.data.settings.onboardingDone = false;
      await onbCtx.addInitScript(
        ({ stateJson, themeVal }) => {
          window.localStorage.setItem("studyquest_state_v1", stateJson);
          window.localStorage.setItem("studyquest_theme", themeVal);
        },
        { stateJson: JSON.stringify(freshState), themeVal: theme },
      );
      const onbPage = await onbCtx.newPage();
      await onbPage.goto(BASE_URL, { waitUntil: "networkidle" });
      await onbPage.waitForTimeout(450);
      report.axeResults.push(await runAxe(onbPage, "modal-onboarding", vp.name, theme));
      await onbCtx.close();
    }
  }

  await browser.close();

  // Resumo por gravidade
  const summary = { critical: 0, serious: 0, moderate: 0, minor: 0, totalViolations: 0, totalNodes: 0 };
  const uniqueRules = new Map();
  for (const r of report.axeResults) {
    for (const v of r.violations) {
      summary[v.impact] = (summary[v.impact] || 0) + 1;
      summary.totalViolations += 1;
      summary.totalNodes += v.nodes.length;
      const key = `${v.impact}|${v.id}`;
      if (!uniqueRules.has(key)) {
        uniqueRules.set(key, { impact: v.impact, id: v.id, help: v.help, tags: v.tags, occurrences: [] });
      }
      uniqueRules.get(key).occurrences.push({
        screen: r.screen,
        viewport: r.viewport,
        theme: r.theme,
        count: v.nodes.length,
        sampleTarget: v.nodes[0]?.target,
      });
    }
  }

  report.summary = summary;
  report.uniqueRules = Array.from(uniqueRules.values());

  const outDir = path.resolve("docs/a11y");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, `audit-${LABEL}.json`);
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2));

  console.log("=== AXE SUMMARY ===", JSON.stringify(summary));
  console.log("=== UNIQUE RULES ===");
  for (const r of report.uniqueRules) {
    console.log(
      `[${r.impact?.toUpperCase()}] ${r.id} (${r.tags.join(",")}) -> ${r.help} | ${r.occurrences.length} telas/combinações`,
    );
  }
  console.log("=== KEYBOARD AUDIT ===", JSON.stringify(report.keyboardAudit, null, 2));
  console.log("Saved full report to:", outPath);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
