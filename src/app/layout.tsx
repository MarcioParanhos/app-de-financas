import "./tabler-desktop.css";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { Sora } from "next/font/google";
const sora = Sora({ subsets: ["latin"], weight: ["400","600","700","800"], variable: "--font-sora" });
import type { Metadata, Viewport } from "next";
export const metadata: Metadata = { title: "MyFinzy", description: "MyFinzy — cartões, contas, metas e investimentos num só lugar.", manifest: "/manifest.webmanifest", appleWebApp: { capable: true, title: "MyFinzy", statusBarStyle: "black-translucent" }, icons: { icon: "/icons/icon.svg", apple: "/icons/apple-touch-icon.png" } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: [{ media: "(prefers-color-scheme: light)", color: "#eceae4" }, { media: "(prefers-color-scheme: dark)", color: "#101215" }] };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="pt-BR" suppressHydrationWarning className={sora.variable}><body>{children}<Analytics /></body></html>;
}
