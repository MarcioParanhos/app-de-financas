import type { Metadata } from "next";
import BackToTop from "@/components/BackToTop";
import MobileMenu from "@/components/MobileMenu";
import LandingPurchaseDemo from "@/components/LandingPurchaseDemo";
import {
  IconArrowRight,
  IconBellRinging,
  IconChartBar,
  IconCheck,
  IconChevronDown,
  IconCreditCard,
  IconDeviceDesktop,
  IconDeviceLaptop,
  IconDeviceMobile,
  IconFileTypePdf,
  IconListCheck,
  IconLock,
  IconReceipt,
  IconShoppingBag,
  IconShieldCheck,
  IconShoppingCart,
  IconSparkles,
  IconTarget,
  IconTrendingUp,
  IconUsers,
  IconUserCheck,
  IconWallet,
} from "@tabler/icons-react";

export const metadata: Metadata = {
  title: "MyFinzy: suas finanças do mês, sem complicação",
  description:
    "Contas fixas e variáveis, cartões, metas e investimentos. Antes de parcelar, pergunte ao MyFinzy: posso comprar isso? Ele mostra se cabe, qual mês aperta e se vale esperar.",
};

const APP_URL = "https://app.myfinzy.com.br";
const REGISTER_URL = "https://app.myfinzy.com.br/?criar-conta=1";
const MARKET_URL = "https://market.myfinzy.com.br";

function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true" className="shrink-0">
      <rect width="512" height="512" rx="112" fill="#f06414" />
      <path
        d="M110 372V150l92 118 54-70 54 70 92-118v222"
        fill="none"
        stroke="#ffffff"
        strokeWidth="46"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="402" cy="118" r="34" fill="#2dd4bf" />
    </svg>
  );
}

// Prints reais do celular (conta de teste), em public/landing/.
const MOBILE_SHOTS = [
  {
    src: "/landing/mobile-balanco.svg",
    title: "Balanço",
    caption: "A sobra do mês, onde você mais gasta e os próximos vencimentos.",
    alt: "Tela de Balanço do MyFinzy no celular, com a sobra prevista do mês",
  },
  {
    src: "/landing/mobile-contas.svg",
    title: "Fixas e variáveis",
    caption: "Contas do mês numa aba, gastos do dia a dia na outra, tudo no Balanço.",
    alt: "Tela de Contas do MyFinzy no celular, com as abas Fixas e Variáveis",
  },
  {
    src: "/landing/mobile-cartoes.svg",
    title: "Cartões",
    caption: "Visual de cartão de verdade, editável: nome, banco, cor e limite.",
    alt: "Tela de Cartões do MyFinzy no celular, com a fatura do mês",
  },
  {
    src: "/landing/mobile-investir.svg",
    title: "Investir",
    caption: "Caixinha e cofrinho com aporte do mês já descontado da sobra.",
    alt: "Tela de Investir do MyFinzy no celular, com previsto e guardado no mês",
  },
  {
    src: "/landing/mobile-receitas.svg",
    title: "Receitas",
    caption: "Salário e rendas extras somados num relance.",
    alt: "Tela de Receitas do MyFinzy no celular, com o total do mês",
  },
];

// Prints reais do app de mercado e do MyFinzy conectados (conta de teste),
// em public/landing/. O último é a prova do fluxo: o total já nos variáveis.
const MARKET_SHOTS = [
  {
    src: "/landing/mercado-lista.svg",
    title: "Monte sua lista",
    caption: "Itens, quantidades e preços, com o total estimado sempre visível.",
    alt: "Tela do app de mercado com a lista de compras e o total estimado",
  },
  {
    src: "/landing/mercado-editar.svg",
    title: "Preço de cada item",
    caption: "Informe o preço digitando ou pela foto da etiqueta da prateleira.",
    alt: "Tela de editar item do app de mercado, com quantidade e preço unitário",
  },
  {
    src: "/landing/mercado-conectar.svg",
    title: "Conecte ao MyFinzy",
    caption: "Gere um código no menu da lista e cole no MyFinzy, uma única vez.",
    alt: "Menu do app de mercado com a opção Conectar ao MyFinzy",
  },
  {
    src: "/landing/mercado-conectado.svg",
    title: "Apps conectados",
    caption: "O total aparece nos gastos variáveis do MyFinzy, atualizado sozinho.",
    alt: "Tela de Contas do MyFinzy com o app de mercado conectado e o lançamento Mercado automático nos gastos variáveis",
  },
];

// Prints reais dos Espaços Compartilhados (conta de teste), em public/landing/.
const SPACE_SHOTS = [
  {
    src: "/landing/espacos-meus.svg",
    title: "Meus espaços",
    caption: "Um espaço para cada planejamento: casamento, viagem, reforma ou festa.",
    alt: "Tela Meus espaços do MyFinzy, com o espaço Nosso Casamento e o valor guardado",
  },
  {
    src: "/landing/espacos-resumo.svg",
    title: "Resumo do espaço",
    caption: "Pretendido, guardado e falta, com progresso e data alvo do grupo.",
    alt: "Resumo do espaço Nosso Casamento, com pretendido, guardado, falta e itens em destaque",
  },
  {
    src: "/landing/espacos-itens.svg",
    title: "Itens e orçamentos",
    caption: "Compare orçamentos, escolha o melhor e registre pagamentos parciais.",
    alt: "Itens do planejamento do espaço, com orçamento escolhido e pagamentos",
  },
  {
    src: "/landing/espacos-poupanca.svg",
    title: "Poupança do grupo",
    caption: "Cada pessoa registra o que guardou e todos veem o total juntado.",
    alt: "Poupança do espaço, com o valor guardado e o histórico de aportes",
  },
  {
    src: "/landing/espacos-tarefas.svg",
    title: "Tarefas",
    caption: "Quem ficou de fazer o quê, com responsável e prazo.",
    alt: "Tarefas do espaço, com responsável definido",
  },
  {
    src: "/landing/espacos-convite.svg",
    title: "Convite por código",
    caption: "Compartilhe o código e só quem participa vê os itens daquele espaço.",
    alt: "Participantes e convite do espaço, com código de convite oculto",
  },
  {
    src: "/landing/espacos-entrar.svg",
    title: "Entrar com código",
    caption: "Recebeu um convite? Cole o código e entre no espaço na hora.",
    alt: "Tela de entrar num espaço informando o código de convite",
  },
];

// Print do celular dentro de uma moldura contida, sem estourar a coluna.
function PhoneShot({
  src,
  alt,
  caption,
  title,
  className = "",
}: {
  src: string;
  alt: string;
  caption?: string;
  title?: string;
  className?: string;
}) {
  return (
    <figure className={`w-full ${className}`}>
      <div className="overflow-hidden rounded-[1.9rem] bg-gradient-to-br from-[#ff7a1a]/80 via-white/20 to-[#2dd4bf]/80 p-[2px] shadow-[0_30px_60px_-22px_rgba(232,93,4,0.45),0_18px_40px_-24px_rgba(13,148,136,0.55)] transition duration-300 hover:-translate-y-1.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} width={520} height={1033} className="block h-auto w-full rounded-[1.6rem]" loading="lazy" />
      </div>
      {caption ? (
        <figcaption className="mt-4 text-center">
          <span className="font-display block text-base font-bold" style={{ color: "var(--text)" }}>
            {title}
          </span>
          <span className="mt-1 block text-sm leading-relaxed" style={{ color: "var(--dim)" }}>
            {caption}
          </span>
        </figcaption>
      ) : null}
    </figure>
  );
}

