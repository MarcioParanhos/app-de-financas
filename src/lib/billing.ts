// Regras da assinatura Premium paga: criar o checkout, cancelar e
// processar os avisos do Asaas. A liberação grava os mesmos campos
// de sempre no usuário, com origem "payment", e o resto do app
// continua perguntando para isPremium().

import { prisma } from "./prisma";
import { isPremium } from "./plan";
import { userError } from "./errors";
import {
  addCycle,
  billingConfigured,
  cancelAsaasSubscription,
  createPixCheckout,
  createRecurrentPaymentLink,
  parseAsaasDate,
  parseCycle,
  CYCLE_PRICE,
  type BillingCycle,
  type BillingMethod,
} from "./asaas";

export type BillingStatus = {
  configured: boolean;
  cycle: BillingCycle | null;
  // Forma do Premium pago ou do checkout aberto: PIX é pagamento
  // único sem débito automático, RECURRENT renova sozinho.
  method: BillingMethod | null;
  // PENDING: checkout criado, pagamento não concluído.
  // ACTIVE: assinatura paga e renovando. OVERDUE: cobrança vencida.
  // PIX: período pago no Pix, renovação manual perto do vencimento.
  // CANCELLED: cancelada, Premium segue até o fim do período pago.
  status: string | null;
  checkoutUrl: string | null;
  invoiceUrl: string | null;
  premiumUntil: string | null;
};

const ATTEMPT_DAYS = 2;

async function pendingAttempt(userId: string) {
  return prisma.billingAttempt.findFirst({
    where: { userId, status: "PENDING", expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getBillingStatus(userId: string): Promise<BillingStatus> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      asaasSubscriptionCycle: true,
      asaasSubscriptionStatus: true,
      premiumUntil: true,
      premiumSource: true,
    },
  });
  const attempt = await pendingAttempt(userId);
  const status =
    user?.asaasSubscriptionStatus ||
    (attempt ? "PENDING" : null);
  return {
    configured: billingConfigured(),
    cycle:
      parseCycle(user?.asaasSubscriptionCycle) ||
      parseCycle(attempt?.cycle),
    method:
      status === "PIX"
        ? "PIX"
        : attempt
          ? ((attempt.method as BillingMethod) || "RECURRENT")
          : user?.asaasSubscriptionStatus
            ? "RECURRENT"
            : null,
    status,
    checkoutUrl: attempt?.checkoutUrl || null,
    invoiceUrl: attempt?.invoiceUrl || null,
    premiumUntil:
      user?.premiumSource === "payment" && user.premiumUntil
        ? user.premiumUntil.toISOString()
        : null,
  };
}

export async function startSubscription(
  userId: string,
  cycle: BillingCycle,
  method: BillingMethod = "RECURRENT",
): Promise<{ checkoutUrl: string }> {
  if (!billingConfigured()) {
    throw userError(
      "O pagamento está em breve. Assim que abrir, você assina por aqui.",
    );
  }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      plan: true,
      premiumUntil: true,
      premiumSource: true,
      asaasSubscriptionId: true,
      asaasSubscriptionStatus: true,
    },
  });
  if (!user) throw userError("Conta não encontrada.");
  if (
    user.asaasSubscriptionId &&
    (user.asaasSubscriptionStatus === "ACTIVE" ||
      user.asaasSubscriptionStatus === "OVERDUE")
  ) {
    throw userError(
      "Você já tem uma assinatura Premium. Para trocar de plano, cancele a atual nas Configurações e assine de novo.",
    );
  }
  if (
    isPremium(user) &&
    user.premiumSource === "manual" &&
    !user.premiumUntil
  ) {
    throw userError("Seu Premium já está ativo, sem vencimento.");
  }

  // Checkout recente ainda aberto: reaproveita o mesmo link, para
  // não criar duas cobranças se a pessoa tocar duas vezes. Trocar
  // de plano ou de forma cancela a tentativa anterior aqui dentro.
  const existing = await pendingAttempt(userId);
  if (existing && existing.cycle === cycle && existing.method === method) {
    return { checkoutUrl: existing.checkoutUrl };
  }
  if (existing) {
    await prisma.billingAttempt.update({
      where: { id: existing.id },
      data: { status: "CANCELLED" },
    });
  }

  // Pix avulso expira em 60 minutos no Asaas. O link recorrente
  // fica aberto por 2 dias.
  const expiresAt =
    method === "PIX"
      ? new Date(Date.now() + 60 * 60 * 1000)
      : new Date(Date.now() + ATTEMPT_DAYS * 24 * 60 * 60 * 1000);
  const link =
    method === "PIX"
      ? await createPixCheckout({ userId, cycle })
      : await createRecurrentPaymentLink({ userId, cycle, expiresAt });
  if (!link?.id || !link?.url) {
    throw userError("Não consegui abrir o pagamento agora. Tente de novo.");
  }
  await prisma.billingAttempt.create({
    data: {
      userId,
      paymentLinkId: link.id,
      checkoutUrl: link.url,
      cycle,
      method,
      expiresAt,
    },
  });
  return { checkoutUrl: link.url };
}

