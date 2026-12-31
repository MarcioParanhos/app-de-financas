import type { Metadata } from "next";
import LegalPage, { type LegalSection } from "@/components/LegalPage";
import { NO_DOCUMENTS_OR_BANK_DATA_TEXT, PAYMENT_PROVIDER_TEXT, PRIVACY_EMAIL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Política de Privacidade — MyFinzy",
  description: "Como o MyFinzy trata seus dados pessoais, em português claro, conforme a LGPD.",
};

const SECTIONS: LegalSection[] = [
  {
    title: "Quem somos e o que esta política explica",
    paragraphs: [
      "O MyFinzy é um aplicativo de organização financeira pessoal desenvolvido por Marcio Paranhos. Esta política explica, em português claro, quais dados pessoais coletamos, por que coletamos, com quem compartilhamos e quais são os seus direitos, conforme a Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018).",
      "O MyFinzy não se conecta ao seu banco. Os valores são os que você cadastra no app.",
    ],
  },
  {
    title: "O que nunca pedimos: sem CPF, identidade ou dados bancários",
    paragraphs: [NO_DOCUMENTS_OR_BANK_DATA_TEXT, PAYMENT_PROVIDER_TEXT],
    bullets: [
      "Não pedimos CPF, RG ou qualquer documento de identidade;",
      "Não pedimos dados bancários, número de cartão nem senha do banco;",
      "Não pedimos acesso à sua conta bancária e não nos conectamos ao seu banco;",
      "Se alguém pedir isso em nome do MyFinzy, não informe: não é a gente.",
    ],
  },
  {
    title: "Dados que coletamos",
    paragraphs: ["Coletamos apenas o necessário para o app funcionar:"],
    bullets: [
      "Cadastro: seu nome e seu e-mail. A senha nunca é guardada em texto claro — guardamos só uma versão protegida dela (hash).",
      "Dados financeiros que você cadastra: receitas, contas fixas e variáveis, cartões (nome, banco, limite, vencimento e valores de fatura, nunca o número do cartão), parcelamentos, metas e investimentos.",
      "Marcação de como a compra aconteceu (opcional): ao lançar um gasto variável ou uma compra parcelada, você pode indicar uma de cinco opções fechadas, necessidade, impulso, ansioso, recompensa ou planejada. Não há campo de texto livre sobre emoção. A marcação fica só na sua conta, não aparece nos Espaços, não é compartilhada com outros participantes, não é usada em anúncio e não entra na nota da Saúde financeira. Você pode remover a marcação editando o lançamento, e ela sai junto na exportação dos seus dados.",
      "Espaços compartilhados: nome do espaço, itens do planejamento, orçamentos, aportes, pagamentos e tarefas que você e os outros participantes registram. Seu nome aparece para os participantes do espaço.",
      "Integração com o app de mercado (opcional): se você conectar, guardamos o código de integração de forma criptografada, o nome da lista e o total sincronizado.",
      "Plano da conta: se sua conta é gratuita ou Premium e o registro da assinatura (sem dados do seu cartão de pagamento, que ficam com o provedor de pagamento).",
      "Dados técnicos mínimos: cookie de sessão para manter você conectado e preferência de tema salva no seu aparelho. Também medimos os acessos ao site, ao aplicativo e ao app de mercado de forma agregada e sem cookies, para saber quantas visitas cada um recebe e se o app foi aberto instalado ou pelo navegador, sem identificar você. Não usamos cookies de publicidade.",
    ],
  },
  {
    title: "Para que usamos seus dados",
    paragraphs: ["Usamos seus dados somente para:"],
    bullets: [
      "Criar e manter sua conta e mostrar suas finanças só para você;",
      "Calcular seu balanço, vencimentos, metas e relatórios (como o PDF do mês);",
      "Mostrar, só para você, os padrões entre as marcações de como a compra aconteceu e os seus gastos, na tela Como você gastou;",
      "Permitir o planejamento em grupo nos Espaços que você cria ou dos quais participa;",
      "Enviar e-mails necessários ao serviço, como o link de recuperação de senha;",
      "Administrar os planos gratuito e Premium e processar os pagamentos do Premium;",
      "Proteger o serviço contra abuso e cumprir obrigações legais.",
    ],
  },
  {
    title: "Base legal",
    paragraphs: [
      "Tratamos seus dados principalmente para executar o serviço que você contratou ao criar a conta (execução de contrato, art. 7º, V, da LGPD) e, quando aplicável, com o seu consentimento — por exemplo, ao conectar o app de mercado ou entrar num Espaço compartilhado — e para cumprir obrigações legais e proteger direitos (art. 7º, II e VI).",
    ],
  },
  {
    title: "Com quem compartilhamos",
    paragraphs: [
      "Não vendemos seus dados e não compartilhamos suas finanças com anunciantes. Para o app funcionar, usamos fornecedores que processam dados em nosso nome, só para as finalidades desta política:",
    ],
    bullets: [
      "Vercel — hospedagem do aplicativo e medição agregada de acessos ao site, ao aplicativo e ao app de mercado, sem cookies;",
      "Neon — banco de dados onde sua conta e seus lançamentos ficam guardados;",
      "Resend — envio de e-mails do serviço, como recuperação de senha;",
      "Provedor de pagamento — processa o pagamento do Premium; os dados exigidos para o pagamento são informados diretamente a ele e os dados do seu cartão ficam com ele, não com o MyFinzy.",
      "Outros participantes dos Espaços: quem participa de um Espaço com você vê o nome, os aportes, pagamentos e tarefas registrados naquele Espaço — nunca suas finanças pessoais.",
    ],
  },
  {
    title: "Transferência internacional",
    paragraphs: [
      "Alguns fornecedores acima guardam ou processam dados em servidores fora do Brasil (por exemplo, nos Estados Unidos). Nesses casos, a transferência acontece para executar o serviço que você pediu, com fornecedores que adotam medidas de segurança reconhecidas, conforme os arts. 33 e seguintes da LGPD.",
    ],
  },
  {
    title: "Segurança",
    paragraphs: ["Adotamos medidas técnicas e organizacionais para proteger seus dados, entre elas:"],
    bullets: [
      "Senha guardada apenas como hash, nunca em texto claro;",
      "Cada conta só acessa os próprios dados; a área de administração mostra usuários e planos, sem acesso às finanças de ninguém;",
      "Código da integração com o app de mercado guardado criptografado;",
      "Tokens de recuperação de senha guardados como hash, com prazo curto e uso único;",
      "Conexão criptografada (HTTPS) entre seu aparelho e o serviço.",
    ],
  },
  {
    title: "Seus direitos",
    paragraphs: [
      "Você pode, a qualquer momento, exercer os direitos previstos no art. 18 da LGPD. Os principais já estão dentro do app, em Configurações:",
    ],
    bullets: [
      "Acesso e correção: ver e editar seu nome, e-mail e seus lançamentos;",
      "Portabilidade/exportação: baixar um arquivo JSON com os dados da sua conta em Configurações → Privacidade → Exportar meus dados;",
      "Exclusão: excluir sua conta e seus dados pessoais em Configurações → Privacidade → Excluir minha conta;",
      "Informação e oposição: perguntar como seus dados são tratados ou se opor a um tratamento pelo e-mail de contato abaixo.",
    ],
  },
  {
    title: "Por quanto tempo guardamos",
    paragraphs: [
      "Guardamos seus dados enquanto sua conta existir. Se você excluir a conta, seus dados pessoais e financeiros são apagados, exceto o que precisarmos manter por obrigação legal ou para exercício de direitos, pelo prazo exigido.",
      "Nos Espaços compartilhados, ao excluir sua conta você sai dos Espaços dos outros e seus aportes e pagamentos registrados neles são removidos. Se você for o dono de um Espaço com outros participantes, a administração do Espaço passa para o participante mais antigo, para o grupo não perder o planejamento; Espaço só seu é excluído junto com a conta.",
    ],
  },
  {
    title: "Cookies, armazenamento local e medição de acessos",
    paragraphs: [
      "Usamos um cookie essencial de sessão (para manter você conectado com segurança) e guardamos sua preferência de tema claro/escuro no armazenamento local do seu navegador. Não usamos cookies de publicidade nem pixels de rastreamento.",
      "Para saber quantas pessoas visitam o site, o aplicativo e o app de mercado, usamos a medição de acessos da Vercel, que funciona sem cookies e mostra apenas números agregados, como total de visitas de cada um, páginas mais acessadas, origem do tráfego, país, tipo de aparelho e se o app foi aberto instalado ou pelo navegador. Parâmetros de links, como tokens, são removidos antes do registro. Essa medição não identifica você, não acompanha sua navegação em outros sites e nunca tem acesso às suas finanças nem à sua lista de mercado.",
    ],
  },
  {
    title: "Incidentes de segurança",
    paragraphs: [
      "Se acontecer um incidente de segurança que possa trazer risco relevante aos seus direitos, avisaremos você e a Autoridade Nacional de Proteção de Dados (ANPD) nos prazos da LGPD, explicando o que aconteceu e quais medidas foram tomadas.",
    ],
  },
  {
    title: "Crianças e adolescentes",
    paragraphs: [
      "O MyFinzy é feito para maiores de 18 anos. Se você é responsável por um menor e acredita que ele criou uma conta, fale conosco pelo e-mail abaixo para excluirmos os dados.",
    ],
  },
  {
    title: "Mudanças nesta política e contato",
    paragraphs: [
      "Se esta política mudar de forma relevante, avisaremos no app ou por e-mail antes de a mudança valer. A data da última atualização fica no topo desta página.",
      `Para exercer seus direitos ou tirar dúvidas sobre privacidade, escreva para ${PRIVACY_EMAIL}. Respondemos em prazo razoável, conforme a LGPD.`,
    ],
  },
];

export default function PrivacidadePage() {
  return (
    <LegalPage
      eyebrow="Privacidade · LGPD"
      title="Política de Privacidade"
      intro="Seus dados financeiros são só seus — e nunca pedimos CPF, identidade ou dados bancários. Aqui explicamos, sem juridiquês, o que coletamos, por quê e como você controla tudo."
      sections={SECTIONS}
      otherHref="/termos"
      otherLabel="Termos de Uso"
    />
  );
}
