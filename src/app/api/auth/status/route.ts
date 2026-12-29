import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";
import { isAdminUser } from "@/lib/admin";
import { isPremium, isTrial, premiumStatus, trialDaysLeft } from "@/lib/plan";
import { getBillingStatus } from "@/lib/billing";
export const dynamic = "force-dynamic";
export async function GET() {
  const id = await currentUserId();
  if (!id) return NextResponse.json({ user: null });
  const found = await prisma.user.findUnique({
    where: { id },
    select: { name: true, email: true, createdAt: true, emailVerifiedAt: true, pendingEmail: true, isAdmin: true, plan: true, premiumUntil: true, premiumSource: true },
  });
  if (!found) return NextResponse.json({ user: null });
  const user = {
    name: found.name,
    email: found.email,
    createdAt: found.createdAt,
    emailVerified: !!found.emailVerifiedAt,
    pendingEmail: found.pendingEmail,
    isAdmin: isAdminUser(found),
    plan: found.plan,
    premium: isPremium(found),
    premiumStatus: premiumStatus(found),
    premiumUntil: found.premiumUntil,
    premiumSource: found.premiumSource,
    trial: isTrial(found),
    trialDaysLeft: trialDaysLeft(found),
    billing: await getBillingStatus(id),
  };
  return NextResponse.json({ user });
}