export async function cancelSubscription(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { asaasSubscriptionId: true, asaasSubscriptionStatus: true },
  });
  if (!user?.asaasSubscriptionId) {
    throw userError("Nenhuma assinatura paga para cancelar.");
  }
  if (user.asaasSubscriptionStatus === "CANCELLED") return;
  if (!billingConfigured()) {
    throw userError(
      "O cancelamento pelo app está em breve. Fale com o suporte para cancelar agora.",
    );
  }
  await cancelAsaasSubscription(user.asaasSubscriptionId);
  // O Premium segue até premiumUntil, o fim do período já pago.
  // Nada é apagado e a conta volta ao Free sozinha no vencimento.
  await prisma.user.update({
    where: { id: userId },
    data: { asaasSubscriptionStatus: "CANCELLED" },
  });
}

// ------------------------------------------------------------------
// Webhook do Asaas
// ------------------------------------------------------------------

type WebhookPayload = {
  id?: string;
  event?: string;
  payment?: any;
  subscription?: any;
  checkout?: any;
};

async function findUserForPayment(tx: any, payment: any) {
  if (payment?.subscription) {
    const bySubscription = await tx.user.findUnique({
      where: { asaasSubscriptionId: String(payment.subscription) },
    });
    if (bySubscription) return { user: bySubscription, attempt: null };
  }
  // Link recorrente vem em paymentLink. A cobrança do Pix avulso
  // vem ligada ao checkout em checkoutSession. Os dois guardam o
  // identificador na mesma tentativa.
  const attemptRef = payment?.paymentLink || payment?.checkoutSession;
  if (attemptRef) {
    const attempt = await tx.billingAttempt.findUnique({
      where: { paymentLinkId: String(attemptRef) },
      include: { user: true },
    });
    if (attempt) return { user: attempt.user, attempt };
  }
  if (payment?.customer) {
    const byCustomer = await tx.user.findUnique({
      where: { asaasCustomerId: String(payment.customer) },
    });
    if (byCustomer) return { user: byCustomer, attempt: null };
  }
  return { user: null, attempt: null };
}

