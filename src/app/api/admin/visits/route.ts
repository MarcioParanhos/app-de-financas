import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { loadVisits } from "@/lib/admin-visits";

export const dynamic = "force-dynamic";

// Visualizações da Administração: só admin, dados buscados pelo servidor.
// A chave da Vercel nunca chega ao navegador.
export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Acesso negado" }, { status: 403 });

  try {
    return NextResponse.json(await loadVisits());
  } catch (error) {
    console.error("[api] erro nas visualizações:", error);
    return NextResponse.json(
      { error: "Não consegui ler as visitas agora. Tente de novo em alguns minutos." },
      { status: 502 }
    );
  }
}
