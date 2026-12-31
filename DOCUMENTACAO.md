# Documentação completa do MyFinzy

**Produto:** MyFinzy, aplicativo de finanças pessoais
**Data desta documentação:** 27 de dezembro de 2026
**Repositório:** `MarcioParanhos/app-de-financas`
**Projeto local:** `~/workspace/app-de-financas-nextjs/`

> Esta documentação descreve o que existe no código na data acima. Quando algo ainda é plano futuro, o texto diz isso com clareza. Nenhum valor de segredo, senha, chave ou variável de ambiente aparece neste documento. Só aparecem os nomes das variáveis.

## Sumário

1. Visão geral e proposta
2. Endereços e domínios
3. Stack tecnológica
4. Arquitetura
5. Estrutura de pastas e arquivos
6. Banco de dados
7. Autenticação, conta e sessão
8. Funcionalidades do aplicativo
9. Landing page e página de planos
10. Administração e planos Free e Premium
11. Integração com o app de mercado
12. Espaços compartilhados
13. PDF do mês
14. PWA, temas, mobile e desktop
15. Rotas de API
16. Segurança
17. Privacidade e LGPD
18. Variáveis de ambiente
19. Como rodar localmente
20. Como publicar
21. Decisões de produto
22. Limites conhecidos
23. Próximos passos planejados
24. Glossário rápido
25. Checklist de manutenção

---

## 1. Visão geral e proposta

O MyFinzy é um aplicativo web de finanças pessoais, feito para a pessoa enxergar o mês com clareza: quanto entra, quanto sai, quanto ela guarda e quanto sobra. Ele organiza receitas, contas fixas, gastos variáveis do dia a dia, cartões de crédito com faturas e parcelamentos, metas de economia, investimentos e vencimentos próximos.

A proposta central é simplicidade com controle real:

- A pessoa digita os próprios valores. O MyFinzy não conecta no banco dela.
- O app nunca pede CPF, RG ou outro documento de identidade.
- O app nunca pede número de cartão, senha do banco ou acesso à conta bancária.
- Cada conta vê somente os próprios dados.
- O planejamento em grupo fica numa área separada, chamada Espaços, e não mistura com as finanças pessoais nem entra no Balanço.
- O app de mercado pode ser conectado de forma opcional. Sem conectar, a pessoa lança o gasto de mercado manualmente, como qualquer outro gasto variável.

O MyFinzy nasceu como um app de finanças pessoal e evoluiu para um produto com landing page própria, página de planos, área de administração, base para Premium, textos legais, exportação de dados, exclusão de conta e integração com o app de mercado.

### 1.1 Para quem é

- Para quem quer organizar o mês sem planilha complicada.
- Para quem usa cartão de crédito e precisa enxergar fatura e parcelamentos junto das outras contas.
- Para quem quer separar contas fixas de gastos variáveis, como pão, carne e mercado.
- Para casais, famílias e grupos que planejam algo juntos, como casamento, viagem, reforma ou festa, sem misturar esse planejamento com o dinheiro pessoal de cada um.
- Para quem faz mercado com lista no celular e quer o total entrando automaticamente nas finanças.

### 1.2 O que o MyFinzy não é

- Não é banco.
- Não é consultoria financeira.
- Não lê extrato bancário.
- Não guarda número de cartão nem senha de banco.
- Não faz pagamento de contas pela pessoa.
- O Premium pago tem duas formas no ambiente do Asaas: Pix avulso, pagamento único que libera o período sem débito automático, ou cartão e boleto recorrentes, que renovam sozinhos. O MyFinzy não recebe CPF, número de cartão nem dado bancário do pagador.

## 2. Endereços e domínios

O mesmo projeto na Vercel atende a landing page e o aplicativo. O roteamento por domínio fica em `src/middleware.ts`.

| Endereço | O que abre | Observação |
| --- | --- | --- |
| `https://myfinzy.com.br` | Landing page | A raiz `/` é reescrita para `/landing` |
| `https://www.myfinzy.com.br` | Landing page | Mesmo comportamento do domínio principal |
| `https://myfinzy.com.br/planos` | Página de planos | Grátis e Premium, valores e comparação |
| `https://myfinzy.com.br/privacidade` | Política de Privacidade | Página pública |
| `https://myfinzy.com.br/termos` | Termos de Uso | Página pública |
| `https://app.myfinzy.com.br` | Aplicativo | Login, cadastro e app logado |
| `https://market.myfinzy.com.br` | App de mercado | Projeto separado, Lista de Compras |
| Endereços `*.vercel.app` | Aplicativo | Mantidos para não quebrar quem já usa |
| `localhost` | Aplicativo | Ambiente local de desenvolvimento |

Detalhes importantes do roteamento:

- Só a raiz `/` muda conforme o domínio.
- APIs, manifest do PWA, service worker, ícones e arquivos do Next passam direto, sem reescrita.
- As páginas públicas `/planos`, `/privacidade` e `/termos` abrem nos dois domínios. No principal elas fazem parte do site. No domínio do app elas não quebram nada.
- Link de recuperação de senha aberto no domínio da landing é redirecionado para o domínio do app, preservando o token na URL.

## 3. Stack tecnológica

| Camada | Tecnologia | Uso no projeto |
| --- | --- | --- |
| Framework web | Next.js 14.2.35, App Router | Páginas, rotas de API e middleware |
| Linguagem | TypeScript 5.5.4 | Código do app, componentes e rotas |
| Interface | React 18.3.1 | Telas do app, landing, planos e componentes |
| Estilo | Tailwind CSS 3.4.10 com PostCSS e Autoprefixer | Layout, responsivo, temas e componentes visuais |
| Ícones | Tabler Icons React 3.55.0 | Ícones em SVG na interface |
| Banco de dados | PostgreSQL | Dados de contas, finanças e espaços |
| ORM | Prisma 5.22 e Prisma Client 5.22 | Schema, migrations e consultas |
| Banco em produção | Neon PostgreSQL pela Vercel | Banco gerenciado do ambiente publicado |
| Banco local | Docker com PostgreSQL 16 Alpine | Desenvolvimento no computador |
| Senhas | bcryptjs 2.4.3 | Hash de senha com custo 10 |
| PDF | jsPDF 4.2.1 | Relatório completo do mês gerado no aparelho |
| E-mail transacional | Resend, por chamada HTTP | Recuperação de senha |
| Hospedagem | Vercel | Deploy automático a partir do GitHub |
| Código fonte | GitHub | Repositório `MarcioParanhos/app-de-financas` |
| PWA | Manifest, ícones e service worker próprios | Instalação na tela inicial do celular |
| Fonte de títulos | Sora, via `next/font/google` | Títulos, valores e botões |

Não há biblioteca de estado global, biblioteca de formulários nem framework de testes configurado no `package.json` atual. O estado da tela principal fica em React, com `useState`, `useEffect` e `useMemo`.

## 4. Arquitetura

### 4.1 Visão em alto nível

```text
Pessoa no celular ou computador
        |
        v
Domínios myfinzy.com.br e app.myfinzy.com.br
        |
        v
Projeto Next.js na Vercel
  - Landing page e página de planos
  - Aplicativo logado
  - Rotas de API em src/app/api
  - Middleware de domínio
        |
        +--> PostgreSQL no Neon, acessado pelo Prisma
        |
        +--> Resend, para e-mail de recuperação de senha
        |
        +--> App de mercado, para buscar o total da lista conectada
```

### 4.2 Como a tela principal funciona

A tela principal do app fica em `src/app/page.tsx`. Ela concentra:

- Estado de login e cadastro.
- Navegação por abas.
- Carregamento dos dados do usuário.
- Cálculo do mês selecionado.
- Modais de criação e edição.
- Configurações da conta.
- Card de instalação do PWA no mobile.
- Sincronização inicial com o app de mercado, quando conectado.

Ao abrir logado, o app busca os dados em `GET /api/data`. Essa rota devolve receitas, cartões com faturas e parcelamentos, gastos, metas e investimentos do usuário logado, mais as opções ativas das listas suspensas no campo `dropdowns`. O cálculo do mês acontece no navegador, em `useMemo`, a partir do mês selecionado.

Isso deixa a troca de mês rápida, porque os dados já estão carregados. O custo é que a tela principal é um componente grande, com mais de mil linhas. Qualquer mudança nela pede cuidado redobrado e teste no mobile e no desktop.

### 4.3 Como as escritas funcionam

As criações, edições e exclusões das finanças pessoais passam principalmente por `POST /api/items` e `DELETE /api/items`, com um campo `type` que diz o que está sendo alterado. Exemplos de tipos: `income`, `expense`, `card`, `bill`, `installment`, `goal`, `investment`, `updateIncome`, `updateExpense`, `updateCard`, `toggleBillPaid`, `toggleExpensePaid`, `toggleContribution`, `adjustGoal`, `adjustInvestment` e `addToExpense`.

Os Espaços têm rota própria, `POST /api/spaces`, também com campo `action`. A integração com o mercado tem rota própria. Conta, autenticação, administração, exportação e exclusão também têm rotas próprias. A lista completa está na seção de rotas de API.

### 4.4 Regra de isolamento

Toda leitura e escrita de dado pessoal confere o usuário logado no servidor. Não basta esconder botão na tela. A rota pega o `userId` da sessão validada e usa esse valor nas consultas. Nos Espaços, a rota confere se a pessoa participa do espaço antes de ler ou alterar qualquer item dele. Ações de dono conferem também se a pessoa é a dona do espaço. Na Administração, a rota confere se a pessoa é admin antes de listar usuários ou alterar plano.

### 4.5 Mês como chave de organização

Grande parte do app gira em torno do mês no formato `AAAA-MM`, por exemplo `2026-12`.

- Receita recorrente entra em todos os meses enquanto estiver ativa.
- Receita não recorrente entra só no mês informado.
- Gasto fixo entra em todos os meses enquanto estiver ativo.
- Gasto variável entra só no mês informado.
- Fatura de cartão é única por cartão e mês.
- Parcelamento aparece nos meses dentro do intervalo entre o mês inicial e a quantidade de parcelas.
- Pagamento de gasto fixo é registrado por mês.
- Aporte de investimento é registrado por mês.
- A sincronização do mercado usa o mês atual no fuso de São Paulo.

## 5. Estrutura de pastas e arquivos

```text
app-de-financas-nextjs/
  DOCUMENTACAO.md              Esta documentação
  README.md                    Guia curto do projeto
  package.json                 Dependências e scripts
  next.config.js               Configuração do Next e cabeçalhos de segurança
  tailwind.config.ts           Configuração do Tailwind
  docker-compose.yml           Banco PostgreSQL local
  prisma/
    schema.prisma              Modelos do banco
    migrations/                Histórico de migrations
  public/
    manifest.webmanifest       Manifest do PWA
    sw.js                      Service worker
    icons/                     Ícones do app
    landing/                   Imagens das telas usadas na landing
  scripts/
    build.mjs                  Build de produção com Prisma e migrations
    prisma-generate.mjs        Geração do Prisma Client no postinstall
    test-purchase-simulator.mjs Teste do cálculo Posso comprar isso?
    test-trial-market-email.mjs Teste do mercado no teste grátis
    test-update-notice.mjs    Teste do aviso de nova versão
    test-money-input.mjs      Teste do valor em dinheiro digitado
  src/
    middleware.ts              Roteamento por domínio
    app/
      layout.tsx               Layout raiz, fonte, metadados e viewport
      globals.css              Tema, variáveis de cor e estilos globais
      page.tsx                 Aplicativo logado e telas de acesso
      landing/page.tsx         Landing page pública
      planos/page.tsx          Página pública de planos
      privacidade/page.tsx     Política de Privacidade
      termos/page.tsx          Termos de Uso
      api/                     Rotas de API
    components/
      Admin.tsx                Área de Administração
      Monitoring.tsx           Aba de monitoramento da Administração
      DropdownsAdmin.tsx       Aba de listas suspensas da Administração
      Spaces.tsx               Espaços compartilhados
      LegalPage.tsx            Moldura visual das páginas legais
      BackToTop.tsx            Botão voltar ao topo das páginas públicas
      PurchaseSimulator.tsx    Tela Posso comprar isso?
      LandingPurchaseDemo.tsx  Mini simulação pública da landing
      UpdateNotice.tsx         Aviso de nova versão pronta
      ModalError.tsx           Erro de salvar dentro da janelinha
      EmailDomainHint.tsx      Correção de domínio de e-mail digitado errado
    lib/
      auth.ts                  Sessão, cookie assinado e revogação
      prisma.ts                Cliente Prisma compartilhado
      plan.ts                  Regra única de quem é Premium
      admin.ts                 Conferência de administrador
      dropdowns.ts             Registro das listas suspensas editáveis
      purchase-simulator.ts    Cálculo da simulação Posso comprar isso?
      app-version.ts           Versão da publicação e regra do aviso
      money-input.ts           Leitura de valor em dinheiro do jeito brasileiro
      email-domain.ts          Trava de domínio de e-mail digitado errado
      history.ts               Histórico de gastos sem inventar passado
      admin-bootstrap.ts       Aposentado, registro inerte sem função
      owner-admin.ts           Aposentado, registro inerte sem função
      email-verification.ts    Token e envio da confirmação de e-mail
      market.ts                Integração com o app de mercado
      mail.ts                  Envio de e-mail pelo Resend
      pdf.ts                   Geração do PDF do mês
      rate-limit.ts            Limite de tentativas
      errors.ts                Erros amigáveis e erro interno genérico
      legal.ts                 Versão e textos base legais
      user-name.ts             Validação do nome de exibição
```

Pastas com nome começando por `preview-` são materiais de prévia visual usados durante o desenvolvimento. Elas não fazem parte do app publicado e não devem subir no push.

## 6. Banco de dados

O banco é PostgreSQL. O schema fica em `prisma/schema.prisma`. As migrations ficam em `prisma/migrations/` e rodam no build de produção.

### 6.1 Modelos

| Modelo | Para que serve | Relações principais |
| --- | --- | --- |
| `User` | Conta da pessoa | Tem receitas, cartões, gastos, metas, investimentos, tokens de recuperação, integração de mercado e participações em espaços |
| `PasswordResetToken` | Token de recuperação de senha | Pertence a um usuário |
| `EmailVerificationToken` | Token de confirmação de e-mail do cadastro e da troca | Pertence a um usuário |
| `Income` | Receita recorrente ou de um mês só | Pertence a um usuário |
| `Card` | Cartão de crédito cadastrado, com banco, linha e bandeira | Pertence a um usuário, tem faturas e parcelamentos |
| `Bill` | Fatura de um mês, manual ou importada | Pertence a um cartão, tem itens detalhados quando importada |
| `Installment` | Compra parcelada no cartão | Pertence a um cartão |
| `Expense` | Gasto fixo ou variável | Pertence a um usuário, tem pagamentos por mês |
| `ExpensePayment` | Marca gasto fixo como pago num mês | Pertence a um gasto |
| `Goal` | Meta de economia | Pertence a um usuário |
| `Investment` | Reserva ou investimento acompanhado | Pertence a um usuário, tem aportes por mês |
| `InvestmentContribution` | Aporte mensal marcado como guardado | Pertence a um investimento |
| `MarketIntegration` | Conexão com a lista do app de mercado | Uma por usuário |
| `SharedSpace` | Espaço de planejamento em grupo | Tem dono, membros, itens, aportes e tarefas |
| `SpaceMember` | Participação de uma pessoa num espaço | Liga usuário e espaço |
| `SpaceItem` | Item do planejamento, como buffet ou salão | Pertence a um espaço, tem orçamentos e pagamentos |
| `SpaceQuote` | Orçamento de fornecedor para um item | Pertence a um item |
| `SpaceItemPayment` | Pagamento parcial de um item | Pertence a um item e registra quem pagou |
| `SpaceContribution` | Aporte na poupança do espaço | Pertence a um espaço e registra quem guardou |
| `SpaceTask` | Tarefa do planejamento | Pertence a um espaço, pode ter responsável |
| `DropdownOption` | Opção de lista suspensa editável na Administração | Sem relação com usuário, agrupada por `listKey` |
| `MonitoringSample`, `BillingAttempt`, `BillingPayment` e `AsaasWebhookEvent` | Medição leve de saúde do app para a Administração | Sem relação com usuário, guarda tempos e contadores |

### 6.2 Campos importantes do usuário

O modelo `User` guarda:

- `name`: nome de exibição. Pode ser nulo em contas antigas. Nesse caso a interface usa a parte do e-mail antes do arroba como reserva.
- `email`: único no banco.
- `passwordHash`: hash bcrypt da senha. A senha em texto claro nunca é guardada.
- `sessionVersion`: versão da sessão. Serve para revogar cookies antigos quando a senha ou o e-mail muda.
- `termsAcceptedAt` e `termsVersion`: quando a pessoa aceitou os Termos e a Política no cadastro e qual era a versão dos textos. Contas antigas podem ter esses campos nulos.
- `marketCardDismissed`: indica se a pessoa dispensou o convite de conectar o app de mercado.
- `emailVerifiedAt`: quando o e-mail atual foi confirmado pelo link enviado a ele. Nulo em conta nova ainda não confirmada.
- `pendingEmail`: endereço novo aguardando confirmação. Só vira o e-mail da conta depois do clique no link.
- `isAdmin`: único critério de acesso à Administração.
- `plan`: `free` ou `premium`.
- `premiumSince`: quando o Premium começou.
- `premiumUntil`: quando o Premium vence. Nulo com plano Premium significa sem vencimento.
- `premiumSource`: origem do Premium. Valores previstos: `manual`, `payment` e `trial`.
- `premiumGrantedBy` e `premiumGrantedAt`: quem concedeu o Premium manual e quando.

