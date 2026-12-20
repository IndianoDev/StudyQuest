// ⚔️ StudyQuest — Trilha Pré-definida: CONFEF 2026 — Assistente Administrativo (Do Zero)
import { uid } from "../game";
import type { Campaign, CourseQuest, LessonStep, Platform, StepType } from "../types";

type RawLesson = {
  title: string;
  stepType: StepType;
  xpReward: number;
  goldReward: number;
};

function makeCourse(platform: Platform, title: string, lessons: RawLesson[]): CourseQuest {
  return {
    id: uid(),
    platform,
    title,
    lessons: lessons.map(
      (l): LessonStep => ({
        id: uid(),
        title: l.title,
        stepType: l.stepType,
        xpReward: l.xpReward,
        goldReward: l.goldReward,
      }),
    ),
  };
}

export function confef2026Campaign(): Campaign {
  return {
    id: uid(),
    title: "CONFEF 2026 — Assistente Administrativo",
    theme2d: "forest_valley",
    regions: [
      {
        id: uid(),
        title: "1. Vila Digital",
        topic: "Noções de Informática",
        icon: "monitor",
        courses: [
          makeCourse("DOCS", "Base: Computador, Windows 11 & Escritório", [
            { title: "1.1 Hardware, software e periféricos (do zero)", stepType: "LESSON", xpReward: 40, goldReward: 30 },
            { title: "3.1 Noções de Windows 11 e atalhos essenciais", stepType: "LESSON", xpReward: 40, goldReward: 30 },
            { title: "5.1 Organização de arquivos e pastas", stepType: "LESSON", xpReward: 40, goldReward: 30 },
            {
              title: "2.1 Editores de texto, planilhas e apresentações (Microsoft 365 e Google Workspace)",
              stepType: "LESSON",
              xpReward: 50,
              goldReward: 35,
            },
            { title: "Bateria de Questões: Windows 11, Office e Arquivos", stepType: "QUIZ", xpReward: 30, goldReward: 25 },
          ]),
          makeCourse("DOCS", "Internet, Nuvem, Segurança & IA", [
            { title: "4.1 Conceitos básicos de redes, internet e intranet", stepType: "LESSON", xpReward: 40, goldReward: 30 },
            {
              title: "4.2 Navegadores (Chrome, Firefox e Edge) e 4.3 E-mail e buscas",
              stepType: "LESSON",
              xpReward: 40,
              goldReward: 30,
            },
            {
              title: "5.2 Nuvem (OneDrive e Google Drive) e 5.5 Procedimentos de backup",
              stepType: "LESSON",
              xpReward: 40,
              goldReward: 30,
            },
            {
              title: "5.3 Segurança (vírus, golpes digitais, antivírus, firewall) e 5.4 Senhas e 2FA",
              stepType: "LESSON",
              xpReward: 50,
              goldReward: 35,
            },
            {
              title: "6.1 IA generativa e 6.2 Uso responsável (verificação e proteção de dados)",
              stepType: "LESSON",
              xpReward: 40,
              goldReward: 30,
            },
            {
              title: "Boss da Vila Digital: Mini-Simulado de Informática (20 questões + revisão)",
              stepType: "BOSS_PROJECT",
              xpReward: 150,
              goldReward: 120,
            },
          ]),
        ],
      },
      {
        id: uid(),
        title: "2. Bosque das Palavras",
        topic: "Língua Portuguesa",
        icon: "grimoire",
        courses: [
          makeCourse("DOCS", "Leitura, Semântica & Classes de Palavras", [
            {
              title: "1.1 Análise de textos variados, digitais (e-mails, redes) e multimodais (gráficos, tabelas)",
              stepType: "LESSON",
              xpReward: 40,
              goldReward: 30,
            },
            {
              title: "1.2 Tipos textuais, figuras de linguagem, denotação e conotação",
              stepType: "LESSON",
              xpReward: 40,
              goldReward: 30,
            },
            {
              title: "2.1 Ortografia oficial e 2.2 Sinônimos, antônimos e semântica",
              stepType: "LESSON",
              xpReward: 40,
              goldReward: 30,
            },
            {
              title: "2.3 Emprego das classes de palavras e colocação pronominal",
              stepType: "LESSON",
              xpReward: 50,
              goldReward: 35,
            },
            {
              title: "3.1 Coesão, coerência e conectores + 3.2 Tempos e modos verbais",
              stepType: "LESSON",
              xpReward: 50,
              goldReward: 35,
            },
            { title: "Bateria de Questões: Interpretação, Classes e Coesão", stepType: "QUIZ", xpReward: 30, goldReward: 25 },
          ]),
          makeCourse("DOCS", "Sintaxe, Crase, Pontuação & Reescrita", [
            { title: "4.1 Estrutura de orações e períodos", stepType: "LESSON", xpReward: 45, goldReward: 35 },
            { title: "4.2 Relações de coordenação e subordinação", stepType: "LESSON", xpReward: 45, goldReward: 35 },
            { title: "4.3 Concordância verbal e nominal", stepType: "LESSON", xpReward: 50, goldReward: 35 },
            { title: "4.4 Regência verbal e nominal + uso da crase", stepType: "LESSON", xpReward: 50, goldReward: 35 },
            { title: "5.1 Uso correto dos sinais de pontuação", stepType: "LESSON", xpReward: 45, goldReward: 35 },
            {
              title: "6.1 Reescrita de frases e textos + 6.2 Adequação de linguagem",
              stepType: "LESSON",
              xpReward: 45,
              goldReward: 35,
            },
            {
              title: "Boss do Bosque: Mini-Simulado de Português (25 questões + caderno de erros)",
              stepType: "BOSS_PROJECT",
              xpReward: 150,
              goldReward: 120,
            },
          ]),
        ],
      },
      {
        id: uid(),
        title: "3. Ponte da Lógica",
        topic: "Raciocínio Lógico & Matemática",
        icon: "calculator",
        courses: [
          makeCourse("DOCS", "Matemática Básica & Financeira", [
            { title: "1.1 Operações com conjuntos numéricos (base do zero)", stepType: "LESSON", xpReward: 40, goldReward: 30 },
            {
              title: "1.2 Razão, proporção, porcentagem e regra de três (simples e composta)",
              stepType: "LESSON",
              xpReward: 50,
              goldReward: 40,
            },
            { title: "1.3 Funções e equações de 1º e 2º graus", stepType: "LESSON", xpReward: 45, goldReward: 35 },
            { title: "1.4 Progressões aritmética (PA) e geométrica (PG)", stepType: "LESSON", xpReward: 45, goldReward: 35 },
            {
              title: "5.1 Juros simples e compostos + 5.2 Descontos e taxas",
              stepType: "LESSON",
              xpReward: 50,
              goldReward: 40,
            },
            {
              title: "Bateria de Questões: Porcentagem, Regra de Três e Financeira",
              stepType: "QUIZ",
              xpReward: 30,
              goldReward: 25,
            },
          ]),
          makeCourse("DOCS", "Raciocínio Lógico, Contagem & Dados", [
            {
              title: "3.1 Estruturas lógicas e argumentação (dedução e indução)",
              stepType: "LESSON",
              xpReward: 45,
              goldReward: 35,
            },
            {
              title: "3.2 Diagramas lógicos e 3.3 Proposições e conectivos (tabela-verdade)",
              stepType: "LESSON",
              xpReward: 55,
              goldReward: 40,
            },
            {
              title: "2.1 Princípios de contagem (arranjos, combinações e permutações)",
              stepType: "LESSON",
              xpReward: 50,
              goldReward: 40,
            },
            { title: "2.2 Noções de probabilidade", stepType: "LESSON", xpReward: 45, goldReward: 35 },
            {
              title: "4.1 Estatística básica (média, moda, mediana) e 4.2 Gráficos e tabelas",
              stepType: "LESSON",
              xpReward: 40,
              goldReward: 30,
            },
            {
              title: "Boss da Ponte: Mini-Simulado de RLM (20 questões cronometradas)",
              stepType: "BOSS_PROJECT",
              xpReward: 150,
              goldReward: 120,
            },
          ]),
        ],
      },
      {
        id: uid(),
        title: "4. Portal do Serviço Público",
        topic: "Ética & Legislação Administrativa",
        icon: "scale",
        courses: [
          makeCourse("DOCS", "Ética, Princípios & Leis Administrativas", [
            { title: "1.1 Ética na função pública e conduta profissional", stepType: "LESSON", xpReward: 40, goldReward: 30 },
            {
              title: "1.2 Princípios Constitucionais — LIMPE (Art. 37 da Constituição Federal)",
              stepType: "LESSON",
              xpReward: 45,
              goldReward: 35,
            },
            {
              title: "2.1 Lei nº 8.429/1992 (Improbidade Administrativa): atos e sanções",
              stepType: "LESSON",
              xpReward: 50,
              goldReward: 40,
            },
            {
              title: "3.1 Lei nº 9.784/1999 (Processo Administrativo): princípios, direitos e deveres",
              stepType: "LESSON",
              xpReward: 45,
              goldReward: 35,
            },
            {
              title: "3.2 Processo Administrativo: instrução, motivação, decisão e recursos",
              stepType: "LESSON",
              xpReward: 45,
              goldReward: 35,
            },
            {
              title: "4.1 e 4.2 Lei nº 12.527/2011 (LAI): transparência ativa/passiva, prazos e recursos",
              stepType: "LESSON",
              xpReward: 50,
              goldReward: 40,
            },
            {
              title: "5.1 Lei nº 13.709/2018 (LGPD): conceitos, princípios e bases legais",
              stepType: "LESSON",
              xpReward: 50,
              goldReward: 40,
            },
            {
              title: "5.2 LGPD: direitos dos titulares, poder público e segurança de dados",
              stepType: "LESSON",
              xpReward: 45,
              goldReward: 35,
            },
            {
              title: "Leitura de Lei Seca + Quiz: Art. 37, LAI, LGPD e Lei 9.784/99",
              stepType: "QUIZ",
              xpReward: 35,
              goldReward: 30,
            },
          ]),
        ],
      },
      {
        id: uid(),
        title: "5. Fortaleza CONFEF",
        topic: "Legislação do Sistema CONFEF/CREFs",
        icon: "building",
        courses: [
          makeCourse("DOCS", "Leis do Órgão & Regimento Interno", [
            {
              title: "6.1 Lei nº 9.696/1998 e alterações da Lei nº 14.386/2022 (leitura guiada)",
              stepType: "LESSON",
              xpReward: 50,
              goldReward: 40,
            },
            {
              title: "6.2 Regulamentação da profissão de Educação Física, registro e fiscalização",
              stepType: "LESSON",
              xpReward: 45,
              goldReward: 35,
            },
            {
              title: "6.3 Natureza jurídica, organização e competências do CONFEF e dos CREFs",
              stepType: "LESSON",
              xpReward: 45,
              goldReward: 35,
            },
            {
              title: "7.1 Resolução CONFEF nº 448/2022 (Regimento Interno): finalidades, órgãos e competências",
              stepType: "LESSON",
              xpReward: 55,
              goldReward: 45,
            },
            {
              title: "Boss da Fortaleza: Revisão de Lei Seca + Simulado CONFEF/Ética (25 questões)",
              stepType: "BOSS_PROJECT",
              xpReward: 150,
              goldReward: 120,
            },
          ]),
        ],
      },
      {
        id: uid(),
        title: "6. Castelo da Gestão",
        topic: "Conhecimentos Específicos (Assistente Adm.)",
        icon: "briefcase",
        courses: [
          makeCourse("DOCS", "Administração, Atendimento & Redação Oficial", [
            {
              title: "1.1 Funções administrativas, estrutura organizacional, eficiência, eficácia e efetividade",
              stepType: "LESSON",
              xpReward: 45,
              goldReward: 35,
            },
            {
              title: "1.2 Rotinas, agendas, prazos, reuniões e apoio logístico a eventos",
              stepType: "LESSON",
              xpReward: 40,
              goldReward: 30,
            },
            {
              title: "1.3 Procedimentos operacionais, fluxogramas, checklists, indicadores e relatórios",
              stepType: "LESSON",
              xpReward: 45,
              goldReward: 35,
            },
            {
              title: "2.1 Atendimento presencial, telefônico e digital; comunicação, cortesia e conflitos",
              stepType: "LESSON",
              xpReward: 40,
              goldReward: 30,
            },
            {
              title: "2.2 Registro, classificação, encaminhamento e acompanhamento de solicitações",
              stepType: "LESSON",
              xpReward: 40,
              goldReward: 30,
            },
            {
              title: "3.1 Redação Oficial: atributos e Padrão Ofício (Manual da Presidência)",
              stepType: "LESSON",
              xpReward: 50,
              goldReward: 40,
            },
            {
              title: "3.2 Elaboração e conferência de ofícios, atas, formulários, relatórios e e-mails",
              stepType: "LESSON",
              xpReward: 45,
              goldReward: 35,
            },
            {
              title: "Bateria de Questões: Administração, Atendimento e Redação Oficial",
              stepType: "QUIZ",
              xpReward: 30,
              goldReward: 25,
            },
          ]),
          makeCourse("DOCS", "Arquivologia, Licitações (14.133) & Patrimônio", [
            {
              title: "4.1 Protocolo: recebimento, registro, distribuição, autuação e tramitação",
              stepType: "LESSON",
              xpReward: 45,
              goldReward: 35,
            },
            {
              title: "4.2 Classificação, arquivamento, temporalidade e destinação (Lei nº 8.159/1991)",
              stepType: "LESSON",
              xpReward: 50,
              goldReward: 40,
            },
            {
              title: "4.3 Arquivos físicos e digitais: indexação, versões, acesso e preservação",
              stepType: "LESSON",
              xpReward: 45,
              goldReward: 35,
            },
            {
              title: "5.1 Licitação e contratação direta: pesquisa de preços, cotações e documentação",
              stepType: "LESSON",
              xpReward: 50,
              goldReward: 40,
            },
            {
              title: "5.2 Fiscalização de contratos: prazos, obrigações e ocorrências (Lei nº 14.133/2021)",
              stepType: "LESSON",
              xpReward: 55,
              goldReward: 45,
            },
            {
              title: "5.3 Convênios e patrocínios: comprovação, prestação de contas e auditorias",
              stepType: "LESSON",
              xpReward: 45,
              goldReward: 35,
            },
            {
              title: "6.1 Materiais: requisição, recebimento, armazenagem, estoques e inventário",
              stepType: "LESSON",
              xpReward: 45,
              goldReward: 35,
            },
            {
              title: "6.2 Patrimônio: registro, movimentação, conservação, termos e manutenção",
              stepType: "LESSON",
              xpReward: 45,
              goldReward: 35,
            },
            {
              title: "Boss do Castelo: Simulado Completo de Conhecimentos Específicos (30 questões)",
              stepType: "BOSS_PROJECT",
              xpReward: 160,
              goldReward: 130,
            },
          ]),
        ],
      },
      {
        id: uid(),
        title: "7. Torre da Discursiva",
        topic: "Atualidades & Prova Discursiva",
        icon: "pencil",
        courses: [
          makeCourse("DOCS", "Repertório de Atualidades (Nível Médio)", [
            {
              title: "1.1 Política nacional/internacional e 1.2 Relações, tratados e conflitos",
              stepType: "LESSON",
              xpReward: 40,
              goldReward: 30,
            },
            { title: "2.1 Eventos econômicos relevantes (Brasil e mundo)", stepType: "LESSON", xpReward: 40, goldReward: 30 },
            {
              title: "3.1 Questões sociais (saúde, educação, segurança) e 3.2/3.3 Cultura e ciência",
              stepType: "LESSON",
              xpReward: 40,
              goldReward: 30,
            },
            {
              title: "4.1 Mudanças climáticas, sustentabilidade, 4.2 eventos e 4.3 preservação ambiental",
              stepType: "LESSON",
              xpReward: 40,
              goldReward: 30,
            },
            {
              title: "5.1 Novas tecnologias e 5.2 Ciência da computação, internet e IA",
              stepType: "LESSON",
              xpReward: 40,
              goldReward: 30,
            },
            {
              title: "Treino de Estrutura Discursiva: introdução, 2 argumentos e conclusão",
              stepType: "QUIZ",
              xpReward: 35,
              goldReward: 30,
            },
            {
              title: "Boss Final: Simulado Geral CONFEF 2026 + Redação Discursiva Cronometrada",
              stepType: "BOSS_PROJECT",
              xpReward: 200,
              goldReward: 160,
            },
          ]),
        ],
      },
    ],
  };
}
