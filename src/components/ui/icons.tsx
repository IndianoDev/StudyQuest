import type { ComponentType, SVGProps } from "react";
import type { RegionIconId } from "@/lib/types";

import { Archive } from "pixelarticons/react/Archive.js";
import { ArrowDown } from "pixelarticons/react/ArrowDown.js";
import { ArrowLeft } from "pixelarticons/react/ArrowLeft.js";
import { ArrowRight } from "pixelarticons/react/ArrowRight.js";
import { ArrowsHorizontal } from "pixelarticons/react/ArrowsHorizontal.js";
import { ArrowUp } from "pixelarticons/react/ArrowUp.js";
import { Backpack } from "pixelarticons/react/Backpack.js";
import { BellRing } from "pixelarticons/react/BellRing.js";
import { Blocks } from "pixelarticons/react/Blocks.js";
import { BookOpen } from "pixelarticons/react/BookOpen.js";
import { Briefcase } from "pixelarticons/react/Briefcase.js";
import { Building } from "pixelarticons/react/Building.js";
import { Bulletlist } from "pixelarticons/react/Bulletlist.js";
import { Cake } from "pixelarticons/react/Cake.js";
import { Calculator } from "pixelarticons/react/Calculator.js";
import { Check } from "pixelarticons/react/Check.js";
import { CheckboxOn } from "pixelarticons/react/CheckboxOn.js";
import { ChevronDown } from "pixelarticons/react/ChevronDown.js";
import { ChevronUp } from "pixelarticons/react/ChevronUp.js";
import { Circle } from "pixelarticons/react/Circle.js";
import { CircleQuestion } from "pixelarticons/react/CircleQuestion.js";
import { Clapperboard } from "pixelarticons/react/Clapperboard.js";
import { Clipboard } from "pixelarticons/react/Clipboard.js";
import { Close } from "pixelarticons/react/Close.js";
import { Cloud } from "pixelarticons/react/Cloud.js";
import { CloudServer } from "pixelarticons/react/CloudServer.js";
import { CloudSun } from "pixelarticons/react/CloudSun.js";
import { Code } from "pixelarticons/react/Code.js";
import { Coffee } from "pixelarticons/react/Coffee.js";
import { Coins } from "pixelarticons/react/Coins.js";
import { Compass } from "pixelarticons/react/Compass.js";
import { Computer } from "pixelarticons/react/Computer.js";
import { Download } from "pixelarticons/react/Download.js";
import { ExternalLink } from "pixelarticons/react/ExternalLink.js";
import { FileText } from "pixelarticons/react/FileText.js";
import { Fire } from "pixelarticons/react/Fire.js";
import { Flag } from "pixelarticons/react/Flag.js";
import { Gamepad } from "pixelarticons/react/Gamepad.js";
import { Gear } from "pixelarticons/react/Gear.js";
import { Gift } from "pixelarticons/react/Gift.js";
import { GitBranch } from "pixelarticons/react/GitBranch.js";
import { Globe } from "pixelarticons/react/Globe.js";
import { Heart } from "pixelarticons/react/Heart.js";
import { Home } from "pixelarticons/react/Home.js";
import { Link } from "pixelarticons/react/Link.js";
import { Lock } from "pixelarticons/react/Lock.js";
import { Logout } from "pixelarticons/react/Logout.js";
import { Mail } from "pixelarticons/react/Mail.js";
import { Map } from "pixelarticons/react/Map.js";
import { Monitor } from "pixelarticons/react/Monitor.js";
import { Moon } from "pixelarticons/react/Moon.js";
import { Notebook } from "pixelarticons/react/Notebook.js";
import { Pencil } from "pixelarticons/react/Pencil.js";
import { Play } from "pixelarticons/react/Play.js";
import { PlusBox } from "pixelarticons/react/PlusBox.js";
import { Receipt } from "pixelarticons/react/Receipt.js";
import { Reload } from "pixelarticons/react/Reload.js";
import { Save } from "pixelarticons/react/Save.js";
import { Scale } from "pixelarticons/react/Scale.js";
import { Server } from "pixelarticons/react/Server.js";
import { Shield } from "pixelarticons/react/Shield.js";
import { Skull } from "pixelarticons/react/Skull.js";
import { Smartphone } from "pixelarticons/react/Smartphone.js";
import { Sofa } from "pixelarticons/react/Sofa.js";
import { Sparkles } from "pixelarticons/react/Sparkles.js";
import { Store } from "pixelarticons/react/Store.js";
import { Sun } from "pixelarticons/react/Sun.js";
import { Sword } from "pixelarticons/react/Sword.js";
import { Teach } from "pixelarticons/react/Teach.js";
import { Tools } from "pixelarticons/react/Tools.js";
import { Trophy } from "pixelarticons/react/Trophy.js";
import { Undo } from "pixelarticons/react/Undo.js";
import { User } from "pixelarticons/react/User.js";
import { Users } from "pixelarticons/react/Users.js";
import { Zap } from "pixelarticons/react/Zap.js";

export type PixelIconComponent = ComponentType<SVGProps<SVGSVGElement>>;