### 6.3 Regras e unicidades do banco

- E-mail de usuário é único.
- Fatura é única por cartão e mês: `@@unique([cardId, month])`.
- Gasto sincronizado do mercado é único por usuário, origem e mês: `@@unique([userId, source, month])`. É isso que impede duplicar o lançamento de mercado a cada sincronização.
- Pagamento de gasto é único por gasto e mês.
- Aporte de investimento é único por investimento e mês.
- Integração de mercado é única por usuário.
- Código de convite de espaço é único quando existe.
- Participação em espaço é única por espaço e usuário.
- Excluir usuário apaga em cascata os dados pessoais ligados a ele, com o cuidado especial dos Espaços descrito na seção de LGPD.
- Excluir cartão apaga faturas, itens importados e parcelamentos dele em cascata.
- Excluir espaço apaga membros, itens, orçamentos, pagamentos, aportes e tarefas dele em cascata.
- Se o responsável por uma tarefa sair ou a conta dele for excluída, a tarefa fica sem responsável. O campo usa `onDelete: SetNull`.

### 6.4 Valores monetários

Os valores são guardados como `Float` no Prisma. Isso funciona para o estágio atual, mas não é o tipo ideal para dinheiro em sistema financeiro grande, por causa de precisão decimal. A interface formata em reais e os cálculos do mês somam esses valores no navegador. Se o produto crescer, vale avaliar migrar valores para centavos inteiros ou decimal. Essa troca precisa de plano cuidadoso, porque mexe em banco, API, tela e PDF.

### 6.5 Migrations existentes

| Migration | O que trouxe |
| --- | --- |
| `20261209000000_init` | Tabelas iniciais do app |
| `20261209180000_password_reset_tokens` | Recuperação de senha por e-mail |
| `20261210100000_market_integration` | Integração com o app de mercado |
| `20261210120000_shared_spaces` | Espaços compartilhados |
| `20261210160000_admin_premium` | Administração e campos de plano |
| `20261210170000_user_name` | Nome de exibição do usuário |
| `20261210180000_terms_acceptance` | Aceite de Termos e Política |
| `20261213000000_session_version` | Revogação de sessão |
| `20261213120000_monitoring_samples` | Histórico leve do monitoramento |
| `20261214150000_asaas_premium` | Assinatura paga no Asaas |
| `20261214180000_pix_premium` | Pagamento Pix avulso do Premium |
| `20261214193000_email_verification_admin_flag` | Confirmação de e-mail e admin somente pela marca no banco |
| `20261215120000_market_handoff` | Passagem curta de uso único para abrir o mercado já logado |
| `20261231120000_expense_emotion` | Marcação de como a compra aconteceu no gasto variável e no parcelamento |

## 7. Autenticação, conta e sessão

### 7.1 Cadastro

O cadastro pede nome, e-mail, senha, confirmação de senha e aceite dos Termos de Uso e da Política de Privacidade. O aceite é conferido também no servidor. Ao criar a conta, o app guarda a data do aceite e a versão dos textos.

Regras principais:

- Nome validado em `src/lib/user-name.ts`, com tamanho controlado, espaços normalizados e bloqueio de caracteres perigosos para exibição.
- E-mail normalizado e único.
- Senha guardada só como hash bcrypt com custo 10.
- Cadastro tem limite de tentativas por IP: 5 por hora.

A conta nova nasce sem o e-mail confirmado e já entra no app, usando normalmente os 7 dias de Premium grátis, incluindo o app de mercado. O servidor envia um link de confirmação para o endereço cadastrado, mas o aviso com botão de reenviar só aparece no Balanço depois que o teste grátis acaba e a conta volta a Free sem confirmar. Assinar o Premium pede o e-mail confirmado; fora do teste, entrar no mercado também pede. Contas criadas antes deste recurso foram marcadas como confirmadas na migração, para ninguém ser trancado de surpresa por uma regra nova.

### 7.2 Login

O login usa e-mail e senha. A resposta de erro é genérica, sem dizer se o problema foi e-mail inexistente ou senha errada. Quando o e-mail não existe, o servidor ainda roda uma comparação bcrypt com um hash descartável, para o tempo de resposta não entregar se a conta existe.

Limites de tentativas do login:

- 8 senhas erradas por conta e IP em 15 minutos.
- 25 senhas erradas por IP em 15 minutos.
- Login certo limpa o contador da conta.

### 7.3 Sessão

A sessão fica num cookie chamado `financas_session`.

Características:

- Cookie `httpOnly`, ou seja, JavaScript da página não lê o cookie.
- `sameSite: lax`.
- `secure` em produção, ou seja, só trafega em HTTPS.
- Validade de 30 dias.
- Payload assinado com HMAC SHA-256 usando `SESSION_SECRET`.
- Comparação de assinatura em tempo constante, com `timingSafeEqual`.
- O payload leva `userId`, versão da sessão e expiração.
- Em cada rota protegida, o servidor confere a assinatura, a expiração e a versão da sessão no banco.

Em produção, `SESSION_SECRET` é obrigatória. Sem ela, o app falha fechado em vez de usar um valor padrão conhecido do código. Fora de produção, existe um valor de desenvolvimento para rodar localmente.

### 7.4 Revogação de sessão

Trocar a senha, redefinir a senha pelo e-mail ou trocar o e-mail incrementa `sessionVersion` no banco. Com isso, cookies antigos param de valer em todos os aparelhos. Quem fez a troca recebe um cookie novo, já na versão atual, e continua logado no aparelho onde fez a alteração.

Cookies emitidos antes dessa funcionalidade não têm versão no payload. Eles são tratados como versão 0, que é a versão inicial de todo usuário. Por isso ninguém foi deslogado quando a atualização subiu. A revogação passa a valer a partir da próxima troca de senha ou e-mail.

### 7.5 Esqueci minha senha

O fluxo de recuperação funciona assim:

1. A pessoa informa o e-mail na tela de login.
2. O servidor responde sempre com mensagem genérica, exista a conta ou não.
3. Se a conta existe e os limites permitem, o servidor cria um token forte, guarda só o hash SHA-256 dele no banco e envia o link por e-mail pelo Resend.
4. O link vale por 45 minutos e só pode ser usado uma vez.
5. Um novo pedido invalida links anteriores daquela conta.
6. Ao redefinir, a senha nova é guardada como hash, o token é marcado como usado e a versão da sessão sobe, derrubando sessões antigas.

Limites do fluxo:

- No máximo 1 pedido a cada 2 minutos por conta.
- Pedidos por IP têm limite de 10 por hora, mantendo a resposta genérica.
- Tentativas com token inválido têm limite de 10 por IP em 15 minutos.

Sem `RESEND_API_KEY`, o app não quebra. O pedido é aceito com a mesma resposta genérica, mas o e-mail não é enviado. Sem domínio verificado no Resend e sem `EMAIL_FROM` adequado, o envio pode ficar limitado ao e-mail dono da conta Resend.

### 7.6 Confirmação de e-mail

O fluxo vale para o cadastro e para a troca de e-mail, no mesmo padrão seguro da recuperação de senha:

1. O servidor cria um token aleatório de 32 bytes, guarda só o hash SHA-256 dele e envia o link pelo Resend para o endereço a confirmar.
2. O link vale por 24 horas, é de uso único e um novo envio invalida os links anteriores da conta.
3. Reenvio pelo aviso no app ou pelas Configurações, com intervalo mínimo de 2 minutos entre envios da mesma conta e limite de 5 reenvios por conta e IP por hora. Durante o teste grátis o aviso não aparece no Balanço e o mercado fica liberado mesmo sem confirmar; o aviso aparece quando o teste acaba. No intervalo mínimo, a tela avisa para aguardar em vez de afirmar que um novo link foi enviado.
4. Tentativas com link inválido têm limite de 10 por IP em 15 minutos, com mensagem genérica.
5. Na troca, o endereço novo fica em `pendingEmail` e o e-mail atual continua valendo, com a sessão intacta, até o clique no link. Ao confirmar, o endereço novo vira o e-mail da conta, sessões de outros aparelhos são revogadas e quem confirmou logado continua dentro. Dá para cancelar a troca pendente nas Configurações, o que invalida o link enviado.
6. Se outra conta passar a usar o endereço novo antes da confirmação, a troca é recusada na confirmação e o e-mail atual fica como está.

Dependência operacional: para o link chegar a qualquer usuário, o domínio `myfinzy.com.br` precisa estar verificado no Resend e a variável `EMAIL_FROM` precisa apontar para um remetente desse domínio, por exemplo `MyFinzy <nao-responda@myfinzy.com.br>`. Sem isso, o envio pode ficar limitado ao e-mail dono da conta Resend. Quando o Resend aceita, o servidor registra só o identificador do envio no log, sem destinatário nem link, para conferir entrega, bounce ou supressão no painel do Resend. Também falta criar a caixa `privacidade@myfinzy.com.br` para receber mensagens, ou trocar o contato público pela variável `NEXT_PUBLIC_PRIVACY_EMAIL`.

### 7.7 Configurações da conta

Nas Configurações, a pessoa pode:

- Alterar o nome de exibição.
- Pedir a troca de e-mail, informando a senha atual. A troca só vale depois de confirmar o endereço novo pelo link enviado a ele.
- Alterar a senha, informando a senha atual e a nova senha com confirmação.
- Gerenciar a opção do app de mercado, reativando o convite se ele foi dispensado.
- Exportar os próprios dados.
- Excluir a própria conta.
- Sair da conta.

Pedido de troca de e-mail e troca de senha exigem senha atual e têm limite de 8 senhas erradas em 15 minutos. Exclusão de conta exige senha atual, confirmação digitada `EXCLUIR` e tem limite de 5 senhas erradas em 15 minutos.

Contas antigas sem nome veem um aviso discreto para adicionar o nome. O aviso não bloqueia o uso do app.

## 8. Funcionalidades do aplicativo

As abas principais do app logado são: Balanço, Contas, Cartões, Metas, Investir, Receitas e Espaços. Quem é admin também vê Administração.

### 8.1 Seletor de mês

O app trabalha por mês. A pessoa navega entre meses e vê receitas, contas, faturas, parcelamentos, aportes e vencimentos daquele mês. Na aba Espaços o seletor de mês some, porque o planejamento em grupo não é organizado pelo mês financeiro pessoal.

### 8.2 Balanço

O Balanço é a tela de resumo do mês. Ele mostra:

- Sobra prevista do mês.
- Quanto entra, quanto sai e quanto a pessoa guarda em investimentos planejados.
- Percentual da renda comprometido com contas e aportes.
- Totais de faturas, gastos fixos e gastos variáveis.
- Quanto já foi pago e quanto falta pagar.
- Barra de progresso de pagamentos.
- Próximos vencimentos, com status de atrasado, vence hoje ou falta pouco quando o mês exibido é o mês atual.
- Card Onde você mais gasta, com ranking de categorias.
- Botão PDF do mês, para baixar o relatório completo.

A conta principal é:

```text
Sobra prevista = receitas do mês - faturas e gastos do mês - aportes planejados
```

O total que sai soma faturas de cartão, gastos fixos e gastos variáveis. Gasto variável conta como já gasto, então entra como pago no resumo e não gera alerta de vencimento. O que falta pagar considera faturas não pagas e gastos fixos ainda não pagos.

### 8.3 Onde você mais gasta

Esse card soma os gastos por categoria. Gastos fixos e variáveis entram nas suas categorias. Faturas de cartão entram numa categoria própria chamada Cartões. O ranking mostra as maiores categorias com valor, percentual e barra proporcional. Quando há muitas categorias, as menores são agrupadas em Demais categorias.

Categorias padrão de gasto:

- Contas da casa
- Mercado
- Transporte
- Saúde
- Lazer
- Educação
- Assinaturas
- Outros

Categorias já usadas pela pessoa podem continuar aparecendo na edição, mesmo fora da lista padrão.

### 8.4 Receitas

A aba Receitas cadastra o dinheiro que entra:

- Nome, como salário ou renda extra.
- Valor.
- Dia do mês em que recebe.
- Recorrente todo mês ou só naquele mês.
- Edição e exclusão pelo menu de três pontos ou tocando no item.

Receita recorrente ativa entra em todos os meses. Receita de um mês só entra naquele mês. O total de receitas do mês alimenta o Balanço.

### 8.5 Contas fixas

Na aba Contas, a subaba Fixas reúne contas que se repetem todo mês, como aluguel, energia e internet.

Cada conta fixa tem nome, valor, categoria e dia de vencimento opcional. A pessoa marca como paga naquele mês. O pagamento é registrado por mês, então pagar dezembro não marca janeiro como pago. A tela mostra total, pago e falta das fixas. No desktop há também um painel de progresso de pagamento.

### 8.6 Gastos variáveis

Na aba Contas, a subaba Variáveis reúne gastos do dia a dia daquele mês, como pão, carne, mercado e outros gastos já feitos.

Cada gasto variável tem nome, valor e categoria. Ele não tem vencimento e não precisa marcar como pago, porque representa dinheiro já gasto. Mesmo assim ele entra no Balanço junto com as fixas. A tela mostra o total dos variáveis.

Ao editar um gasto, a pessoa pode trocar o tipo entre fixo e variável. A troca usa o mês que está sendo exibido quando o gasto passa a ser variável.

Gasto variável manual que se repete no mês, como combustível e pedágio, tem a ação Adicionar valor, no botão de mais ao lado do lançamento e no menu de três pontos. O modal mostra o valor atual, o campo do valor a adicionar e o novo total calculado na hora. Ao confirmar, o servidor soma com incremento atômico no mesmo lançamento, sem duplicar, sem mudar categoria, mês ou estado de pago, e o Balanço, o ranking de gastos e o histórico refletem o novo total. Valor zero, negativo ou inválido é recusado na tela e no servidor com mensagem clara. Cada soma fica registrada com valor e data na tabela `ExpenseAddition` (migração `20261216070000_expense_additions`), aparece em Adições anteriores no próprio modal, a linha do lançamento mostra quantas adições já teve e a exportação de dados inclui esses registros. O lançamento sincronizado do app de mercado não aceita adição manual, porque é atualizado sozinho.

Se uma adição foi feita por engano, cada linha de Adições anteriores tem um botão discreto de lixeira para desfazer aquela adição. Ao tocar, o app pede confirmação no modal próprio, avisando que o valor será subtraído do total do lançamento e o registro da adição será removido. Confirmando, o servidor faz as duas coisas na mesma transação: subtrai o valor da adição do total, arredondado em centavos e sem deixar o total ficar negativo (se o total tiver sido editado à mão para menos que a adição, ele para em zero), e apaga o registro, então a contagem de adições e a exportação também deixam de mostrar aquela adição. Cancelar a confirmação volta para o modal de adicionar valor sem mudar nada. Só dá para desfazer adição de gasto variável manual do próprio usuário; adição desconhecida ou de outra pessoa recebe erro genérico de não encontrada.

### 8.7 Cartões

A aba Cartões cadastra cartões de crédito com visual de cartão:

- Banco, em lista suspensa editável na Administração.
- Nome exibido, sugerido automaticamente a partir da linha sem sobrescrever nome digitado manualmente pela pessoa.
- Cor do cartão, com paleta e cor personalizada.
- Dia de vencimento.
- Dia de fechamento opcional.
- Limite opcional.
- Valor informado da fatura do mês.
- Parcelamentos do mês somados à fatura.
- Selo de fatura em aberto ou fatura paga.
- Barra de uso do limite quando o limite foi informado, com percentual e valor disponível.
- Edição e exclusão pelo menu de três pontos.
- Prévia do cartão durante a edição.

O MyFinzy não guarda número do cartão. Nome, banco, linha, bandeira, cor, datas e limite são apenas informações para organizar a fatura. Cartão antigo com banco em texto livre continua funcionando: o valor atual aparece selecionado mesmo se não estiver na lista.

### 8.8 Faturas

Na fatura manual, o total do cartão num mês é a soma de duas partes:

```text
Total manual no mês = valor informado da fatura + parcelas que caem naquele mês
```

O valor informado serve para a parte da fatura fora dos parcelamentos cadastrados.


A pessoa pode atualizar o valor manual, importar de novo e marcar a fatura como paga ou voltar para em aberto. Informar a fatura à mão num mês importado volta para a regra manual e apaga o detalhe importado daquele mês, com aviso na tela. Fatura paga entra no total pago do Balanço. Fatura em aberto com valor maior que zero aparece em Próximos vencimentos pelo dia de vencimento do cartão.

### 8.9.1 Posso comprar isso?

Na prévia local de 31/12/2026, ainda não publicada, o acesso ao Posso comprar isso? sai do Balanço e do topo da aba Cartões e fica apenas na parte de gastos, na tela Contas, logo abaixo das abas Fixas e Variáveis, num informativo compacto com o subtítulo Simule antes de parcelar e botão Simular. Ele abre a mesma tela de simulação de compra antes de passar o cartão. A landing page e a mini simulação pública não mudam.

A pessoa informa nome opcional da compra, valor total, número de parcelas com atalhos de à vista, 3, 6, 10 e 12 vezes e campo para outra quantidade, cartão opcional entre os cadastrados e quando a compra começa: agora, na próxima fatura, ou esperando de 1 a 6 meses. A tela responde na hora em linguagem humana: Pode comprar tranquilo, Pode, mas determinado mês vai apertar, ou Não cabe assim. Abaixo do veredito, um gráfico de barras mostra quanto sobra em cada mês projetado, com o mês mais apertado em destaque.

