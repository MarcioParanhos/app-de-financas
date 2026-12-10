// Textos legais do MyFinzy (Política de Privacidade e Termos de Uso).
// ATENÇÃO: é um modelo em português claro para o Marcio revisar —
// não é aconselhamento jurídico. Antes de cobrar/divulgar em escala,
// vale uma revisão de advogado/DPO.
//
// Contato de privacidade: troque criando a variável
// NEXT_PUBLIC_PRIVACY_EMAIL na Vercel (ou edite o padrão abaixo).
export const PRIVACY_EMAIL =
  process.env.NEXT_PUBLIC_PRIVACY_EMAIL || "privacidade@myfinzy.com.br";
export const LEGAL_VERSION = "2026-12-10";
export const LEGAL_UPDATED_LABEL = "10 de dezembro de 2026";

// Destaque exibido na Política, nos Termos e (resumido) no cadastro:
// o app/plataforma não pede documentos nem dados bancários.
export const NO_DOCUMENTS_OR_BANK_DATA_TITLE =
  "Sem CPF, identidade ou dados bancários";
export const NO_DOCUMENTS_OR_BANK_DATA_TEXT =
  "O MyFinzy nunca pede CPF, RG ou outro documento de identidade, dados bancários, número de cartão, senha do banco ou acesso à sua conta bancária. Para usar o app, você só informa seu nome, seu e-mail, uma senha do próprio MyFinzy e os valores que quiser acompanhar — tudo digitado por você.";
export const NO_DOCUMENTS_OR_BANK_DATA_SHORT =
  "Sem CPF, identidade ou dados bancários: só os valores que você digita.";
export const PAYMENT_PROVIDER_TEXT =
  "O pagamento do Premium é feito no ambiente do provedor de pagamento. Os dados exigidos para o pagamento são informados diretamente a ele; o MyFinzy não recebe nem guarda número de cartão nem dados bancários seus.";
