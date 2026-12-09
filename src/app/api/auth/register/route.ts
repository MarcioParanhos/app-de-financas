import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setSession } from "@/lib/auth";
export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  const e = String(email || "").trim().toLowerCase();
  if (!e.includes("@") || String(password || "").length < 6) return NextResponse.json({ error: "Informe um e-mail válido e senha com pelo menos 6 caracteres." }, { status: 400 });
  if (await prisma.user.findUnique({ where: { email: e } })) return NextResponse.json({ error: "Já existe conta com esse e-mail." }, { status: 409 });
  const user = await prisma.user.create({ data: { email: e, passwordHash: await bcrypt.hash(String(password), 10) } });
  setSession(user.id);
  return NextResponse.json({ ok: true, email: e });
}
