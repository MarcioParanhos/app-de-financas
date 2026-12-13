import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import pkg from "../../../../../package.json";

export const dynamic = "force-dynamic";

// Monitoramento da Administração: medições reais, feitas na hora em
// que o admin abre a aba. Nada aqui lê finanças de ninguém, só
// tempos de resposta e contagens gerais do banco.
//
// Histórico leve: no máximo uma medição por minuto é guardada na
// tabela MonitoringSample, e medições com mais de 14 dias são
// apagadas. Assim dá para ver se o app engasgou em algum momento
// sem pesar o banco do plano gratuito.

type Probe = { label: string; ms: number; status: "rapido" | "atencao" | "lento" };

function classify(ms: number): Probe["status"] {
  if (ms <= 500) return "rapido";
  if (ms <= 1500) return "atencao";
  return "lento";
}

async function timed<T>(label: string, run: () => Promise<T>): Promise<{ probe: Probe; value: T }> {
  const start = performance.now();
  const value = await run();
  const ms = Math.max(1, Math.round(performance.now() - start));
  return { probe: { label, ms, status: classify(ms) }, value };
}

export async function GET() {
  const totalStart = performance.now();

  const adminCheck = await timed("Verificação de admin", () => requireAdmin());
  if (!adminCheck.value) {
    return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  }

  try {
    const db = await timed("Banco de dados", () => prisma.$queryRaw`SELECT 1`);
    const users = await timed("Contagem de usuários", () => prisma.user.count());
    const spaces = await timed("Espaços compartilhados", async () => {
      const [total, members] = await Promise.all([
        prisma.sharedSpace.count(),
        prisma.spaceMember.count(),
      ]);
      return { total, members };
    });
    const records = await timed("Registros do app", async () => {
      const counts = await Promise.all([
        prisma.expense.count(),
        prisma.income.count(),
        prisma.card.count(),
        prisma.goal.count(),
        prisma.investment.count(),
      ]);
      return counts.reduce((sum: number, n: number) => sum + n, 0);
    });

    const probes = [adminCheck.probe, db.probe, users.probe, spaces.probe, records.probe];
    const totalMs = Math.max(1, Math.round(performance.now() - totalStart));
    const worst = probes.reduce((a, b) => (b.ms > a.ms ? b : a), probes[0]);
    const status = worst.status;

    // Guarda a medição no histórico, no máximo uma por minuto.
    const last = await prisma.monitoringSample.findFirst({
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });
    if (!last || Date.now() - last.createdAt.getTime() >= 60_000) {
      await prisma.monitoringSample.create({
        data: {
          dbMs: db.probe.ms,
          totalMs,
          status,
          users: users.value,
          spaces: spaces.value.total,
          records: records.value,
        },
      });
      // Retenção curta: apaga medições com mais de 14 dias.
      await prisma.monitoringSample.deleteMany({
        where: { createdAt: { lt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) } },
      });
    }

    const history = await prisma.monitoringSample.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { id: true, createdAt: true, dbMs: true, totalMs: true, status: true },
    });

    const memory = process.memoryUsage();
    return NextResponse.json({
      measuredAt: new Date().toISOString(),
      status,
      totalMs,
      bottleneck: worst.label,
      probes,
      counts: {
        users: users.value,
        spaces: spaces.value.total,
        spaceMembers: spaces.value.members,
        records: records.value,
      },
      server: {
        version: pkg.version,
        environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "não disponível",
        region: process.env.VERCEL_REGION || "não disponível",
        commit: process.env.VERCEL_GIT_COMMIT_SHA
          ? process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7)
          : "não disponível",
        node: process.version,
        uptimeSeconds: Math.round(process.uptime()),
        memoryMb: Math.round(memory.rss / 1024 / 1024),
        heapMb: Math.round(memory.heapUsed / 1024 / 1024),
      },
      history,
    });
  } catch (e) {
    console.error("[api] erro no monitoramento:", e);
    return NextResponse.json(
      { error: "Não foi possível medir agora. O banco pode estar indisponível." },
      { status: 500 }
    );
  }
}
