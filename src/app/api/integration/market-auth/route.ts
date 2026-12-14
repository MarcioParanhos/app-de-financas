import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { isPremium, isTrial } from "@/lib/plan";
import {
  attemptLimit,
  clientIp,
  rateLimitHeaders,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Verificação interna para o MyFinzy Market (login unificado).
//
// Só o servidor do app de mercado chama esta rota, com o segredo
// compartilhado MARKET_AUTH_SECRET no header x-market-auth-secret
// (o mesmo valor nas duas Vercel, criado pelo dono, nunca pelo
// chat). Sem o segredo configurado ou com segredo errado, a rota
// falha fechada e não revela nada.
//
// Com senha no corpo, confere e-mail e senha da conta MyFinzy.
// Sem senha, só informa o plano do e-mail, para o mercado
// revalidar sessões abertas. A resposta é mínima: válido, Premium,
// vencimento, teste e nome. Nunca devolve hash nem dado financeiro.

const DUMMY_HASH = "$2a$10$GYc/vuGSi8vpYope3EhDn.PGT5U28yJAxiux2a7K7eL1oyA4r7Tzq";

function secretMatches(given: string | null): boolean {
  const expected = process.env.MARKET_AUTH_SECRET?.trim() ?? "";
  // Segredo curto demais não vale: falha fechada em vez de aceitar
  // um valor fraco configurado por engano.
  if (expected.length < 32 || !given) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(given);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!secretMatches(req.headers.get("x-market-auth-secret"))) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  // Teto generoso por IP: a rota é interna, mas um segredo vazado
  // não vira máquina de testar senhas sem limite.
  const retryAfter = attemptLimit(
    `market-auth:${clientIp(req)}`,
    600,
    15 * 60 * 1000,
  );
  if (retryAfter > 0) {
    return NextResponse.json(
      { error: "Muitas tentativas." },
      { status: 429, headers: rateLimitHeaders(retryAfter) },
    );
  }

  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase().slice(0, 254);
  const hasPassword = typeof body.password === "string" && body.password.length > 0;
  const password = hasPassword ? String(body.password).slice(0, 4096) : "";

  const user = email
    ? await prisma.user.findUnique({
        where: { email },
        select: {
          name: true,
          passwordHash: true,
          plan: true,
          emailVerifiedAt: true,
          premiumUntil: true,
          premiumSource: true,
        },
      })
    : null;

  // Mesmo tempo de bcrypt exista a conta ou não, quando há senha.
  let valid = !!user;
  if (hasPassword) {
    const ok = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);
    valid = !!user && ok;
  }
  if (!valid || !user) {
    return NextResponse.json({
      valid: false,
      premium: false,
      premiumUntil: null,
      trial: false,
      name: null,
    });
  }

  return NextResponse.json({
    valid: true,
    // O mercado é benefício Premium e pede e-mail confirmado:
    // conta nova usa o teste no MyFinzy, mas só entra no mercado
    // depois de confirmar o endereço.
    premium: isPremium(user) && !!user.emailVerifiedAt,
    emailVerified: !!user.emailVerifiedAt,
    premiumUntil: user.premiumUntil ? user.premiumUntil.toISOString() : null,
    trial: isTrial(user),
    name: user.name,
  });
}
