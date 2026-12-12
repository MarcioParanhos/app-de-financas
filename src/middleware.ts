import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Roteamento por domínio, no mesmo projeto Vercel:
//
//   myfinzy.com.br / www.myfinzy.com.br  -> landing page (/landing)
//   app.myfinzy.com.br                   -> aplicativo (login/app)
//   *.vercel.app, localhost e outros     -> aplicativo (não quebra quem já usa)
//
// Só a raiz "/" muda conforme o host. APIs, arquivos do PWA (manifest,
// service worker, ícones) e assets do Next passam direto, sem rewrite.
// Páginas públicas (/planos, /privacidade, /termos) abrem nos dois
// domínios: no principal são parte do site e no app não quebram nada.
const LANDING_HOSTS = new Set(["myfinzy.com.br", "www.myfinzy.com.br"]);
const APP_HOST = "app.myfinzy.com.br";

export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") || "").split(":")[0].toLowerCase();
  const { pathname, searchParams } = req.nextUrl;

  if (LANDING_HOSTS.has(host)) {
    // Link de recuperação de senha aberto no domínio da landing vai para o
    // domínio do app, onde a tela de nova senha funciona.
    if (pathname === "/" && searchParams.has("resetToken")) {
      const url = new URL(`https://${APP_HOST}/`);
      url.search = req.nextUrl.search;
      return NextResponse.redirect(url);
    }
    if (pathname === "/") {
      const url = req.nextUrl.clone();
      url.pathname = "/landing";
      return NextResponse.rewrite(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  // Ignora APIs, internals do Next e qualquer arquivo com extensão
  // (manifest.webmanifest, sw.js, ícones, favicon...).
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