O cálculo fica em `src/lib/purchase-simulator.ts` e roda no aparelho com os dados já carregados da conta, sem coleta nova e sem salvar a simulação no banco. A projeção cobre pelo menos 6 meses e acompanha as parcelas simuladas até um teto de 24 meses; o gráfico mostra os primeiros 12. As premissas são:

- Receitas recorrentes entram todo mês; receita de um mês só entra naquele mês.
- Contas fixas entram todo mês. Gastos variáveis do mês inicial entram como estão e, nos meses seguintes, entra a média dos últimos meses com gasto variável como estimativa do dia a dia.
- Aportes mensais de investimentos ativos saem da sobra, igual ao Balanço.
- Sem receita recorrente cadastrada, a tela avisa e pede quanto sobra por mês hoje depois das contas; a projeção parte desse valor e ajusta o efeito dos parcelamentos que terminam ou começam.

O veredito usa a menor folga projetada: folga negativa é Não cabe assim; folga menor que R$ 150 ou 5% da renda recorrente, o maior dos dois, é aperto; acima disso, cabe tranquilo. Quando um parcelamento atual está para terminar, a tela sugere esperar até o mês em que ele libera dinheiro, dizendo quanto libera por mês, e um toque aplica a espera e recalcula. Quando a compra aperta ou não cabe em menos de 12 parcelas, a tela também oferece simular em 12 vezes.

Se a pessoa comprou, o botão Comprei, adicionar parcela usa o fluxo existente de parcelamentos no cartão escolhido, com tela de confirmação mostrando compra, valor, parcelas, cartão e mês da primeira parcela. Sem cartão escolhido, o botão pede para escolher um cartão antes. Confirmando, o parcelamento é criado uma única vez, o botão fica desabilitado e a tela confirma a adição. Nesta etapa a simulação não tem trava de plano: está aberta para teste. A landing page apresenta a funcionalidade numa seção própria, logo depois da faixa de benefícios, com uma mini simulação pública sem cadastro: valor da compra, parcelas e quanto sobra por mês hoje, com veredito e barras de sobra por mês, reaproveitando o cálculo de `src/lib/purchase-simulator.ts` no modo de sobra mensal informada. Nenhum dado dessa mini simulação é coletado ou enviado; ela deixa claro que é uma estimativa rápida e que, com conta, o cálculo usa receitas, contas, faturas e parcelas reais.


### 8.10 Metas

A aba Metas acompanha objetivos de economia:

- Nome da meta.
- Valor alvo.
- Valor já guardado.
- Prazo opcional em mês.
- Barra de progresso.
- Quanto falta.
- Quanto guardar por mês para atingir o alvo até o prazo, quando há prazo.
- Ajuste do valor guardado.
- Exclusão da meta.

Meta é acompanhamento. Guardar dinheiro numa meta não movimenta conta bancária e não entra como saída automática do Balanço. Quem entra no cálculo da sobra é o aporte planejado da aba Investir.

### 8.11 Investir

A aba Investir acompanha reservas e investimentos informados manualmente, como caixinha, cofrinho ou outra reserva:

- Nome da reserva.
- Banco ou instituição, em texto livre.
- Saldo atual informado.
- Aporte mensal planejado.
- Mês de início.
- Marcar o aporte do mês como guardado.
- Ajustes de saldo e aportes avulsos ou retiradas, conforme a ação de ajuste.
- Resumo de previsto no mês e guardado no mês.
- Progresso do aporte mensal.

O aporte planejado é descontado da sobra prevista no Balanço. O saldo é manual. O MyFinzy não consulta banco, corretora nem rendimento em tempo real.

### 8.12 Alertas de vencimento

O app mostra vencimentos próximos no Balanço. Entram na lista faturas de cartão em aberto e contas fixas não pagas com dia de vencimento. No mês atual, o status pode ser atrasado, vence hoje ou falta pouco, quando faltam até 3 dias. Em outros meses, a lista é só informativa, sem status de urgência.

Hoje não há notificação push nem lembrete fora do app. O alerta aparece quando a pessoa abre o MyFinzy.

## 9. Landing page e página de planos

### 9.1 Landing page

A landing page fica em `src/app/landing/page.tsx` e abre em `myfinzy.com.br`. Ela apresenta o produto com visual premium em tema escuro no topo, identidade laranja e verde azulado, navbar em pílula, seção em destaque do Posso comprar isso? com mini simulação pública interativa sem cadastro, imagens reais das telas, benefícios, funcionalidades, como funciona, integração com o mercado, Espaços, privacidade e LGPD, perguntas frequentes e chamada final. A seção do simulador fica logo depois da faixa de benefícios, tem link próprio na navegação e chama para simular com os dados reais no app, lembrando os 7 dias de Premium grátis sem cartão.

Ela também tem botão flutuante de voltar ao topo, compartilhado com a página de planos pelo componente `src/components/BackToTop.tsx`. O botão aparece depois que a pessoa rola a página e volta ao início com rolagem suave. Quem prefere menos movimento no aparelho sobe direto.

A navegação da landing e da página de planos usa o componente compartilhado `src/components/MobileMenu.tsx`. A navbar em pílula fica fixa e acompanha a rolagem até o fim da página, no celular, no tablet e no computador, para a pessoa abrir o app ou pular para outra seção a qualquer momento, sem precisar voltar ao topo. As seções têm margem de rolagem própria, então o título não fica escondido atrás da navbar ao pular por um link. O botão Abrir o app da navbar é compacto e elegante, em destaque laranja sem poluir a tela. No computador, os links ficam visíveis na navbar em pílula. No celular e no tablet, a navbar mostra um botão hambúrguer ao lado do botão Abrir o app. Ao tocar, o menu toma a tela inteira e nasce do botão hambúrguer, com um círculo que expande a partir do canto superior direito. O fundo usa aurora laranja e verde azulado, grade sutil e a linha de gráfico subindo da logo. Os itens são grandes, numerados e entram em cascata, com a página atual destacada em gradiente e selo indicando onde a pessoa está. O rodapé do menu traz a assinatura da marca. Dentro do menu não há botão de abrir o app, que continua na navbar. O menu fecha ao tocar num link, fora dos itens ou na tecla Escape, trava a rolagem da página enquanto está aberto e desliga as animações para quem prefere menos movimento.

Na seção que apresenta o app de mercado, a landing deixa claro que o mercado conectado é Premium, com 7 dias grátis sem cartão para testar, e o botão chama para esse teste. No Grátis, o valor do mercado entra manualmente.

A landing não deve prometer o que o app ainda não faz. A assinatura Premium abre pelo convite dentro do app e pelas Configurações, com pagamento na página do Asaas. Sem as variáveis do Asaas configuradas no ambiente, a tela mostra pagamento em breve e nada quebra.

### 9.2 Página de planos

A página de planos fica em `src/app/planos/page.tsx` e abre em `myfinzy.com.br/planos`. Ela apresenta:

- Plano Grátis por R$ 0.
- Plano Premium mensal por R$ 10,00 por mês, valor mínimo aceito pelo Asaas.
- Plano Premium anual por R$ 89,90 por ano, equivalente a R$ 7,49 por mês, com economia de 25 por cento em relação ao mensal.
- Teste de 7 dias grátis, sem cartão, para contas novas, como apresentado na página e implementado no cadastro.
- Tabela de comparação entre Grátis e Premium.
- Destaques do Premium.
- Garantias de privacidade e de que nada é apagado se o Premium acabar.
- Perguntas frequentes dos planos.
- Aviso de que quem entra num espaço por convite nunca paga.

Divisão apresentada na página:

| Recurso | Grátis | Premium |
| --- | --- | --- |
| Balanço do mês | Sim | Sim |
| Receitas | Sim | Sim |
| Contas fixas e variáveis manuais | Sim | Sim |
| Cartões, faturas e parcelamentos | Sim | Sim |
| Alertas de vencimento | Sim | Sim |
| Onde você mais gasta | Sim | Sim |
| Saúde financeira do mês, com o porquê da nota | Sim | Sim |
| Posso comprar isso? com dados reais | Sim | Sim |
| Marcação de como foi a compra, com leitura do mês | Sim | Sim |
| Modo discreto para ocultar valores | Sim | Sim |
| Metas de economia | 1 meta | Ilimitadas |
| Espaços compartilhados | 1 espaço | Ilimitados |
| App de mercado conectado | Não | Sim |
| Investimentos | Não | Sim |
| PDF completo do mês | Não | Sim |
| Histórico e evolução de gastos | Não | Sim |

Essa divisão está implementada no app, com trava na tela e no servidor onde ela se aplica, e contas novas ganham 7 dias de Premium grátis sem cartão, mostrando o Premium inteiro. Assinar o Premium pago exige e-mail confirmado. Se o Premium acabar, o acesso ao app de mercado fecha e a sincronização automática pausa, mas a lista não é apagada e volta ao assinar de novo; o valor do mercado pode ser lançado manualmente enquanto isso. A assinatura paga pelo Asaas está implementada: mensal de R$ 10,00 e anual de R$ 89,90, com os valores lidos das constantes de `src/lib/plan.ts`. Ela só abre para o público quando a conta Asaas estiver aprovada e as variáveis estiverem configuradas na Vercel. Até lá, o convite mostra pagamento em breve.

## 10. Administração e planos Free e Premium

### 10.1 Área de Administração

Quem é admin vê uma área separada chamada Administração. No desktop ela aparece no menu lateral. No mobile aparece como ícone de escudo no topo.

A Administração mostra somente dados de administração:

- Total de usuários.
- Total Premium e percentual.
- Total Free.
- Premium que vencem em 30 dias.
- Busca por nome ou e-mail.
- Filtro Todos, Premium e Free.
- Lista enxuta de usuários com nome, e-mail, selo de plano, selo de admin quando aplicável e vencimento quando existe.
- Botão Detalhar para ver cadastro, plano, origem do Premium, início, vencimento, quem concedeu e quando.
- Ação Tornar Premium manualmente, com duração de 30 dias, 90 dias, 1 ano ou sem vencimento.
- Ação Alterar duração para quem já é Premium.
- Ação Voltar para Free, com confirmação no próprio app.

As finanças de ninguém aparecem na Administração. A API de admin lê e devolve somente dados de usuário e plano.

A Administração tem três abas: Usuários, descrita acima, Monitoramento e Listas suspensas.

### 10.1.1 Aba de Listas suspensas

A aba Listas suspensas é visível somente para admin e edita as opções que aparecem nos selects do app para todos os usuários, agrupadas por lista, com criar, editar o nome, excluir, ativar, desativar e reordenar com setas para cima e para baixo. A ordem definida aqui é a ordem do select.


As opções ficam na tabela `DropdownOption` (migração `20261216120000_dropdown_options` para as categorias e `20261223120000_card_details_invoice_import` para bancos, linhas do BB e bandeiras, com os valores iniciais cadastrados). O registro das listas fica em `src/lib/dropdowns.ts`. Os selects leem as opções ativas do banco pelo `GET /api/data`, no campo `dropdowns`, com reserva para os padrões do código enquanto os dados carregam ou se a tabela estiver vazia.

Proteção de valores em uso: o lançamento guarda o rótulo como texto. Renomear uma opção atualiza os lançamentos que a usam, na mesma transação. Excluir opção em uso é bloqueado com mensagem clara, e o caminho é desativar: a opção sai dos selects sem apagar nada de ninguém. A última opção ativa de uma lista não pode ser desativada nem excluída, para o select nunca ficar vazio. Nome vazio e nome duplicado na mesma lista, sem diferenciar maiúsculas, são recusados na tela e no servidor. A rota é `/api/admin/dropdowns` e confere admin no servidor em leitura e escrita.

### 10.2 Aba de Monitoramento

A aba de Monitoramento é visível somente para admin e mostra a saúde do aplicativo com medições reais feitas no servidor ao abrir a aba ou tocar em Atualizar:

- Saúde geral com leitura clara: Saudável, Atenção ou Lento, com a parte mais demorada destacada como gargalo.
- Tempos medidos de verificação de admin, consulta simples ao banco de dados e contagens de usuários, espaços compartilhados e registros do app. Cada medição tem barra e selo Rápido, Atenção ou Lento. Até 500 ms é rápido, até 1,5 segundo é atenção e acima disso é lento.
- Contadores de usuários, espaços, membros e registros gerais. Nenhuma finança de ninguém é lida.
- Histórico leve na tabela `MonitoringSample`: no máximo uma medição por minuto quando a aba é aberta, com retenção de 14 dias e limpeza automática. A tela mostra banco médio, pior medição, quantidade de engasgos e as últimas medições com data e hora.
- Informações do servidor: versão do app, ambiente, região, publicação atual, versão do Node, tempo da instância no ar e memória.
- Limites honestos do plano gratuito: uso de processador, tráfego em tempo real e erros de outros usuários aparecem como não disponíveis, e a tela avisa que a instância pode reiniciar sozinha. Nenhum número é inventado.

### 10.3 Regra única de Premium

A decisão de quem é Premium fica centralizada em `src/lib/plan.ts`, na função `isPremium`.

A regra é:

- Se o plano não for `premium`, não é Premium.
- Se o plano for `premium` e não houver vencimento, é Premium sem vencimento.
- Se houver vencimento, é Premium somente enquanto o vencimento estiver no futuro.

Os status possíveis são Free, Premium ativo, Premium sem vencimento e Premium vencido.

O pagamento pelo Asaas grava os mesmos campos do usuário: plano, início, vencimento e origem `payment`, exibida como Pagamento. O restante do app pergunta para `isPremium` e não precisa mudar de regra.

### 10.4 Divisão Free e Premium implementada

A divisão segue a página de planos. No Free ficam Balanço, Receitas, contas fixas e variáveis manuais, cartões, faturas e parcelamentos, alertas de vencimento, Onde você mais gasta, 1 meta criada e 1 espaço criado. Entrar num espaço por convite é sempre grátis e sem limite. No Premium ficam, além de tudo do Free, app de mercado conectado automático, metas e espaços ilimitados, investimentos, PDF completo do mês e histórico de gastos.

O histórico de gastos é um card no Balanço com as saídas dos últimos 6 meses e a comparação com o mês anterior. No celular, o valor de cada coluna aparece compacto e inteiro em duas linhas curtas, por exemplo R$ 1,5 com mil embaixo, sem cortar o número nem usar reticências. No computador, onde a coluna é larga, o valor aparece cheio. O valor cheio de cada mês também vai na descrição acessível do gráfico. No Free, o card vira convite Premium com barras de exemplo, sem mostrar nem esconder valor real da pessoa.

Regras de bloqueio:

- Dado já cadastrado nunca é apagado nem escondido. Quem tinha Premium e voltou ao Free continua vendo tudo: investimentos em leitura, metas e espaços existentes visíveis e utilizáveis, só não cria além do limite.
- O mercado conectado só pausa a sincronização, com o selo Mercado pausado e o último total visível. O lançamento manual continua normal e desconectar continua permitido.
- Bater num limite abre um convite elegante, com coroa, explicação do recurso, aviso de que nada é apagado, os valores de R$ 10,00 por mês e R$ 89,90 por ano e o botão Ver os planos. Não é um erro seco.
- Há selo discreto do plano no cabeçalho mobile e na barra lateral desktop, coroa na aba Investir e no botão do PDF para quem está no Free, e aviso de limite antes de encher em Metas e Espaços.
- O plano também aparece nas Configurações, com vencimento quando houver e botão para os planos no Free.

A trava também existe no servidor, em `src/lib/plan-server.ts`, e não só na tela. Criar meta além de 1, criar espaço além de 1, criar ou mexer em investimento e conectar ou sincronizar o mercado retornam erro 403 com código `premium_required` e o recurso, para a tela abrir o convite certo. Leitura e exclusão do próprio dado continuam liberadas em qualquer plano. O PDF e o histórico são gerados na tela com dados da própria pessoa, então a trava deles é de interface. Os componentes de selo, aviso de limite e convite ficam em `src/components/Premium.tsx`.

### 10.5 Teste grátis de 7 dias para contas novas

Toda conta nova ganha 7 dias de Premium grátis, sem cartão, como prometido na página de planos. A concessão acontece só na criação da conta, na rota de cadastro, usando os campos que já existem: plano Premium, início agora, vencimento em 7 dias e origem `trial`, exibida como Teste grátis. Contas que já existiam não ganham teste retroativo.

Durante o teste, o selo do plano no cabeçalho mobile e na barra lateral desktop mostra Teste com os dias restantes, e as Configurações mostram a data de vencimento e o aviso de que nada é cobrado. A tela de criar conta avisa antes que a conta nova ganha os 7 dias. Na Administração, a origem Teste grátis aparece na lista e no detalhe, junto com início e vencimento.

Ao vencer, `isPremium` volta a ser falso e a conta fica no Free pelas regras de bloqueio acima: nada é apagado nem escondido, só param as criações além do limite e a sincronização do mercado.

### 10.6 Premium pago pelo Asaas

O Premium pago usa o Asaas, escolhido por aceitar Pix e ter integração simples para assinatura no Brasil. O Stripe foi descartado como primeira opção por causa do Pix.

Como o MyFinzy promete não pedir CPF, o pagamento acontece numa página do próprio Asaas e a pessoa informa o documento direto lá. O MyFinzy não recebe nem guarda CPF, cartão ou dado bancário.

São duas formas de pagar, porque na assinatura recorrente do Asaas só aparecem boleto e cartão, com Pix apenas pelo QR Code da fatura:

