# ⚔️ StudyQuest — Estudo de Design & Plano de Implementação

Um sistema **Web + Mobile (com Notificações Push)** e **custo zero de infraestrutura (`R\$ 0/mês`)** para transformar sua trilha de estudos de Arquitetura e Engenharia de Software (inspirada na grade FullCycle, usando cursos da **Udemy** e **DIO**) em uma jornada 2D aconchegante e moderna, onde seu esforço real desbloqueia recompensas reais sem culpa.

> [!TIP]
> **Teste o Protótipo Interativo Ao Vivo:** Além deste plano e das artes conceituais abaixo, criei o protótipo clicável [studyquest_prototipo.html](file:///C:/Users/Juan/.gemini/antigravity/brain/76c1b8b2-e19d-4241-8634-a159ae4ef800/studyquest_prototipo.html) para você experimentar na prática a conclusão de aulas no mapa 2D, o ganho de XP/Ouro, o resgate na loja e a simulação de notificação no celular!

---

## 1. Estudo Visual: O Conceito "Cozy Modern 2D"

Um erro comum em projetos inspirados em RPG 2D é fazer a **interface inteira** parecer um jogo retrô dos anos 90 (com fontes pixeladas difíceis de ler e bordas quadradas pesadas). Para atender ao seu pedido de um **design moderno e agradável, mas com alma 2D estilo Stardew Valley**, a proposta é uma **Arquitetura Visual Híbrida**:

````carousel
![Conceito Web e Mobile do Mapa da Trilha 2D com HUD Moderno](/C:/Users/Juan/.gemini/antigravity/brain/76c1b8b2-e19d-4241-8634-a159ae4ef800/studyquest_trail_map_mockup_1797546374317.jpg)
<!-- slide -->
![Conceito da Taverna do Descanso — Loja Moderna com Sprites 2D](/C:/Users/Juan/.gemini/antigravity/brain/76c1b8b2-e19d-4241-8634-a159ae4ef800/studyquest_reward_shop_mockup_1797546385854.jpg)
````

### Como equilibramos o Moderno com o 2D?

| Camada | Estilo Aplicado | Por que funciona bem no dia a dia? |
| :--- | :--- | :--- |
| **Mundo & Progresso (2D Cozy)** | Mapa *overworld* 2D estilo *Stardew Valley* (estrada de pedras, pinheiros, rio animado, cabana e fogueira), avatar 2D que caminha conforme você conclui aulas e ícones em *pixel art HD* nos prêmios da loja. | Dá sensação tangível de jornada, aconchego e recompensa visual (muito mais motivador que uma lista fria de checkboxes). |
| **Interface & Leitura (UI Moderna)** | Cards flutuantes com *Warm Glassmorphism* (transparência suave e tons quentes), cantos arredondados (`16px`), tipografia moderna ultra-legível (`Plus Jakarta Sans` + `JetBrains Mono` para XP/Ouro) e micro-animações fluidas. | Zero fadiga visual ao ler nomes de módulos, anotar resumos de aulas ou gerenciar sua trilha no celular. |
| **Ambiente Vivo (Ciclo Dia/Noite)** | O cenário 2D reflete o horário real em que você abre o app: manhã ensolarada, pôr do sol dourado ou noite com vaga-lumes e luz de lampião, além de um clima especial quando você ativa um **Dia Livre**. | Cria conexão emocional com o hábito diário de estudos. |

---

## 2. Arquitetura Técnica: Web + Celular + Push (`R\$ 0/mês`)

Como você destacou que **não quer ter gastos extras agora**, desenhamos uma stack moderna que sincroniza seu progresso em tempo real entre PC e Celular e envia notificações nativas **sem precisar pagar servidores, serviços de push pagos ou taxas de lojas de aplicativos** (`US\$ 99/ano` da Apple ou `US\$ 25` do Google).

```mermaid
flowchart LR
    subgraph Client["Aplicação Única (Next.js + PWA)"]
        Web["💻 Navegador Desktop"]
        Mobile["📱 App Instalado no Celular (PWA)"]
        Map2D["🗺️ Motor 2D (HTML5 Canvas / PixiJS)"]
        SW["⚙️ Service Worker (Web Push)"]
    end

    subgraph Cloud["Backend Gratuito (Supabase + Vercel)"]
        DB[("PostgreSQL (Trilhas, XP, Loja)")]
        Auth["🔐 Auth Pessoal"]
        Cron["⏰ Cron / Edge Function (Disparo de Push)"]
    end

    Web --> DB
    Mobile --> DB
    Mobile --- SW
    Map2D --- Web
    Map2D --- Mobile
    Cron -->|"VAPID Web Push Gratuito"| SW
```

### Escolhas da Stack e Justificativas

1. **Frontend & Mobile (`Next.js + Tailwind CSS + PWA`)**:
   - Um único código roda no navegador do computador e pode ser **instalado direto na tela inicial do celular** (Android via Chrome e iPhone/iOS 16.4+ via Safari *"Adicionar à Tela de Início"*), abrindo em tela cheia como aplicativo nativo.
   - *Plano de expansão opcional*: Caso no futuro você queira gerar um `.apk` nativo no Android com alarmes locais 100% offline, a mesma base React pode ser empacotada com **Capacitor** sem reescrever o sistema.
2. **Renderização 2D (`HTML5 Canvas / PixiJS` + `Framer Motion`)**:
   - Em vez de carregar uma engine pesada de jogos na tela inteira (que consome bateria no celular e dificulta formulários), isolamos o **Mapa da Trilha 2D** em um componente Canvas/PixiJS leve a `60fps` usando tilesets gratuitos (*CC0*, como *Sprout Lands* / *Kenney Cozy*), enquanto os menus, aulas e loja usam React + Framer Motion.
3. **Banco de Dados & Sincronização (`Supabase Free Tier`)**:
   - Sincroniza instantaneamente: se você assistir uma aula no PC e clicar em *"Concluir"*, o Ouro já aparece no celular na hora de pedir o lanche à noite.
4. **Notificações no Celular (`Web Push API + Chaves VAPID Nativas`)**:
   - 100% gratuito (sem limites pagos de plataformas externas).
   - Um agendador gratuito (*Supabase Cron* ou *GitHub Actions Schedule*) verifica seu status do dia e dispara notificações contextuais:
     - **Lembrete Motivacional (ex: 19h30)**: *"⚔️ Faltam apenas 40 Ouro (1 aula na Udemy) para liberar 'Pedir um Lanche' na Taverna!"*
     - **Alerta da Fogueira (ex: 21h45)**: Disparado *somente* se você ainda não estudou no dia.
     - **Silêncio Inteligente**: Se você comprou e ativou um **Dia Livre de Descanso**, o sistema pausa automaticamente todas as notificações de cobrança naquele dia!

---

## 3. Game Design & Economia de Gamificação

> [!IMPORTANT]
> **Recomendação de Game Design (Economia Dupla: `XP` + `Ouro`):** Se você gastar o próprio `XP` na loja, seu nível cai ou trava — o que gera a sensação psicológica de "perder progresso" ao descansar. Por isso, propomos separar **XP** (progresso permanente) de **Ouro** (moeda gastável na loja), ganhos simultaneamente a cada aula concluída!

### Loop Principal de Progresso e Recompensas

- **XP (Experiência Permanente)**: Nunca diminui. Sobe seu **Nível de Arquiteto** (ex: *Nv. 1 Aprendiz de Código* → *Nv. 5 Construtor de Containers* → *Nv. 15 Arquiteto Distribuído*) e evolui visualmente seu acampamento/cabana 2D.
- **Ouro (`🪙` Moeda da Taverna)**: Cai na sua carteira junto com o XP e serve exclusivamente para trocar por prêmios da vida real.
- **Bônus de Aprendizado Real (+25% XP e Ouro)**: Ao marcar uma aula como concluída, um campo rápido opcional (*"O que aprendi em 2 linhas?"*) concede **+25% de bônus**. Isso garante que você ganhe mais quando realmente absorve o conteúdo (e ainda cria seu próprio caderno de revisão!).
- **Fogueira Diária (Streak 🔥) + Escudo do Dia Livre (🛡️)**:
  - Estudar ao menos 1 aula no dia mantém a fogueira do seu acampamento 2D acesa e dá um pequeno bônus progressivo de Ouro.
  - Quando você compra o item **"Dia Livre para Descanso"** na loja, ele não é só simbólico: ele **ativa um Escudo Mágico na Fogueira por 24h**, garantindo que você descanse sem perder sua sequência de dias!

### Sugestão Inicial de Balanceamento da Economia

| Ação de Estudo (Ganho) | XP | Ouro (`🪙`) | Recompensa na Loja (Gasto) | Custo Sugerido | Equivalência Prática |
| :--- | :---: | :---: | :--- | :---: | :--- |
| **Aula Curta / Tópico** (Udemy / DIO) | `+40` | `+30` | 🎮 **2h de Gameplay Livre** | `100 🪙` | ~3 aulas concluídas |
| **Bônus Resumo de Aprendizado** | `+10` | `+10` | 🍿 **Sessão Filme / Série** | `150 🪙` | ~4 a 5 aulas (1 a 2 dias focados) |
| **Projeto Prático / Desafio Boss** | `+150` | `+120` | 🍔 **Pedir um Lanche Especial** | `220 🪙` | ~6 a 7 aulas ou 1 Módulo prático |
| **Bônus Semanal (5 dias de Fogueira)** | `+100` | `+80` | 🛋️ **Dia Livre + Escudo de Fogueira** | `300 🪙` | ~1 semana consistente de estudos |

*(Todos os valores, nomes de prêmios e custos poderão ser editados livremente por você dentro do app!)*

---

## 4. Estrutura da Trilha (FullCycle Mapeada para Udemy & DIO)

Como ainda vamos montar os tópicos exatos da sua trilha juntos em um próximo momento, o sistema será construído com um **Motor Dinâmico de Trilhas (Grimório)** — nada ficará travado no código.

```mermaid
erDiagram
    CAMPAIGN ||--o{ REGION_MODULE : "possui paradas no mapa 2D"
    REGION_MODULE ||--o{ COURSE_QUEST : "agrupa cursos Udemy ou DIO"
    COURSE_QUEST ||--o{ LESSON_STEP : "contem aulas e desafios"
    USER_PROFILE ||--o{ LESSON_LOG : "conclui com resumo opcional"
    USER_PROFILE ||--o{ REWARD_TICKET : "compra e ativa na vida real"
    SHOP_ITEM ||--o{ REWARD_TICKET : "gera ticket dourado"

    CAMPAIGN {
        uuid id
        string title "Ex: Jornada Arquiteto FullCycle"
        string theme_2d "forest_valley"
    }
    REGION_MODULE {
        uuid id
        int order_index
        string title "Ex: Vila dos Containers (Docker)"
        int map_x
        int map_y
    }
    COURSE_QUEST {
        uuid id
        string platform "UDEMY | DIO | YOUTUBE | DOCS"
        string title
        string external_url "Deep link para abrir direto a aula"
    }
    LESSON_STEP {
        uuid id
        string title
        string step_type "LESSON | QUIZ | BOSS_PROJECT"
        int xp_reward
        int gold_reward
    }
```

### Facilidades planejadas para quando formos cadastrar sua trilha:
- **Badges e Deep Links por Plataforma**: Cada missão exibe se é da **Udemy** ou da **DIO** e traz um botão *"Ir para Aula ↗"* que abre o link exato do curso no navegador ou app do celular.
- **Importador Rápido em Lote (JSON / Texto)**: Quando você me disser quais cursos você tem na Udemy e na DIO, eu mesmo poderei montar um arquivo estruturado mapeando toda a ementa estilo FullCycle para esses cursos e você importará a trilha inteira com 1 clique!

---

## 5. Roadmap de Implementação (Passo a Passo)

Dividimos a construção em **5 entregas incrementais**, para que você já consiga usar o sistema desde cedo:

### Fase 1 — Fundação Web/PWA & Banco de Dados
- Inicializar projeto **Next.js (TypeScript + Tailwind CSS)** na pasta do workspace `StudyQuest`.
- Configurar manifesto PWA (`manifest.webmanifest`), ícones do app e Service Worker base para instalação no celular e desktop.
- Estruturar schema no **Supabase** (Perfil, Nível/XP/Ouro, Campanhas, Regiões, Aulas, Loja e Tickets) + camada local/offline-friendly.

### Fase 2 — Grimório de Trilhas (Udemy & DIO) & Motor de Gamificação
- Criar tela/modal de gerenciamento da trilha (criar regiões, cadastrar cursos Udemy/DIO com links, adicionar aulas em lote ou importar JSON da ementa FullCycle).
- Implementar fluxo de **Conclusão de Aula** com bônus opcional de *"Resumo do que aprendi"*, cálculo de Level Up, ganho de Ouro e lógica de Fogueira (Streak).

### Fase 3 — O Mundo 2D ("Vale da Trilha") & HUD Cozy Modern
- Construir o componente **Overworld 2D interativo** (estrada sinuosa, vegetação estilo Stardew Valley, rio animado, cabana evolutiva, fogueira acesa e avatar que caminha até o módulo atual).
- Adicionar iluminação dinâmica por horário real (manhã, pôr do sol, noite com vaga-lumes) e partículas visuais ao concluir aulas (`+XP / +Ouro`).

### Fase 4 — Taverna do Descanso (Loja & Mochila de Tickets)
- Implementar a **Loja de Recompensas** com sprites 2D para os prêmios iniciais (*Dia Livre*, *Pedir Lanche*, *Sessão Filme*, *Gameplay*) + criador de recompensas personalizadas.
- Criar a **Mochila de Tickets Dourados** (comprar agora e clicar em *"Usar Ticket"* no dia escolhido) e conectar o ticket de **Dia Livre** ao **Escudo Automático de Fogueira**.

### Fase 5 — Notificações Push no Celular & Publicação Gratuita
- Configurar chaves **VAPID Web Push**, tela de preferências de horário de estudo no celular e botão de teste instantâneo de notificação.
- Configurar job agendado gratuito para lembretes diários inteligentes (respeitando dias com Escudo de Descanso ativo) e preparar deploy gratuito na **Vercel**.

---

## 6. Pontos para Alinharmos Antes de Começar o Código

1. **Seu celular principal é Android ou iPhone (iOS)?** *(Ambos suportam PWA com notificações hoje, mas no iOS há um passo específico de adicionar à Tela de Início que já deixarei guiado dentro do próprio app).*
2. **Economia Dupla (`XP` para subir de Nível + `Ouro` para gastar na Loja):** Curtiu essa separação mostrada no protótipo para você nunca perder nível ao comprar um descanso/lanche, ou prefere gastar o próprio XP diretamente?
3. **Acesso Pessoal vs. Login:** Como o sistema é para uso pessoal seu sincronizado entre PC e celular, prefere um login simples (ex: Login com Google / E-mail mágico no Supabase) para manter seus dados salvos na nuvem gratuitamente?
