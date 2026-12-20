# ⚔️ StudyQuest — Design System (`DESIGN.md`)

> **Conceito Central:** **Cozy Modern 2D (Arquitetura Visual Híbrida)**
> O mundo e o progresso vivem em **pixel art 16-bit HD aconchegante** (inspirado em *Stardew Valley* e *Sea of Stars*), enquanto toda a camada de leitura, HUD, controles e ações flutua sobre o mundo usando **Warm Glassmorphism** moderno, ultra-legível e responsivo (Desktop + iPhone PWA).

Referências visuais canônicas em [`docs/design/`](./docs/design/):
- [`studyquest_trail_map_mockup.jpg`](./docs/design/studyquest_trail_map_mockup.jpg) — Palco 2D full-canvas + HUD superior e dock inferior em Warm Glassmorphism.
- [`studyquest_reward_shop_mockup.jpg`](./docs/design/studyquest_reward_shop_mockup.jpg) — Taverna do Descanso com ilustração pixel-art + cards translúcidos quentes e toast dourado.
- [`implementation_plan.md`](./docs/design/implementation_plan.md) — Seção 1 (*Estudo Visual: O Conceito "Cozy Modern 2D"*).

---

## 1. Paleta de Cores (Warm Hearth & Autumn Valley)

Ao contrário de interfaces SaaS frias (azul/cinza puro), o StudyQuest usa **tons quentes de madeira escura, âmbar de lampião, musgo da floresta e pergaminho** para harmonizar a UI moderna com o cenário 2D.

### Superfícies & Warm Glassmorphism (Modo Padrão — Cozy Hearth Dark)

| Token CSS | Valor | Papel Visual |
| :--- | :--- | :--- |
| `--bg-abyss` | `#12100e` | Fundo base sob o palco 2D (carvão quente / madeira noturna) |
| `--glass-warm-bg` | `rgba(34, 27, 21, 0.76)` | Superfície principal dos cards flutuantes (HUD, Dock de Aula, Menus) |
| `--glass-warm-elevated` | `rgba(48, 38, 29, 0.84)` | Sub-cards, pílulas internas, hover de superfícies e gavetas |
| `--glass-warm-chip` | `rgba(24, 19, 14, 0.68)` | Placas flutuantes ao lado dos medalhões da trilha 2D |
| `--glass-border` | `rgba(255, 224, 178, 0.18)` | Borda de vidro iluminada por luz de fogueira/lampião (`1px solid`) |
| `--glass-border-strong` | `rgba(251, 191, 36, 0.42)` | Borda destacada (módulo selecionado, hover ativo, ticket dourado) |
| `--glass-highlight` | `inset 0 1px 0 rgba(255, 243, 214, 0.14)` | Reflexo superior interno sutil dando espessura física ao vidro |

### Superfícies (Modo Claro — Warm Parchment Light)

| Token CSS | Valor | Papel Visual |
| :--- | :--- | :--- |
| `--bg-abyss` | `#efe6d5` | Pergaminho quente suave |
| `--glass-warm-bg` | `rgba(252, 246, 235, 0.82)` | Vidro fosco creme/pergaminho sobre o mapa |
| `--glass-warm-elevated` | `rgba(243, 233, 215, 0.92)` | Camada elevada quente |
| `--glass-border` | `rgba(120, 83, 42, 0.20)` | Borda âmbar/madeira suave |

### Texto & Contraste (WCAG AA ≥ 4.5:1)

| Token CSS | Dark Mode | Light Mode | Uso |
| :--- | :--- | :--- | :--- |
| `--text-primary` | `#fbf6ee` | `#231b14` | Títulos de região, nome da aula ativa, valores numéricos principais |
| `--text-secondary` | `#d5c7b4` | `#574738` | Subtítulos, metadados secundários, descrições |
| `--text-muted` | `#a3927d` | `#786653` | Rótulos auxiliares e dicas não críticas |

### Cores Semânticas, Economia & Plataformas

| Elemento | Cor / Gradiente | Aplicação |
| :--- | :--- | :--- |
| **Barra de XP (Arcane Dawn)** | `linear-gradient(90deg, #7c3aed 0%, #c026d3 38%, #f59e0b 78%, #fde047 100%)` | Preenchimento da barra de nível no HUD superior com `box-shadow: 0 0 14px rgba(245, 158, 11, 0.38)` |
| **CTA Primário (Quest Emerald)** | `linear-gradient(180deg, #22c55e 0%, #16a34a 100%)` (borda `#4ade80`, texto `#ffffff` / sombra escura sutil) | Botão principal `Concluir Aula (+XP / +Ouro)` no dock flutuante |
| **Ouro da Taverna (`🪙`)** | `#fbbf24` (texto) / `rgba(245, 158, 11, 0.16)` (fundo pílula) | Contador de moedas, recompensas e tickets dourados |
| **Fogueira / Ofensiva (`🔥`)** | `#fb923c` (chama) / `rgba(154, 52, 18, 0.36)` (fundo pílula cobre quente) | Pílula de sequência de dias estudados |
| **Escudo Dia Livre (`🛡️`)** | `#34d399` / `rgba(16, 185, 129, 0.22)` | Estado protegido de descanso sem culpa |
| **Badge Udemy** | Fundo `#6d28d9` (`rgba(109, 40, 217, 0.88)`), borda `#a78bfa`, texto `#f5f3ff` | Pílula de plataforma nos nós do mapa e no dock da aula |
| **Badge DIO** | Fundo `#1d4ed8` (`rgba(29, 78, 216, 0.88)`), borda `#60a5fa`, texto `#eff6ff` | Pílula de plataforma nos nós do mapa e no dock da aula |

