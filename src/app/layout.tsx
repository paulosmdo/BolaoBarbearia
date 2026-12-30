import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Inter } from "next/font/google";
import "./globals.css";

const bebas = Bebas_Neue({ weight: "400", subsets: ["latin"], variable: "--font-bebas" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Bolão da Barbearia — Mega da Virada 3100",
  description: "Conferência dos jogos do bolão da barbearia na Mega da Virada (Concurso 3100). Rumo ao jatinho! 💈💸",
  openGraph: {
    title: "Bolão da Barbearia — Mega da Virada 3100",
    description: "Confere aí se a gente ficou milionário 💈💸",
    locale: "pt_BR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${bebas.variable} ${inter.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
