// Conferência de domínio de e-mail digitado errado.
//
// A trava não é uma lista fechada de domínios permitidos: e-mail de
// empresa e de provedor regional continua entrando. Ela só age quando
// o domínio é quase igual ao de um provedor conhecido, com uma letra
// trocada, faltando ou sobrando, ou quando a terminação é um erro
// óbvio de .com ou .com.br. Sem isso, a conta nasce com um endereço
// que nunca recebe confirmação nem recuperação de senha.
//
// Dois níveis:
// - "block": erro óbvio, por exemplo gmail.comn. Não cadastra.
//   A pessoa corrige com um toque antes de criar a conta.
// - "confirm": parecido, mas pode ser domínio legítimo pouco comum.
//   A tela pergunta e só cadastra se a pessoa confirmar que é assim
//   mesmo. O servidor exige essa confirmação explícita.

export type EmailDomainCheck =
  | { status: "ok" }
  | {
      status: "block" | "confirm";
      typedDomain: string;
      suggestedDomain: string;
      suggestedEmail: string;
      message: string;
    };

const KNOWN_DOMAINS = [
  "gmail.com",
  "googlemail.com",
  "hotmail.com",
  "hotmail.com.br",
  "outlook.com",
  "outlook.com.br",
  "live.com",
  "live.com.br",
  "msn.com",
  "yahoo.com",
  "yahoo.com.br",
  "icloud.com",
  "me.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "uol.com.br",
  "bol.com.br",
  "terra.com.br",
  "ig.com.br",
  "globo.com",
  "gmx.com",
  "zoho.com",
];

// Terminações que não existem e são erro de digitação de .com/.br.
const TLD_TYPOS: Record<string, string> = {
  comn: "com",
  comm: "com",
  con: "com",
  cmo: "com",
  ocm: "com",
  coom: "com",
  vom: "com",
  xom: "com",
  brr: "br",
  brn: "br",
};

// Distância de edição com troca de letras vizinhas contando 1,
// para pegar hotmial.com e outlok.com do mesmo jeito que gmal.com.
function editDistance(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const d: number[][] = Array.from({ length: rows }, (_, i) =>
    Array.from({ length: cols }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

export function checkEmailDomain(rawEmail: unknown): EmailDomainCheck {
  const email = String(rawEmail || "").trim().toLowerCase();
  const at = email.lastIndexOf("@");
  if (at <= 0 || at === email.length - 1) return { status: "ok" };
  const local = email.slice(0, at);
  const domain = email.slice(at + 1).replace(/\.$/, "");
  if (!domain.includes(".")) return { status: "ok" };
  if (KNOWN_DOMAINS.includes(domain)) return { status: "ok" };

  const suggest = (status: "block" | "confirm", suggestedDomain: string): EmailDomainCheck => ({
    status,
    typedDomain: domain,
    suggestedDomain,
    suggestedEmail: `${local}@${suggestedDomain}`,
    message: `Você quis dizer ${local}@${suggestedDomain}? Confira o domínio do e-mail para receber a confirmação e recuperar a senha.`,
  });

  // Terminação inválida óbvia, mesmo em domínio de empresa:
  // empresa.con não recebe e-mail nenhum.
  const labels = domain.split(".");
  const last = labels[labels.length - 1];
  if (TLD_TYPOS[last]) {
    const fixed = [...labels.slice(0, -1), TLD_TYPOS[last]].join(".");
    // Erro duplo, por exemplo gmaill.con: corrigir só a terminação
    // ainda deixa o nome errado. Se o resultado fica a uma letra de
    // um provedor conhecido, a sugestão é o provedor.
    const near = KNOWN_DOMAINS.find(k => editDistance(fixed, k) === 1);
    return suggest("block", near || fixed);
  }
  // .com.br digitado como .comn.br, .con.br e afins.
  if (last === "br" && labels.length >= 3 && TLD_TYPOS[labels[labels.length - 2]]) {
    const fixedLabels = [...labels];
    fixedLabels[labels.length - 2] = TLD_TYPOS[labels[labels.length - 2]];
    return suggest("block", fixedLabels.join("."));
  }

  let best: { domain: string; distance: number } | null = null;
  for (const known of KNOWN_DOMAINS) {
    const distance = editDistance(domain, known);
    if (!best || distance < best.distance) best = { domain: known, distance };
  }
  if (!best) return { status: "ok" };

  // Uma letra de diferença de provedor conhecido é erro de digitação.
  if (best.distance === 1) return suggest("block", best.domain);

  // Provedor conhecido com .br a mais, por exemplo gmail.com.br:
  // pode ser regional legítimo, então pergunta em vez de barrar.
  if (KNOWN_DOMAINS.some(k => domain === `${k}.br`)) {
    return suggest("confirm", domain.slice(0, -3));
  }

  // Duas letras de diferença em domínio comprido ainda é suspeito,
  // mas pode ser empresa com nome parecido. Pergunta e deixa manter.
  if (best.distance === 2 && domain.length >= 9) return suggest("confirm", best.domain);

  return { status: "ok" };
}

// Atalho para o servidor: devolve a recusa pronta ou null se pode seguir.
// confirmed é a confirmação explícita da pessoa na tela, que só vale
// para o nível "confirm". Erro óbvio nunca passa.
export function emailDomainRefusal(
  rawEmail: unknown,
  confirmed: unknown
): { error: string; code: string; suggestedEmail: string; suggestedDomain: string } | null {
  const check = checkEmailDomain(rawEmail);
  if (check.status === "ok") return null;
  if (check.status === "confirm" && confirmed === true) return null;
  return {
    error: check.message,
    code: "EMAIL_DOMAIN_TYPO",
    suggestedEmail: check.suggestedEmail,
    suggestedDomain: check.suggestedDomain,
  };
}
