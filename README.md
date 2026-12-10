# MyFinzy (Next.js)

Versão standalone do MyFinzy (antigo App de Finanças), pronta para deploy na Vercel: Next.js (App Router) + TypeScript + Prisma + PostgreSQL + PWA instalável.

Funcionalidades: login com e-mail e senha (contas isoladas por usuário), recuperação de senha por e-mail ("Esqueci minha senha"), receitas (salário/renda extra), cartões (BB, Itaú, Nubank…) com fatura mensal, gastos fixos e variáveis, marcar contas como pagas por mês, balanço do mês (sobra, pago/falta, próximos vencimentos com alerta), parcelamentos distribuídos nas faturas, metas de economia, aba Investir e relatório PDF completo do mês (Caixinha do Nubank, Cofrinho do BB…) com aporte mensal descontado da sobra.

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

## Domínios: landing page e aplicativo

O mesmo projeto Vercel atende os dois endereços, com roteamento por host no `src/middleware.ts`:

| Endereço | O que mostra |
| --- | --- |
| `myfinzy.com.br` e `www.myfinzy.com.br` | Landing page (`src/app/landing/page.tsx`) |
| `app.myfinzy.com.br` | Aplicativo (login/app) |
| `*.vercel.app` e `localhost` | Aplicativo (não quebra quem já usa) |

Só a raiz `/` muda conforme o host; APIs, manifest, service worker e ícones passam direto. O link de recuperação de senha sempre aponta para o domínio do app.

Para ligar os domínios:

1. Na Vercel, em **Settings → Domains** do projeto, adicione `myfinzy.com.br`, `www.myfinzy.com.br` e `app.myfinzy.com.br`.
2. No Registro.br (**Configurar zona DNS** do domínio), crie os registros que a Vercel mostrar. Em geral:
   - **A** com nome vazio (`@`) apontando para o IP indicado pela Vercel;
   - **CNAME** com nome `www` apontando para o endereço `*.vercel-dns-*.com` indicado;
   - **CNAME** com nome `app` apontando para o endereço `*.vercel-dns-*.com` indicado para o subdomínio.
3. Aguarde a propagação do DNS; a Vercel valida os domínios e emite o HTTPS automaticamente.

## Recuperação de senha por e-mail (Resend)

