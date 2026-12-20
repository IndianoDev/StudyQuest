"use client";

import { useState } from "react";
import { useStudyQuestStore } from "@/lib/store";
import { PixelIcon } from "./ui/icons";

export function IosInstallBanner({ onOpenGuide }: { onOpenGuide: () => void }) {
  const dismissed = useStudyQuestStore((s) => s.data.settings.installHintDismissed);
  const dismissInstallHint = useStudyQuestStore((s) => s.dismissInstallHint);

  const [hiddenNow, setHiddenNow] = useState(false);

  const isStandalone =
    typeof window !== "undefined" &&
    (window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone));

  const isIOS = typeof window !== "undefined" && /iPad|iPhone|iPod/.test(window.navigator.userAgent);

  if (dismissed || hiddenNow || isStandalone) return null;

  return (
    <div className="rounded-2xl bg-gradient-to-r from-emerald-500/15 via-card to-amber-500/10 border border-emerald-500/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <PixelIcon name="smartphone" size={24} className="w-5 h-5 text-emerald-400" />
        <p className="leading-snug">
          {isIOS ? (
            <>
              <strong>Instale no seu iPhone:</strong> toque em{" "}
              <span className="px-1.5 py-0.5 rounded bg-card-elevated border border-border font-semibold inline-flex items-center gap-1">
                <span>Compartilhar</span>
                <PixelIcon name="externalLink" size={24} className="w-3 h-3" />
              </span>{" "}
              no Safari e depois em{" "}
              <span className="px-1.5 py-0.5 rounded bg-card-elevated border border-border font-semibold inline-flex items-center gap-1">
                <span>Adicionar à Tela de Início</span>
                <PixelIcon name="addHome" size={24} className="w-3 h-3" />
              </span>{" "}
              para tela cheia e Push!
            </>
          ) : (
            <>
              <strong>Pronto para seu iPhone & PC:</strong> instale como App (PWA) na Tela de Início do iOS para tela cheia e Notificações Push gratuitas.
            </>
          )}
        </p>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenGuide}
          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
        >
          Como instalar
        </button>
        <button
          type="button"
          onClick={() => {
            dismissInstallHint();
            setHiddenNow(true);
          }}
          aria-label="Ocultar aviso de instalação"
          className="p-1 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer flex items-center justify-center"
          title="Ocultar aviso"
        >
          <PixelIcon name="close" size={24} className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
