// Envio de e-mail transacional via Resend (https://resend.com), usando só
// variáveis de ambiente, nenhum segredo no código:
//
//   RESEND_API_KEY  chave da API do Resend (obrigatória para o e-mail sair)
//   EMAIL_FROM      remetente, ex.: "MyFinzy <nao-responda@myfinzy.com.br>"
//                   (o domínio precisa estar verificado no Resend; sem essa
//                   variável usamos o remetente de testes do Resend, que só
//                   entrega para o e-mail dono da conta Resend)
//
// Sem RESEND_API_KEY o app continua funcionando normalmente: a função só
// registra um aviso no log do servidor e retorna false. Para a confirmação
// de e-mail chegar a qualquer usuário, o domínio myfinzy.com.br precisa
// estar verificado no Resend e EMAIL_FROM apontar para ele.

async function sendEmail(to: string, subject: string, text: string, html: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("[mail] RESEND_API_KEY não configurada: e-mail não enviado.");
    return false;
  }
  const from = process.env.EMAIL_FROM || "MyFinzy <onboarding@resend.dev>";
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, text, html }),
    });
    if (!r.ok) {
      console.error("[mail] Resend recusou o envio:", r.status, await r.text().catch(() => ""));
      return false;
    }
    const accepted = await r.json().catch(() => null) as { id?: string } | null;
    // Só o identificador do Resend vai para o log, sem destinatário
    // nem link: é o que permite conferir entrega, bounce ou
    // supressão no painel quando alguém relata que não chegou.
    console.info("[mail] Resend aceitou o envio:", accepted?.id || "sem id na resposta");
    return true;
  } catch (e) {
    console.error("[mail] Falha ao enviar e-mail:", e);
    return false;
  }
}

function layout(title: string, intro: string, buttonLabel: string, url: string, footer: string): string {
  return `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#18181b">
      <h1 style="font-size:20px;margin:0 0 12px">${title}</h1>
      <p style="font-size:14px;line-height:1.6;margin:0 0 16px">${intro}</p>
      <p style="margin:0 0 16px"><a href="${url}" style="display:inline-block;background:#e85d04;color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;padding:12px 20px;border-radius:12px">${buttonLabel}</a></p>
      <p style="font-size:12px;line-height:1.6;color:#71717a;margin:0">Se o botão não funcionar, copie e cole este endereço no navegador:<br>${url}</p>
      <p style="font-size:12px;line-height:1.6;color:#71717a;margin:16px 0 0">${footer}</p>
    </div>`;
}

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<boolean> {
  const subject = "MyFinzy: redefinir sua senha";
  const text = [
    "Você pediu para redefinir a senha da sua conta no MyFinzy.",
    "",
    "Abra este link para criar uma nova senha (válido por 45 minutos, uso único):",
    resetUrl,
    "",
    "Se não foi você, ignore este e-mail: sua senha continua a mesma.",
  ].join("\n");
  const html = layout(
    "Redefinir sua senha",
    "Você pediu para redefinir a senha da sua conta no <strong>MyFinzy</strong>. Toque no botão abaixo para criar uma nova senha. O link vale por <strong>45 minutos</strong> e só pode ser usado uma vez.",
    "Criar nova senha",
    resetUrl,
    "Se não foi você, ignore este e-mail: sua senha continua a mesma.",
  );
  return sendEmail(to, subject, text, html);
}

// Confirmação de e-mail do cadastro (purpose "signup") e da troca de
// e-mail (purpose "change", enviado ao endereço novo). Link de uso
// único, válido por 24 horas.
export async function sendEmailVerificationEmail(
  to: string,
  verifyUrl: string,
  purpose: "signup" | "change",
): Promise<boolean> {
  const isChange = purpose === "change";
  const subject = isChange
    ? "MyFinzy: confirme seu novo e-mail"
    : "MyFinzy: confirme seu e-mail";
  const intro = isChange
    ? "Você pediu para trocar o e-mail da sua conta no MyFinzy para este endereço. Toque no botão abaixo para confirmar. A troca só vale depois dessa confirmação, e seus dados e seu plano continuam os mesmos."
    : "Falta um passo para a sua conta no MyFinzy ficar completa: confirmar que este e-mail é seu. Toque no botão abaixo. Enquanto isso, você já usa o app e os 7 dias de Premium grátis normalmente.";
  const text = [
    intro,
    "",
    "Abra este link para confirmar (válido por 24 horas, uso único):",
    verifyUrl,
    "",
    isChange
      ? "Se não foi você, ignore este e-mail: o e-mail da conta continua o atual."
      : "Se não foi você que criou a conta, ignore este e-mail.",
  ].join("\n");
  const html = layout(
    isChange ? "Confirme seu novo e-mail" : "Confirme seu e-mail",
    `${intro} O link vale por <strong>24 horas</strong> e só pode ser usado uma vez.`,
    "Confirmar e-mail",
    verifyUrl,
    isChange
      ? "Se não foi você, ignore este e-mail: o e-mail da conta continua o atual."
      : "Se não foi você que criou a conta, ignore este e-mail.",
  );
  return sendEmail(to, subject, text, html);
}
