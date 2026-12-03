const nodemailer = require('nodemailer');

function getEmailConfig() {
  const user = process.env.EMAIL_USER || process.env.SMTP_USER;
  const pass = process.env.EMAIL_PASS || process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT || 587);

  if (!user || !pass || !Number.isInteger(port) || port < 1 || port > 65535) {
    return null;
  }

  return {
    user,
    port,
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    pass,
    from: process.env.SMTP_FROM || `"DarImmo" <${user}>`,
  };
}

function isConfigured() {
  return getEmailConfig() !== null;
}

function createTransporter(config) {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: { user: config.user, pass: config.pass },
  });
}

async function sendPasswordResetCode(email, otp) {
  const config = getEmailConfig();
  if (!config) throw new Error('Email transport is not configured');

  const transporter = createTransporter(config);
  await transporter.sendMail({
    from: config.from,
    to: email,
    subject: 'Votre code de vérification DarImmo',
    text: [
      'Bonjour,',
      '',
      `Votre code de vérification DarImmo est : ${otp}`,
      'Ce code expire dans 5 minutes.',
      '',
      "Si vous n'êtes pas à l'origine de cette demande, ignorez cet email et sécurisez votre compte.",
      '',
      'L’équipe DarImmo',
    ].join('\n'),
    html: `<!doctype html>
<html lang="fr">
  <body style="margin:0;background:#f1f5f9;font-family:Arial,sans-serif;color:#17233c;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 12px;background:#f1f5f9;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;">
          <tr><td style="padding:24px 32px;background:#1e3a8a;color:#ffffff;">
            <div style="font-size:24px;font-weight:700;">DarImmo</div>
            <div style="margin-top:6px;color:#dbeafe;">Sécurisez votre compte</div>
          </td></tr>
          <tr><td style="padding:32px;">
            <h1 style="margin:0 0 16px;font-size:21px;">Réinitialisation du mot de passe</h1>
            <p style="line-height:1.6;">Utilisez le code ci-dessous pour vérifier votre demande :</p>
            <p style="margin:24px 0;text-align:center;">
              <span style="display:inline-block;padding:14px 24px;border-radius:10px;background:#eff6ff;color:#1e3a8a;font-size:32px;font-weight:700;letter-spacing:8px;">${otp}</span>
            </p>
            <p style="line-height:1.6;">Ce code expire dans <strong>5 minutes</strong>. Ne le partagez avec personne.</p>
            <p style="line-height:1.6;color:#64748b;">Si vous n’avez pas demandé cette réinitialisation, ignorez cet email et sécurisez votre compte.</p>
            <p style="margin-top:28px;">L’équipe DarImmo</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`,
  });
}

async function sendGoogleSignInNotice(email) {
  const config = getEmailConfig();
  if (!config) throw new Error('Email transport is not configured');

  const transporter = createTransporter(config);
  await transporter.sendMail({
    from: config.from,
    to: email,
    subject: 'Connexion à votre compte DarImmo',
    text: [
      'Bonjour,',
      '',
      'Ce compte DarImmo utilise la connexion Google et ne possède pas de mot de passe local à réinitialiser.',
      'Veuillez vous connecter avec Google.',
      '',
      'L’équipe DarImmo',
    ].join('\n'),
    html: `<!doctype html>
<html lang="fr">
  <body style="margin:0;background:#f1f5f9;font-family:Arial,sans-serif;color:#17233c;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 12px;background:#f1f5f9;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;">
          <tr><td style="padding:24px 32px;background:#1e3a8a;color:#ffffff;font-size:24px;font-weight:700;">DarImmo</td></tr>
          <tr><td style="padding:32px;">
            <h1 style="margin:0 0 16px;font-size:21px;">Connexion à votre compte</h1>
            <p style="line-height:1.6;">Ce compte utilise la connexion Google et ne possède pas de mot de passe DarImmo à réinitialiser.</p>
            <p style="line-height:1.6;">Veuillez vous connecter avec Google. Si vous n’avez pas demandé cette information, vous pouvez ignorer cet email.</p>
            <p style="margin-top:28px;">L’équipe DarImmo</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`,
  });
}

module.exports = {
  isConfigured,
  sendPasswordResetCode,
  sendGoogleSignInNotice,
};