- **Pix avulso, com botão próprio:** pagamento único pelo Asaas Checkout, que é o caminho oficial para botão Pix explícito em cobrança avulsa. O mensal de R$ 10,00 libera 30 dias de Premium e o anual de R$ 89,90 libera 1 ano, sem débito automático. Perto do vencimento, as Configurações avisam e mostram o botão Renovar no Pix. Renovar antes de vencer empilha o período novo no fim do atual, sem comer dias de teste ou já pagos.
- **Cartão ou boleto recorrente:** link de pagamento recorrente para aquela conta só, com limite de 1 venda e validade curta. Renova sozinho a cada ciclo e a pessoa cancela quando quiser nas Configurações. No boleto, o Pix entra pelo QR Code da fatura.

O fluxo é:

1. No convite Premium ou nas Configurações, a pessoa escolhe mensal de R$ 10,00 ou anual de R$ 89,90, escolhe Pix ou cartão e boleto, e toca em Pagar com Pix ou Assinar Premium.
2. O servidor, com a chave guardada na variável `ASAAS_API_KEY` e nunca exposta no navegador, cria o checkout Pix avulso ou o link recorrente daquela conta.
3. A pessoa paga na página do Asaas e informa o documento direto lá.
4. O Asaas avisa o MyFinzy pelo webhook em `/api/webhooks/asaas`. O retorno do navegador nunca libera Premium sozinho.
5. O webhook confere o token do header `asaas-access-token` contra `ASAAS_WEBHOOK_TOKEN`, confere o valor contra o preço do plano e grava plano, início, vencimento e origem Pagamento. Na Administração, a origem aparece como Premium · Pagamento na lista e Pagamento no detalhe.
6. Cada renovação paga soma o período ao vencimento, sem comer dias de teste grátis ou de período já pago que ainda restem.

Proteções e regras:

- Sem `ASAAS_API_KEY` ou sem `ASAAS_WEBHOOK_TOKEN`, o pagamento não abre e a tela mostra pagamento em breve, sem quebrar nada.
- O webhook é idempotente: evento repetido e cobrança repetida liberam o Premium uma vez só. O Pix avulso avisa pelo evento do checkout e pelo evento da cobrança, e a tentativa já paga não libera de novo, para o período não dobrar. As tabelas `AsaasWebhookEvent` e `BillingPayment` guardam o que já foi processado.
- A tentativa de pagamento fica em `BillingAttempt`, com plano e forma escolhidos, ligando o checkout ou o link à conta certa. Tentativa recente ainda aberta é reaproveitada, para toque duplo não criar duas cobranças. O checkout Pix expira em 60 minutos e o link recorrente fica aberto por 2 dias.
- Quem pagou no Pix não tem assinatura para cancelar, porque não há débito automático. As Configurações mostram o vencimento, avisam quando faltam 7 dias ou menos e mostram o botão Renovar no Pix também depois de vencido. Ao vencer sem renovar, a conta volta ao Free sem apagar dados.
- Excluir a conta cancela a assinatura recorrente ativa no Asaas antes de apagar os dados. Se o cancelamento falhar, a exclusão para e a pessoa tenta de novo.
- Cancelar nas Configurações encerra a recorrência no Asaas e remove cobranças pendentes ou vencidas dela. O Premium segue até o fim do período já pago e depois a conta volta ao Free, sem apagar dados.
- Cobrança de renovação vencida marca a assinatura como em atraso nas Configurações, com botão para abrir a fatura quando ela existe. Se não for paga, o Premium vence na data já marcada.
- Estorno ou chargeback de uma cobrança devolve o vencimento para a data daquela cobrança. Se era a primeira, a conta volta ao Free, sem apagar dados.
- No usuário ficam só identificadores do Asaas e o estado do pagamento. Nenhum documento do pagador é guardado.

Para ligar em produção, depois da aprovação da conta Asaas:

1. Criar na Vercel as variáveis `ASAAS_API_KEY` e `ASAAS_WEBHOOK_TOKEN`, com valores diferentes. O token do webhook deve ter de 32 a 255 caracteres, sem espaços, e nunca ser a chave de API.
2. Configurar no Asaas um webhook para `https://app.myfinzy.com.br/api/webhooks/asaas`, com os eventos de cobranças, de assinaturas e de checkout, e o mesmo token. Os eventos de checkout são os que confirmam o Pix avulso, com a cobrança como confirmação reserva.
3. Cadastrar e ativar uma chave Pix na conta Asaas, sem a qual o Pix não recebe. Conferir também o domínio comercial cadastrado para o retorno automático depois do pagamento. Sem isso, o pagamento nasce sem retorno e a pessoa volta ao app manualmente.
4. Testar de ponta a ponta: pagar no Pix com a conta de teste e ver o Premium liberar por 30 dias, conferir o vencimento e o botão de renovar nas Configurações, e testar o cartão ou boleto recorrente com cancelamento. Para testar sem dinheiro real antes, usar conta sandbox do Asaas com `ASAAS_API_URL` apontando para o sandbox e chave de sandbox.

### 10.7 Como alguém vira admin

Admin é somente a conta com o campo `isAdmin` verdadeiro no banco. Não há reconhecimento por e-mail, lista de e-mails em variável de ambiente nem bootstrap que crie ou promova admin. Nenhum cadastro novo recebe admin automaticamente, mesmo usando um e-mail que já foi do dono no passado.

A transição foi feita com cuidado para não trancar o dono fora: o caminho antigo já gravava `isAdmin` verdadeiro na conta proprietária ao abrir o app ou entrar, e a migração `20261214193000_email_verification_admin_flag` gravou a marca de novo, uma única vez, casando o hash do e-mail que o código antigo usava. Depois dessa migração, só a marca vale. As variáveis antigas de administração podem ser apagadas da Vercel, porque nenhum código lê mais esses nomes.

## 11. Integração com o app de mercado

O app de mercado é um projeto separado, em `market.myfinzy.com.br`. Ele serve para montar a lista de compras no celular, dentro do mercado, com itens, quantidades, preços, total e orçamento. A integração com o MyFinzy é opcional.

### 11.1 Como conectar

1. No app de mercado, a pessoa abre a lista, entra no menu e usa Conectar ao MyFinzy.
2. O app de mercado gera um código de integração daquela lista.
3. No MyFinzy, a pessoa vai em Contas, subaba Variáveis, e cola o código no card do app de mercado.
4. O MyFinzy busca o total da lista e cria um gasto variável chamado Mercado no mês atual.
5. Ao abrir o MyFinzy, a sincronização roda de novo. Também há botão de atualizar manualmente.
6. Se o total mudar, o mesmo lançamento do mês é atualizado. Não duplica.
7. Se o total zerar, o lançamento sincronizado daquele mês é removido.
8. Num novo mês, um novo lançamento é criado, preservando o histórico dos meses anteriores.

### 11.2 O que a integração não faz

- Não altera gastos manuais.
- Não importa item por item para dentro do MyFinzy. Importa o total da lista.
- Não obriga ninguém a usar o app de mercado.
- Desconectar no MyFinzy mantém o lançamento daquele mês e para as sincronizações futuras.
- Quem não tem interesse pode dispensar o convite. O card some para aquela conta e pode ser reativado nas Configurações.

### 11.3 Segurança da integração

- O código colado pela pessoa fica criptografado no banco com AES-256-GCM.
- A chave da integração é separada da chave de sessão. Se houver chave própria configurada, ela é usada. Se não houver, a chave é derivada da sessão com rótulo próprio.
- Formatos antigos de código guardado continuam sendo lidos, para ninguém precisar reconectar por causa da troca de chave.
- O token nunca é devolvido para a tela nem entra na exportação de dados.
- A chamada ao app de mercado tem tempo limite de 8 segundos.
- O endpoint do app de mercado devolve somente nome da lista, quantidade de itens e total em centavos para quem apresenta o código válido.

Limite conhecido: o código de integração funciona como credencial ao portador. Quem tiver o código pode conectar aquela lista na própria conta e ver nome e total. Desconectar no MyFinzy não revoga o código no app de mercado. Para revogar de verdade, o código precisa ser revogado ou gerado de novo no app de mercado.

### 11.4 Login unificado do mercado com o Premium

O acesso ao app de mercado é benefício do MyFinzy Premium, com o mesmo e-mail e senha do app de finanças. Não há cadastro nem senha próprios no mercado.

Como funciona:

1. No login do mercado, o servidor dele pergunta ao MyFinzy, na rota interna `POST /api/integration/market-auth`, se e-mail e senha conferem e se a conta é Premium. A chamada leva o segredo compartilhado `MARKET_AUTH_SECRET` no header `x-market-auth-secret`, o mesmo valor nas duas Vercel, com mínimo de 32 caracteres e comparação em tempo constante. Sem o segredo ou com segredo errado, a rota falha fechada.
2. A resposta é mínima: válido, Premium, vencimento, se é teste grátis e nome. Nunca devolve hash de senha nem dado financeiro. A senha é conferida com o mesmo tempo exista a conta ou não, e a rota tem teto de tentativas por IP.
3. Conta do mercado de mesmo e-mail é vinculada e preserva listas, compartilhamentos e integração. Conta nova nasce sombra, sem senha guardada no mercado, com a lista inicial Compras do mercado.
4. Quem não é Premium, incluindo teste de 7 dias vencido, não entra. Durante o teste grátis vigente, a conta entra no mercado mesmo com o e-mail ainda não confirmado. Fora do teste, conta Premium com e-mail não confirmado só entra depois de confirmar. A tela explica que o mercado é benefício Premium, oferece o caminho para assinar no MyFinzy e garante que a lista continua guardada, sem apagar nada.
5. Sessão aberta revalida o Premium no MyFinzy a cada 15 minutos no servidor, sempre que o vencimento conhecido já passou, e a tela reconfere ao voltar para o app e a cada 5 minutos. Premium vencido fecha o acesso mesmo com a sessão aberta. Renovando, a mesma lista volta.
6. Se o MyFinzy estiver fora do ar, login novo não é liberado por falha e a tela pede para tentar de novo em instantes. Sessão já conferida continua valendo até o vencimento conhecido, e a próxima chamada tenta revalidar de novo. Conta antiga, nunca conferida, precisa de uma conferência boa para entrar.

Ordem segura de publicação:

1. Criar `MARKET_AUTH_SECRET` nas duas Vercel, a do MyFinzy e a do mercado, com o mesmo valor inventado pelo dono, nunca pelo chat. No mercado, `MYFINZY_URL` é opcional e o padrão já é o endereço oficial.
2. Publicar primeiro o MyFinzy, que ganha a rota interna sem mudar nenhuma tela.
3. Publicar depois o mercado, com a migração da conta sombra e a versão do cache do service worker subida, para os apps instalados receberem o aviso de nova versão.
4. Testar com conta Premium, conta Free e conta em teste grátis, e conferir que uma lista antiga de mesmo e-mail continua lá depois do primeiro login unificado.

### 11.5 Botão Abrir mercado com entrada direta

No Balanço há uma linha discreta MyFinzy Market com o botão compacto Abrir mercado, no celular e no computador, e no computador o mesmo caminho fica na lateral, em App de mercado. Quem já está logado no MyFinzy não digita e-mail e senha de novo no mercado.

A pessoa escolhe se esse botão aparece: o ícone de olho cortado ao lado do botão oculta, e nas Configurações, em Botão do mercado, dá para ocultar e mostrar de novo. A preferência fica guardada neste aparelho, por conta, e ocultar não desliga o mercado nem a sincronização do total. Ao voltar do mercado, o botão nunca fica preso em Abrindo: o estado reseta ao voltar para a página, ao focar a janela, ao a aba ficar visível de novo e, por segurança, sozinho em poucos segundos.

A abertura vai para uma nova janela ou aba, mantendo o MyFinzy aberto atrás. Isso também é a forma que dá ao Android a chance de entregar o endereço ao app de mercado instalado, quando o sistema reconhece o link. Limite honesto da plataforma: nenhum site consegue forçar a abertura do PWA instalado de outro subdomínio a partir de dentro de outro app web. Se o Android não capturar o link, o mercado abre na aba do navegador, já logado pela passagem, e voltar é só fechar essa aba. Para a instalação ser app de verdade, e não só atalho, o manifesto do mercado tem identidade estável e ícones PNG de 192 e 512 gerados no build a partir do desenho atual. Quem instalou antes dessa correção pode precisar remover o atalho antigo e instalar de novo pelo navegador para o Android registrar o app com o manifesto novo.

Como a passagem segura funciona:

1. Ao tocar no botão, o MyFinzy chama `POST /api/integration/market-handoff`, que só responde para conta logada e tem limite de tentativas por conta e por IP.
2. O servidor gera um token aleatório de 32 bytes, guarda só o hash SHA-256 na tabela `MarketHandoffToken`, com validade de 2 minutos e uso único, e devolve o endereço do mercado com o token no fragmento, depois do sinal de cerquilha. Fragmento não vai para log de servidor nem para o cabeçalho de referência.
3. Ao abrir, o mercado apaga o fragmento da barra de endereço antes de qualquer chamada e manda o token para a rota dele, `POST /api/auth/handoff`.
4. O servidor do mercado valida a passagem servidor a servidor na rota interna `POST /api/integration/market-auth`, com o segredo compartilhado `MARKET_AUTH_SECRET` que já existia. Consumir a passagem marca o uso de forma atômica: o mesmo token nunca entra duas vezes, e token vencido ou já usado responde inválido sem revelar conta nenhuma.
5. Com a passagem válida e Premium vigente, incluindo teste grátis válido mesmo sem e-mail confirmado, o mercado cria a sessão dele para a mesma conta sombra do login unificado, preservando listas, compartilhamentos e integração. Senha não viaja em nenhum passo.
6. Conta Free, incluindo teste vencido sem confirmar, também recebe passagem e cai na tela de benefício Premium do mercado, reconhecida como a própria conta, com caminho para assinar no MyFinzy e a garantia de que a lista continua guardada. Premium pago com e-mail ainda não confirmado cai na tela de confirmar o e-mail.
7. Passagem vencida ou já usada volta para o login normal do mercado, com aviso claro. Quem abre o mercado direto continua entrando com o mesmo e-mail e senha do MyFinzy, como antes.

Ordem segura de publicação desta melhoria:

1. Publicar primeiro o MyFinzy, com a migração `20261215120000_market_handoff`, a rota que gera a passagem e a validação na rota interna. Nada muda para quem usa o mercado hoje.
2. Publicar depois o mercado, com a rota de entrada direta e a versão do cache do service worker subida, `myfinzy-market-v8` na correção do botão discreto, para os apps instalados receberem o aviso de nova versão.
3. Testar o botão com conta Premium, conta em teste grátis, conta Free e um link de passagem reutilizado, que precisa cair no login normal.

## 12. Espaços compartilhados

Espaços são uma área de planejamento em grupo. Servem para casal, família, amigos ou qualquer grupo planejando casamento, viagem, reforma, festa ou outro objetivo.

Regra de produto mais importante: Espaços não interferem no Balanço, não misturam com contas e cartões e não expõem as finanças pessoais de ninguém. Participante vê somente os dados daquele espaço.

### 12.1 Criar e entrar

- Qualquer usuário logado pode criar um espaço com nome, como Nosso Casamento.
- Ao criar, o sistema gera um código de convite no formato `ABCD-1234`.
- Outra pessoa entra com Entrar com código, já logada na própria conta.
- Quem entra por convite participa de graça, mesmo se o dono for Premium no futuro.
- O dono pode copiar o código, gerar um novo código, revogar o convite, renomear o espaço, remover participantes e excluir o espaço.
- Quem entrou como participante pode sair do espaço.
- O dono não sai como participante comum. Ele exclui o espaço ou remove os participantes.

### 12.2 Abas do espaço

Cada espaço abre com quatro abas:

| Aba | O que mostra |
| --- | --- |
| Resumo | Pretendido, guardado, falta, progresso, data alvo, indicadores, itens em destaque e próximas tarefas |
| Itens | Itens do planejamento, orçamentos, escolha de fornecedor e pagamentos parciais |
| Poupança | Quanto cada pessoa guardou, histórico de aportes e botão Guardar |
| Tarefas | Tarefas com responsável, prazo e marcação de feita |

### 12.3 Itens, orçamentos e pagamentos

Cada item tem nome, valor médio pretendido e status: pesquisando, decidido ou pago.

Para cada item, o grupo pode cadastrar orçamentos de fornecedores com nome e valor. Os orçamentos aparecem ordenados e podem ser comparados com o valor pretendido. Um orçamento pode ser escolhido. Quando existe orçamento escolhido, ele passa a ser o valor considerado no total pretendido daquele item. Sem orçamento escolhido, vale o valor pretendido digitado.

Cada item também aceita pagamentos parciais, como entrada e parcelas. O app mostra quanto já foi pago, quanto falta e a barra de progresso. Ao quitar o valor do item, o status vira pago. Se um pagamento for excluído ou o valor escolhido aumentar, o status pode voltar a não quitado.

### 12.4 Poupança do espaço

Na poupança, cada participante registra quanto guardou, com observação opcional. O app mostra total guardado, total por pessoa e histórico de aportes. A pessoa pode excluir o próprio aporte. O dono do espaço pode excluir aporte de participante.

### 12.5 Data alvo

O espaço pode ter uma data alvo, como o dia do casamento. Com ela, o Resumo mostra contagem regressiva e quanto falta guardar por mês e por pessoa para atingir o total pretendido até aquela data.

### 12.6 Tarefas

Cada tarefa tem título, responsável opcional entre os participantes e prazo opcional. A pessoa marca como feita ou volta para pendente. Tarefa vencida ganha destaque. O Resumo mostra próximas tarefas e o contador de tarefas feitas.

### 12.7 Permissões nos Espaços

