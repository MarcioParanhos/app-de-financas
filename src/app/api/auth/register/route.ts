import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setSession } from "@/lib/auth";
import { validateName } from "@/lib/user-name";
import { LEGAL_VERSION } from "@/lib/legal";
import { trialPremiumFields, TRIAL_DAYS } from "@/lib/plan";
import { issueEmailVerification } from "@/lib/email-verification";
import { emailDomainRefusal } from "@/lib/email-domain";
import {
  attemptLimit,
  clientIp,
  rateLimitHeaders,
  rateLimitMessage,
} from "@/lib/rate-limit";

export async function POST(req: Request) {
  const { name, email, password, acceptedTerms, domainConfirmed } = await req.json().catch(() => ({}));
  // Limite de cadastros por IP (evita criação em massa de contas).
  const retryAfter = attemptLimit(`register:${clientIp(req)}`, 5, 60 * 60 * 1000);
  if (retryAfter > 0) {
    return NextResponse.json(
      { error: rateLimitMessage(retryAfter) },
      { status: 429, headers: rateLimitHeaders(retryAfter) }
    );
  }
  const e = String(email || "").trim().toLowerCase();
  const pass = String(password || "");
  if (e.length > 254 || !e.includes("@") || pass.length < 8) return NextResponse.json({ error: "Informe um e-mail válido e senha com pelo menos 8 caracteres." }, { status: 400 });
  if (pass.length > 128) return NextResponse.json({ error: "A senha pode ter no máximo 128 caracteres." }, { status: 400 });
  if (acceptedTerms !== true) return NextResponse.json({ error: "Para criar a conta, aceite os Termos de Uso e a Política de Privacidade." }, { status: 400 });
  // Domínio digitado errado, por exemplo gmail.comn, não cria conta:
  // esse endereço nunca receberia confirmação nem recuperação.
  const domainRefusal = emailDomainRefusal(e, domainConfirmed);
  if (domainRefusal) return NextResponse.json(domainRefusal, { status: 400 });
  const checked = validateName(name);
  if ("error" in checked) return NextResponse.json({ error: checked.error }, { status: 400 });
  if (await prisma.user.findUnique({ where: { email: e } })) return NextResponse.json({ error: "Já existe conta com esse e-mail.", code: "EMAIL_EXISTS" }, { status: 409 });
  // Conta nova ganha o teste grátis de Premium por 7 dias, sem cartão.
  // Ela já entra e usa o app normalmente; a confirmação do e-mail
  // chega por link e só é exigida para assinar e usar o mercado.
  const user = await prisma.user.create({ data: { name: checked.name, email: e, passwordHash: await bcrypt.hash(pass, 10), termsAcceptedAt: new Date(), termsVersion: LEGAL_VERSION, ...trialPremiumFields() } });
  setSession(user.id, user.sessionVersion);
  const verificationSent = await issueEmailVerification(req, user.id, e, "signup").catch(() => false);
  return NextResponse.json({ ok: true, name: user.name, email: e, emailVerified: false, verificationSent, premium: true, trial: true, trialDays: TRIAL_DAYS, premiumUntil: user.premiumUntil });
}
