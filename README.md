# App de Finanças

App de finanças pessoais com login e senha para organizar o orçamento do mês:

- **Receitas** — salário e renda extra
- **Cartões** — cadastro de cartões (BB, Itaú, etc.) com limite, dia de vencimento e fatura mensal
- **Parcelamentos** — compras parceladas distribuídas automaticamente nas faturas dos próximos meses
- **Gastos** — fixos (recorrentes) e variáveis (do mês), com categoria e dia de vencimento
- **Metas de economia** — valor alvo, prazo, progresso e quanto guardar por mês
- **Investimentos** — caixinhas e cofrinhos (Nubank, BB, etc.) com saldo atual, aporte mensal programado e marcação do aporte de cada mês; o aporte previsto entra no cálculo da sobra do Balanço
- **Balanço** — quanto entra, quanto sai, quanto já foi pago, quanto falta e alertas de vencimento (atrasado, hoje ou nos próximos 3 dias)

Os valores são guardados em centavos e cada mês (`AAAA-MM`) tem seu próprio controle de contas pagas.

## Estrutura

- `client/` — interface React (mobile-first, modo claro/escuro pelo sistema)
- `server/src/actions.ts` — ações do servidor (autenticação por senha com hash + sal, sessões e todas as regras de negócio)
- `server/src/schema.ts` — schema do banco (Drizzle/SQLite)
- `drizzle/` — migrações SQL

## Tecnologia

TypeScript, React, TanStack Query, Drizzle ORM, Zod e Tailwind CSS. O app roda como um web artifact do Muse, com banco de dados próprio por usuário.
