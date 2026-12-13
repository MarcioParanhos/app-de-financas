import { NextResponse } from "next/server";
import { premiumRequiredMessage, type PremiumFeature } from "./plan";

// Erros que podem ser mostrados para a pessoa (ex.: "Cartão não
// encontrado", "Informe o valor pago"). Qualquer outro erro é
// interno: o detalhe vai só para o log do servidor e o cliente
// recebe uma mensagem genérica, sem vazar nomes de tabela, campos
// ou mensagens do Prisma/banco.
export class UserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserError";
  }
}

export function userError(message: string): UserError {
  return new UserError(message);
}

// Recurso do Premium tentado por quem está no Free. Não é um erro da
// pessoa: a resposta leva o código "premium_required" e o recurso,
// para a tela abrir o convite elegante de assinar no lugar de um
// aviso seco.
export class PremiumRequiredError extends UserError {
  feature: PremiumFeature;
  constructor(feature: PremiumFeature) {
    super(premiumRequiredMessage(feature));
    this.name = "PremiumRequiredError";
    this.feature = feature;
  }
}

export function premiumRequired(feature: PremiumFeature): PremiumRequiredError {
  return new PremiumRequiredError(feature);
}

export function errorResponse(
  e: unknown,
  fallback = "Algo deu errado. Tente de novo."
): NextResponse {
  if (e instanceof PremiumRequiredError) {
    return NextResponse.json(
      { error: e.message, code: "premium_required", feature: e.feature },
      { status: 403 }
    );
  }
  if (e instanceof UserError) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
  console.error("[api] erro interno:", e);
  return NextResponse.json({ error: fallback }, { status: 500 });
}