---

## 2. Tipografia (`Plus Jakarta Sans` + `JetBrains Mono`)

Zero fontes pixeladas para leitura — toda informação textual prioriza conforto visual prolongado:

1. **UI & Leitura (`--font-sans`: `Plus Jakarta Sans`)**
   - **Título da Campanha / Seção:** `16px–18px`, `font-weight: 700`, `letter-spacing: -0.015em`.
   - **Placas de Região no Mapa 2D:** `13px–14px`, `font-weight: 700`, `line-height: 1.2`.
   - **Título da Aula no Dock Inferior:** `14px–15px`, `font-weight: 600`.
   - **Badges de Plataforma (`Udemy`, `DIO`):** `11px`, `font-weight: 700`, `letter-spacing: 0.01em`.
2. **Economia, Nível & Métricas (`--font-mono`: `JetBrains Mono`)**
   - `font-variant-numeric: tabular-nums` obrigatório para evitar jitter horizontal quando XP ou Ouro sobem.
   - Usado em: `Nível 12`, `7,420 / 10,000 XP`, `1,520 Ouro`, `+50 XP / +30 Ouro` e contadores `3/4`.

---

## 3. Geometria, Warm Glassmorphism & Elevação

- **Raio Padrão dos Cards (`16px` / `rounded-2xl`):**
  - HUD Superior Flutuante, Dock Inferior de Aula, Gaveta de Aulas da Região e Cards da Loja usam estritamente `border-radius: 16px`.
  - Pílulas internas (Ouro, Ofensiva, Botões secundários) usam `10px–12px` ou `9999px` (chips).
- **Receita CSS do Warm Glassmorphism (`.warm-glass`):**
  ```css
  background: var(--glass-warm-bg);
  backdrop-filter: blur(16px) saturate(135%);
  -webkit-backdrop-filter: blur(16px) saturate(135%);
  border: 1px solid var(--glass-border);
  border-radius: 16px;
  box-shadow:
    0 12px 32px -8px rgba(8, 6, 4, 0.58),
    inset 0 1px 0 rgba(255, 243, 214, 0.14);
  ```
- **Ícones de Interface:**
  - Controles estruturais de UI (navegação, clima, notificações, links externos, expandir lista, confirmar) usam exclusivamente **ícones vetoriais Phosphor (`@phosphor-icons/react`)** com traço consistente (`duotone` ou `bold`), sem emojis de sistema improvisados.
  - Elementos do mundo/economia (Moeda de Ouro, Chama da Fogueira, Escudo Mágico, Medalhões de Tópico e Avatar) usam **sprites em Pixel Art HD**.

---

## 4. Camada Mundo 2D (Tilesets & Sprites Reais)

- **Renderização Pixel-Perfect:** `image-rendering: pixelated` e `ctx.imageSmoothingEnabled = false`.
- **Composição de Cena (Top-Down 3/4 RPG):**
  1. **Tilemap de Terreno:** Tiles `32×32` de grama musgo/oliva com variações orgânicas (tufos, trevos, flores miúdas, manchas outonais) + **falésias/barrancos de pedra e terra** nas laterais do vale.
  2. **Estrada Sinuosa de Pedras (Cobblestone S-Curve):** Curva vertical orgânica conectando as regiões de cima para baixo (funciona naturalmente tanto em monitor widescreen quanto na tela vertical do iPhone), pavimentada com textura real de calçamento de pedras e borda sombreada.
  3. **Acampamento Base Vivo:** Barraca de explorador detalhada (evoluindo para Cabana, Chalé e Torre conforme o nível), caixotes, tronco cortado, fogueira animada em anel de pedras com halo de luz quente pulsante e o **avatar dev de capuz com notebook iluminado** ao lado do fogo.
  4. **Vegetação & Iluminação:** Pinheiros em camadas e árvores outonais douradas/laranjas com sombras projetadas no chão, cercas de madeira, placas de trilha, moedas pixeladas girando pelo caminho e **postes de lampião de ferro** acendendo luz radial âmbar ao entardecer/noite (com vaga-lumes).
  5. **Medalhões de Região:** Medalhões circulares esculpidos em pedra/prata com emblema pixel-art do tema técnico (Docker, Clean Arch, DDD/Eventos, Cloud/K8s), halo dourado suave no nó selecionado/ativo e card `Warm Glass` lateral com título + badges `Udemy` / `DIO`.

---

## 5. Micro-Animações & Acessibilidade

- **Transições de Cards e Gavetas (`motion`):** Física *spring* suave (`stiffness: 340, damping: 28`) ao trocar a aula ativa no dock inferior, abrir a gaveta de aulas da região ou exibir partículas `+XP / +Ouro`.
- **Feedback Tátil (80–140ms):** Botões respondem com leve brilho e compressão sutil (`active:scale-[0.985]`) sem deslocar o layout vizinho.
- **Vida Sutil no Canvas (60fps):** Oscilação orgânica da luz da fogueira e dos lampiões, rotação das moedas na trilha, digitação/respiração do personagem no acampamento e caminhada suave do marcador na estrada.
- **Acessibilidade & iOS Safe Areas:**
  - Respeito integral a `prefers-reduced-motion: reduce` (desativa partículas rápidas e suaviza animações).
  - Áreas de toque mínimas de `44×44px` no iPhone e recuos `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)` nos elementos flutuantes.
