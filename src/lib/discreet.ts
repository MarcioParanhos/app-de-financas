// Modo discreto: um toque oculta os valores na tela, outro toque
// mostra. É só exibição: cálculo, banco, Premium, mercado e landing
// não mudam. A preferência fica no aparelho, por conta, no mesmo
// padrão dos Primeiros passos e do botão do mercado, sem migration.
//
// Todos os valores monetários das telas principais passam por
// fmtMoney, então a máscara é consistente em Balanço, Contas,
// Cartões, Metas, Receitas, Investir, Espaços, Saúde financeira e
// Posso comprar isso?, incluindo textos de leitura, confirmações e
// rótulos para leitor de tela. Percentuais, nota da saúde, datas,
// nomes e contagens continuam visíveis: sem nenhum valor ao lado,
// eles não revelam quanto a pessoa ganha ou gasta.
//
// Campos de digitação não passam por aqui: enquanto a pessoa digita
// um valor novo, ela confere o que digitou. Valores já salvos em
// listas e resumos ficam ocultos.

export const DISCREET_MASK = "R$ ••••";

let hidden = false;

export function setDiscreetHidden(value: boolean) {
  hidden = value;
}

export function isDiscreetHidden() {
  return hidden;
}

export function fmtMoney(v: number): string {
  if (hidden) return DISCREET_MASK;
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