async function grantPremiumForPayment(
  tx: any,
  user: any,
  attempt: any,
  payment: any,
) {
  const cycle: BillingCycle =
    parseCycle(user.asaasSubscriptionCycle) ||
    parseCycle(attempt?.cycle) ||
    "MONTHLY";
  const amount = Number(payment.value);
  // Só libera pelo valor certo do plano. Cobrança de outro valor
  // não vira Premium por engano nem por adulteração.
  if (!Number.isFinite(amount) || Math.abs(amount - CYCLE_PRICE[cycle]) > 0.01) {
    console.error("[asaas] cobrança com valor diferente do plano, ignorada.");
    return;
  }
  const dueDate = parseAsaasDate(payment.dueDate) || new Date();
  const already = await tx.billingPayment.findUnique({
    where: { paymentId: String(payment.id) },
  });
  if (already) return; // mesma cobrança, já liberou uma vez
  // O Pix avulso avisa duas vezes por caminhos diferentes, o evento
  // do checkout e o da cobrança. A tentativa já paga não libera de
  // novo, senão o período dobraria.
  if (attempt && attempt.status === "PAID") return;

  await tx.billingPayment.create({
    data: {
      paymentId: String(payment.id),
      userId: user.id,
      subscriptionId: payment.subscription ? String(payment.subscription) : null,
      cycle,
      amount,
      dueDate,
    },
  });

  const isPix = attempt?.method === "PIX";
  const currentEnd = user.premiumUntil ? new Date(user.premiumUntil) : null;
  let premiumUntil: Date;
  if (isPix) {
    // Pix é pagamento único: mensal libera 30 dias e anual libera
    // 1 ano, somando a partir do que ainda restar de teste ou de
    // período já pago, sem comer nenhum dia. Renovar antes do
    // vencimento empilha o período novo no fim do atual.
    const base =
      currentEnd && currentEnd.getTime() > dueDate.getTime()
        ? currentEnd
        : dueDate;
    premiumUntil =
      cycle === "MONTHLY"
        ? new Date(base.getTime() + 30 * 24 * 60 * 60 * 1000)
        : addCycle(base, cycle);
  } else {
    // O período pago soma a partir do vencimento da cobrança, sem
    // comer dias de teste grátis ou de período já pago que restem.
    const periodEnd = addCycle(dueDate, cycle);
    premiumUntil =
      currentEnd && currentEnd.getTime() > periodEnd.getTime()
        ? currentEnd
        : periodEnd;
  }

  await tx.user.update({
    where: { id: user.id },
    data: {
      plan: "premium",
      premiumSince:
        user.premiumSource === "payment" && user.premiumSince
          ? user.premiumSince
          : new Date(),
      premiumUntil,
      premiumSource: "payment",
      premiumGrantedBy: null,
      premiumGrantedAt: new Date(),
      asaasCustomerId: payment.customer
        ? String(payment.customer)
        : user.asaasCustomerId,
      asaasSubscriptionId: payment.subscription
        ? String(payment.subscription)
        : user.asaasSubscriptionId,
      asaasSubscriptionCycle: cycle,
      // Pix não tem assinatura para cancelar nem débito automático.
      // O estado PIX é o que faz as Configurações mostrarem o
      // vencimento e o botão de renovar no Pix.
      asaasSubscriptionStatus: isPix ? "PIX" : "ACTIVE",
    },
  });
  if (attempt) {
    await tx.billingAttempt.update({
      where: { id: attempt.id },
      data: { status: "PAID", invoiceUrl: payment.invoiceUrl || attempt.invoiceUrl },
    });
  }
}

async function refundPayment(tx: any, user: any, payment: any) {
  const processed = await tx.billingPayment.findUnique({
    where: { paymentId: String(payment.id) },
  });
  if (!processed || processed.refundedAt) return;
  await tx.billingPayment.update({
    where: { paymentId: processed.paymentId },
    data: { refundedAt: new Date() },
  });
  if (user.premiumSource !== "payment") return;
  // Estorno devolve o vencimento para a data da cobrança estornada.
  // Se era a primeira, o Premium acaba e a conta volta ao Free, sem
  // apagar nada do que foi cadastrado.
  const currentEnd = user.premiumUntil ? new Date(user.premiumUntil) : null;
  if (currentEnd && currentEnd.getTime() > processed.dueDate.getTime()) {
    await tx.user.update({
      where: { id: user.id },
      data: { premiumUntil: processed.dueDate },
    });
  }
}

