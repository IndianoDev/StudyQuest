"use client";

/**
 * Renderiza ícones em pixel art HD extraídos do atlas /assets/map/sprites-emblems.png
 * (moeda dourada, chama da fogueira e escudo esmeralda do Dia Livre).
 */
export function PixelAtlasIcon({
  kind,
  size = 20,
  className = "",
}: {
  kind: "coin" | "flame" | "shield";
  size?: number;
  className?: string;
}) {
  // No atlas 256x128:
  // coin frame 0: (0, 80, 20, 20)
  // flame: (80, 80, 20, 20)
  // shield: (100, 80, 20, 20)
  const offsetX = kind === "coin" ? 0 : kind === "flame" ? 80 : 100;
  const scale = size / 20;

  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 pixel-canvas select-none ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundImage: 'url("/assets/map/sprites-emblems.png")',
        backgroundRepeat: "no-repeat",
        backgroundSize: `${256 * scale}px ${128 * scale}px`,
        backgroundPosition: `-${offsetX * scale}px -${80 * scale}px`,
      }}
    />
  );
}
