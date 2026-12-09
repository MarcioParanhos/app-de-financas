import "./globals.css";
import type { Metadata, Viewport } from "next";
export const metadata: Metadata = { title: "App de Finanças", description: "Cartões, contas, metas e investimentos num só lugar.", manifest: "/manifest.webmanifest", appleWebApp: { capable: true, title: "Finanças", statusBarStyle: "black-translucent" }, icons: { icon: "/icons/icon.svg", apple: "/icons/icon.svg" } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f6f7f9" }, { media: "(prefers-color-scheme: dark)", color: "#0b0f14" }] };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="pt-BR" suppressHydrationWarning><body>{children}</body></html>;
}
