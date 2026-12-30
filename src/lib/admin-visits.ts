// Visualizações da Administração: lê o Vercel Web Analytics pelo servidor,
// com a chave guardada só em variável de ambiente. Nada de chave no
// navegador e nenhum dado de finanças ou de lista envolvido.
//
// Áreas separadas pelo caminho registrado na medição:
//   /site/...            landing e páginas públicas
//   /app/instalado       app de finanças instalado
//   /app/navegador       app de finanças pelo navegador
//   /mercado/instalado   mercado instalado (projeto separado)
//   /mercado/navegador   mercado pelo navegador
//
// Os dias seguem o relógio da Vercel (UTC), que vira às 21h no horário
// de Salvador. A tela avisa isso em linguagem simples.

export type VisitCounts = { visitors: number; pageviews: number };
export type VisitPeriods = { today: VisitCounts; yesterday: VisitCounts; last7: VisitCounts };
export type VisitDay = { date: string; site: number; app: number; market: number };

export type VisitsPayload = {
  setupRequired: boolean;
  updatedAt: string;
  site: VisitPeriods | null;
  app: (VisitPeriods & { installed: VisitPeriods; browser: VisitPeriods }) | null;
  market: (VisitPeriods & { installed: VisitPeriods; browser: VisitPeriods }) | null;
  marketError: string | null;
  days: VisitDay[];
};

const API = "https://api.vercel.com/v1/query/web-analytics/visits";
const TEAM_SLUG = process.env.VERCEL_TEAM_SLUG?.trim() || "marcioparanhos-projects";
const APP_PROJECT = process.env.VERCEL_APP_PROJECT?.trim() || "app-de-financas";
const MARKET_PROJECT = process.env.VERCEL_MARKET_PROJECT?.trim() || "lista-de-compras-nextjs";

const zero = (): VisitCounts => ({ visitors: 0, pageviews: 0 });
const zeroPeriods = (): VisitPeriods => ({ today: zero(), yesterday: zero(), last7: zero() });

function dayStart(offsetDays: number): Date {
  const now = new Date();
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return new Date(start + offsetDays * 24 * 60 * 60 * 1000);
}

async function vercelGet(path: string, params: Record<string, string>, token: string) {
  const url = new URL(`${API}/${path}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  url.searchParams.set("slug", TEAM_SLUG);
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const json = (await response.json().catch(() => ({}))) as any;
  if (!response.ok) {
    const code = json?.error?.code || "";
    const error = new Error(code || `vercel_${response.status}`);
    (error as any).code = code;
    throw error;
  }
  return json;
}

async function count(
  project: string,
  filter: string,
  since: Date,
  until: Date,
  token: string
): Promise<VisitCounts> {
  const json = await vercelGet(
    "count",
    {
      projectId: project,
      since: since.toISOString(),
      until: until.toISOString(),
      filter,
    },
    token
  );
  return {
    visitors: Number(json?.data?.visitors || 0),
    pageviews: Number(json?.data?.pageviews || 0),
  };
}

async function periods(project: string, prefix: string, token: string): Promise<VisitPeriods> {
  const filter = `startswith(requestPath, '${prefix}')`;
  const [today, yesterday, last7] = await Promise.all([
    count(project, filter, dayStart(0), dayStart(1), token),
    count(project, filter, dayStart(-1), dayStart(0), token),
    count(project, filter, dayStart(-6), dayStart(1), token),
  ]);
  return { today, yesterday, last7 };
}

async function dailyPageviews(
  project: string,
  classify: (path: string) => "site" | "app" | "market" | null,
  token: string
): Promise<Map<string, { site: number; app: number; market: number }>> {
  const json = await vercelGet(
    "aggregate",
    {
      projectId: project,
      since: dayStart(-6).toISOString(),
      until: dayStart(1).toISOString(),
      by: "day,requestPath",
      limit: "100",
    },
    token
  );
  const byDate = new Map<string, { site: number; app: number; market: number }>();
  for (const row of Array.isArray(json?.data) ? json.data : []) {
    const area = classify(String(row.requestPath || ""));
    if (!area || !row.timestamp) continue;
    const date = String(row.timestamp).slice(0, 10);
    const entry = byDate.get(date) || { site: 0, app: 0, market: 0 };
    entry[area] += Number(row.pageviews || 0);
    byDate.set(date, entry);
  }
  return byDate;
}

let cache: { at: number; payload: VisitsPayload } | null = null;

export async function loadVisits(): Promise<VisitsPayload> {
  if (cache && Date.now() - cache.at < 5 * 60 * 1000) return cache.payload;

  const token = process.env.VERCEL_ACCESS_TOKEN?.trim();
  const base: VisitsPayload = {
    setupRequired: !token,
    updatedAt: new Date().toISOString(),
    site: null,
    app: null,
    market: null,
    marketError: null,
    days: [],
  };
  if (!token) return base;

  const [site, app, appInstalled, appBrowser] = await Promise.all([
    periods(APP_PROJECT, "/site", token),
    periods(APP_PROJECT, "/app/", token),
    periods(APP_PROJECT, "/app/instalado", token),
    periods(APP_PROJECT, "/app/navegador", token),
  ]);

  let market: VisitsPayload["market"] = null;
  let marketError: string | null = null;
  try {
    const [all, installed, browser] = await Promise.all([
      periods(MARKET_PROJECT, "/mercado/", token),
      periods(MARKET_PROJECT, "/mercado/instalado", token),
      periods(MARKET_PROJECT, "/mercado/navegador", token),
    ]);
    market = { ...all, installed, browser };
  } catch (error: any) {
    marketError =
      error?.code === "web_analytics_not_enabled"
        ? "A contagem do mercado ainda não foi ligada na Vercel."
        : "Não consegui ler as visitas do mercado agora.";
  }

  const days: VisitDay[] = [];
  try {
    const [appDays, marketDays] = await Promise.all([
      dailyPageviews(
        APP_PROJECT,
        (path) => (path.startsWith("/site") ? "site" : path.startsWith("/app/") ? "app" : null),
        token
      ),
      market
        ? dailyPageviews(MARKET_PROJECT, (path) => (path.startsWith("/mercado/") ? "market" : null), token)
        : Promise.resolve(new Map()),
    ]);
    for (let offset = -6; offset <= 0; offset++) {
      const date = dayStart(offset).toISOString().slice(0, 10);
      const a = appDays.get(date) || { site: 0, app: 0, market: 0 };
      const m = marketDays.get(date) || { site: 0, app: 0, market: 0 };
      days.push({ date, site: a.site, app: a.app, market: m.market });
    }
  } catch {
    // O gráfico é apoio; os cards acima continuam valendo sem ele.
  }

  const payload: VisitsPayload = {
    ...base,
    site,
    app: { ...app, installed: appInstalled, browser: appBrowser },
    market,
    marketError,
    days,
  };
  cache = { at: Date.now(), payload };
  return payload;
}

export { zeroPeriods };