// Telas reais da versão desktop (conta de teste), em public/landing/.
const DESKTOP_SHOTS = [
  {
    src: "/landing/desktop-contas.svg",
    title: "Contas fixas",
    caption: "Total, pago e falta do mês, com o progresso de pagamentos.",
    alt: "Tela de Contas do MyFinzy no computador, na aba Fixas, com total, pago, falta e progresso de pagamentos",
  },
  {
    src: "/landing/desktop-contas-variaveis.svg",
    title: "Gastos variáveis",
    caption: "O dia a dia separado das fixas, com o Mercado Conectado entrando sozinho.",
    alt: "Tela de Contas do MyFinzy no computador, na aba Variáveis, com o Mercado Conectado",
  },
  {
    src: "/landing/desktop-cartoes.svg",
    title: "Cartões",
    caption: "Cartões com visual novo e edição de nome, banco, cor, limite e datas.",
    alt: "Tela de Cartões do MyFinzy no computador, com a fatura do mês em destaque",
  },
  {
    src: "/landing/desktop-metas.svg",
    title: "Metas",
    caption: "Objetivo, quanto já guardou e o progresso geral num relance.",
    alt: "Tela de Metas do MyFinzy no computador, com o progresso da meta e o resumo das metas",
  },
  {
    src: "/landing/desktop-investir.svg",
    title: "Investir",
    caption: "Previsto e guardado no mês, com o saldo das suas reservas.",
    alt: "Tela de Investir do MyFinzy no computador, com previsto, guardado e resumo das reservas",
  },
  {
    src: "/landing/desktop-receitas.svg",
    title: "Receitas",
    caption: "Salário e rendas extras que entram no mês, somados num relance.",
    alt: "Tela de Receitas do MyFinzy no computador, com o total do mês",
  },
  {
    src: "/landing/desktop-configuracoes.svg",
    title: "Configurações",
    caption: "Troque e-mail e senha e gerencie a conexão com o app de mercado.",
    alt: "Janela de Configurações do MyFinzy, com troca de e-mail e senha e o app de mercado conectado",
  },
];

// Print do desktop dentro de uma moldura de janela do navegador.
function DesktopShot({
  src,
  title,
  caption,
  alt,
  className = "",
}: {
  src: string;
  title: string;
  caption: string;
  alt: string;
  className?: string;
}) {
  return (
    <figure className={`group ${className}`}>
      <div className="overflow-hidden rounded-[1.4rem] border border-white/10 bg-[#171a20] shadow-[0_35px_70px_-30px_rgba(0,0,0,0.75)] transition duration-300 group-hover:-translate-y-1.5">
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </span>
          <span className="mx-auto flex items-center gap-1.5 rounded-full bg-white/5 px-4 py-1 text-xs font-semibold text-[#9aa0ab]">
            <IconLock size={12} /> app.myfinzy.com.br
          </span>
          <span className="w-10" aria-hidden="true" />
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} loading="lazy" className="block w-full" />
      </div>
      <figcaption className="mt-5 text-center">
        <span className="font-display block text-base font-bold text-[#f4f1ea]">{title}</span>
        <span className="mx-auto mt-1 block max-w-md text-sm leading-relaxed text-[#9aa0ab]">{caption}</span>
      </figcaption>
    </figure>
  );
}

const PAINS = [
  {
    icon: IconReceipt,
    title: "A fatura surpreende?",
    text: "Registre cartões e parcelamentos e veja a fatura antes de vencer.",
  },
  {
    icon: IconBellRinging,
    title: "Esquece vencimentos?",
    text: "Atrasados e próximos vencimentos em destaque na tela inicial.",
  },
  {
    icon: IconChartBar,
    title: "Quanto sobra de verdade?",
    text: "Entra, sai e você guarda: a sobra do mês, sem planilha.",
  },
];

const FEATURES = [
  {
    icon: IconShoppingBag,
    title: "Posso comprar isso?",
    text: "Antes de passar o cartão, simule a compra e veja se cabe, qual mês aperta e se vale esperar uma parcela terminar.",
  },
  {
    icon: IconListCheck,
    title: "Fixas e variáveis, em abas",
    text: "Aluguel e energia numa aba; pão, carne e gastos do dia a dia na outra. As duas somam no Balanço.",
  },
  {
    icon: IconChartBar,
    title: "Onde você mais gasta",
    text: "Ranking das categorias do mês, com valor e porcentagem, para enxergar o maior gasto num relance.",
  },
  {
    icon: IconShoppingCart,
    title: "Integração com o mercado",
    text: "Opcional: o total da sua lista de compras entra sozinho nos gastos variáveis. Sem conectar, lance manualmente.",
  },
  {
    icon: IconCreditCard,
    title: "Cartões do seu jeito",
    text: "Visual de cartão de verdade, com edição de nome, banco, cor, limite, vencimento e fechamento.",
  },
  {
    icon: IconUsers,
    title: "Espaços compartilhados",
    text: "Planeje em grupo com casal, família ou amigos: itens, orçamentos, poupança e tarefas, fora do seu Balanço.",
  },
  {
    icon: IconTarget,
    title: "Metas de economia",
    text: "Defina um objetivo e um prazo e acompanhe quanto falta e quanto guardar por mês para chegar lá.",
  },
  {
    icon: IconTrendingUp,
    title: "Investimentos",
    text: "Caixinha, cofrinho ou onde você guarda seu dinheiro: saldo e aporte do mês, já descontados da sobra.",
  },
  {
    icon: IconFileTypePdf,
    title: "PDF completo do mês",
    text: "Baixe um relatório detalhado e colorido com receitas, contas, cartões, metas e investimentos.",
  },
  {
    icon: IconDeviceMobile,
    title: "Instala no celular",
    text: "Adicione à tela inicial e abra como um aplicativo, em tela cheia, sem baixar nada de loja.",
  },
  {
    icon: IconUserCheck,
    title: "Conta só sua",
    text: "Login moderno, com mostrar senha. Suas finanças pessoais continuam privadas, mesmo nos espaços compartilhados.",
  },
  {
    icon: IconBellRinging,
    title: "Alertas de vencimento",
    text: "O que está atrasado, vence hoje ou nos próximos dias aparece em destaque, para você não pagar juros à toa.",
  },
  {
    icon: IconWallet,
    title: "Receitas do mês",
    text: "Salário e rendas extras registrados com o dia em que entram, somados num relance no seu Balanço.",
  },
];

const DIFFERENTIALS = [
  {
    icon: IconWallet,
    title: "Feito para a vida real",
    text: "Fatura, conta fixa, parcelamento e caixinha: a língua do Brasil.",
  },
  {
    icon: IconLock,
    title: "Sem CPF nem banco",
    text: "Nunca pedimos CPF, identidade, dados bancários ou senha do banco.",
  },
  {
    icon: IconSparkles,
    title: "Direto ao ponto",
    text: "Abra e veja a sobra do mês e o próximo vencimento.",
  },
];

