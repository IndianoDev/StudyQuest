import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: "StudyQuest — Jornada de Estudos 2D",
  description:
    "Sua trilha de Arquitetura e Engenharia de Software em um mundo 2D aconchegante com XP, Ouro e recompensas reais.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "StudyQuest",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#101815" },
    { media: "(prefers-color-scheme: light)", color: "#f7f2e7" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${jakarta.variable} ${jetbrains.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col selection:bg-emerald-500/30">{children}</body>
    </html>
  );
}
