// Envio de e-mail transacional via Resend (https://resend.com), usando só
// variáveis de ambiente — nenhum segredo no código:
//
//   RESEND_API_KEY  chave da API do Resend (obrigatória para o e-mail sair)
//   EMAIL_FROM      remetente, ex.: "MyFinzy <nao-responda@seudominio.com>"
//                   (o domínio precisa estar verificado no Resend; sem essa
//                   variável usamos o remetente de testes do Resend, que só
//                   entrega para o e-mail dono da conta Resend)
//
// Sem RESEND_API_KEY o app continua funcionando normalmente: a função só
// registra um aviso no log do servidor e retorna false.
export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("[mail] RESEND_API_KEY não configurada: e-mail de recuperação não enviado.");
    return false;
  }
  const from = process.env.EMAIL_FROM || "MyFinzy <onboarding@resend.dev>";
  const subject = "MyFinzy — redefinir sua senha";
  const text = [
    "Você pediu para redefinir a senha da sua conta no MyFinzy.",
    "",
    `Abra este link para criar uma nova senha (válido por 45 minutos, uso único):`,
    resetUrl,
    "",
    "Se não foi você, ignore este e-mail: sua senha continua a mesma.",
  ].join("\n");
  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#18181b">
      <h1 style="font-size:20px;margin:0 0 12px">Redefinir sua senha</h1>
      <p style="font-size:14px;line-height:1.6;margin:0 0 16px">Você pediu para redefinir a senha da sua conta no <strong>MyFinzy</strong>. Toque no botão abaixo para criar uma nova senha. O link vale por <strong>45 minutos</strong> e só pode ser usado uma vez.</p>
      <p style="margin:0 0 16px"><a href="${resetUrl}" style="display:inline-block;background:#e85d04;color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;padding:12px 20px;border-radius:12px">Criar nova senha</a></p>
      <p style="font-size:12px;line-height:1.6;color:#71717a;margin:0">Se o botão não funcionar, copie e cole este endereço no navegador:<br>${resetUrl}</p>
      <p style="font-size:12px;line-height:1.6;color:#71717a;margin:16px 0 0">Se não foi você, ignore este e-mail: sua senha continua a mesma.</p>
    </div>`;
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
    return true;
  } catch (e) {
    console.error("[mail] Falha ao enviar e-mail de recuperação:", e);
    return false;
  }
}
