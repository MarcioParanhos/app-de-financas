import { NextResponse } from "next/server";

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

export function errorResponse(
  e: unknown,
  fallback = "Algo deu errado. Tente de novo."
): NextResponse {
  if (e instanceof UserError) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
  console.error("[api] erro interno:", e);
  return NextResponse.json({ error: fallback }, { status: 500 });
}
