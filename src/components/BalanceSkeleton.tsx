"use client";

// Tela esqueleto do Balanço: o desenho da página chega antes dos
// números, no lugar do texto solto "Carregando dados…". É a regra 5
// do Reels "9 regras pro app parecer rápido" (@zeusporai, 29/12/2026):
// a espera é a mesma, mas a tela já mostra onde cada coisa vai ficar,
// então o app parece mais rápido e nada pula de lugar quando os dados
// chegam. Só formas, sem nenhum valor inventado.
//
// Acessibilidade: role="status" com texto só para leitor de tela, e a
// pulsação só roda para quem não pediu menos movimento no aparelho
// (motion-safe). Mobile e desktop, tema claro e escuro pelas mesmas
// variáveis de cor do resto do app.

function Bar({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`rounded-full bg-[var(--surface-2)] motion-safe:animate-pulse ${className}`} />;
}

function Card({ className = "", children }: { className?: string; children?: React.ReactNode }) {
  return (
    <div aria-hidden="true" className={`rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:rounded-[28px] ${className}`}>
      {children}
    </div>
  );
}

// Esqueleto do conteúdo do Balanço, para usar dentro da casca que já
// está na tela (cabeçalho e seletor de mês já apareceram).
export function BalanceSkeleton() {
  return (
    <section role="status" aria-busy="true" aria-label="Carregando dados" className="space-y-4 lg:grid lg:grid-cols-12 lg:gap-6 lg:space-y-0">
      <span className="sr-only">Carregando dados…</span>

      {/* Resumo do mês: sobra prevista, Entra / Sai / Você guarda e as barras */}
      <div aria-hidden="true" className="rounded-[32px] p-5 sm:p-6 lg:col-span-7 lg:rounded-[36px] lg:p-9 xl:col-span-8" style={{ background: "linear-gradient(145deg, var(--hero-from), var(--hero-to))" }}>
        <Bar className="h-3 w-36" />
        <Bar className="mt-3 h-10 w-52 max-w-full lg:h-12" />
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-2xl bg-[var(--surface-2)] px-2 py-2.5 lg:rounded-[20px] lg:px-5 lg:py-4">
              <Bar className="mx-auto h-2.5 w-12 bg-[var(--border)]" />
              <Bar className="mx-auto mt-2 h-4 w-16 max-w-full bg-[var(--border)]" />
            </div>
          ))}
        </div>
        <Bar className="mt-4 h-3 w-56 max-w-full" />
        <div className="mt-4 flex justify-between gap-2">
          <Bar className="h-3 w-24" />
          <Bar className="h-3 w-24" />
        </div>
        <Bar className="mt-2 h-3.5 w-full" />
        <div className="mt-4 flex justify-between gap-2 border-t border-[var(--border)] pt-3">
          <Bar className="h-3 w-28" />
          <Bar className="h-3 w-20" />
        </div>
        <Bar className="mt-2 h-3.5 w-full" />
      </div>

      {/* Faturas, Fixos e Variáveis */}
      <div className="grid grid-cols-3 gap-2 lg:col-span-5 lg:grid-cols-1 lg:grid-rows-3 lg:gap-3 xl:col-span-4">
        {[0, 1, 2].map((i) => (
          <Card key={i} className="px-3 py-4 lg:flex lg:flex-col lg:justify-center lg:rounded-[24px] lg:px-8 lg:py-6">
            <Bar className="h-2.5 w-14" />
            <Bar className="mt-2.5 h-5 w-20 max-w-full" />
          </Card>
        ))}
      </div>

      {/* Botão Posso comprar isso? */}
      <div aria-hidden="true" className="flex items-center gap-3 rounded-3xl bg-[var(--accent-soft)] px-5 py-4 lg:col-span-12 lg:rounded-[24px] lg:px-7 lg:py-5">
        <div className="h-11 w-11 shrink-0 rounded-2xl bg-[var(--surface-2)] motion-safe:animate-pulse" />
        <div className="min-w-0 flex-1">
          <Bar className="h-4 w-44 max-w-full" />
          <Bar className="mt-2 h-3 w-64 max-w-full" />
        </div>
      </div>

      {/* Linhas de contas e vencimentos */}
      <Card className="lg:col-span-12">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`flex items-center gap-3 py-3 ${i > 0 ? "border-t border-[var(--border)]" : ""}`}>
            <div className="h-10 w-10 shrink-0 rounded-2xl bg-[var(--surface-2)] motion-safe:animate-pulse" />
            <div className="min-w-0 flex-1">
              <Bar className="h-3.5 w-40 max-w-full" />
              <Bar className="mt-2 h-3 w-24" />
            </div>
            <Bar className="h-4 w-20 shrink-0" />
          </div>
        ))}
      </Card>
    </section>
  );
}

// Abertura do app, antes de saber quem está logado: mesma ideia, com o
// cabeçalho desenhado também, no lugar da tela vazia com "Carregando…".
export function AppOpeningSkeleton() {
  return (
    <main role="status" aria-busy="true" aria-label="Carregando" className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 pb-32 pt-5 sm:px-6 lg:mx-0 lg:ml-[264px] lg:w-[calc(100%-264px)] lg:max-w-none lg:px-10 lg:pb-12 lg:pt-9 2xl:px-14 min-[1750px]:px-24">
      <span className="sr-only">Carregando…</span>
      <div aria-hidden="true" className="mb-5 flex items-center justify-between gap-1.5 lg:hidden">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <div className="h-[34px] w-[34px] shrink-0 rounded-xl bg-[var(--surface-2)] motion-safe:animate-pulse" />
          <div className="min-w-0 flex-1">
            <Bar className="h-4 w-24" />
            <Bar className="mt-2 h-3 w-36 max-w-full" />
          </div>
        </div>
        <div className="flex shrink-0 gap-1">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-9 w-9 rounded-full border border-[var(--border)] bg-[var(--surface)] motion-safe:animate-pulse" />
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="sticky top-3 z-40 mb-5 flex items-center justify-between gap-2 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-2 lg:static lg:mb-9 lg:ml-auto lg:w-[440px] lg:rounded-[20px] lg:p-2.5">
        <div className="h-10 w-10 shrink-0 rounded-full bg-[var(--surface-2)] motion-safe:animate-pulse" />
        <Bar className="h-4 w-36" />
        <div className="h-10 w-10 shrink-0 rounded-full bg-[var(--surface-2)] motion-safe:animate-pulse" />
      </div>
      <BalanceSkeleton />
    </main>
  );
}