const FAQS = [
  {
    q: "Preciso conectar minha conta do banco?",
    a: "Não. O MyFinzy nunca pede CPF, RG ou outro documento de identidade, dados bancários, número de cartão, senha do banco ou acesso à sua conta. Você só digita os valores que quiser acompanhar: contas, faturas, metas e investimentos.",
  },
  {
    q: "Funciona no celular?",
    a: "Sim. O MyFinzy abre pelo navegador e pode ser adicionado à tela inicial, funcionando como um aplicativo em tela cheia, sem baixar de loja. Também funciona no computador.",
  },
  {
    q: "Outra pessoa consegue ver minhas finanças?",
    a: "Não. Cada pessoa cria a própria conta com e-mail e senha e enxerga apenas as próprias informações. Nos espaços compartilhados, os participantes veem só os itens daquele espaço.",
  },
  {
    q: "Quem vê os dados de um espaço compartilhado?",
    a: "Só quem participa daquele espaço, entrando pelo código de convite. O espaço é uma área separada, fora do Balanço: suas contas, cartões e receitas pessoais continuam privados e ninguém vê.",
  },
  {
    q: "Preciso usar o app de mercado?",
    a: "Não, a integração é opcional. Se conectar, o total da lista entra sozinho nos gastos variáveis; se não quiser, é só lançar o valor do mercado manualmente, como qualquer gasto do dia a dia.",
  },
  {
    q: "O que é o Posso comprar isso?",
    a: "É o simulador de compra do MyFinzy. Antes de parcelar, você informa o valor e as parcelas e ele cruza suas receitas, contas, faturas e parcelas já cadastradas para responder se cabe, qual mês fica mais apertado e se vale esperar uma parcela atual terminar. Na página inicial dá para testar uma estimativa rápida sem cadastro.",
  },
  {
    q: "Como começo?",
    a: "Abra o app, crie sua conta com e-mail e senha e cadastre suas receitas, contas e cartões. Em minutos você já vê a sobra do seu mês.",
  },
];

function SectionHeading({
  eyebrow,
  title,
  text,
  dark = false,
}: {
  eyebrow: string;
  title: React.ReactNode;
  text?: string;
  dark?: boolean;
}) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <p
        className={`lp-eyebrow font-display text-xs font-extrabold uppercase tracking-[0.22em] ${dark ? "lp-eyebrow-dark" : ""}`}
        style={{ color: dark ? "#2dd4bf" : "var(--teal)" }}
      >
        {eyebrow}
      </p>
      <h2
        className="lp-title font-display mt-5 text-4xl font-extrabold leading-[1.05] sm:text-5xl"
        style={dark ? { color: "#f4f1ea" } : undefined}
      >
        {title}
      </h2>
      {text ? (
        <p className="mt-4 text-base leading-relaxed sm:text-lg" style={{ color: dark ? "#9aa0ab" : "var(--dim)" }}>
          {text}
        </p>
      ) : null}
    </div>
  );
}

