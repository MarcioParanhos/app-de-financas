// Separa a medição agregada de visitas por área, sem cookie novo e sem
// identificar a pessoa. O Web Analytics do plano atual não tem eventos
// personalizados, então a área entra no caminho registrado:
//
//   myfinzy.com.br/          -> /site
//   myfinzy.com.br/planos    -> /site/planos
//   app.myfinzy.com.br/      -> /app/instalado ou /app/navegador
//
// A consulta (query) e o fragmento são removidos antes do registro, para
// nenhum token ou parâmetro de link entrar na medição.
const LANDING_HOSTS = new Set(["myfinzy.com.br", "www.myfinzy.com.br"]);

export function analyticsPath(rawUrl: string, installed: boolean): string {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return installed ? "/app/instalado" : "/app/navegador";
  }

  const host = url.hostname.toLowerCase();
  const path = url.pathname === "/" ? "" : url.pathname.replace(/\/$/, "");

  if (LANDING_HOSTS.has(host)) return `/site${path}`;
  // Fora dos domínios oficiais (prévia, localhost), a rota da landing
  // continua contando como site e o restante como app.
  if (path === "/landing") return "/site";
  if (path.startsWith("/landing/")) return `/site${path.slice("/landing".length)}`;

  return `/app/${installed ? "instalado" : "navegador"}${path}`;
}

export function analyticsUrl(rawUrl: string, installed: boolean): string {
  try {
    const url = new URL(rawUrl);
    url.pathname = analyticsPath(rawUrl, installed);
    url.search = "";
    url.hash = "";
    return url.toString();
  } catch {
    return rawUrl;
  }
}