- Somente membros leem os dados do espaço.
- Somente o dono renomeia, gera ou revoga código, remove participantes e exclui o espaço.
- Código de convite só é devolvido para o dono.
- Aporte só pode ser excluído por quem fez o aporte ou pelo dono.
- Pagamento de item só pode ser excluído por quem registrou ou pelo dono.
- Entrada por código tem limite de tentativas: 10 códigos errados por usuário e 20 por IP em 15 minutos. Entrar com código certo limpa o contador do usuário.

Limites conhecidos dos Espaços:

- O código de convite é curto e não expira sozinho. Quem foi removido pode voltar com o mesmo código se o dono não gerar outro.
- A API dos Espaços ainda devolve e-mail dos participantes em alguns pontos, mesmo já existindo nome de exibição. A exportação de dados já faz o certo e usa somente nomes. Esconder e-mails na tela é melhoria planejada.

## 13. PDF do mês

O botão PDF do mês, no Balanço, gera um relatório completo e colorido do mês selecionado. A geração acontece no próprio aparelho, com jsPDF, usando os dados já carregados da pessoa logada.

O PDF inclui, conforme os dados do mês:

- Cabeçalho com a identidade do MyFinzy e o mês.
- Caixas de entra, sai, você guarda e sobra.
- Resumo detalhado do mês.
- Receitas.
- Gastos com categoria, tipo, vencimento e status.
- Cartões com cor, fatura informada e parcelamentos.
- Metas com progresso e valor mensal necessário.
- Investimentos e aportes.
- Vencimentos do mês.
- Rodapé com número de página.
- Quebra de página automática quando o conteúdo passa de uma página.

O PDF é um arquivo baixado pela pessoa. Ele não é enviado para servidor de terceiros pelo app.

## 14. PWA, temas, mobile e desktop

### 14.1 PWA

O MyFinzy pode ser instalado na tela inicial do celular como aplicativo. O manifest fica em `public/manifest.webmanifest`, com nome MyFinzy, exibição standalone, idioma pt-BR, cor de tema laranja e ícones próprios.

O ícone instalado é o M laranja com ponto verde azulado, o mesmo desenho do `public/icons/icon.svg`. O manifest aponta para os PNGs de 192 e 512 e para a versão maskable de 512, com fundo cheio e desenho dentro da zona segura do Android. No iPhone, o ícone da tela de início é o `apple-touch-icon.png` de 180, também com fundo cheio, porque o iOS aplica a própria máscara arredondada. Os quatro PNGs são gerados no build pelo script `scripts/generate-icons.mjs`, a partir do mesmo desenho do SVG, sem dependência externa. Assim, ícone do navegador, do Android e do iPhone mostram sempre a mesma marca.

No mobile, quando o navegador permite, aparece o card Instalar o MyFinzy. Se o convite nativo de instalação não estiver disponível, o app mostra orientação para instalar pelo menu do navegador ou, no Safari do iPhone, por Compartilhar e Adicionar à Tela de Início.

O service worker fica em `public/sw.js`. Ele só guarda em cache o manifest e os ícones. HTML, APIs, dados financeiros e arquivos internos do Next vão sempre direto para a rede, sem passar por cache, então ninguém fica preso em versão velha nem guarda dado de conta no aparelho. Na prática, o app instalado continua precisando de internet para carregar e salvar dados.

Quando sai uma versão nova com o app aberto, aparece o aviso discreto Nova versão pronta, com botão Atualizar e opção de deixar para depois no botão de fechar. O app compara a versão dele, gravada no build a partir do commit publicado, com a rota leve `/api/version` ao abrir, ao voltar para a aba ou app e a cada 30 minutos com ele aberto. Como a comparação usa o commit da publicação, o aviso aparece mesmo quando o arquivo do service worker não muda, sem depender de alguém lembrar de subir versão de cache a cada publicação.

Nada recarrega sozinho. O aviso fica acima do menu inferior no celular e abaixo dos modais, então não cobre botões de cadastro nem força atualização no meio de um formulário. Deixar para depois esconde o aviso daquela versão naquela sessão, sem travar nada, e uma versão seguinte volta a avisar. Tocar em Atualizar faz a versão nova do service worker assumir, quando houver uma esperando, e recarrega a página. Login e dados moram no servidor, então atualizar não desloga nem apaga nada salvo. Quem está com o app fechado recebe a versão nova ao abrir, como antes.

### 14.2 Temas

O app tem tema claro e tema escuro. Na primeira abertura, ele respeita a preferência do aparelho. Depois, a escolha da pessoa fica guardada no navegador e é reaplicada nas próximas aberturas. A troca de tema fica no topo no mobile e no menu lateral no desktop.

A identidade visual usa fundo quente no claro, fundo escuro no tema noturno, laranja como cor principal e verde azulado para valores positivos, pagos e confirmações. Títulos, valores e botões usam a fonte Sora.

### 14.3 Mobile

No celular, a navegação principal fica na parte inferior, com as sete abas do app. Administração, tema e configurações ficam em botões no topo para quem tem acesso. O seletor de mês fica visível nas abas financeiras. Modais são centralizados, com espaço seguro na parte inferior para não brigar com a barra de navegação do aparelho.

### 14.4 Desktop

No computador, o app usa menu lateral fixo, conteúdo mais largo e grades com mais colunas. Balanço, Contas, Cartões, Metas, Investir e Receitas ganham painéis e cartões maiores. O card de instalação do PWA não aparece no desktop, porque instalar faz sentido no celular.

A versão desktop tem um sistema visual próprio, pensado para parecer um sistema financeiro robusto e moderno, e não uma tela de celular esticada. O menu lateral tem hierarquia, item ativo com destaque nas cores da marca e rodapé organizado com tema, Administração e Configurações. O cabeçalho de cada tela tem título com presença e seletor de mês em painel próprio. Os cards têm profundidade sutil, bordas finas e sombras discretas. O resumo do Balanço é o painel principal, com a sobra prevista em destaque, blocos internos para entra, sai e guarda, e indicadores laterais de faturas, fixos e variáveis com barra de destaque. Barras de progresso, ranking de gastos e histórico têm acabamento gráfico nas cores da marca. Em telas bem largas, o respiro lateral aumenta para o conteúdo não esticar demais.

Todo esse acabamento vive somente no breakpoint desktop, a partir de 1024px de largura, nas classes de estilo desktop do arquivo de estilos globais e em classes com prefixo de desktop nas telas. Abaixo disso, nada muda: o layout mobile permanece exatamente como estava. Mudança visual só de desktop deve seguir essa mesma regra, sem tocar nas classes base que o mobile usa.

A regra de produto é manter mobile e desktop completos. Mudança de funcionalidade deve funcionar nos dois, salvo quando a própria funcionalidade for só de celular, como instalar o app.

### 14.5 Ícones

A interface usa ícones SVG do Tabler Icons por padrão, no mobile, no desktop, na landing e nas páginas públicas. Emoji não é usado como ícone nem como enfeite em textos da interface. Mensagens de estado, como tudo pago no mês, nada pendente, fatura paga e tarefas concluídas, usam o ícone SVG correspondente ao lado do texto, com tamanho e cor coerentes com o restante da tela. Em texto puro, como assunto e corpo de e-mail, o texto fica limpo, sem emoji e sem forçar ícone onde ele não cabe.

### 14.6 Erro de salvar e valor em dinheiro

Salvar em janelinha nunca falha em silêncio. Se o servidor recusar ou algum campo estiver errado, a explicação aparece dentro da própria janelinha, perto do botão Salvar, em português simples, sem fechar a janelinha e sem apagar o que a pessoa digitou. Ao aparecer, a mensagem rola até ficar visível, porque a janelinha pode estar rolada para baixo no celular. Isso vale para receita, conta fixa e variável, cartão, fatura, parcelamento, meta, investimento, guardar ou retirar, adicionar valor, Espaços, Configurações, Administração e o Posso comprar isso?. O componente compartilhado é `src/components/ModalError.tsx`.

Enquanto salva, o botão mostra Salvando e fica desativado, junto com Cancelar e fechar, e o toque duplo não duplica o lançamento. Sucesso fecha a janelinha como sempre.

Valor em dinheiro aceita o jeito brasileiro de digitar, com vírgula e ponto de milhar, por exemplo 1.500,00 e 1500,50, e também 1500.50. O campo não usa o tipo numérico do navegador, que barrava a vírgula sem explicação clara. Valor vazio, zero onde não pode, negativo onde não pode ou texto que não é valor mostra a explicação dentro da janelinha dizendo o que corrigir, com exemplo. Ao editar, o valor já salvo aparece formatado, por exemplo 1.500,50. A leitura fica em `src/lib/money-input.ts` e vale na tela e no servidor, para valor inválido nunca virar lançamento de R$ 0,00 em silêncio. Fatura fora das parcelas aceita zero, para limpar o valor informado. Guardar ou retirar aceita negativo, para retirar.

### 14.7 Primeiros minutos do usuário novo

Cadastro não aceita domínio de e-mail digitado errado. Erro óbvio de provedor conhecido, como gmail.comn, gmal.com ou hotmial.com, e terminação inexistente, como .con, são barrados na tela e no servidor, com a pergunta "Você quis dizer" e correção em um toque, sem perder nome, senha nem aceite dos termos. Domínio parecido que pode ser legítimo, como gmail.com.br, pergunta e só cadastra com confirmação explícita de manter. E-mail de empresa e de provedor regional entra normalmente, porque a trava não é lista fechada de domínios. A regra fica em `src/lib/email-domain.ts`, a pergunta em `src/components/EmailDomainHint.tsx`, e vale no cadastro e na troca de e-mail das Configurações. Quem já cadastrou com domínio errado corrige em Configurações, aba E-mail, com a senha atual: o link de confirmação vai para o endereço novo e a troca só vale depois de confirmar por lá.

A primeira tela da conta vazia mostra Primeiros passos tocáveis: cadastrar quanto recebe, cadastrar uma conta fixa e conhecer o app de mercado, marcando o que já foi feito e sumindo quando receita e conta fixa existem. O card tem um X no canto superior direito que fecha tudo de uma vez, inclusive a faixa do teste, sem confirmação e sem apagar dados; o fechamento fica guardado neste aparelho, por conta, então não volta ao recarregar nem ao sair e entrar de novo na mesma conta, e outra conta no mesmo celular continua vendo o card. Em outro aparelho o card pode aparecer de novo até ser fechado lá ou até receita e conta fixa existirem. Durante o teste grátis, o Balanço explica o prazo, a data em que acaba, que é sem cartão e sem cobrança automática, e nenhum card de confirmar e-mail aparece, nem nas Configurações. Assinar só volta a ser oferecido quando o teste acaba.

Na landing, Começar agora abre direto em Criar conta pelo endereço com criar-conta, e os 7 dias de Premium grátis sem cartão aparecem na primeira dobra. E-mail já cadastrado no cadastro oferece atalho para Entrar e para Esqueci minha senha. O banner de instalar tem botão de fechar e não volta na mesma sessão depois de fechado.

O histórico de gastos não inventa passado: conta nova mostra só do mês de criação em diante, conta fixa nova guarda o mês em que nasceu e só entra daí em diante, e a comparação de subida ou queda só aparece com mês anterior real. Conta fixa antiga, anterior a essa regra, continua entrando em todos os meses do histórico da conta. A regra fica em `src/lib/history.ts`. Gasto variável novo nasce na categoria Outros, nunca em Mercado sem a pessoa escolher; o Mercado conectado continua lançando na categoria dele. Conta fixa cadastrada depois do vencimento no mês pergunta se já foi paga neste mês e, se sim, já nasce paga, sem alerta de atrasada injusto.

No login direto do app de mercado, o texto diz que a mesma conta vale para Premium e teste grátis. Não há recuperação de senha nem criação de conta dentro do mercado: são links discretos para a recuperação e para o cadastro do MyFinzy, porque a conta e a senha são as mesmas. A mensagem de limite de tentativas fala o tempo real de espera, por exemplo cerca de 1 hora no limite de cadastros, em vez de alguns minutos.

## 15. Rotas de API

Todas as rotas abaixo ficam sob `/api`. Respostas de API têm `Cache-Control: no-store`. Erro interno devolve mensagem genérica para a tela e guarda o detalhe somente no log do servidor.

### 15.1 Autenticação e conta

| Rota | Método | O que faz | Acesso |
| --- | --- | --- | --- |
| `/api/version` | GET | Devolve o identificador da publicação no ar, para o aviso de nova versão | Público, sem dados de usuário |
| `/api/auth/register` | POST | Cria conta com nome, e-mail, senha e aceite legal, já com 7 dias de Premium grátis | Público, com limite por IP |
| `/api/auth/login` | POST | Entra com e-mail e senha e cria a sessão | Público, com limite de tentativas |
| `/api/auth/logout` | POST | Limpa o cookie de sessão | Logado ou não, apenas limpa |
| `/api/auth/status` | GET | Diz quem está logado, nome, e-mail, admin, Premium e teste grátis com dias restantes | Sessão válida ou resposta de deslogado |
| `/api/auth/settings` | POST | Altera nome ou senha e pede ou cancela a troca de e-mail conforme a ação enviada | Logado |
| `/api/auth/verify-email` | POST | Confirma o e-mail do cadastro ou conclui a troca pelo token do link | Token de confirmação |
| `/api/auth/resend-verification` | POST | Reenvia o link de confirmação para o e-mail pendente ou não confirmado | Logado, com limites |
| `/api/auth/forgot-password` | POST | Pede link de recuperação de senha | Público, resposta genérica |
| `/api/auth/reset-password` | POST | Redefine a senha com token válido | Token de recuperação |
| `/api/account/export` | GET | Baixa os dados da própria conta em JSON | Logado |
| `/api/account/delete` | POST | Exclui a própria conta com senha e confirmação digitada | Logado |

Ações de `/api/auth/settings`:

| Ação | O que faz |
| --- | --- |
| `changeName` | Altera o nome de exibição |
| `changeEmail` | Registra o e-mail novo como pendente exigindo a senha atual e envia o link de confirmação a ele |
| `cancelEmailChange` | Cancela a troca pendente e invalida o link enviado |
| `changePassword` | Altera a senha exigindo a senha atual e revoga sessões antigas |

### 15.2 Dados e itens financeiros

| Rota | Método | O que faz | Acesso |
| --- | --- | --- | --- |
| `/api/data` | GET | Devolve receitas, cartões, gastos, metas e investimentos do usuário | Logado |
| `/api/items` | POST | Cria ou altera item financeiro conforme o campo `type` | Logado |
| `/api/items` | DELETE | Exclui item financeiro conforme o campo `type` e o `id` | Logado |

Tipos aceitos em `/api/items`:

| Tipo | O que faz |
| --- | --- |
| `income` | Cria receita |
| `updateIncome` | Edita receita |
| `expense` | Cria gasto fixo ou variável |
| `updateExpense` | Edita gasto e pode trocar fixo e variável |
| `toggleExpensePaid` | Marca ou desmarca gasto fixo como pago no mês |
| `card` | Cria cartão |
| `updateCard` | Edita nome, banco, linha, bandeira, datas, limite e cor do cartão |
| `bill` | Informa ou atualiza o valor da fatura do mês |
| `toggleBillPaid` | Marca ou desmarca fatura como paga |
| `installment` | Cria parcelamento no cartão |
| `goal` | Cria meta |
| `addToExpense` | Soma valor a gasto variável manual existente, com registro da adição |
| `removeExpenseAddition` | Desfaz uma adição: subtrai o valor do total (sem ficar negativo) e apaga o registro |
| `adjustGoal` | Ajusta valor guardado da meta |
| `investment` | Cria investimento ou reserva |
| `toggleContribution` | Marca ou desmarca aporte do mês como guardado |
| `adjustInvestment` | Ajusta saldo, aporte ou retirada do investimento |

Toda escrita confere se o item pertence ao usuário logado. Editar ou excluir item de outra pessoa não funciona pela API.

### 15.3 Integração com o mercado

| Rota | Método | O que faz | Acesso |
| --- | --- | --- | --- |
| `/api/integration/market-auth` | POST | Verificação interna de conta e Premium para o login unificado do mercado e consumo da passagem de entrada direta | Segredo compartilhado |
| `/api/integration/market-handoff` | POST | Gera a passagem curta de uso único do botão Abrir mercado | Logado |
| `/api/integration/market` | GET | Devolve estado da conexão, sem expor o código | Logado |
| `/api/integration/market` | POST | Conecta, sincroniza, desconecta, dispensa ou reativa o convite | Logado |

Ações de `/api/integration/market`:

| Ação | O que faz |
| --- | --- |
| `connect` | Recebe o código, valida no app de mercado, guarda criptografado e sincroniza |
| `sync` | Busca o total atual e atualiza o gasto Mercado do mês |
| `disconnect` | Remove a conexão e mantém o lançamento do mês |
| `dismiss` | Oculta o convite de conexão para aquela conta |
| `undismiss` | Reativa o convite de conexão |

### 15.4 Espaços

| Rota | Método | O que faz | Acesso |
| --- | --- | --- | --- |
| `/api/spaces` | GET | Lista espaços dos quais a pessoa participa, com itens, membros, aportes e tarefas | Logado |
| `/api/spaces` | POST | Executa uma ação de espaço conforme o campo `action` | Logado e participante, quando aplicável |

Ações de `/api/spaces`:

| Ação | O que faz |
| --- | --- |
| `createSpace` | Cria espaço e código de convite |
| `joinSpace` | Entra num espaço pelo código |
| `renameSpace` | Renomeia o espaço, somente dono |
| `regenerateCode` | Gera novo código de convite, somente dono |
| `revokeCode` | Revoga o código de convite, somente dono |
| `removeMember` | Remove participante, somente dono |
| `leaveSpace` | Sai do espaço |
| `deleteSpace` | Exclui o espaço, somente dono |
| `createItem` | Cria item do planejamento |
| `updateItem` | Edita item e status |
| `deleteItem` | Exclui item |
| `createQuote` | Cadastra orçamento de fornecedor |
| `chooseQuote` | Escolhe ou desescolhe orçamento |
| `deleteQuote` | Exclui orçamento |
| `createContribution` | Registra aporte na poupança do espaço |
| `deleteContribution` | Exclui aporte, próprio ou pelo dono |
| `setTargetDate` | Define ou limpa a data alvo |
| `createTask` | Cria tarefa |
| `updateTask` | Edita tarefa, responsável e prazo |
| `toggleTask` | Marca tarefa como feita ou pendente |
| `deleteTask` | Exclui tarefa |
| `createItemPayment` | Registra pagamento parcial de item |
| `deleteItemPayment` | Exclui pagamento, próprio ou pelo dono |

### 15.5 Assinatura Premium

| Rota | Método | O que faz | Acesso |
| --- | --- | --- | --- |
| `/api/billing` | GET | Devolve estado da assinatura paga, sem identificadores do Asaas | Logado |
| `/api/billing` | POST | Ação `subscribe` cria o checkout do plano escolhido. Ação `cancel` cancela a assinatura | Logado, com limite de tentativas |
| `/api/webhooks/asaas` | POST | Recebe avisos do Asaas e libera, marca atraso, cancela ou estorna o Premium | Token do webhook no header |

### 15.6 Administração

| Rota | Método | O que faz | Acesso |
| --- | --- | --- | --- |
| `/api/admin/users` | GET | Lista usuários e dados de plano | Somente admin |
| `/api/admin/users` | POST | Concede, altera duração ou revoga Premium manual | Somente admin |
| `/api/admin/dropdowns` | GET e POST | Lista e edita as opções das listas suspensas, com criar, renomear, excluir, ativar, desativar e reordenar | Somente admin |
| `/api/admin/monitoring` | GET | Mede saúde do app e devolve tempos, contadores, histórico leve e dados do servidor | Somente admin |

Ações de `/api/admin/users`:

| Ação | O que faz |
| --- | --- |
| `grantPremium` | Torna o usuário Premium manual pela duração escolhida |
| `revokePremium` | Volta o usuário para Free sem apagar dados da conta |

## 16. Segurança

Esta seção resume as proteções que existem hoje no código. Ela não substitui uma auditoria externa, mas registra o estado real depois do pacote de segurança publicado em dezembro de 2026.

### 16.1 Isolamento por usuário

- Rotas protegidas pegam o usuário da sessão validada no servidor.
- Consultas de finanças pessoais filtram pelo `userId` da sessão.
- Edição e exclusão conferem dono do item antes de alterar.
- Espaços conferem participação em leitura e escrita.
- Ações de dono de espaço conferem `ownerId`.
- Administração confere admin no servidor em leitura e escrita.
- Admin não acessa finanças de ninguém pela área de Administração.

### 16.2 Senhas e sessão

- Senha guardada somente como hash bcrypt com custo 10.
- Cookie de sessão `httpOnly`, `sameSite: lax` e `secure` em produção.
- Assinatura HMAC SHA-256 com comparação em tempo constante.
- `SESSION_SECRET` obrigatória em produção, com falha fechada se faltar.
- Sessão de 30 dias com revogação por versão ao trocar senha ou e-mail.
- Login com tempo de resposta parecido exista a conta ou não.
- Recuperação de senha com token forte, somente hash no banco, validade de 45 minutos e uso único.
- Confirmação de e-mail com token forte, somente hash no banco, validade de 24 horas e uso único. Assinar pede e-mail confirmado; o mercado fica liberado durante o teste grátis mesmo sem confirmar e volta a pedir confirmação fora do teste.
- Admin somente pela marca `isAdmin` no banco, sem reconhecimento por e-mail nem bootstrap por ambiente.

### 16.3 Limite de tentativas

O limite de tentativas fica em `src/lib/rate-limit.ts`. Quando o limite é atingido, a API responde com status 429, cabeçalho `Retry-After` e a mensagem única: Muitas tentativas. Aguarde alguns minutos e tente de novo. A mensagem não revela se a conta existe nem qual limite foi atingido.

| Ponto protegido | Limite atual |
| --- | --- |
| Login | 8 senhas erradas por conta e IP em 15 minutos, e 25 por IP em 15 minutos |
| Cadastro | 5 tentativas por IP por hora |
| Código de convite de Espaço | 10 códigos errados por usuário e 20 por IP em 15 minutos |
| Troca de e-mail ou senha | 8 senhas atuais erradas em 15 minutos |
| Exclusão de conta | 5 senhas erradas em 15 minutos |
| Pedido de recuperação | 1 a cada 2 minutos por conta e 10 por IP por hora |
| Token de recuperação inválido | 10 por IP em 15 minutos |
| Reenvio de confirmação de e-mail | Intervalo mínimo de 2 minutos por conta e 5 por conta e IP por hora |
| Link de confirmação inválido | 10 por IP em 15 minutos |

Limite conhecido: o contador fica em memória, por instância do servidor. Na Vercel, cada instância tem seu contador, então o limite real pode ser um pouco maior quando há várias instâncias ativas. Mesmo assim, ele corta força bruta simples. Se o app crescer, o próximo passo é contador compartilhado em banco ou Redis, mantendo a mesma interface interna.

### 16.4 Cabeçalhos e cache

O `next.config.js` aplica cabeçalhos de segurança em todas as respostas:

- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: SAMEORIGIN`
- `Content-Security-Policy: frame-ancestors 'self'`
- `Permissions-Policy` desligando câmera, microfone e geolocalização no MyFinzy

Nas APIs, aplica `Cache-Control: no-store`, para dado financeiro e de conta não ficar guardado em cache de navegador ou proxy.

Ainda não há CSP completa. A decisão atual foi não arriscar quebrar scripts e estilos do Next, o PDF ou o PWA. A CSP atual protege contra o app ser embutido em site de terceiros. CSP completa é melhoria futura, com teste cuidadoso.

### 16.5 Validação e erros

- Entradas têm limites básicos de tamanho e valor nas rotas sensíveis e financeiras.
- Dias do mês são validados entre 1 e 31 quando aplicável.
- Parcelas têm teto de 360.
- Mês segue o formato `AAAA-MM` onde a rota valida esse campo.
- Senha nova tem tamanho máximo controlado.
- E-mail tem tamanho máximo controlado.
- Nome de exibição é validado e normalizado.
- Consultas usam Prisma parametrizado. Não há SQL cru montado com texto do usuário.
- A interface usa React, que escapa texto por padrão. Não há uso de HTML cru inserido a partir de texto do usuário nas telas principais.
- Erro interno devolve mensagem genérica para a pessoa e detalhe somente no log do servidor.
- Valor em dinheiro obrigatório inválido ou zerado volta como erro explicado, nunca vira lançamento de R$ 0,00 em silêncio. A tela mostra esse erro dentro da janelinha, perto do botão Salvar, preservando o que a pessoa digitou.

### 16.6 Token do mercado

O código de integração do mercado fica criptografado com AES-256-GCM e chave separada da sessão. Ele não aparece na tela, não volta nas respostas da API e não entra na exportação de dados.

### 16.7 Pontos de atenção que continuam abertos

- Código de convite de Espaço mais longo, com expiração.
- Esconder e-mails de participantes nos Espaços, usando somente nome de exibição.
- Contador de limite de tentativas compartilhado entre instâncias.
- CSP completa, com teste de Next, PDF e PWA.
- Trilha de auditoria administrativa completa quando houver pagamento real.
- Atualização de dependências e auditoria de pacotes fora do ambiente atual de desenvolvimento.
- Definir a URL pública do app no ambiente de produção para o link de recuperação nascer sempre no domínio certo.

## 17. Privacidade e LGPD

O MyFinzy tem Política de Privacidade em `/privacidade` e Termos de Uso em `/termos`. As duas páginas usam a mesma moldura visual das páginas públicas e destacam que o app não pede CPF, identidade ou dados bancários.

A versão legal registrada no código é `2026-12-10`, exibida como 10 de dezembro de 2026. O contato de privacidade padrão é o endereço configurado no código ou na variável pública correspondente. Antes de divulgar em escala, esse endereço precisa receber e-mail de verdade, com caixa criada ou troca por um endereço que já funcione.

### 17.1 Cadastro e aceite

No cadastro, a pessoa aceita os Termos e a Política. O servidor exige o aceite e guarda data e versão. Contas criadas antes dessa funcionalidade podem não ter aceite registrado.

### 17.2 Exportar meus dados

Em Configurações, na área de privacidade, a pessoa baixa um JSON com os próprios dados. A exportação inclui perfil, receitas, gastos, cartões cadastrados com linha e bandeira, faturas com itens importados, parcelamentos, metas, investimentos, estado da integração de mercado sem o código, e espaços dos quais participa com participantes identificados por nome. O PDF da fatura não entra porque ele não é guardado.

A exportação não inclui:

- Senha nem hash de senha.
- Código de integração do mercado.
- E-mails de terceiros dos Espaços.
- Número de cartão, porque o app não guarda esse dado.

### 17.3 Excluir minha conta

A exclusão pede senha atual e confirmação digitada `EXCLUIR`. Ela é irreversível e limpa a sessão.

Regras dos Espaços na exclusão:

- Espaço só da pessoa é excluído junto com a conta.
- Espaço da pessoa com outros participantes passa a administração para o participante mais antigo, para o grupo não perder o planejamento.
- Em espaços de outras pessoas, a pessoa sai, os aportes e pagamentos dela são removidos e as tarefas dela ficam sem responsável.

### 17.4 Fornecedores que processam dados

Pela arquitetura atual, dados do MyFinzy passam por fornecedores de infraestrutura:

- Vercel, para hospedagem, execução do app e medição agregada de acessos ao site, ao app e ao mercado, sem cookies.
- Neon, para banco de dados PostgreSQL em produção.
- Resend, para envio do e-mail de recuperação de senha.
- App de mercado, somente quando a pessoa conecta a lista, para buscar nome da lista e total.

Os textos legais são um modelo em português claro para revisão do responsável pelo produto. Eles não substituem revisão de advogado ou encarregado de proteção de dados antes de cobrar e divulgar em escala.

### 17.5 Medição de acessos separada por área

O MyFinzy usa o Vercel Web Analytics para saber quantas visitas o site, o app de finanças e o app de mercado recebem, separados. Como o plano atual não tem eventos personalizados, a área entra no caminho registrado pela medição, sem cookie novo e sem identificar a pessoa:

- Landing e páginas públicas do domínio principal: `/site`, `/site/planos` e assim por diante.
- App de finanças aberto pelo app instalado: `/app/instalado`.
- App de finanças aberto pelo navegador: `/app/navegador`.
- App de mercado, projeto separado: `/mercado/instalado` e `/mercado/navegador`.

A abertura instalada é reconhecida pelo modo de exibição do aparelho (`display-mode: standalone` e equivalentes, incluindo o sinal do iOS). Parâmetros de links, como tokens de recuperação e de entrada no mercado, são removidos antes do registro. A mudança é invisível na tela.

A medição funciona sem cookies e mostra apenas números agregados: visitantes e visualizações de cada área, páginas mais acessadas, origem do tráfego, país e tipo de aparelho. Quem usa o app instalado e também o navegador no mesmo dia pode aparecer como visitante nos dois grupos, porque a medição não identifica a pessoa para juntar os dois. Ela não acompanha a navegação em outros sites e nunca tem acesso às finanças nem à lista de mercado de ninguém. A Política de Privacidade menciona essa medição nas seções de dados coletados, fornecedores e cookies.

Para a coleta valer, o Web Analytics precisa estar ligado no painel da Vercel nos dois projetos, `app-de-financas` e `lista-de-compras-nextjs`, aba Analytics, botão Enable. A contagem separada começa na publicação seguinte à ativação, sem separar acessos anteriores. No plano gratuito, o limite é de 50 mil eventos por mês somando os projetos da conta, com janela de relatório de 1 mês e sem eventos personalizados. Se o limite passar, a coleta pausa e volta no ciclo seguinte, sem cobrança surpresa no plano Hobby. Os relatórios automáticos de visitas continuam pausados. O responsável confere os números quando quiser na Administração, aba Visualizações, com cards de landing, app de finanças e mercado, visitantes e visualizações de hoje, ontem e últimos 7 dias, separação entre app instalado e navegador e gráfico de visualizações por dia. A leitura é feita pelo servidor do app com a chave da Vercel guardada em variável de ambiente, nunca exposta no navegador, e só admin acessa. Sem a chave, a aba mostra o aviso de configuração pendente sem quebrar a Administração. Se a contagem do mercado ainda não estiver ligada no painel, o card do mercado avisa e os outros continuam aparecendo.

## 18. Variáveis de ambiente

Esta seção lista somente nomes e finalidade. Valores reais ficam no ambiente da Vercel ou no arquivo local de desenvolvimento e nunca devem entrar no código, em documentação, em print ou em conversa.

| Variável | Obrigatória | Para que serve |
| --- | --- | --- |
| `DATABASE_URL` | Sim | Conexão PostgreSQL usada pelo app. Em produção, é a conexão pooled do Neon |
| `DATABASE_URL_UNPOOLED` | Sim em produção | Conexão direta usada pelas migrations do Prisma |
| `SESSION_SECRET` | Sim em produção | Assina o cookie de sessão e serve de base para derivar a chave do mercado quando não há chave própria |
| `RESEND_API_KEY` | Para enviar e-mail | Chave do Resend para recuperação de senha e confirmação de e-mail |
| `EMAIL_FROM` | Recomendada | Remetente verificado dos e-mails, no domínio confirmado no Resend |
| `APP_URL` | Recomendada | URL pública do app para montar os links de recuperação e confirmação |
| `MARKET_TOKEN_SECRET` | Não | Chave própria da integração com o app de mercado |
| `LISTA_COMPRAS_URL` | Não | Endereço do app de mercado. Sem ela, o app usa o endereço oficial padrão |
| `NEXT_PUBLIC_PRIVACY_EMAIL` | Não | E-mail público de contato de privacidade exibido nos textos legais |
| `ASAAS_API_KEY` | Para cobrar Premium | Chave de API do Asaas, só no servidor. Nunca vai para o navegador nem para conversa |
| `ASAAS_WEBHOOK_TOKEN` | Para cobrar Premium | Token que o Asaas envia no header do webhook. Valor diferente da chave, de 32 a 255 caracteres |
| `VERCEL_ACCESS_TOKEN` | Para a aba Visualizações | Chave de leitura da Vercel usada só no servidor para ler o Web Analytics. Criada no painel da Vercel e colada direto nas variáveis do projeto, nunca em conversa |
| `VERCEL_TEAM_SLUG` | Não | Time da Vercel da medição de visitas. Sem ela, o time atual do MyFinzy |
| `VERCEL_APP_PROJECT` | Não | Projeto da landing e do app na Vercel. Sem ela, `app-de-financas` |
| `VERCEL_MARKET_PROJECT` | Não | Projeto do mercado na Vercel. Sem ela, `lista-de-compras-nextjs` |
| `ASAAS_API_URL` | Não | Endereço da API do Asaas. Sem ela, produção. Para teste, o endereço de sandbox com chave de sandbox |
| `MARKET_AUTH_SECRET` | Para o login unificado do mercado | Segredo compartilhado com o app de mercado, o mesmo valor nas duas Vercel, mínimo de 32 caracteres. Sem ele, a rota interna de verificação falha fechada |

Cuidados:

- Trocar `SESSION_SECRET` desloga todo mundo e pode afetar a leitura de códigos do mercado guardados sem chave própria. Não troque sem plano.
- Se definir `MARKET_TOKEN_SECRET` depois de já haver códigos guardados, a leitura tenta as chaves conhecidas para ninguém precisar reconectar.
- Nunca coloque senha, chave ou token no código.
- Sem `ASAAS_API_KEY` e `ASAAS_WEBHOOK_TOKEN` juntas, a assinatura Premium mostra pagamento em breve e não cria cobrança nenhuma.
- Nunca suba arquivo de ambiente real para o GitHub.

## 19. Como rodar localmente

Pré-requisitos:

- Node.js 18 ou mais novo.
- Docker, para subir o banco local.
- Git, se for clonar o repositório.

Passo a passo:

```bash
cp .env.example .env
docker compose up -d db
npm install
npx prisma migrate dev
npm run dev
```

Depois abra `http://localhost:3000` e crie uma conta local de teste.

Observações:

- O Docker sobe somente o banco PostgreSQL. O app roda com `npm run dev`.
- A porta do banco no computador é `55433`, para não brigar com outros PostgreSQL locais.
- Rode `npm install` antes de `npx prisma migrate dev`. Sem isso, o `npx` pode baixar uma versão incompatível do Prisma.
- O arquivo local de ambiente deve ficar fora do Git.
- Para testar recuperação de senha de verdade, configure o Resend no ambiente local ou use uma conta de teste e confira os logs do servidor.
- Para testar a integração com o mercado localmente, o app de mercado precisa estar acessível no endereço configurado para a integração.

Scripts do projeto:

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Roda o app em desenvolvimento |
| `npm run build` | Roda o build de produção com Prisma, migrations e Next |
| `npm run start` | Roda o app já compilado |
| `npm run lint` | Roda o lint do Next |

## 20. Como publicar

### 20.1 Fluxo normal