/**
 * Registro centralizado de ícones em pixel art (`pixelarticons`).
 * Todos importados por arquivo individual (24x24 grid) com cor controlada por classes Tailwind.
 *
 * Alternativas usadas para ícones ausentes na pixelarticons:
 * - Ticket / Cupom -> Receipt
 * - Dragão (Boss) -> Skull
 * - Peça de quebra-cabeça (Quiz) -> CircleQuestion
 * - Capelo / Formatura -> Teach
 * - Hambúrguer -> Cake
 */
export const ICONS = {
  // Navegação e HUD
  map: Map,
  grimoire: BookOpen,
  tavern: Store,
  tickets: Receipt,
  backpack: Backpack,
  bell: BellRing,
  signOut: Logout,
  weather: CloudSun,
  sun: Sun,
  moon: Moon,
  users: Users,
  swap: ArrowsHorizontal,
  coin: Coins,
  flame: Fire,
  shield: Shield,

  // Status, ações e controles
  check: Check,
  checkCircle: CheckboxOn,
  lock: Lock,
  close: Close,
  chevronUp: ChevronUp,
  chevronDown: ChevronDown,
  arrowRight: ArrowRight,
  arrowLeft: ArrowLeft,
  arrowUp: ArrowUp,
  arrowDown: ArrowDown,
  externalLink: ExternalLink,
  undo: Undo,
  sparkles: Sparkles,
  quest: Sword,
  boss: Skull,
  quiz: CircleQuestion,
  platform: Teach,
  compass: Compass,
  tools: Tools,
  pencil: Pencil,
  notebook: Notebook,
  archive: Archive,
  link: Link,
  clipboard: Clipboard,
  download: Download,
  settings: Gear,
  cloud: Cloud,
  cloudServer: CloudServer,
  save: Save,
  smartphone: Smartphone,
  addHome: PlusBox,
  sync: Reload,
  circle: Circle,
  mail: Mail,
  user: User,
  code: Code,
  heart: Heart,
  home: Home,
  list: Bulletlist,
  play: Play,
  fileText: FileText,
  trophy: Trophy,
  flag: Flag,
  zap: Zap,

  // Prêmios da Taverna
  gift: Gift,
  gamepad: Gamepad,
  movie: Clapperboard,
  food: Cake,
  rest: Sofa,
  coffee: Coffee,

  // Ícones de módulos / matérias
  monitor: Monitor,
  computer: Computer,
  calculator: Calculator,
  scale: Scale,
  building: Building,
  briefcase: Briefcase,
  server: Server,
  blocks: Blocks,
  gitBranch: GitBranch,
  globe: Globe,
} as const satisfies Record<string, PixelIconComponent>;

export type IconName = keyof typeof ICONS;

export interface PixelIconProps extends Omit<SVGProps<SVGSVGElement>, "width" | "height"> {
  name: IconName;
  /** Tamanho base do grid pixelarticons (24 ou 48). Ajuste visual fino via className Tailwind (ex: w-4 h-4). */
  size?: 24 | 48;
  /** Por padrão true (decorativo); passe false + aria-label se o ícone for informativo isolado. */
  decorative?: boolean;
}

export function PixelIcon({
  name,
  size = 24,
  decorative = true,
  className,
  ...rest
}: PixelIconProps) {
  const Comp = ICONS[name];
  return (
    <Comp
      width={size}
      height={size}
      aria-hidden={decorative ? true : undefined}
      focusable="false"
      className={className ? `shrink-0 ${className}` : "shrink-0"}
      {...rest}
    />
  );
}

/** Catálogo de ícones selecionáveis para paradas/módulos no Grimório e Mapa 2D */
export const REGION_ICON_OPTIONS: ReadonlyArray<{ id: RegionIconId; label: string }> = [
  { id: "grimoire", label: "Livro" },
  { id: "fileText", label: "Texto" },
  { id: "calculator", label: "Cálculo" },
  { id: "monitor", label: "Informática" },
  { id: "scale", label: "Leis / Ética" },
  { id: "building", label: "Instituição" },
  { id: "briefcase", label: "Gestão" },
  { id: "pencil", label: "Redação" },
  { id: "globe", label: "Atualidades" },
  { id: "compass", label: "Trilha" },
  { id: "flag", label: "Marco" },
  { id: "trophy", label: "Simulado" },
  { id: "server", label: "Infra" },
  { id: "blocks", label: "Arquitetura" },
  { id: "gitBranch", label: "Fluxo" },
  { id: "zap", label: "Eventos" },
  { id: "cloudServer", label: "Nuvem" },
];

/** Padrão neutro de ícones quando um módulo não define ícone explícito (sem acoplamento a tecnologia) */
export const NEUTRAL_REGION_FALLBACK_ICONS: readonly RegionIconId[] = [
  "compass",
  "grimoire",
  "fileText",
  "flag",
  "trophy",
];

const REGION_ICON_SET = new Set<string>(REGION_ICON_OPTIONS.map((o) => o.id));

export function isValidRegionIcon(value: unknown): value is RegionIconId {
  return typeof value === "string" && REGION_ICON_SET.has(value);
}

export function resolveRegionIcon(icon: RegionIconId | undefined, index: number): RegionIconId {
  if (icon && REGION_ICON_SET.has(icon)) return icon;
  return NEUTRAL_REGION_FALLBACK_ICONS[index % NEUTRAL_REGION_FALLBACK_ICONS.length];
}