export default function LandingPage() {
  return (
    <main className="lp-page overflow-x-clip" style={{ background: "var(--bg)", color: "var(--text)" }}>
      <style>{`
        .lp-title{letter-spacing:-0.035em;text-wrap:balance}
        .lp-eyebrow{display:inline-flex;align-items:center;gap:.5rem;border:1px solid color-mix(in srgb,var(--teal) 35%,transparent);background:color-mix(in srgb,var(--teal) 10%,transparent);border-radius:999px;padding:.45rem 1rem}
        .lp-eyebrow-dark{border-color:rgba(45,212,191,.35);background:rgba(45,212,191,.08)}
        .lp-card{position:relative;box-shadow:0 26px 50px -30px rgba(27,29,33,.55),0 12px 28px -22px rgba(232,93,4,.35);transition:transform .35s cubic-bezier(.22,1,.36,1),box-shadow .35s,border-color .35s}
        .lp-card::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1.5px;background:linear-gradient(140deg,rgba(255,122,26,.85),rgba(255,122,26,.12) 38%,rgba(45,212,191,.12) 62%,rgba(45,212,191,.8));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;opacity:.55;transition:opacity .35s;pointer-events:none}
        .lp-card:hover{transform:translateY(-6px)}
        .lp-card:hover::before{opacity:1}
        .lp-icon{background:linear-gradient(140deg,#ff7a1a,#e85d04);color:#fff!important;box-shadow:0 14px 28px -12px rgba(232,93,4,.65)}
        .lp-icon-teal{background:linear-gradient(140deg,#2dd4bf,#0d9488);color:#fff!important;box-shadow:0 14px 28px -12px rgba(13,148,136,.65)}
        .lp-btn{position:relative;overflow:hidden}
        .lp-btn::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.4) 50%,transparent 70%);transform:translateX(-120%);animation:lp-shine 3.6s ease-in-out infinite}
        @keyframes lp-shine{0%,55%{transform:translateX(-120%)}85%,100%{transform:translateX(120%)}}
        .lp-rise{animation:lp-rise .8s cubic-bezier(.22,1,.36,1) both}
        .lp-rise-1{animation-delay:.08s}.lp-rise-2{animation-delay:.16s}.lp-rise-3{animation-delay:.24s}.lp-rise-4{animation-delay:.34s}
        @keyframes lp-rise{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}
        .lp-orbit{background:conic-gradient(from 210deg,transparent 0deg,rgba(255,122,26,.6) 70deg,transparent 150deg,rgba(45,212,191,.55) 230deg,transparent 320deg);filter:blur(30px);animation:lp-spin 14s linear infinite}
        @keyframes lp-spin{to{transform:rotate(360deg)}}
        .lp-pulse{animation:lp-pulse 5s ease-in-out infinite}
        @keyframes lp-pulse{0%,100%{opacity:.55;transform:scale(1)}50%{opacity:.95;transform:scale(1.12)}}
        .lp-marquee{display:flex;gap:3rem;width:max-content;animation:lp-scroll 30s linear infinite}
        .lp-marquee:hover{animation-play-state:paused}
        @keyframes lp-scroll{to{transform:translateX(-50%)}}
        .lp-float{animation:lp-float 5s ease-in-out infinite}
        .lp-float-late{animation:lp-float 6s ease-in-out 1.2s infinite}
        @keyframes lp-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
        .lp-glass{background:linear-gradient(145deg,rgba(38,42,50,.88),rgba(22,25,31,.82));border:1px solid rgba(255,255,255,.22);backdrop-filter:blur(16px);box-shadow:0 28px 55px -20px rgba(0,0,0,.8),0 10px 30px -18px rgba(255,122,26,.55),inset 0 1px 0 rgba(255,255,255,.16)}
        .lp-page [id]{scroll-margin-top:96px}
        .lp-nav{color:#f4f1ea;border:1px solid rgba(255,255,255,.3);background:linear-gradient(145deg,rgba(44,49,59,.95),rgba(18,20,25,.95));backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4);border-radius:999px;padding:.55rem .55rem .55rem 1rem;box-shadow:0 24px 50px -20px rgba(0,0,0,.9),0 10px 32px -18px rgba(255,122,26,.65),inset 0 1px 0 rgba(255,255,255,.22)}
        @media (max-width:639px){
          .lp-card::before{opacity:.9}
          .lp-card{box-shadow:0 28px 52px -28px rgba(27,29,33,.6),0 14px 32px -20px rgba(232,93,4,.45)}
        }
        @media (prefers-reduced-motion:reduce){.lp-marquee,.lp-float,.lp-float-late,.lp-btn::after,.lp-rise,.lp-orbit,.lp-pulse{animation:none}}
      `}</style>

      {/* Navbar fora da seção do hero, filha direta da página: assim o
          sticky acompanha a rolagem inteira, até o fim. Dentro do hero
          ela parava no fim da primeira seção. A margem negativa puxa o
          hero escuro para trás dela, sem faixa branca no topo. */}
      <div className="sticky top-2.5 z-40 mx-auto -mb-16 w-full max-w-7xl px-5 sm:top-3.5">
        <header className="lp-nav flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <Logo size={40} />
            <span className="font-display whitespace-nowrap text-lg font-extrabold text-[#f4f1ea] max-[379px]:hidden sm:text-xl">MyFinzy</span>
          </div>
          <nav className="hidden items-center gap-5 whitespace-nowrap text-sm font-semibold text-[#c9cdd6] lg:flex xl:gap-7">
            <a href="#posso-comprar" className="transition hover:text-white">
              Posso comprar?
            </a>
            <a href="#telas" className="transition hover:text-white">
              O app
            </a>
            <a href="#mercado" className="transition hover:text-white">
              Mercado
            </a>
            <a href="#espacos" className="transition hover:text-white">
              Espaços
            </a>
            <a href="#desktop" className="hidden transition hover:text-white xl:block">
              No computador
            </a>
            <a href="#funcionalidades" className="transition hover:text-white">
              Funcionalidades
            </a>
            <a href="/planos" className="transition hover:text-white">
              Planos
            </a>
            <a href="#como-funciona" className="hidden transition hover:text-white min-[1400px]:block">
              Como funciona
            </a>
            <a href="#duvidas" className="transition hover:text-white">
              Dúvidas
            </a>
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <a
              href={APP_URL}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-gradient-to-r from-[#ff7a1a] to-[#e85d04] px-3 py-2 text-xs font-semibold text-white shadow-[0_8px_20px_-8px_rgba(255,122,26,0.75)] transition hover:brightness-110 sm:px-4 sm:text-[13px]"
            >
              Abrir o app
              <IconDeviceMobile size={15} stroke={2.2} className="shrink-0 lg:hidden" aria-hidden="true" />
              <IconDeviceLaptop size={16} stroke={2.2} className="hidden shrink-0 lg:block" aria-hidden="true" />
            </a>
            <MobileMenu
              links={[
                { label: "Posso comprar isso?", href: "#posso-comprar" },
                { label: "O app", href: "#telas" },
                { label: "Mercado", href: "#mercado" },
                { label: "Espaços", href: "#espacos" },
                { label: "No computador", href: "#desktop" },
                { label: "Funcionalidades", href: "#funcionalidades" },
                { label: "Planos", href: "/planos" },
                { label: "Como funciona", href: "#como-funciona" },
                { label: "Dúvidas", href: "#duvidas" },
              ]}
            />
          </div>
        </header>
      </div>

      {/* Hero */}
      <section
        className="relative text-[#f4f1ea]"
        style={{
          background:
            "radial-gradient(900px 520px at 88% -10%, rgba(255,122,26,0.34), transparent 62%), radial-gradient(760px 520px at -12% 108%, rgba(45,212,191,0.22), transparent 60%), linear-gradient(160deg, #171a20 0%, #101215 58%, #0c0e11 100%)",
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(244,241,234,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(244,241,234,0.5) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            maskImage: "radial-gradient(ellipse 90% 70% at 50% 0%, black, transparent)",
            WebkitMaskImage: "radial-gradient(ellipse 90% 70% at 50% 0%, black, transparent)",
          }}
        />
        {/* Glows reforçados no mobile, onde o hero precisa se impor sem hover */}
        <div aria-hidden="true" className="lp-pulse pointer-events-none absolute -right-24 top-24 h-72 w-72 rounded-full bg-[#ff7a1a]/35 blur-3xl lg:hidden" />
        <div aria-hidden="true" className="lp-pulse pointer-events-none absolute -left-28 top-[46%] h-72 w-72 rounded-full bg-[#2dd4bf]/25 blur-3xl lg:hidden" style={{ animationDelay: "1.6s" }} />
        <div className="relative mx-auto w-full max-w-7xl px-5">
          <div className="grid items-center gap-14 pb-20 pt-[108px] lg:grid-cols-[1.05fr_0.95fr] lg:pb-28 lg:pt-[132px]">
            <div className="text-center lg:text-left">
              <p className="lp-rise inline-flex items-center gap-2 rounded-full border border-[#2dd4bf]/50 bg-[#0c2b28]/85 px-4 py-2 text-xs font-bold text-[#5eead4] shadow-[0_12px_32px_-14px_rgba(45,212,191,0.8)] sm:text-sm">
                <IconSparkles size={16} /> 7 dias de Premium grátis, sem cartão
              </p>
              <h1 className="lp-rise lp-rise-1 font-display mx-auto mt-6 max-w-2xl lp-title text-[2.35rem] font-extrabold leading-[1.04] drop-shadow-[0_18px_36px_rgba(0,0,0,0.45)] sm:text-6xl sm:leading-[1.0] lg:mx-0 lg:text-[4.6rem]">
                <span className="block lg:inline">Descubra para onde</span>{" "}
                <span className="block lg:inline">seu dinheiro vai</span>{" "}
                <span className="block bg-gradient-to-r from-[#ff7a1a] via-[#ffb27a] to-[#2dd4bf] bg-clip-text text-transparent lg:inline">
                  e quanto sobra.
                </span>
              </h1>
              <p className="lp-rise lp-rise-2 mx-auto mt-6 max-w-xl text-lg leading-relaxed text-[#c9cdd6] lg:mx-0">
                Contas fixas e variáveis, cartões, metas e investimentos num só lugar, com espaços
                compartilhados para planejar em grupo. O MyFinzy mostra quanto entra, quanto sai, onde você
                mais gasta e quanto você guarda.
              </p>
              <div className="lp-rise lp-rise-3 mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
                <a
                  href={REGISTER_URL}
                  className="lp-btn font-display inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff7a1a] to-[#e85d04] px-8 py-4 text-base font-extrabold text-white shadow-[0_20px_40px_-14px_rgba(255,122,26,0.85)] transition hover:-translate-y-0.5 hover:shadow-[0_26px_46px_-14px_rgba(255,122,26,0.9)] sm:w-auto"
                >
                  Começar agora <IconArrowRight size={19} />
                </a>
                <a
                  href="#telas"
                  className="font-display inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-white/5 px-8 py-4 text-base font-bold text-white backdrop-blur transition hover:bg-white/10 sm:w-auto"
                >
                  Ver o app por dentro
                </a>
              </div>
              <ul className="mt-9 flex flex-col items-center gap-x-7 gap-y-2.5 text-sm font-medium text-[#c9cdd6] sm:flex-row sm:flex-wrap sm:justify-center lg:justify-start">
                {[
                  "Conta com e-mail e senha em menos de 1 minuto",
                  "Suas finanças só na sua conta",
                  "Celular e computador",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0d9488] text-white">
                      <IconCheck size={12} stroke={3.5} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Um único celular com print real, contido na própria coluna.
                A largura máxima fica no contêiner (não no PhoneShot, que é
                w-full), para nunca invadir a coluna do texto. */}
            <div className="lp-rise lp-rise-4 relative mx-auto w-full max-w-[292px] sm:max-w-[320px]">
              <div
                aria-hidden="true"
                className="lp-orbit absolute left-1/2 top-1/2 h-[340px] w-[340px] max-w-[115%] rounded-full opacity-80"
                style={{ translate: "-50% -50%" }}
              />
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 h-[300px] w-[300px] max-w-full -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff7a1a]/30 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-3 bottom-2 top-5 rotate-3 rounded-[2.2rem] border border-[#2dd4bf]/35 bg-gradient-to-br from-[#ff7a1a]/15 to-[#2dd4bf]/15"
              />
              <div className="relative">
                <div className="lp-float lp-glass absolute -left-4 top-14 z-10 rounded-2xl px-3.5 py-2.5 sm:-left-16 sm:top-16 sm:px-4 sm:py-3" aria-hidden="true">
                  <p className="whitespace-nowrap text-[11px] font-semibold text-[#9aa0ab]">Sobra prevista</p>
                  <p className="font-display whitespace-nowrap text-base font-extrabold text-[#2dd4bf] sm:text-lg">R$ 1.350,00</p>
                </div>
                <div className="lp-float-late lp-glass absolute -right-3 bottom-20 z-10 flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 sm:-right-14 sm:bottom-24 sm:px-4 sm:py-3" aria-hidden="true">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2dd4bf] to-[#0d9488] text-white shadow-[0_10px_22px_-10px_rgba(13,148,136,0.9)]"><IconShoppingCart size={16} /></span>
                  <span>
                    <span className="block whitespace-nowrap text-[11px] font-semibold text-[#9aa0ab]">Mercado conectado</span>
                    <span className="font-display block whitespace-nowrap text-[13px] font-extrabold sm:text-sm">Total atualizado sozinho</span>
                  </span>
                </div>
                <PhoneShot
                  src="/landing/mobile-balanco.svg"
                  alt="Tela de Balanço do MyFinzy no celular, com a sobra prevista do mês"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Faixa de benefícios */}
      <section className="bg-gradient-to-r from-[#e85d04] via-[#ff7a1a] to-[#0d9488] text-white">
        <div className="overflow-hidden py-4" aria-label="Principais recursos">
          <div className="lp-marquee px-5">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex gap-12" aria-hidden={copy === 1}>
                {["Posso comprar isso?", "Fixas e variáveis", "Onde você mais gasta", "Cartões editáveis", "App de mercado integrado", "Espaços compartilhados", "Metas e investimentos", "PDF completo"].map(
                  (item) => (
                    <span key={item} className="font-display flex items-center gap-2 whitespace-nowrap text-sm font-bold">
                      <IconCheck size={16} stroke={3} /> {item}
                    </span>
                  ),
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Posso comprar isso? */}
      <section
        id="posso-comprar"
        className="relative overflow-hidden py-24 text-[#f4f1ea] sm:py-28"
        style={{
          background:
            "radial-gradient(860px 500px at 92% -8%, rgba(255,122,26,0.3), transparent 62%), radial-gradient(760px 500px at -10% 108%, rgba(45,212,191,0.22), transparent 60%), linear-gradient(160deg, #171a20 0%, #101215 58%, #0c0e11 100%)",
        }}
      >
        <div aria-hidden="true" className="lp-pulse pointer-events-none absolute -right-24 top-20 h-72 w-72 rounded-full bg-[#ff7a1a]/25 blur-3xl" />
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-5 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16">
          <div className="text-center lg:text-left">
            <p className="lp-eyebrow lp-eyebrow-dark font-display text-xs font-extrabold uppercase tracking-[0.22em]" style={{ color: "#2dd4bf" }}>
              Novidade no MyFinzy
            </p>
            <h2 className="lp-title font-display mt-5 text-4xl font-extrabold leading-[1.05] sm:text-5xl">
              Na loja, antes de passar o cartão, pergunte:{" "}
              <span className="bg-gradient-to-r from-[#ff7a1a] via-[#ffb27a] to-[#2dd4bf] bg-clip-text text-transparent">
                posso comprar isso?
              </span>
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-[#c9cdd6] lg:mx-0">
              O MyFinzy cruza suas receitas, contas, faturas e parcelas já cadastradas e responde na hora,
              em linguagem simples: cabe tranquilo, aperta em tal mês ou não cabe assim.
            </p>
            <ul className="mx-auto mt-8 max-w-xl space-y-3.5 text-left lg:mx-0">
              {[
                "Veja quanto sobra em cada mês, com o mês mais apertado em destaque",
                "Descubra se vale esperar uma parcela atual terminar e quanto ela libera",
                "Comprou de verdade? Um toque cadastra o parcelamento no seu cartão",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 font-medium leading-relaxed text-[#e7e4dc]">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0d9488] text-white">
                    <IconCheck size={12} stroke={3.5} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-7 text-sm font-semibold text-[#9aa0ab]">
              Botão em destaque no Balanço e em Cartões, no celular e no computador.
            </p>
          </div>
          <LandingPurchaseDemo />
        </div>
      </section>

      {/* Dores que ele resolve */}
      <section className="mx-auto w-full max-w-7xl px-5 py-24 sm:py-28">
        <SectionHeading
          eyebrow="Você se reconhece?"
          title="Chega de fechar o mês no escuro"
          text="Se o dinheiro some e você não sabe para onde foi, o problema não é você: é falta de uma visão clara do mês."
        />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {PAINS.map(({ icon: Icon, title, text }) => (
            <article
              key={title}
              className="lp-card rounded-[1.8rem] border p-7 shadow-[0_18px_40px_-28px_rgba(27,29,33,0.45)] hover:shadow-[0_32px_55px_-26px_rgba(27,29,33,0.55)]"
              style={{ background: "var(--surface)", borderColor: "var(--border)" }}
            >
              <span className="lp-icon inline-flex h-[52px] w-[52px] items-center justify-center rounded-2xl">
                <Icon size={26} />
              </span>
              <h3 className="font-display mt-5 text-xl font-extrabold leading-snug">{title}</h3>
              <p className="mt-2.5 leading-relaxed" style={{ color: "var(--dim)" }}>
                {text}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Telas do sistema */}
      <section
        id="telas"
        className="relative py-24 sm:py-28"
        style={{
          background:
            "radial-gradient(820px 460px at 92% 0%, rgba(255,122,26,0.16), transparent 60%), radial-gradient(720px 460px at 0% 100%, rgba(45,212,191,0.16), transparent 60%), var(--surface)",
        }}
      >
        <div className="mx-auto w-full max-w-7xl px-5">
          <SectionHeading
            eyebrow="O aplicativo"
            title="Veja o MyFinzy por dentro"
            text="Telas pensadas para o celular: valores grandes, nada quebrado, nada escondido em menu complicado."
          />
          <div className="mt-14 grid grid-cols-2 justify-items-center gap-x-5 gap-y-12 md:grid-cols-3 xl:grid-cols-5">
            {MOBILE_SHOTS.map((shot) => (
              <PhoneShot key={shot.src} {...shot} className="max-w-[230px]" />
            ))}
          </div>
          <p className="mt-12 text-center text-xs" style={{ color: "var(--dim)" }}>
            Telas reais do aplicativo, com dados de uma conta de teste.
          </p>
        </div>
      </section>


      {/* Integração com o app de mercado */}
      <section id="mercado" className="mx-auto w-full max-w-7xl px-5 py-24 sm:py-28">
        <SectionHeading
          eyebrow="Novidade · opcional"
          title="O mercado entra sozinho nos seus gastos"
          text="Use nosso app de lista de compras e conecte ao MyFinzy: o total da lista vira gasto variável automaticamente e se atualiza sem duplicar, somando no Balanço."
        />
        <ul className="mx-auto mt-8 flex max-w-4xl flex-col items-center gap-x-8 gap-y-3 sm:flex-row sm:flex-wrap sm:justify-center">
          {[
            "Código gerado uma vez só",
            "Total sempre atualizado nos variáveis",
            "Não quer conectar? Lance manualmente",
          ].map((item) => (
            <li key={item} className="flex items-center gap-2.5 font-medium">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0d9488] text-white">
                <IconCheck size={12} stroke={3.5} />
              </span>
              {item}
            </li>
          ))}
        </ul>
        {/* Fluxo em 4 telas: lista, preço, conectar e os apps já conectados. */}
        <div className="mt-14 grid grid-cols-2 justify-items-center gap-x-5 gap-y-12 lg:grid-cols-4">
          {MARKET_SHOTS.map((shot) => (
            <PhoneShot key={shot.src} {...shot} className="max-w-[250px]" />
          ))}
        </div>
        <p className="mt-12 text-center text-xs" style={{ color: "var(--dim)" }}>
          Telas reais do app de mercado e do MyFinzy conectados, com dados de uma conta de teste.
        </p>
        <div className="mt-7 flex justify-center">
          <a
            href={MARKET_URL}
            className="font-display inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-r from-[#0d9488] to-[#14b8a6] px-6 py-3.5 text-sm font-extrabold text-white shadow-[0_18px_36px_-14px_rgba(13,148,136,0.85)] transition hover:-translate-y-0.5 hover:shadow-[0_24px_42px_-14px_rgba(13,148,136,0.9)] sm:px-7 sm:text-base"
          >
            <IconShoppingCart size={19} className="shrink-0" />
            Abrir o app de mercado
          </a>
        </div>
      </section>

      {/* Espaços compartilhados */}
      <section
        id="espacos"
        className="relative py-24 sm:py-28"
        style={{
          background:
            "radial-gradient(820px 460px at 8% 0%, rgba(45,212,191,0.16), transparent 60%), radial-gradient(720px 460px at 100% 100%, rgba(255,122,26,0.16), transparent 60%), var(--surface)",
        }}
      >
        <div className="mx-auto w-full max-w-7xl px-5">
          <SectionHeading
            eyebrow="Novidade · planejamento em grupo"
            title="Espaços compartilhados para planejar juntos"
            text="Casal, família ou amigos planejando casamento, viagem, reforma ou festa: itens, orçamentos, poupança e tarefas num espaço só do grupo, em área separada, fora do Balanço, sem misturar com suas finanças pessoais."
          />
          <ul className="mx-auto mt-8 flex max-w-5xl flex-col items-center gap-x-8 gap-y-3 sm:flex-row sm:flex-wrap sm:justify-center">
            {[
              "Convite por código",
              "Orçamentos comparados e escolhidos",
              "Poupança com quanto cada um guardou",
              "Tarefas com responsável e prazo",
              "Data alvo com quanto guardar por mês",
              "Finanças pessoais sempre privadas",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5 font-medium">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0d9488] text-white">
                  <IconCheck size={12} stroke={3.5} />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-14 grid grid-cols-2 justify-items-center gap-x-5 gap-y-12 lg:grid-cols-4">
            {SPACE_SHOTS.map((shot) => (
              <PhoneShot key={shot.src} {...shot} className="max-w-[250px]" />
            ))}
            {/* Card final na mesma proporção dos celulares da grade (sem esticar
                até a altura da legenda) e botão sempre em uma linha só. */}
            <div className="flex aspect-[520/1005] w-full max-w-[250px] flex-col items-center justify-center self-start rounded-[1.9rem] bg-gradient-to-br from-[#ff7a1a] to-[#0d9488] p-3.5 text-center text-white shadow-[0_30px_60px_-25px_rgba(0,0,0,0.55)] sm:p-5 lg:p-7">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 lg:h-14 lg:w-14">
                <IconUsers size={28} />
              </span>
              <p className="font-display mt-4 text-base font-extrabold leading-snug lg:mt-5 lg:text-xl">
                Pronto para planejar juntos?
              </p>
              <p className="mt-2.5 text-xs leading-relaxed text-white/90 lg:text-sm">
                Crie seu espaço, convide quem vai participar e comecem a juntar.
              </p>
              <a
                href={REGISTER_URL}
                className="font-display mt-5 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-white px-2.5 py-2.5 text-[10px] font-extrabold text-[#c24e02] transition hover:-translate-y-0.5 sm:gap-2 sm:px-5 sm:py-3 sm:text-sm lg:mt-6"
              >
                Criar meu espaço <IconArrowRight size={16} className="shrink-0" />
              </a>
            </div>
          </div>
          <p className="mt-12 text-center text-xs" style={{ color: "var(--dim)" }}>
            Telas reais dos Espaços Compartilhados, com dados de uma conta de teste.
          </p>
        </div>
      </section>

      {/* Telas desktop */}
      <section
        id="desktop"
        className="relative py-24 sm:py-28 text-[#f4f1ea]"
        style={{
          background:
            "radial-gradient(900px 520px at 92% -10%, rgba(255,122,26,0.26), transparent 62%), radial-gradient(760px 520px at -12% 108%, rgba(45,212,191,0.18), transparent 60%), linear-gradient(160deg, #171a20 0%, #101215 58%, #0c0e11 100%)",
        }}
      >
        <div className="mx-auto w-full max-w-7xl px-5">
          <SectionHeading
            dark
            eyebrow="Também no computador"
            title="Versão desktop completa"
            text="No computador, o MyFinzy vira um sistema de verdade: menu lateral, tela cheia e todas as suas finanças distribuídas com espaço de sobra."
          />
          <p className="mt-6 flex items-center justify-center gap-2 text-center text-sm font-semibold text-[#5eead4]">
            <IconDeviceDesktop size={18} /> Mesma conta, mesmos dados no celular e no computador
          </p>
          <div className="mx-auto mt-12 max-w-5xl">
            <DesktopShot
              src="/landing/desktop-balanco.svg"
              title="Balanço do mês"
              caption="A sobra prevista, quanto entra, quanto sai, quanto você guarda e onde você mais gasta."
              alt="Tela de Balanço do MyFinzy no computador, com a sobra prevista do mês e onde você mais gasta"
            />
          </div>
          <div className="mt-14 grid gap-x-8 gap-y-12 md:grid-cols-2">
            {DESKTOP_SHOTS.map((shot, i) => (
              <DesktopShot
                key={shot.src}
                {...shot}
                // A última tela (Configurações) é vertical: centralizada e contida.
                className={i === DESKTOP_SHOTS.length - 1 ? "mx-auto w-full max-w-xl md:col-span-2" : ""}
              />
            ))}
          </div>
          <p className="mt-12 text-center text-xs text-[#9aa0ab]">
            Telas reais da versão desktop, com dados de uma conta de teste.
          </p>
        </div>
      </section>

      {/* Funcionalidades */}
      <section id="funcionalidades" className="mx-auto w-full max-w-7xl px-5 py-24 sm:py-28">
        <SectionHeading
          eyebrow="Funcionalidades"
          title="Tudo que ele faz por você"
          text="Do salário à fatura do cartão, do cofrinho à meta da viagem: o mês inteiro organizado num app só."
        />
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          <article className="lp-card relative overflow-hidden rounded-[1.8rem] bg-[#101215] p-8 text-[#f4f1ea] shadow-[0_28px_55px_-30px_rgba(16,18,21,0.8)] lg:col-span-2">
            <div
              aria-hidden="true"
              className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#ff7a1a]/30 blur-3xl"
            />
            <div className="relative grid items-center gap-8 sm:grid-cols-2">
              <div>
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#3a2413] text-[#ff7a1a]">
                  <IconChartBar size={24} />
                </span>
                <h3 className="font-display mt-5 text-2xl font-extrabold">Balanço do mês, sem conta de cabeça</h3>
                <p className="mt-3 leading-relaxed text-[#c9cdd6]">
                  Quanto entra, quanto sai e quanto você guarda, em caixinhas simples de entender, com a
                  porcentagem da renda já comprometida, o ranking de onde você mais gasta e os próximos vencimentos.
                </p>
              </div>
              <div className="rounded-3xl bg-[#1a1d22] p-5">
                <p className="text-xs text-[#9aa0ab]">Sobra prevista no mês</p>
                <p className="font-display mt-1 text-3xl font-extrabold">R$ 1.350,00</p>
                <div className="mt-5 flex h-24 items-end gap-2.5" aria-hidden="true">
                  {[38, 52, 44, 66, 58, 82, 74].map((height, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-t-lg"
                      style={{
                        height: `${height}%`,
                        background: i === 5 ? "#ff7a1a" : i === 6 ? "#2dd4bf" : "#2e323b",
                      }}
                    />
                  ))}
                </div>
                <p className="mt-3 text-xs text-[#9aa0ab]">Valores de exemplo</p>
              </div>
            </div>
          </article>

          <article
            className="lp-card rounded-[1.8rem] p-8 text-white shadow-[0_28px_55px_-30px_rgba(67,56,202,0.8)]"
            style={{ background: "linear-gradient(140deg, #7c3aed, #4338ca)" }}
          >
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
              <IconCreditCard size={24} />
            </span>
            <h3 className="font-display mt-5 text-2xl font-extrabold">Cartões e parcelamentos</h3>
            <p className="mt-3 leading-relaxed text-white/85">
              Cartões com cara de cartão de verdade, editáveis no nome, banco, cor e limite. Cada parcela
              cai sozinha na fatura do mês certo.
            </p>
            <div className="mt-6 space-y-2.5 text-sm font-semibold">
              <p className="flex items-center justify-between rounded-2xl bg-black/25 px-4 py-3">
                Celular <span>parcela 3 de 10</span>
              </p>
              <p className="flex items-center justify-between rounded-2xl bg-black/25 px-4 py-3">
                Geladeira <span>parcela 7 de 12</span>
              </p>
            </div>
          </article>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <article
              key={title}
              className="lp-card group h-full rounded-[1.8rem] border p-7 shadow-[0_18px_40px_-30px_rgba(27,29,33,0.45)] hover:shadow-[0_32px_55px_-26px_rgba(27,29,33,0.55)]"
              style={{ background: "var(--surface)", borderColor: "var(--border)" }}
            >
              <span className="lp-icon-teal inline-flex h-12 w-12 items-center justify-center rounded-2xl transition group-hover:scale-110 group-hover:-rotate-3">
                <Icon size={23} />
              </span>
              <h3 className="font-display mt-4 text-lg font-extrabold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--dim)" }}>
                {text}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Diferenciais */}
      <section
        className="relative py-24 sm:py-28 text-[#f4f1ea]"
        style={{
          background:
            "radial-gradient(820px 460px at 8% -10%, rgba(45,212,191,0.2), transparent 60%), radial-gradient(820px 460px at 96% 110%, rgba(255,122,26,0.24), transparent 60%), #101215",
        }}
      >
        <div className="mx-auto w-full max-w-7xl px-5">
          <SectionHeading
            dark
            eyebrow="Diferenciais"
            title="Por que o MyFinzy é diferente"
            text="Sem conectar no banco, sem telas complicadas e sem planilha abandonada no meio do mês."
          />
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {DIFFERENTIALS.map(({ icon: Icon, title, text }) => (
              <article
                key={title}
                className="lp-card rounded-[1.8rem] border border-white/10 bg-[#1a1d22]/90 p-7 hover:border-[#2dd4bf]/40"
              >
                <span className="lp-icon-teal inline-flex h-12 w-12 items-center justify-center rounded-2xl">
                  <Icon size={23} />
                </span>
                <h3 className="font-display mt-5 text-xl font-extrabold">{title}</h3>
                <p className="mt-2.5 leading-relaxed text-[#9aa0ab]">{text}</p>
              </article>
            ))}
          </div>

          {/* Como funciona */}
          <div id="como-funciona" className="mt-20">
            <SectionHeading dark eyebrow="Como funciona" title="Comece em 3 passos" />
            <div className="relative mx-auto mt-12 grid max-w-5xl gap-10 text-center sm:grid-cols-3 sm:gap-6">
              <div
                aria-hidden="true"
                className="absolute left-[18%] right-[18%] top-7 hidden border-t-2 border-dashed border-white/20 sm:block"
              />
              {[
                ["1", "Crie sua conta", "E-mail e senha, sem burocracia e sem conectar no banco."],
                ["2", "Informe seu mês", "Receitas, contas e cartões que você já conhece."],
                ["3", "Acompanhe a sobra", "Veja o balanço e os vencimentos num relance, todo dia."],
              ].map(([step, title, text]) => (
                <div key={step} className="relative">
                  <span className="font-display inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#ff7a1a] to-[#e85d04] text-xl font-extrabold text-white shadow-[0_16px_34px_-12px_rgba(255,122,26,0.9)] ring-8 ring-[#101215]">
                    {step}
                  </span>
                  <h3 className="font-display mt-4 text-lg font-extrabold">{title}</h3>
                  <p className="mx-auto mt-1.5 max-w-xs text-sm leading-relaxed text-[#9aa0ab]">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Privacidade e LGPD */}
      <section id="privacidade-lgpd" className="mx-auto w-full max-w-7xl px-5 pt-24 sm:pt-28">
        <div
          className="relative overflow-hidden rounded-[2rem] border p-6 shadow-[0_28px_55px_-38px_rgba(13,148,136,0.65)] sm:p-9 lg:p-11"
          style={{
            background:
              "radial-gradient(620px 360px at 100% 0%, color-mix(in srgb, var(--teal) 18%, transparent), transparent 62%), var(--surface)",
            borderColor: "var(--border)",
          }}
        >
          <div className="relative">
            <div className="lg:flex lg:items-end lg:justify-between lg:gap-10">
              <div className="max-w-2xl">
              <p
                className="inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-extrabold uppercase tracking-[0.16em]"
                style={{ background: "var(--teal-soft)", color: "var(--teal)" }}
              >
                <IconShieldCheck size={16} /> Privacidade e LGPD
              </p>
              <h2 className="font-display mt-5 text-3xl font-extrabold leading-tight sm:text-4xl">
                Seus dados, sob seu controle
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed sm:text-lg" style={{ color: "var(--dim)" }}>
                O MyFinzy foi feito para organizar os valores que você informa, sem pedir documentos
                pessoais nem acesso ao seu banco.
              </p>
              </div>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:mt-0 lg:shrink-0">
                <a
                  href="/privacidade"
                  className="font-display inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold text-white transition hover:-translate-y-0.5"
                  style={{ background: "var(--teal)" }}
                >
                  <IconShieldCheck size={17} /> Política de Privacidade
                </a>
                <a
                  href="/termos"
                  className="font-display inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border px-5 py-3 text-sm font-extrabold transition hover:-translate-y-0.5"
                  style={{ borderColor: "var(--border)", color: "var(--text)", background: "var(--bg)" }}
                >
                  Termos de Uso <IconArrowRight size={16} />
                </a>
              </div>
            </div>

            <ul className="mt-9 grid gap-4 md:grid-cols-3">
              {[
                {
                  icon: IconLock,
                  title: "Sem documentos ou banco",
                  text: "Nada de CPF, identidade, dados bancários ou senha do banco.",
                },
                {
                  icon: IconWallet,
                  title: "Só valores digitados",
                  text: "Contas, faturas e metas: só os valores que você informa.",
                },
                {
                  icon: IconUserCheck,
                  title: "Conta só sua",
                  text: "Cada conta vê só os próprios dados. Espaços, só o do grupo.",
                },
              ].map(({ icon: Icon, title, text }) => (
                <li
                  key={title}
                  className="lp-card rounded-3xl border p-5"
                  style={{ background: "var(--bg)", borderColor: "var(--border)" }}
                >
                  <span
                    className="inline-flex h-11 w-11 items-center justify-center rounded-2xl"
                    style={{ background: "var(--teal-soft)", color: "var(--teal)" }}
                  >
                    <Icon size={21} />
                  </span>
                  <h3 className="font-display mt-4 whitespace-nowrap text-base font-extrabold leading-snug sm:text-lg">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--dim)" }}>
                    {text}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Dúvidas frequentes */}
      <section id="duvidas" className="mx-auto w-full max-w-4xl px-5 py-24 sm:py-28">
        <SectionHeading eyebrow="Dúvidas frequentes" title="Perguntas de quem está chegando" />
        <div className="mt-10 space-y-3.5">
          {FAQS.map(({ q, a }) => (
            <details
              key={q}
              className="lp-card group rounded-3xl border px-6 py-5 shadow-[0_14px_34px_-28px_rgba(27,29,33,0.5)]"
              style={{ background: "var(--surface)", borderColor: "var(--border)" }}
            >
              <summary className="font-display flex cursor-pointer list-none items-center justify-between gap-4 text-base font-bold [&::-webkit-details-marker]:hidden">
                {q}
                <IconChevronDown size={20} className="shrink-0 transition group-open:rotate-180" style={{ color: "var(--accent)" }} />
              </summary>
              <p className="mt-3 leading-relaxed" style={{ color: "var(--dim)" }}>
                {a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Chamada final */}
      <section className="mx-auto w-full max-w-7xl px-5 pb-24 sm:pb-28">
        <div
          className="relative overflow-hidden rounded-[2.5rem] px-6 py-16 text-center text-white shadow-[0_40px_80px_-35px_rgba(232,93,4,0.75)] sm:px-12"
          style={{
            background:
              "radial-gradient(640px 340px at 88% -20%, rgba(45,212,191,0.45), transparent 60%), linear-gradient(135deg, #ff7a1a 0%, #e85d04 55%, #c24e02 100%)",
          }}
        >
          <div className="relative">
            <div className="flex justify-center">
              <span className="rounded-[1.4rem] bg-white/15 p-2.5 backdrop-blur">
                <Logo size={52} />
              </span>
            </div>
            <h2 className="lp-title font-display mx-auto mt-6 max-w-2xl text-4xl font-extrabold leading-[1.05] sm:text-5xl">
              Comece hoje a enxergar para onde seu dinheiro vai
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-white/90">
              Crie sua conta, cadastre suas contas e cartões e veja a sobra do seu mês em minutos.
            </p>
            <a
              href={REGISTER_URL}
              className="lp-btn font-display mt-9 inline-flex items-center gap-2 rounded-full bg-white px-9 py-4 text-base font-extrabold text-[#c24e02] shadow-2xl transition hover:-translate-y-0.5"
            >
              Abrir o MyFinzy <IconArrowRight size={19} />
            </a>
            <p className="mt-5 text-sm font-semibold text-white/85">
              7 dias de Premium grátis, sem cartão · app.myfinzy.com.br
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t px-5 py-10 text-center" style={{ borderColor: "var(--border)", color: "var(--dim)" }}>
        <div className="flex items-center justify-center gap-2">
          <Logo size={26} />
          <span className="font-display text-lg font-extrabold" style={{ color: "var(--text)" }}>
            MyFinzy
          </span>
        </div>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed">
          Suas contas, cartões, metas, investimentos e espaços compartilhados num só lugar, sem complicação.
        </p>
        <p className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-sm font-semibold">
          <a href="/planos" className="inline-flex min-h-[40px] items-center underline-offset-4 hover:underline" style={{ color: "var(--accent)" }}>Planos</a>
          <a href="/privacidade" className="inline-flex min-h-[40px] items-center underline-offset-4 hover:underline" style={{ color: "var(--accent)" }}>Política de Privacidade</a>
          <a href="/termos" className="inline-flex min-h-[40px] items-center underline-offset-4 hover:underline" style={{ color: "var(--accent)" }}>Termos de Uso</a>
        </p>
        <p className="mt-3 text-xs">Developer by Marcio Paranhos</p>
      </footer>
      <BackToTop />
    </main>
  );
}
