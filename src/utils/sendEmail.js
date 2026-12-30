const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

function parseSender(rawFrom) {
  const value = typeof rawFrom === 'string' ? rawFrom.trim() : '';

  if (!value) {
    throw new Error(
      'Variável de ambiente EMAIL_FROM não definida. Informe o remetente validado no Brevo.'
    );
  }

  const match = value.match(/^(.*?)\s*<([^<>]+)>$/);
  if (match) {
    const name = match[1].trim().replace(/^["']|["']$/g, '').trim();
    const email = match[2].trim();

    if (!email) {
      throw new Error('Formato inválido na variável de ambiente EMAIL_FROM.');
    }

    return name ? { name, email } : { email };
  }

  const email = value.replace(/^["']|["']$/g, '').trim();
  return {
    name: 'Nota Fácil',
    email,
  };
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildResetPasswordHtml({ name, login, code }) {
  const cleanLogin = login ? String(login).trim() : '';
  const cleanName = name ? String(name).trim() : '';
  const greetingName = cleanLogin || cleanName;
  const greeting = greetingName
    ? `Olá, <strong>${escapeHtml(greetingName)}</strong>!`
    : 'Olá!';

  const loginBlock = cleanLogin
    ? `
                <div style="background-color:#EFF6FF;border:1px solid #BFDBFE;border-radius:12px;padding:12px 16px;text-align:center;margin-bottom:16px;">
                  <span style="display:block;font-size:12px;color:#475569;margin-bottom:4px;">Seu login de acesso:</span>
                  <strong style="font-size:16px;color:#1E3A8A;letter-spacing:0.3px;">${escapeHtml(cleanLogin)}</strong>
                </div>`
    : '';

  return `
<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Código de recuperação — Nota Fácil</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="background-color:#1D4ED8;padding:24px 28px;text-align:center;">
                <h1 style="margin:0;font-size:22px;font-weight:700;color:#FFFFFF;letter-spacing:0.2px;">Nota Fácil</h1>
                <p style="margin:6px 0 0;font-size:13px;color:#DBEAFE;">Recuperação de senha</p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <p style="margin:0 0 14px;font-size:15px;line-height:1.5;color:#0F172A;">
                  ${greeting}
                </p>
                <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
                  Recebemos uma solicitação para redefinir a senha da sua conta no <strong>Nota Fácil</strong>. Utilize o código de 6 dígitos abaixo no aplicativo:
                </p>${loginBlock}
                <div style="background-color:#F8FAFC;border:1px solid #CBD5E1;border-radius:12px;padding:18px 16px;text-align:center;margin-bottom:22px;">
                  <span style="display:block;font-size:12px;color:#64748B;margin-bottom:6px;">Código de verificação:</span>
                  <span style="display:inline-block;font-size:32px;font-weight:700;letter-spacing:8px;color:#1D4ED8;font-family:'Courier New',Courier,monospace;">
                    ${escapeHtml(code)}
                  </span>
                </div>
                <p style="margin:0 0 10px;font-size:13px;line-height:1.5;color:#475569;">
                  ⏱️ Este código expira em <strong>15 minutos</strong>.
                </p>
                <p style="margin:0;font-size:13px;line-height:1.5;color:#64748B;">
                  Se você não solicitou esta alteração, pode ignorar este e-mail com segurança — sua senha continuará a mesma.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 28px;background-color:#F8FAFC;border-top:1px solid #E2E8F0;text-align:center;">
                <p style="margin:0;font-size:12px;color:#94A3B8;">
                  Nota Fácil • AFPS Digital
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
  `.trim();
}

async function sendEmail({ to, subject, text, html }) {
  const apiKey = process.env.BREVO_API_KEY ? process.env.BREVO_API_KEY.trim() : '';

  if (!apiKey) {
    throw new Error(
      'Variável de ambiente BREVO_API_KEY não configurada no servidor.'
    );
  }

  const sender = parseSender(process.env.EMAIL_FROM);
  const recipients = Array.isArray(to)
    ? to.map((item) => (typeof item === 'string' ? { email: item.trim() } : item))
    : [{ email: String(to).trim() }];

  const payload = {
    sender,
    to: recipients,
    subject,
    htmlContent: html || text || '',
  };

  if (text) {
    payload.textContent = text;
  }

  const response = await fetch(BREVO_API_URL, {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const responseBody = await response.text().catch(() => '');
    console.error(
      `Erro ao enviar e-mail via Brevo API (status ${response.status}):`,
      responseBody
    );
    throw new Error(
      `Falha ao enviar e-mail pelo Brevo (HTTP ${response.status}).`
    );
  }

  return response.json().catch(() => ({ ok: true }));
}

async function sendPasswordResetCodeEmail({ to, name, login, code }) {
  const cleanLogin = login ? String(login).trim() : '';
  const cleanName = name ? String(name).trim() : '';
  const greetingName = cleanLogin || cleanName;
  const subject = 'Nota Fácil — Código para redefinição de senha';
  const textLines = [
    greetingName ? `Olá, ${greetingName}!` : 'Olá!',
    '',
  ];
  if (cleanLogin) {
    textLines.push(`Seu login de acesso: ${cleanLogin}`);
  }
  textLines.push(
    `Seu código de 6 dígitos para redefinir sua senha no Nota Fácil é: ${code}`,
    '',
    'Este código expira em 15 minutos.',
    'Se você não solicitou esta alteração, ignore este e-mail.'
  );
  const text = textLines.join('\n');

  const html = buildResetPasswordHtml({ name, login: cleanLogin, code });

  return sendEmail({ to, subject, text, html });
}

module.exports = {
  sendEmail,
  sendPasswordResetCodeEmail,
};
