import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { Libre_Caslon_Display, Libre_Franklin } from "next/font/google";
import "./globals.css";

const display = Libre_Caslon_Display({ subsets: ["latin"], weight: "400", variable: "--font-caslon" });
const body = Libre_Franklin({ subsets: ["latin"], variable: "--font-franklin" });

export const metadata: Metadata = {
  title: "VoltaAí: traga de volta a cliente que passou do dia",
  description: "Para lash, nail e sobrancelha. Veja quem está na hora da manutenção e chame pelo WhatsApp com a mensagem pronta.",
  icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = { themeColor: "#1f3b2d" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection(); // página gerada a cada acesso, para receber o código da CSP (src/proxy.ts)
  return (<html lang="pt-BR" className={`${display.variable} ${body.variable}`}><body className="font-sans antialiased">{children}</body></html>);
}