1. Alterar o código localmente.
2. Mostrar prévia para o Marcio quando a mudança for de aplicativo, tela, texto público ou comportamento visível.
3. Publicar somente depois da aprovação explícita dele.
4. Enviar somente os arquivos aprovados para a branch `main` do GitHub.
5. A Vercel detecta o push e faz o deploy automaticamente.
6. Conferir o deploy na Vercel e testar o endereço publicado.

Não faça deploy manual na Vercel no fluxo normal. O push no GitHub é o gatilho.

### 20.2 O que o build faz

O comando de build é `node scripts/build.mjs`. Ele roda, nesta ordem:

1. `prisma generate`, para gerar o Prisma Client.
2. `prisma migrate deploy`, para aplicar migrations pendentes no banco de produção.
3. `next build`, para compilar o aplicativo.

As migrations usam a conexão direta do banco. Isso existe porque a conexão pooled do Neon pode dar timeout no bloqueio consultivo do Prisma. O script também desliga esse bloqueio como reforço e usa a conexão principal como reserva quando a direta não existe.

Se uma migration falhar no build, o deploy falha em vez de publicar uma versão quebrada. Isso é proposital.

### 20.3 O que nunca deve subir no push

- Arquivo de ambiente real.
- Senhas, chaves, tokens ou segredos.
- Pastas de prévia visual.
- `node_modules`.
- Arquivos de build local.
- Dados reais de usuários.
- Prints com e-mail pessoal, código de convite ou valores privados sem necessidade.

### 20.4 Domínios na Vercel e no Registro.br

Os domínios do MyFinzy ficam ligados ao projeto na Vercel. O Registro.br guarda os registros DNS que apontam para a Vercel. O subdomínio do mercado aponta para o projeto do app de mercado, que é separado.

Ao mexer em domínio:

1. Adicione ou confira o domínio no projeto certo da Vercel.
2. Crie ou confira o registro DNS exatamente como a Vercel mostrar.
3. Aguarde a propagação.
4. Confira se o HTTPS foi emitido.
5. Teste landing, planos, app e mercado separadamente.

### 20.5 Depois de publicar

Confira pelo menos:

- Landing abre sem faixa branca no topo e sem texto cortado.
- Página de planos abre com valores certos.
- Login funciona.
- Balanço carrega.
- Contas fixas e variáveis abrem.
- Cartões abrem.
- Espaços abrem.
- Integração com o mercado sincroniza, se estiver conectada.
- Mobile e desktop foram olhados quando a mudança é visual.

## 21. Decisões de produto

### 21.1 Sem documento e sem banco

O MyFinzy não pede CPF, identidade, dados bancários, número de cartão nem senha de banco. Essa é uma decisão central de confiança e aparece na landing, nos planos, no cadastro e nos textos legais.

### 21.2 Valores digitados pela pessoa


### 21.3 Fixas e variáveis separadas

Contas fixas e gastos variáveis ficam em abas separadas dentro de Contas, porque são comportamentos diferentes. Fixa repete todo mês, tem vencimento e marcação de pago. Variável é gasto já feito naquele mês, sem vencimento e sem marcação de pago. As duas somam juntas no Balanço.

### 21.4 Mercado opcional

A integração com o app de mercado é opcional. Quem não quer conectar lança Mercado manualmente. Quem conecta ganha sincronização automática do total. Essa decisão evita forçar um segundo app em quem só quer organizar as finanças.

### 21.5 Espaços fora do Balanço

Espaços são planejamento em grupo, não finanças pessoais. Nada do espaço entra no Balanço, nas contas ou nos cartões. Essa separação protege a privacidade e evita misturar dinheiro do grupo com dinheiro pessoal.

### 21.6 Premium com mercado junto

A proposta comercial é plano Grátis útil de verdade e Premium com app de mercado conectado, metas e espaços ilimitados, investimentos, PDF completo e histórico. A ideia é a pessoa sentir valor no Grátis e assinar pelo pacote completo, não por uma função isolada.

O app de mercado foi pensado para celular, dentro do mercado. Não há plano de fazer versão desktop dele. Quando o Premium existir, a intenção é o acesso ao mercado ser com a mesma conta do MyFinzy Premium, sem cadastro separado e sem recuperação de senha separada.

### 21.7 Prévia antes de publicar

Mudança de aplicativo só publica depois de prévia e aprovação explícita do Marcio. Isso vale para MyFinzy, app de mercado e outros apps dele. Depois da aprovação, publica e confere se subiu.

### 21.8 Textos sem corte e sem travessão

A interface evita texto cortado com reticências, botão espremido e quebra feia de linha. Quando o texto não cabe, a solução preferida é encurtar o texto, ajustar a fonte de forma adaptativa ou reorganizar o layout. Textos escritos para o produto e para conversa com o Marcio não devem usar travessão.

### 21.9 Hospedagem gratuita por enquanto

A decisão atual é manter Vercel e Neon nos planos gratuitos enquanto o app é aprimorado e usado por poucas pessoas. A migração para plano pago deve acontecer quando o app se sustentar, com assinantes pagando a conta, e não antes por ansiedade.

### 21.10 Tela esqueleto no carregamento

Publicado em 29/12/2026, depois de prévia e aprovação do Marcio. A abertura do app e o carregamento dos dados do Balanço não mostram mais só o texto "Carregando..." ou "Carregando dados...". No lugar, aparece o desenho da tela com formas pulsando no lugar do resumo do mês, dos blocos Entra, Sai e Você guarda, das barras, de Faturas, Fixos e Variáveis, do botão Posso comprar isso? e das linhas de contas. É a regra da tela esqueleto do Reels "9 regras pro app parecer rápido", do @zeusporai: a espera continua a mesma, mas a pessoa já vê onde cada coisa vai ficar e nada pula de lugar quando os números chegam. Componente em `src/components/BalanceSkeleton.tsx`, usado em `src/app/page.tsx` na abertura e enquanto os dados do mês carregam. Mobile e desktop, tema claro e escuro pelas variáveis de cor do app, pulsação desligada para quem pediu menos movimento no aparelho e texto de carregamento mantido para leitor de tela. Sem migration e sem nenhum valor inventado na tela.

### 21.11 Retorno ao visual antigo do Balanço

Na noite de 29/12/2026 foi publicado um visual calmo inspirado no LifeOS, com fundo creme, card principal verde profundo e cards pastel. Ao testar, o Marcio não gostou, achou o resultado mais genérico ainda e pediu a versão antiga de volta. O visual foi revertido na mesma noite para o Balanço anterior, sem desfazer função nenhuma publicada no dia: teste grátis sem confirmar e-mail, mercado liberado no teste, aviso de nova versão, erro dentro da janelinha, trava de domínio de e-mail, correções do usuário novo, X nos Primeiros passos, aba Visualizações na Administração com medição separada e tela esqueleto no carregamento continuam valendo.

### 21.12 Transições do dia a dia

Publicado na noite de 29/12/2026, depois de prévia em vídeo e aprovação do Marcio, que escolheu "Prepara as transições" na análise das bibliotecas de componentes do vídeo da @devai.ana. É só movimento, sem biblioteca nova, sem código copiado de catálogo e sem mudar cor, card ou layout, porque o visual antigo acabou de voltar por ele achar o novo genérico.

O que se move: a janelinha de lançamento abre subindo suave e fecha com saída curta, inclusive ao salvar, cancelar, tocar fora e apertar Esc; o indicador da barra inferior do celular e o das abas Fixas e Variáveis desliza para a aba escolhida em vez de pular; a sobra prevista conta do valor anterior ao novo em menos de meio segundo quando um lançamento muda o mês, mesmo trocando de aba e voltando; o check de conta paga entra com um pop curto e as barras de progresso deslizam até a nova largura. Tudo em CSS e código próprios em `src/app/globals.css` e `src/app/page.tsx`, curto e leve para celular simples, sem atrasar toque, sem segurar o salvamento, sem duplicar ação e com o erro continuando dentro da janelinha. Quem prefere menos movimento no aparelho não vê animação nenhuma e o valor final aparece direto. O leitor de tela ouve só o valor final da sobra.

### 21.13 Menu inferior mobile redesenhado

Publicado na noite de 29/12/2026, depois da aprovação da prévia pelo Marcio, a partir do print real dele, que achou o menu inferior feio, pouco profissional e genérico: sete abas apertadas e a barra translúcida deixando o botão laranja "Posso comprar isso?" vazar por baixo, lavando ícones e textos.

O desenho novo: barra flutuante destacada das bordas, superfície sólida nas cores do tema, borda fina e sombra discreta, com respiro para a área segura do Android e do iPhone. Cinco destinos na barra, Balanço, Contas, Cartões, Metas e Mais, com área de toque maior e rótulo em uma linha. O item ativo ganha a pílula laranja do MyFinzy, que desliza com a transição já publicada, e os inativos ficam em cinza com contraste de verdade. O Mais abre uma folha inferior com Receitas, Investir e Espaços, cada um com ícone Tabler, nome, descrição curta e área de toque grande, marcando com check onde a pessoa está. Fecha tocando fora, no X ou no Esc, e quem está numa dessas telas vê o Mais ativo na barra. O conteúdo ganhou respiro embaixo para nada ficar escondido atrás da barra, e o aviso de nova versão continua acima dela. Desktop intocado, claro e escuro com o mesmo acabamento, sem biblioteca nova e sem mudar cor ou layout do resto do app.

### 21.14 Gasto variável novo no mês selecionado

Publicado em 31/12/2026, depois da aprovação da prévia pelo Marcio, a partir do uso real dele: ele recebeu o salário de janeiro no dia 30/12, mudou o mês do app para janeiro para lançar um gasto variável com esse dinheiro e o lançamento acabou ficando no mês atual. Ele apagou esse lançamento e fechou o escopo: só permitir criar a variável no mês selecionado, sem mexer em receita, conta fixa, cartão, meta, investimento, adicionar valor nem edição.

A janelinha de Novo gasto variável agora mostra o campo Mês do gasto, que nasce no mês que a pessoa está vendo, com o aviso de que o gasto entra naquele mês mesmo se foi feito no fim do mês anterior com o dinheiro deste mês. Não há dia inventado: o lançamento guarda só o mês escolhido, no campo `month` que já existia, sem migration. A pessoa pode trocar o mês na própria janelinha antes de salvar. Sem mês válido, a tela explica dentro da janelinha e não salva, e o servidor também recusa gasto variável novo sem mês válido, em vez de cair no mês atual ou ficar invisível. Editar gasto existente continua como estava.

### 21.15 Saúde financeira

Publicado em 31/12/2026, após aprovação da prévia pelo Marcio, a partir da ideia dele de uma pontuação de 0 a 100 com controle de gastos, percentual de economia, dívidas existentes, regularidade financeira e comprometimento da renda. O desenho aprovado: o Balanço já tem muita coisa, então lá entra só um informativo compacto com a nota grande, uma frase curta e seta, antes do botão Posso comprar isso?. Tocando abre a tela própria de Saúde financeira, com entrada também no Mais do menu mobile e na lateral do desktop.

A tela própria mostra a nota grande, a faixa em linguagem humana (Boa, Estável, Atenção ou Apertada), a variação para o mês anterior só quando há mês anterior real calculável, a composição item por item com barra, pontos e leitura curta, o que mais pesa hoje com a próxima ação que mais ajuda e um bloco aberto de como a nota é calculada. Nota com motivo, nunca só número, sem bronca, sem vergonha e sem medidor copiado de banco.

Fórmula transparente, pesos somando 100, calculada no aparelho a partir dos dados já carregados, sem migration e sem salvar nota no banco. O mês selecionado manda na nota, como no resto do Balanço. Espaços não entram nem se misturam com contas e cartões.

- Comprometimento da renda, 30 pontos: contas fixas e faturas do mês sobre a renda. Até 45% nota cheia no fator, 60% vale 75%, 75% vale 45%, 90% vale 20% e 105% ou mais zera o fator, com interpolação entre as faixas.
- Percentual de economia, 25 pontos: o que sobra depois de todas as contas, incluindo o aporte planejado, sobre a renda. 20% ou mais nota cheia, 10% vale 70%, 5% vale 45%, 0% vale 15% e sobra negativa zera o fator.
- Controle de gastos, 20 pontos: gastos variáveis sobre a renda. Até 12% nota cheia, 20% vale 70%, 30% vale 40% e 45% ou mais zera o fator.
- Dívidas existentes, 15 pontos: parcelas do mês sobre a renda valem 60% do fator e o saldo de parcelas que ainda faltam sobre a renda vale 40%. Parcela até 5% da renda é leve, 20% pesa e 35% zera essa parte. Saldo até meia renda é leve, duas rendas pesa e quatro rendas zera essa parte.
- Regularidade financeira, 10 pontos: contas fixas e faturas vencidas e marcadas como pagas, pelo valor, nos últimos três meses que dá para provar. Mês passado inteiro conta, mês atual só o que já venceu e mês futuro ainda não vence nada.

Tetos de leitura da nota final: conta vencida não paga limita a nota a 79, para nunca aparecer faixa Boa com conta atrasada, e sobra negativa limita a 49. Os pontos de cada fator continuam visíveis do mesmo jeito.

Falta de dado não pune. Sem receita cadastrada ou sem contas, gastos e cartões cadastrados, não há nota e a tela diz o que falta, em vez de nascer nota baixa para quem acabou de entrar. Sem vencimento provável, a regularidade fica de fora e os pesos dos fatores calculáveis são renormalizados. Com menos de três meses prováveis de pagamentos, a nota sai parcial, com selo de nota parcial e o que falta para completar.

Limites honestos: a nota usa só o que está cadastrado no MyFinzy. Dívida aqui é fatura, parcela e conta cadastrada; empréstimo ou dívida fora do app não aparece. O modelo não guarda o dia exato em que cada conta foi paga, só se foi marcada como paga naquele mês, então regularidade mede conta vencida marcada como paga, sem julgar atraso de poucos dias. Receita recorrente e conta fixa antiga são projetadas para os meses do histórico do mesmo jeito que o Balanço já faz, e a variação para o mês anterior só aparece dentro do histórico real da conta, com completude parecida dos dois lados. Meta não tem aporte mensal próprio no modelo, então economia usa aporte planejado de investimento e a sobra do mês.

Código em `src/lib/financial-health.ts` e `src/components/FinancialHealth.tsx`, integração em `src/app/page.tsx` e teste da fórmula em `scripts/test-financial-health.mjs`, com cenários de mês saudável perto de 84, mês apertado com sobra negativa, quem guarda bem mas tem muita parcela, usuário novo sem dados, sem receita, só receita sem contas, conta vencida não paga e nota parcial sem histórico.


### 21.16 Posso comprar isso? só na parte de gastos

Publicado em 31/12/2026, após aprovação da prévia pelo Marcio: remover o botão grande Posso comprar isso? do Balanço e deixar o acesso apenas na parte de gastos. O botão grande sai do Balanço no mobile e no desktop e sai também o acesso no topo da aba Cartões. O informativo compacto da Saúde financeira continua no Balanço. O simulador fica acessível só na tela Contas, logo abaixo das abas Fixas e Variáveis, num informativo compacto com ícone, título, subtítulo Simule antes de parcelar e botão Simular, sem virar outro bloco gigante disputando com as listas de gastos. O simulador em si não muda: mesma conta, mesmo veredito e mesmo adicionar parcela. A landing page e a mini simulação pública não mudam. A tela esqueleto do Balanço acompanha o desenho novo, com o informativo da Saúde financeira no lugar do botão grande. Sem migration e sem pacote Banco do Brasil. Na mesma publicação entraram os textos quebrados que o Marcio apontou nos prints da Saúde financeira publicada: título de cada fator em uma linha só em 360px, com os pontos compactos ao lado sem espremer o título; card do Balanço mais compacto, com frase curta em no máximo duas linhas, nota grande e selo de nota parcial sem espremer; subtítulo do acesso em Contas em uma linha; e seletor de mês quase opaco ao rolar, para não deixar o título da tela aparecer por trás dele na Saúde financeira nem no Balanço. Fórmula e pesos da nota não mudam, só texto e layout.

### 21.17 Modo discreto

Publicado em 31/12/2026, após aprovação da prévia pelo Marcio: modo discreto que oculta os valores na tela com um toque e mostra de novo com outro toque. No celular o controle é o olho no topo, ao lado do tema e das configurações, visível em todas as telas principais, inclusive Espaços e Saúde financeira, para desligar onde a pessoa estiver. No desktop é a linha Modo discreto na lateral, com Ligado ou Desligado escrito. Dentro do Posso comprar isso? o olho fica ao lado do fechar. Ícone Tabler de olho aberto e olho riscado, estado ligado em laranja, área de toque confortável e leitura clara para leitor de tela sem revelar valor. Com o modo ligado, os valores monetários de Balanço, Contas, Cartões, Metas, Receitas, Investir, Espaços, Saúde financeira e Posso comprar isso? viram a máscara R$ ••••, incluindo sobra, entra, sai, pago, falta, faturas, fixos, variáveis, limites, parcelas, metas, aportes, gráfico do histórico, barras do simulador, leituras da saúde, confirmações e rótulos para leitor de tela. Percentuais, nota da saúde, datas, nomes e contagens continuam visíveis, porque sem nenhum valor ao lado eles não revelam quanto a pessoa ganha ou gasta. O preço do Premium continua visível por ser preço do produto, não dinheiro da pessoa. Campo de digitação continua mostrando o que a pessoa digita, para ela conferir o valor novo; valores já salvos em listas e resumos ficam ocultos. A preferência fica no aparelho, por conta, no mesmo padrão dos Primeiros passos e do botão do mercado, sem migration: fechar e abrir mantém o estado, outra conta no mesmo aparelho não herda, e em outro aparelho começa desligado. Só exibição: cálculo, banco, Premium, mercado e landing não mudam. O PDF do mês continua sendo gerado com os valores quando a pessoa pede, porque é uma exportação que ela escolheu fazer.