O link "Esqueci minha senha" envia um e-mail com link válido por 45 minutos (uso único). Para o e-mail sair de verdade, configure o envio pelo [Resend](https://resend.com):

1. Crie uma conta gratuita em resend.com.
2. No painel do Resend, vá em **API Keys → Create API Key**, copie a chave (começa com `re_`).
3. Na Vercel, em **Settings → Environment Variables** do projeto, adicione `RESEND_API_KEY` com essa chave e faça um novo deploy (ou redeploy).
4. Para enviar para qualquer pessoa (não só para o seu e-mail), verifique um domínio seu no Resend (**Domains → Add Domain**, seguindo os registros DNS que ele mostra) e adicione na Vercel a variável `EMAIL_FROM` com um remetente desse domínio, ex.: `MyFinzy <nao-responda@seudominio.com>`. Sem domínio verificado, o Resend só entrega para o e-mail dono da conta Resend — suficiente para testar com a sua própria conta.

Sem `RESEND_API_KEY`, o app não quebra: o pedido é aceito e a resposta continua genérica, mas nenhum e-mail é enviado.

## Administração e plano Premium (base)

Quem é administrador vê uma área separada (**Administração** no menu do
computador, ícone de escudo no celular) só com dados de administração:
lista de usuários, cadastro, plano Free/Premium, origem do Premium
(manual/pagamento/teste), início, vencimento e status. As finanças de
ninguém aparecem ali. O admin pode tornar um usuário Premium
manualmente (30 dias, 90 dias, 1 ano ou sem vencimento) e voltar para
Free; quem concedeu e quando fica registrado. Ainda não há gateway de
pagamento: quando ele entrar, grava os mesmos campos do usuário e a
origem passa a ser "Pagamento".

### Como virar admin (usuário admin padrão, sem senha no código)

Na Vercel, em **Settings → Environment Variables**, adicione:

| Variável | Valor |
| --- | --- |
| `ADMIN_EMAIL` | seu e-mail de administrador |
| `ADMIN_INITIAL_PASSWORD` | uma senha forte (mínimo 8 caracteres), só para criar a conta |

Depois faça um redeploy e abra o app (ou tente entrar):

- Se a conta do `ADMIN_EMAIL` **ainda não existir**, ela é criada como
  admin com essa senha inicial (guardada só como hash) e Premium sem
  vencimento. Entre com esse e-mail e senha.
- Se a conta **já existir**, ela é apenas promovida a admin — a senha
  atual nunca é alterada.

Depois do primeiro acesso, **apague `ADMIN_INITIAL_PASSWORD`** da
Vercel (mantenha `ADMIN_EMAIL`). Administradores adicionais podem ser
listados em `ADMIN_EMAILS` (e-mails separados por vírgula). Usuário
comum não vê nem acessa a área: o servidor confere o admin em toda
leitura e ação.

## Variáveis de ambiente

| Variável | Descrição |
| --- | --- |
| `DATABASE_URL` | Conexão PostgreSQL do app (local via Docker ou Neon pooled na Vercel) |
| `DATABASE_URL_UNPOOLED` | Conexão direta usada pelas migrations (local: mesma URL do Docker; na Vercel a integração do Neon cria sozinha) |
| `SESSION_SECRET` | Segredo usado para assinar o cookie de sessão |
| `RESEND_API_KEY` | Chave da API do Resend para enviar o e-mail de recuperação de senha (sem ela, o e-mail não sai) |
| `EMAIL_FROM` | Remetente do e-mail de recuperação, ex.: `MyFinzy <nao-responda@seudominio.com>` (domínio verificado no Resend) |
| `ADMIN_EMAIL` | E-mail do administrador padrão (cria/promove a conta admin) |
| `ADMIN_INITIAL_PASSWORD` | Senha inicial do admin, só para criar a conta; apague após o 1º acesso |
| `ADMIN_EMAILS` | Administradores adicionais, separados por vírgula (opcional) |
| `APP_URL` | URL pública do app para montar o link de recuperação (opcional) |

## Estrutura

- `src/app/page.tsx` — interface (abas Balanço, Contas, Cartões, Metas, Investir, Receitas)
- `src/app/api/` — rotas de autenticação, dados e CRUD
- `src/lib/` — Prisma client e sessão (cookie assinado)
- `prisma/` — schema e migrations
- `public/` — manifest, service worker e ícones do PWA

## Integração com o app de mercado

Em **Contas → Variáveis**, cole o código gerado no app de mercado
(menu → Conectar ao MyFinzy). O total da lista vira um gasto variável
"Mercado" do mês, atualizado ao abrir o app ou no botão **Atualizar agora**,
sem duplicar e sem tocar nos gastos manuais. É totalmente opcional: quem
não quiser pode tocar em **Não tenho interesse** no card e ele some de vez
para aquela conta (dá para reativar em **Configurações → App de mercado**),
lançando "Mercado" manualmente como qualquer gasto variável. O código fica criptografado
no banco. `LISTA_COMPRAS_URL` é opcional (o padrão é o endereço oficial).

## Espaços compartilhados

Na aba **Espaços**, crie um espaço de planejamento em grupo (casal, família,
amigos — ex.: "Nosso casamento") e convide pelo código (ex.: `ABCD-1234`);
quem recebe entra em **Entrar com código**. Dentro do espaço há itens do
planejamento (buffet, espaço…) com valor médio pretendido, orçamentos de
fornecedores para comparar e escolher, status (pesquisando/decidido/pago) e
uma poupança do espaço, onde cada participante registra quanto guardou.
O espaço pode ter uma **data alvo** (contagem regressiva e quanto guardar
por mês e por pessoa), **tarefas** com responsável e prazo, e cada item
aceita **pagamentos parciais** (entrada/parcelas), mostrando quanto já foi
pago e quanto falta — ao quitar, o item vira "pago".
É uma área totalmente separada: nada entra no Balanço nem mistura com as
finanças pessoais, e só os membros veem os dados daquele espaço. O dono pode
remover participantes, gerar/revogar o código e excluir o espaço; quem entrou
pode sair quando quiser.
