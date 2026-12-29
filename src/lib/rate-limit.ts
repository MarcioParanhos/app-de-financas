// Limite de tentativas (rate limit) dos pontos sensíveis: login,
// cadastro, código de convite de Espaço, troca de senha/e-mail,
// exclusão de conta e redefinição de senha.
//
// É uma proteção em memória, por instância do servidor: na Vercel
// cada instância tem o seu contador, então o limite real pode ser um
// pouco maior que o configurado quando há várias instâncias ativas.
// Mesmo assim, ele corta a força bruta simples (milhares de tentativas
// seguidas do mesmo IP/conta), que era o risco prático. Se um dia o
// app crescer, o passo seguinte é um contador compartilhado
// (banco/Redis) — a interface abaixo não muda.
//
// Uso típico nos pontos de senha: conferir antes (checkLimit),
// registrar só as falhas (hitLimit) e limpar no sucesso
// (clearLimit), para quem usa normalmente nunca esbarrar no limite.

type Entry = { count: number; resetAt: number };

const store = new Map<string, Entry>();

function prune(now: number) {
  // Evita a memória crescer sem fim com chaves velhas.
  if (store.size < 5000) return;
  for (const [key, entry] of store) {
    if (entry.resetAt <= now) store.delete(key);
  }
}

/**
 * Segundos que faltam para liberar a chave, ou 0 se ainda pode tentar.
 * Não registra tentativa.
 */
export function checkLimit(key: string, limit: number): number {
  const now = Date.now();
  const entry = store.get(key);
  if (!entry || entry.resetAt <= now) return 0;
  if (entry.count < limit) return 0;
  return Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
}

/** Registra uma tentativa/falha na janela informada. */
export function hitLimit(key: string, windowMs: number): void {
  const now = Date.now();
  prune(now);
  const entry = store.get(key);
  if (!entry || entry.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
  } else {
    entry.count += 1;
  }
}

/**
 * Conta a tentativa e já diz se estourou: devolve os segundos de
 * espera (> 0) quando o limite foi atingido, ou 0 se pode seguir.
 * Para pontos em que toda tentativa conta (ex.: cadastro).
 */
export function attemptLimit(key: string, limit: number, windowMs: number): number {
  const retryAfter = checkLimit(key, limit);
  if (retryAfter > 0) return retryAfter;
  hitLimit(key, windowMs);
  return 0;
}

/** Limpa o contador da chave (ex.: depois de um login certo). */
export function clearLimit(key: string): void {
  store.delete(key);
}

/** IP de quem chamou, atrás do proxy da Vercel. */
export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for") || "";
  const first = forwarded.split(",")[0]?.trim();
  const ip = first || req.headers.get("x-real-ip")?.trim() || "sem-ip";
  return ip.slice(0, 64);
}

// Mensagem amigável quando o limite é atingido, falando o tempo
// real de espera. Não revela se a conta existe nem qual limite foi
// atingido. Cadastro é 5 por hora: dizer alguns minutos seria mentira.
export function rateLimitMessage(retryAfterSec: number): string {
  const sec = Math.max(1, Math.ceil(retryAfterSec || 0));
  if (sec < 60) return "Muitas tentativas. Aguarde menos de 1 minuto e tente de novo.";
  const minutes = Math.ceil(sec / 60);
  if (minutes < 60) return `Muitas tentativas. Aguarde cerca de ${minutes} ${minutes === 1 ? "minuto" : "minutos"} e tente de novo.`;
  const hours = Math.ceil(minutes / 60);
  return `Muitas tentativas. Aguarde cerca de ${hours} ${hours === 1 ? "hora" : "horas"} e tente de novo.`;
}
export const RATE_LIMIT_MESSAGE = rateLimitMessage(15 * 60);

export function rateLimitHeaders(retryAfterSec: number): Record<string, string> {
  return { "Retry-After": String(Math.max(1, retryAfterSec)) };
}
