import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setSession } from "@/lib/auth";
import { ensureAdminBootstrap } from "@/lib/admin-bootstrap";
export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  await ensureAdminBootstrap();
  const e = String(email || "").trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email: e } });
  if (!user || !(await bcrypt.compare(String(password || ""), user.passwordHash))) return NextResponse.json({ error: "E-mail ou senha incorretos." }, { status: 401 });
  setSession(user.id);
  return NextResponse.json({ ok: true, name: user.name, email: e });
}
