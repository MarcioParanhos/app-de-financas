import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";
export const dynamic = "force-dynamic";
export async function GET() {
  const id = currentUserId();
  if (!id) return NextResponse.json({ user: null });
  const user = await prisma.user.findUnique({ where: { id }, select: { email: true } });
  return NextResponse.json({ user });
}