export async function processAsaasWebhook(
  payload: WebhookPayload,
): Promise<{ duplicate: boolean }> {
  const eventId = typeof payload.id === "string" ? payload.id : "";
  const event = typeof payload.event === "string" ? payload.event : "";
  if (!eventId || !event) return { duplicate: false };

  return prisma.$transaction(async (tx: any) => {
    const seen = await tx.asaasWebhookEvent.findUnique({
      where: { id: eventId },
    });
    if (seen) return { duplicate: true };
    await tx.asaasWebhookEvent.create({ data: { id: eventId, event } });

    const payment = payload.payment;
    const subscription = payload.subscription;
    const checkout = payload.checkout;

    if (checkout?.id && event.startsWith("CHECKOUT_")) {
      const attempt = await tx.billingAttempt.findUnique({
        where: { paymentLinkId: String(checkout.id) },
        include: { user: true },
      });
      if (!attempt) return { duplicate: false };
      if (event === "CHECKOUT_PAID") {
        // Confere o valor se ele vier no aviso. Sem valor no aviso,
        // vale o preço do plano da tentativa, que nasceu no servidor.
        const cycle = parseCycle(attempt.cycle) || "MONTHLY";
        const itemsTotal = Array.isArray(checkout.items)
          ? checkout.items.reduce(
              (sum: number, item: any) =>
                sum + Number(item?.value || 0) * Number(item?.quantity || 1),
              0,
            )
          : 0;
        const value =
          Number(checkout.value) > 0
            ? Number(checkout.value)
            : itemsTotal > 0
              ? itemsTotal
              : CYCLE_PRICE[cycle];
        await grantPremiumForPayment(tx, attempt.user, attempt, {
          id: `checkout:${checkout.id}`,
          value,
          dueDate: new Date().toISOString(),
          customer: checkout.customer || null,
          invoiceUrl: attempt.invoiceUrl,
        });
      } else if (
        (event === "CHECKOUT_CANCELED" || event === "CHECKOUT_EXPIRED") &&
        attempt.status === "PENDING"
      ) {
        await tx.billingAttempt.update({
          where: { id: attempt.id },
          data: {
            status: event === "CHECKOUT_EXPIRED" ? "EXPIRED" : "CANCELLED",
          },
        });
      }
      return { duplicate: false };
    }

    if (payment?.id) {
      const { user, attempt } = await findUserForPayment(tx, payment);
      if (!user) return { duplicate: false };

      if (event === "PAYMENT_CONFIRMED" || event === "PAYMENT_RECEIVED") {
        await grantPremiumForPayment(tx, user, attempt, payment);
      } else if (
        event === "PAYMENT_REFUNDED" ||
        event === "PAYMENT_CHARGEBACK_REQUESTED" ||
        event === "PAYMENT_RECEIVED_IN_CASH_UNDONE"
      ) {
        await refundPayment(tx, user, payment);
      } else if (event === "PAYMENT_OVERDUE") {
        // Atraso não corta o período já pago. Se a renovação não
        // for paga, o Premium vence na data que já estava marcada
        // e a conta volta ao Free sem perder dados.
        if (user.asaasSubscriptionStatus !== "CANCELLED") {
          await tx.user.update({
            where: { id: user.id },
            data: { asaasSubscriptionStatus: "OVERDUE" },
          });
        }
        if (attempt) {
          await tx.billingAttempt.update({
            where: { id: attempt.id },
            data: { invoiceUrl: payment.invoiceUrl || attempt.invoiceUrl },
          });
        }
      } else if (event === "PAYMENT_CREATED" && attempt) {
        await tx.billingAttempt.update({
          where: { id: attempt.id },
          data: { invoiceUrl: payment.invoiceUrl || attempt.invoiceUrl },
        });
        if (payment.subscription && !user.asaasSubscriptionId) {
          await tx.user.update({
            where: { id: user.id },
            data: {
              asaasCustomerId: payment.customer
                ? String(payment.customer)
                : user.asaasCustomerId,
              asaasSubscriptionId: String(payment.subscription),
              asaasSubscriptionCycle: attempt.cycle,
              asaasSubscriptionStatus: "PENDING",
            },
          });
        }
      }
      return { duplicate: false };
    }

    if (subscription?.id) {
      const user = await tx.user.findUnique({
        where: { asaasSubscriptionId: String(subscription.id) },
      });
      if (!user) return { duplicate: false };
      if (event === "SUBSCRIPTION_DELETED") {
        await tx.user.update({
          where: { id: user.id },
          data: { asaasSubscriptionStatus: "CANCELLED" },
        });
      } else if (event === "SUBSCRIPTION_INACTIVATED") {
        await tx.user.update({
          where: { id: user.id },
          data: { asaasSubscriptionStatus: "INACTIVE" },
        });
      }
    }
    return { duplicate: false };
  });
}
