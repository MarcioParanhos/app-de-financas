# MyFinzy (Next.js)

Versão standalone do MyFinzy (antigo App de Finanças), pronta para deploy na Vercel: Next.js (App Router) + TypeScript + Prisma + PostgreSQL + PWA instalável.

Funcionalidades: login com e-mail e senha (contas isoladas por usuário), receitas (salário/renda extra), cartões (BB, Itaú, Nubank…) com fatura mensal, gastos fixos e variáveis, marcar contas como pagas por mês, balanço do mês (sobra, pago/falta, próximos vencimentos com alerta), parcelamentos distribuídos nas faturas, metas de economia, aba Investir e relatório PDF completo do mês (Caixinha do Nubank, Cofrinho do BB…) com aporte mensal descontado da sobra.

## Rodar localmente

Pré-requisitos: Node.js 18+ e Docker.

```bash
cp .env.example .env
docker compose up -d db
npm install
npx prisma migrate dev
npm run dev
```

Abra http://localhost:3000 e crie sua conta.

> O `docker-compose.yml` sobe só o banco PostgreSQL (porta 55433 no seu PC). O app roda com `npm run dev`.

## Deploy na Vercel

1. Envie este projeto para um repositório no GitHub.
2. Na Vercel, clique em **Add New → Project** e importe o repositório.
3. Em **Settings → Environment Variables**, adicione:
   - `SESSION_SECRET` — uma frase longa e aleatória (ex.: gerada em um gerador de senhas).
4. Na aba **Storage** do projeto na Vercel, crie um banco **Neon Postgres** e conecte ao projeto. Isso cria as variáveis `DATABASE_URL` (pooled, usada pelo app) e `DATABASE_URL_UNPOOLED` (direta, usada pelas migrations) automaticamente.
5. Faça o deploy. O comando de build (`node scripts/build.mjs`) gera o Prisma Client, aplica as migrations pela conexão direta e compila o Next.js, criando as tabelas no banco durante o build.

Depois do deploy, abra a URL do app no celular e use **Instalar app** (menu do Chrome) para adicionar à tela inicial como PWA.

## Variáveis de ambiente

| Variável | Descrição |
| --- | --- |
| `DATABASE_URL` | Conexão PostgreSQL do app (local via Docker ou Neon pooled na Vercel) |
| `DATABASE_URL_UNPOOLED` | Conexão direta usada pelas migrations (local: mesma URL do Docker; na Vercel a integração do Neon cria sozinha) |
| `SESSION_SECRET` | Segredo usado para assinar o cookie de sessão |

## Estrutura

- `src/app/page.tsx` — interface (abas Balanço, Contas, Cartões, Metas, Investir, Receitas)
- `src/app/api/` — rotas de autenticação, dados e CRUD
- `src/lib/` — Prisma client e sessão (cookie assinado)
- `prisma/` — schema e migrations
- `public/` — manifest, service worker e ícones do PWA
