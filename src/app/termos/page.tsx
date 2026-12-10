import type { Metadata } from "next";
import LegalPage, { type LegalSection } from "@/components/LegalPage";
import { NO_DOCUMENTS_OR_BANK_DATA_TEXT, PAYMENT_PROVIDER_TEXT, PRIVACY_EMAIL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Termos de Uso — MyFinzy",
  description: "Regras de uso do MyFinzy, em português claro.",
};

const SECTIONS: LegalSection[] = [
  {
    title: "O que é o MyFinzy",
    paragraphs: [
      "O MyFinzy é um aplicativo de organização financeira pessoal desenvolvido por Marcio Paranhos. Ele ajuda você a registrar receitas, contas, cartões, metas, investimentos e planejamentos em grupo (Espaços), e a enxergar a sobra do seu mês.",
      "O MyFinzy não é um banco, não movimenta seu dinheiro, não se conecta às suas contas bancárias e não presta consultoria financeira. Todos os valores exibidos são os que você cadastra; confira sempre os dados antes de tomar decisões.",
    ],
  },
  {
    title: "Sem CPF, identidade ou dados bancários",
    paragraphs: [NO_DOCUMENTS_OR_BANK_DATA_TEXT, PAYMENT_PROVIDER_TEXT],
    bullets: [
      "Não pedimos CPF, RG ou qualquer documento de identidade;",
      "Não pedimos dados bancários, número de cartão nem senha do banco;",
      "Não pedimos acesso à sua conta bancária e não nos conectamos ao seu banco;",
      "Se alguém pedir isso em nome do MyFinzy, não informe: não é a gente.",
    ],
  },
  {
    title: "Sua conta",
    paragraphs: ["Para usar o MyFinzy você cria uma conta com nome, e-mail e senha. Ao criar a conta, você concorda com estes Termos e com a Política de Privacidade."],
    bullets: [
      "Você é responsável por manter sua senha em segredo e por tudo que acontece na sua conta;",
      "Use um e-mail válido, pois ele é usado para recuperar a senha;",
      "O serviço é para maiores de 18 anos;",
      "Você pode excluir sua conta a qualquer momento em Configurações → Privacidade.",
    ],
  },
  {
    title: "Planos gratuito e Premium",
    paragraphs: [
      "O MyFinzy oferece um plano gratuito e um plano Premium pago, com funcionalidades extras (como a integração automática com o app de mercado). Preço, período e forma de pagamento são mostrados antes da contratação, e o pagamento é feito no ambiente do provedor de pagamento — os dados exigidos para o pagamento são informados diretamente a ele, e o MyFinzy não recebe nem guarda número de cartão nem dados bancários seus.",
      "Ao término do Premium, seus dados já cadastrados não são apagados: você continua acessando sua conta no plano gratuito, podendo exportar ou excluir seus dados quando quiser.",
    ],
  },
  {
    title: "Espaços compartilhados",
    paragraphs: [
      "Nos Espaços, você planeja em grupo com quem convidar por código. Quem participa vê os itens, orçamentos, aportes, pagamentos e tarefas daquele Espaço — nunca as finanças pessoais dos outros participantes.",
      "Você é responsável pelo que registra num Espaço e por convidar apenas pessoas de confiança. O dono do Espaço pode remover participantes e excluir o Espaço.",
    ],
  },
  {
    title: "Integração com o app de mercado",
    paragraphs: [
      "A integração com o app de Lista de Compras é opcional. Ao conectar, o total da sua lista entra automaticamente nos seus gastos variáveis. Você pode desconectar quando quiser, nas Configurações ou revogando o código no app de mercado, e continuar lançando o valor manualmente.",
    ],
  },
  {
    title: "Uso aceitável",
    paragraphs: ["Ao usar o MyFinzy, você concorda em não:"],
    bullets: [
      "Tentar acessar contas ou dados de outras pessoas;",
      "Usar o serviço para fins ilegais ou para prejudicar terceiros;",
      "Tentar burlar limites de plano, segurança ou funcionamento do app;",
      "Copiar, revender ou explorar comercialmente o serviço sem autorização.",
    ],
  },
  {
    title: "Disponibilidade e limites",
    paragraphs: [
      "Trabalhamos para manter o MyFinzy disponível e seguro, mas o serviço é fornecido \"como está\": podem ocorrer interrupções para manutenção, falhas de fornecedores ou erros. Recomendamos exportar seus dados de tempos em tempos (Configurações → Privacidade → Exportar meus dados) como cópia de segurança.",
      "Na medida permitida pela lei, não nos responsabilizamos por decisões financeiras tomadas com base nos valores cadastrados por você ou por terceiros nos Espaços.",
    ],
  },
  {
    title: "Privacidade",
    paragraphs: [
      "O tratamento dos seus dados pessoais segue a nossa Política de Privacidade, conforme a LGPD. Lá você encontra o que coletamos, com quem compartilhamos e como exercer seus direitos de acesso, exportação e exclusão.",
    ],
  },
  {
    title: "Mudanças nestes Termos",
    paragraphs: [
      "Podemos atualizar estes Termos para refletir novas funcionalidades ou exigências legais. Mudanças relevantes serão avisadas no app ou por e-mail antes de valerem. Continuar usando o MyFinzy depois disso significa aceitar os novos Termos; se não concordar, você pode exportar seus dados e excluir a conta.",
    ],
  },
  {
    title: "Contato e lei aplicável",
    paragraphs: [
      `Dúvidas sobre estes Termos: ${PRIVACY_EMAIL}.`,
      "Estes Termos são regidos pela lei brasileira, incluindo o Código de Defesa do Consumidor e a LGPD.",
    ],
  },
];

export default function TermosPage() {
  return (
    <LegalPage
      eyebrow="Termos de Uso"
      title="Termos de Uso"
      intro="As regras do MyFinzy em português claro: o que o app faz, o que esperamos de você e o que você pode esperar da gente — sem pedir CPF, identidade ou dados bancários."
      sections={SECTIONS}
      otherHref="/privacidade"
      otherLabel="Política de Privacidade"
    />
  );
}
