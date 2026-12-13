import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setSession } from "@/lib/auth";
import { ensureAdminBootstrap } from "@/lib/admin-bootstrap";
import {
  checkLimit,
  clearLimit,
  clientIp,
  hitLimit,
  rateLimitHeaders,
  RATE_LIMIT_MESSAGE,
} from "@/lib/rate-limit";

// Hash descartável só para gastar o mesmo tempo de bcrypt quando o
// e-mail não existe (não revela pelo tempo de resposta se há conta).
const DUMMY_HASH = "$2a$10$GYc/vuGSi8vpYope3EhDn.PGT5U28yJAxiux2a7K7eL1oyA4r7Tzq";
const WINDOW_MS = 15 * 60 * 1000; // 15 minutos

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  const e = String(email || "").trim().toLowerCase().slice(0, 254);
  const ip = clientIp(req);
  // Limite de tentativas erradas: por conta+IP e por IP (força bruta).
  // Login certo limpa o contador da conta.
  const accountKey = `login:${ip}:${e}`;
  const ipKey = `login-ip:${ip}`;
  const retryAfter = Math.max(checkLimit(accountKey, 8), checkLimit(ipKey, 25));
  if (retryAfter > 0) {
    return NextResponse.json(
      { error: RATE_LIMIT_MESSAGE },
      { status: 429, headers: rateLimitHeaders(retryAfter) }
    );
  }
  await ensureAdminBootstrap();
  const user = await prisma.user.findUnique({ where: { email: e } });
  const pass = String(password || "").slice(0, 4096);
  const ok = await bcrypt.compare(pass, user?.passwordHash || DUMMY_HASH);
  if (!user || !ok) {
    hitLimit(accountKey, WINDOW_MS);
    hitLimit(ipKey, WINDOW_MS);
    return NextResponse.json({ error: "E-mail ou senha incorretos." }, { status: 401 });
  }
  clearLimit(accountKey);
  setSession(user.id, user.sessionVersion);
  return NextResponse.json({ ok: true, name: user.name, email: e });
}
