import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "StudyQuest — Jornada de Estudos 2D",
    short_name: "StudyQuest",
    description:
      "Transforme sua trilha de estudos Udemy e DIO em uma jornada 2D aconchegante com XP, Ouro e recompensas reais.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#111a16",
    theme_color: "#111a16",
    categories: ["education", "productivity", "games"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
