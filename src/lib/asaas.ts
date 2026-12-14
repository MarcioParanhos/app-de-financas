// Integração com o Asaas (assinatura Premium), só no servidor.
//
// A chave de API fica na variável ASAAS_API_KEY da Vercel e nunca
// chega ao navegador. O token do webhook fica em
// ASAAS_WEBHOOK_TOKEN, com valor diferente da chave, e é conferido
// no header asaas-access-token de cada aviso recebido.
//
// Como o MyFinzy promete não pedir CPF, a assinatura nasce numa
// página de pagamento do próprio Asaas: o servidor cria um link de
// pagamento recorrente para um usuário só, com limite de 1 venda, e
// a pessoa informa documento e forma de pagamento direto lá, Pix,
// boleto ou cartão. O MyFinzy não recebe nem guarda CPF, cartão ou
// dado bancário. Quem confirma o pagamento é o webhook, nunca o
// retorno do navegador.

import crypto from "crypto";
import {
  PREMIUM_PRICE_MONTHLY,
  PREMIUM_PRICE_YEARLY,
} from "./plan";

export type BillingCycle = "MONTHLY" | "YEARLY";

export const CYCLE_PRICE: Record<BillingCycle, number> = {
  MONTHLY: PREMIUM_PRICE_MONTHLY,
  YEARLY: PREMIUM_PRICE_YEARLY,
};

export const CYCLE_LABEL: Record<BillingCycle, string> = {
  MONTHLY: "mensal",
  YEARLY: "anual",
};

export function parseCycle(value: unknown): BillingCycle | null {
  if (value === "monthly" || value === "MONTHLY") return "MONTHLY";
  if (value === "yearly" || value === "YEARLY") return "YEARLY";
  return null;
}

// Pagamento só abre com as duas variáveis no lugar. Sem a chave, não
// dá para criar a cobrança. Sem o token do webhook, não dá para
// confirmar o pagamento com segurança. Nos dois casos a tela mostra
// o aviso elegante de pagamento em breve e nada quebra.
export function billingConfigured(): boolean {
  return Boolean(
    process.env.ASAAS_API_KEY?.trim() &&
      process.env.ASAAS_WEBHOOK_TOKEN?.trim(),
  );
}

function apiBaseUrl(): string {
  const raw = (process.env.ASAAS_API_URL || "https://api.asaas.com/v3").trim();
  const url = new URL(raw);
  // Só os domínios oficiais do Asaas, produção ou sandbox.
  if (
    url.protocol !== "https:" ||
    !["api.asaas.com", "api-sandbox.asaas.com"].includes(url.hostname)
  ) {
    throw new Error("ASAAS_API_URL fora dos domínios oficiais do Asaas.");
  }
  return raw.replace(/\/+$/, "");
}

export class AsaasError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "AsaasError";
    this.status = status;
  }
}

async function asaasRequest<T>(
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const key = process.env.ASAAS_API_KEY?.trim();
  if (!key) throw new AsaasError(503, "Pagamento ainda não configurado.");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(`${apiBaseUrl()}${path}`, {
      method: init.method || "GET",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "MyFinzy",
        access_token: key,
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: controller.signal,
      cache: "no-store",
    });
    const data: any = await response.json().catch(() => ({}));
    if (!response.ok) {
      const description =
        data?.errors?.[0]?.description ||
        data?.message ||
        "O Asaas não aceitou a operação agora.";
      // A descrição do Asaas ajuda a pessoa a corrigir o dado. A
      // chave nunca aparece em erro nem em log.
      throw new AsaasError(response.status, String(description).slice(0, 300));
    }
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

function appUrl(): string {
  const raw = (process.env.APP_URL || "https://app.myfinzy.com.br").trim();
  try {
    const url = new URL(raw);
    if (url.protocol === "https:") return raw.replace(/\/+$/, "");
  } catch {
    // Cai no endereço oficial abaixo.
  }
  return "https://app.myfinzy.com.br";
}

export type CreatedPaymentLink = {
  id: string;
  url: string;
};

// Cria o link recorrente de um usuário. billingType UNDEFINED deixa
// a pessoa escolher Pix, boleto ou cartão na página do Asaas, onde
// também informa o documento que o Asaas exige do pagador.
export async function createRecurrentPaymentLink(input: {
  userId: string;
  cycle: BillingCycle;
  expiresAt: Date;
}): Promise<CreatedPaymentLink> {
  const endDate = input.expiresAt.toISOString().slice(0, 10);
  const baseBody = {
    name: `MyFinzy Premium ${CYCLE_LABEL[input.cycle]}`,
    description:
      input.cycle === "MONTHLY"
        ? "Assinatura mensal do MyFinzy Premium. Cancele quando quiser no app."
        : "Assinatura anual do MyFinzy Premium. Cancele quando quiser no app.",
    value: CYCLE_PRICE[input.cycle],
    billingType: "UNDEFINED",
    chargeType: "RECURRENT",
    subscriptionCycle: input.cycle,
    dueDateLimitDays: 3,
    limit: 1,
    endDate,
    externalReference: `myfinzy:${input.userId}:${input.cycle}`,
    notificationEnabled: true,
  };
  const withCallback = {
    ...baseBody,
    callback: {
      successUrl: `${appUrl()}/?pagamento=ok`,
      autoRedirect: true,
    },
  };
  try {
    return await asaasRequest<CreatedPaymentLink>("/paymentLinks", {
      method: "POST",
      body: withCallback,
    });
  } catch (e) {
    // O retorno automático exige o domínio cadastrado nos dados
    // comerciais da conta Asaas. Se ele ainda não estiver lá, o
    // link nasce sem retorno e a pessoa volta ao app manualmente.
    // A confirmação continua sendo só pelo webhook.
    if (e instanceof AsaasError && e.status === 400) {
      try {
        return await asaasRequest<CreatedPaymentLink>("/paymentLinks", {
          method: "POST",
          body: baseBody,
        });
      } catch (retryError) {
        if (retryError instanceof AsaasError && retryError.status === 400) {
          const { endDate: _ignored, ...withoutEndDate } = baseBody;
          return asaasRequest<CreatedPaymentLink>("/paymentLinks", {
            method: "POST",
            body: withoutEndDate,
          });
        }
        throw retryError;
      }
    }
    throw e;
  }
}

// Cancelar encerra a recorrência no Asaas e remove cobranças
// pendentes ou vencidas dela. Cobrança já paga permanece, e o
// Premium segue até o fim do período já pago.
export async function cancelAsaasSubscription(
  subscriptionId: string,
): Promise<void> {
  await asaasRequest(`/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    method: "DELETE",
  });
}

// Confere o token do webhook em tempo constante. Sem token
// configurado, nenhum aviso é aceito.
export function webhookTokenMatches(received: string | null): boolean {
  const expected = process.env.ASAAS_WEBHOOK_TOKEN?.trim();
  if (!expected || !received) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(received.trim());
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Soma um ciclo à data de vencimento da cobrança paga. Usa UTC para
// a conta não depender do fuso da instância.
export function addCycle(from: Date, cycle: BillingCycle): Date {
  const d = new Date(from.getTime());
  if (cycle === "MONTHLY") d.setUTCMonth(d.getUTCMonth() + 1);
  else d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d;
}

export function parseAsaasDate(value: unknown): Date | null {
  if (typeof value !== "string" || !value) return null;
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) {
    return new Date(
      Date.UTC(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3])),
    );
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
