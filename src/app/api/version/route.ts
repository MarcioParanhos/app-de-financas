import { NextResponse } from "next/server";
import { resolveAppVersion } from "@/lib/app-version";

// Rota leve, sem banco e sem dados de usuário: devolve só o
// identificador da publicação que está no ar. O app aberto compara
// com a versão dele e mostra o aviso de nova versão quando muda.
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    { version: resolveAppVersion(process.env) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