### 21.18 Gastos por emoção

Publicado em 31/12/2026, após aprovação da prévia pelo Marcio, com a migration aplicada junto do deploy. A ideia: associar o gasto ao estado emocional na hora de registrar, para com o tempo o aplicativo identificar padrões entre emoções e consumo. Ao lançar gasto variável, na janelinha de novo gasto e na edição, entra a linha opcional Como foi essa compra?, com chips tocáveis Necessidade, Impulso, Ansioso, Recompensa e Planejada, ícone Tabler em cada um e sem emoji. Um toque marca, tocar de novo desmarca e salvar sem marcar continua normal. A lista de variáveis mostra a marcação de forma discreta em quem marcou, sem ocupar espaço de quem não usa. Compra parcelada também ganhou a marcação, porque parcelada por impulso é o caso clássico: chips na janelinha de novo parcelamento e na confirmação do Posso comprar isso?, só depois de simular, para a simulação continuar sem atrito. Conta fixa ficou fora, porque é obrigação que se repete e não decisão de compra do mês, e virar um variável em fixa limpa a marcação junto. Gasto sincronizado do app de mercado também fica fora, porque entra sozinho e ninguém marcou nada nele; ele aparece como não marcado na cobertura. Adicionar valor a um variável marcado mantém a marcação do lançamento, porque a soma entra no mesmo gasto.

A tela própria chama Como você gastou, entra pelo Mais no celular e pela lateral no desktop, com ligação discreta a partir da Saúde financeira e sem card novo disputando no Balanço. O visual foi refeito a pedido do Marcio no espírito de uma referência que ele achou linda, traduzido para a identidade do MyFinzy sem importar paleta pronta: arco grande em degradê do verde azulado ao laranja abraçando o número principal do mês, que é o percentual de compras conscientes, necessidade mais planejada sobre o valor marcado, com selo curto de leitura embaixo; card suave de Leitura do mês em tons derivados das cores da marca; Insight do mês com barra suave, marcador do mês atual e risquinho do mês anterior só quando os dois meses têm leitura própria; distribuição das cinco marcações em barras leves com círculo de ícone e cor própria por emoção; e histórico leve das marcações recentes com etiqueta da emoção, categoria, mês e valor, respeitando o modo discreto. Aprendendo, o arco mostra quantos gastos já foram marcados de cinco, sem percentual inventado, e mês vazio convida a lançar o primeiro gasto. Na janelinha de gasto variável, de parcelamento e na confirmação do Posso comprar isso?, os sentimentos viraram círculos com ícone Tabler e rótulo embaixo, selecionado com a cor da emoção e frase curta de confirmação, sem aumentar atrito nem quebrar em 360px. A etiqueta na lista de variáveis ganhou círculo de ícone em linha própria, sem truncar a categoria. Ela mostra a leitura humana curta, por exemplo Neste mês, 32% dos seus gastos variáveis marcados foram por impulso, quase tudo em lazer, a distribuição das cinco marcações em valor e percentual do valor marcado, impulso e ansioso juntos como leitura de atenção sem tom de bronca, necessidade e planejada como leitura positiva, a categoria onde o impulso mais aparece, comparação com o mês anterior só quando os dois meses têm leitura própria e evolução simples dos últimos meses só com meses que têm marcação, sem mês sem marcar virando zero inventado. Gasto sem marcação aparece na cobertura, com contagem, valor e percentual do valor variável que foi marcado, para ficar claro que todo percentual da tela é sobre o que a pessoa marcou. Com menos de cinco gastos marcados no mês, a tela diz que ainda está aprendendo, quantos faltam para a primeira leitura e mostra só o que já foi marcado, sem inventar padrão em cima de uma ou duas marcações. Compra parcelada marcada fica fora da distribuição dos variáveis, para a mesma compra não contar de novo a cada parcela, e aparece em bloco próprio com o valor total comprometido e quanto dele foi impulso ou ansiedade. A leitura é descritiva, nunca diagnóstico, sem afirmar causa e sem prometer economia. A marcação não entra na nota da Saúde financeira: se punisse, a pessoa pararia de marcar com sinceridade e o padrão sumiria. No modo discreto os valores da tela e das listas ficam ocultos e os percentuais continuam visíveis, como no restante do app.

Modelo: campo opcional emotion no gasto variável e no parcelamento, com cinco valores fechados, necessidade, impulso, ansioso, recompensa e planejada, sem texto livre sobre emoção. O servidor repete a conferência em src/lib/emotion.ts e recusa qualquer outro valor com erro explicado, sem gravar nada. A migration prisma/migrations/20261231120000_expense_emotion foi aplicada em produção junto do deploy, só duas colunas anuláveis novas, sem tocar em lançamento existente e sem preenchimento retroativo. Privacidade: a marcação é dado sensível de comportamento e fica só na conta da pessoa, sem aparecer nos Espaços, sem compartilhamento e sem uso em anúncio. A Política de Privacidade ganhou o item em linguagem simples, a exportação LGPD inclui a marcação junto do lançamento e remover é editar o gasto e desmarcar. Código em src/lib/emotion.ts, com regras e leitura isoladas, src/components/Emotion.tsx, com chips, marcação da lista e tela de padrões, integração em src/app/page.tsx, src/components/FinancialHealth.tsx e src/components/PurchaseSimulator.tsx, validação em src/app/api/items/route.ts e teste em scripts/test-emotion.mjs. Limites honestos: o padrão só enxerga o que a pessoa marcou, gasto sem marcação não vira chute, a marcação é do lançamento inteiro mesmo quando o valor cresce pelo Adicionar valor, e parcelamento antigo não ganha marcação retroativa porque não há edição de parcelamento no app.


### 21.19 Página de planos atualizada

Publicado em 31/12/2026, após aprovação da prévia pelo Marcio, a partir da revisão Free e Premium pedida por ele. Decisão dele: tudo que foi melhorado recentemente fica no Free. A página de planos em `src/app/planos/page.tsx` passa a dizer isso com todas as letras: além de Balanço, receitas, contas fixas e variáveis manuais, cartões, faturas, parcelamentos, alertas de vencimento, Onde você mais gasta, 1 meta, 1 espaço criado e convite para espaço sempre grátis, o Grátis inclui Saúde financeira do mês com o porquê da nota, Posso comprar isso? com dados reais, marcação de como foi a compra com leitura do mês em Como você gastou e Modo discreto para ocultar valores. Os quatro entram no card do Grátis, na tabela de comparação, na pergunta frequente de começar sem pagar, na chamada do topo e na descrição da página.

O Premium continua o mesmo pacote: app de mercado conectado com sincronização, investimentos, metas e espaços criados ilimitados, PDF completo do mês e histórico e evolução de gastos, por R$ 10,00 por mês ou R$ 89,90 por ano, com teste de 7 dias sem cartão mostrando o Premium inteiro e assinatura exigindo e-mail confirmado. Nenhuma funcionalidade futura é prometida como se já existisse.

A pergunta frequente sobre o fim do Premium foi corrigida para contar a história inteira em linguagem simples: nada cadastrado é apagado, a pessoa volta ao Grátis e continua usando o MyFinzy, o acesso ao app de mercado fecha e a sincronização automática pausa, mas a lista não é apagada e volta ao assinar de novo, com lançamento manual do valor do mercado enquanto isso. Antes a página só falava da pausa da sincronização.

Sem migration, sem mudança de regra de plano e sem pacote Banco do Brasil. A landing foi atualizada na etapa seguinte, seção 21.20, e planos e landing saíram juntos depois da aprovação.

### 21.20 Landing com prints reais e abinha Normal e Noturno

Publicado em 31/12/2026, após aprovação da prévia pelo Marcio, junto da página de planos da seção 21.19, com os prints reais que o Marcio mandou nos modos normal e noturno. Os prints entram inteiros, removendo só a barra de status e os botões de navegação do Android, sem cortar conteúdo do app e sem redesenhar nada, otimizados em public/landing/prints/ com texto alternativo descritivo e carregamento preguiçoso fora da primeira dobra. Telas pareadas nos dois modos: Balanço com resumo do mês, Balanço rolado com saúde financeira, mercado e onde você mais gasta, Saúde financeira, Como você gastou, Contas variáveis com o Posso comprar isso?, Cartões, Metas, Receitas, Investimentos e Espaços. O Balanço é a tela principal da mostra e da primeira dobra. Não há print do Mais no noturno, então esse par não foi inventado; o print do Mais no modo normal e o de Contas fixas no noturno ficaram guardados sem entrar na mostra pareada.

A seção O aplicativo virou mostra interativa no componente src/components/LandingAppShowcase.tsx: abinha Normal e Noturno com ícones Tabler de sol e lua alternando o print da mesma tela sem recarregar e sem pular layout, e seleção de tela em botões grandes de tocar, rolável no celular sem texto quebrado e em linha no computador, sem celular gigante cobrindo texto. O topo da landing passou a mostrar o print real do Balanço, com cartões flutuantes de Saúde financeira e Como você gastou. O print de Como você gastou está no estado aprendendo, 0 de 5 gastos marcados, e a legenda apresenta isso com honestidade como começo do padrão, sem fingir leitura pronta.

Auditoria de imagens antigas pedida pelo Marcio: nenhuma captura do layout antigo continua na landing. A grade antiga de telas do celular saiu e virou a mostra pareada. As quatro telas antigas do mercado saíram: a seção virou passos em cards com o print novo de Contas mostrando o Mercado automático, e faltam prints novos do app de mercado, lista, editar item e conectar, para voltar a mostrar o fluxo em telas. As sete telas antigas dos Espaços saíram: ficou o print novo de Meus espaços com o card de convite, e faltam prints novos das telas internas do espaço, resumo, itens, poupança, tarefas e convite, se ele quiser mostrar o interior. As oito telas antigas de desktop saíram: a seção do computador virou cards de texto sem captura, e faltam prints novos da versão desktop, começando pelo Balanço. Não há imagem de compartilhamento nem metadado com captura antiga: a landing não define imagem social e os ícones são a logo atual.

Funcionalidades ganharam cards de Saúde financeira, Como você gastou e Modo discreto, sem selo, porque são Grátis. Selo Premium discreto só onde a regra de src/lib/plan.ts é Premium: integração com o mercado, investimentos, PDF completo e espaços ilimitados, deixando claro que no Grátis é 1 espaço criado e convite sempre grátis. A seção do mercado passou a dizer Premium com 7 dias grátis no selo, no texto e no botão, para ninguém descobrir a trava só na porta. Perguntas frequentes ganharam Saúde financeira e Como você gastou. Mini simulação pública, preços, teste de 7 dias sem cartão e chamadas para criar conta continuam como estavam. Sem depoimento, sem número inventado, sem migration e sem pacote Banco do Brasil.

## 22. Limites conhecidos

| Limite | Impacto prático | Caminho de solução |
| --- | --- | --- |
| Cobrança Premium em teste real | Pix avulso já testado de ponta a ponta com liberação automática | Testar cartão ou boleto recorrente e cancelamento |
| Código de convite de Espaço curto e sem expiração | Quem foi removido pode voltar se o código não mudar | Código mais longo, expiração e rotação mais clara |
| E-mails de participantes nos Espaços | Participantes podem ver e-mail uns dos outros pela API e pela tela | Mostrar somente nome de exibição |
| Limite de tentativas em memória | Em várias instâncias, o limite real pode ser maior que o configurado | Contador compartilhado em banco ou Redis |
| Sem CSP completa | Menos uma camada contra injeção de conteúdo | Criar CSP com teste completo de Next, PDF e PWA |
| Valores em Float | Risco de precisão em somas grandes | Avaliar centavos inteiros ou decimal |
| Tela principal muito grande | Mudança visual ou de regra pede mais cuidado | Separar componentes aos poucos, sem mudar comportamento |
| Sem testes automatizados no projeto | Regressão depende de teste manual e prévia | Criar testes das regras de cálculo, sessão e permissões |
| Sem notificação fora do app | Vencimento só aparece ao abrir o MyFinzy | Avaliar notificação push ou e-mail de lembrete no futuro |
| PDF gerado no aparelho | Depende do navegador da pessoa | Manter assim por privacidade e custo, testando navegadores principais |
| Dependências não são as mais novas | Correções e recursos novos ficam para depois | Atualizar com calma e rodar auditoria de pacotes |

## 23. Próximos passos planejados

### 23.1 Ligar a cobrança Premium

A integração com o Asaas está implementada, como descrito na seção da assinatura paga. O que falta para cobrar de verdade é operacional:

1. Conta Asaas aprovada, com documentos analisados.
2. Variáveis `ASAAS_API_KEY` e `ASAAS_WEBHOOK_TOKEN` criadas na Vercel pelo próprio Marcio, sem passar por conversa.
3. Webhook configurado no Asaas para a rota do app, com eventos de cobranças e assinaturas.
4. Teste de uma assinatura real de ponta a ponta, incluindo cancelamento.
5. Revisão dos textos legais para pagamento real e trilha de auditoria de pagamentos mais completa.

### 23.2 Verificação de e-mail

Confirmação de e-mail implementada no cadastro e na troca, como descrito na seção de autenticação. O que falta é operacional: verificar o domínio `myfinzy.com.br` no Resend, apontar `EMAIL_FROM` para um remetente desse domínio e criar a caixa `privacidade@myfinzy.com.br` ou trocar o contato público.

### 23.3 Conta única com o mercado

Liberar o app de mercado somente para quem tem conta Premium no MyFinzy, com mesmo usuário e mesma senha. Com isso, o mercado não precisa de recuperação de senha própria e o Premium vira um pacote só de verdade.

### 23.4 Segurança e privacidade, rodada seguinte

- Código de convite de Espaço mais longo e com expiração.
- Esconder e-mails de participantes nos Espaços.
- Contador de limite de tentativas compartilhado.
- CSP completa testada.
- Caixa de privacidade funcionando ou troca do contato público.
- Domínio de e-mail verificado no Resend para recuperação chegar a qualquer usuário.

### 23.5 Produto, ideias já discutidas

Ideias já conversadas e ainda não implementadas:

- Gráfico de evolução mês a mês.
- Limites por categoria.
- Repetir fatura anterior com um toque.
- Notificações de vencimento no celular.
- Finalizar compra no app de mercado com histórico integrado ao MyFinzy.
- Modo mercado simplificado durante a compra.
- Categorias com ícones e ordenação por corredor no app de mercado.
- Alerta de variação de preço no app de mercado.
- Modelos prontos de Espaço para casamento, viagem, reforma e festa.
- Votação em orçamentos dos Espaços.

## 24. Glossário rápido

| Termo | Significado no MyFinzy |
| --- | --- |
| Balanço | Resumo do mês com entra, sai, guarda, sobra, pago, falta e vencimentos |
| Conta fixa | Gasto que se repete todo mês e pode ser marcado como pago por mês |
| Gasto variável | Gasto já feito naquele mês, sem vencimento e sem marcação de pago |
| Fatura informada | Valor da fatura digitado pela pessoa, fora dos parcelamentos cadastrados |
| Parcelamento | Compra dividida em parcelas que caem nas faturas dos meses seguintes |
| Meta | Objetivo de economia com valor alvo, guardado e prazo opcional |
| Investir | Acompanhamento manual de reservas e aportes mensais |
| Espaço | Planejamento em grupo, separado das finanças pessoais |
| Item do espaço | Parte do planejamento, como buffet, salão ou viagem |
| Orçamento do espaço | Valor de fornecedor para um item, para comparar e escolher |
| Poupança do espaço | Registro de quanto cada participante guardou para o objetivo do grupo |
| Premium | Plano pago com divisão de recursos ativa, ainda sem cobrança automática implementada |
| PWA | App web instalável na tela inicial do celular |
| Migration | Alteração versionada do banco de dados |
| Webhook | Aviso automático que um serviço manda para outro, como confirmação de pagamento |

## 25. Checklist de manutenção

### Antes de mexer no código

- Confirmar qual app será alterado: MyFinzy, mercado ou outro.
- Ressincronizar a cópia local com o head do repositório.
- Não ler arquivo de ambiente real nem segredo.
- Entender se a mudança é só funcionalidade, só visual ou as duas coisas.
- Preservar a estética existente quando o pedido for somente funcionalidade.

### Antes de publicar

- Mostrar prévia e esperar aprovação explícita.
- Conferir mobile e desktop.
- Conferir texto cortado, quebra feia e botão espremido.
- Conferir se nenhum travessão entrou nos textos novos.
- Conferir se nenhum segredo, print privado ou pasta de prévia vai no push.
- Se houver migration, revisar o SQL gerado antes de subir.

### Depois de publicar

- Conferir o commit no GitHub.
- Conferir o deploy na Vercel.
- Abrir o endereço publicado e testar o fluxo alterado.
- Se algo quebrar, dizer com clareza o que aconteceu e corrigir sem esconder o erro.

### Todo mês, quando o produto estiver no ar para outras pessoas

- Conferir se o e-mail de recuperação continua chegando.
- Conferir se a caixa de privacidade recebe mensagens.
- Revisar usuários Premium vencendo.
- Revisar dependências e avisos de segurança.
- Conferir uso de Vercel e Neon para saber se o plano gratuito ainda aguenta.
- Fazer backup ou exportação de segurança do banco conforme o plano contratado.

---

Fim da documentação.
