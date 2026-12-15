import nodemailer from 'nodemailer';

let transporter = null;

const hasSmtp = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
const hasBrevo = () => Boolean(process.env.BREVO_API_KEY);

const parseFrom = (value) => {
  const raw = String(value || 'Companionly <no-reply@companionly.test>').trim();
  const match = raw.match(/^(.*)<([^>]+)>$/);
  if (match) {
    return { name: match[1].trim() || 'Companionly', email: match[2].trim() };
  }
  return { name: 'Companionly', email: raw };
};

const getTransporter = () => {
  if (transporter) return transporter;
  if (hasSmtp()) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      // Never silently downgrade to plaintext and leak SMTP credentials.
      requireTLS: true,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  } else if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'Email is not configured. Set BREVO_API_KEY (HTTPS API) or SMTP_HOST/SMTP_USER/SMTP_PASS in production.'
    );
  } else {
    // Development fallback: writes the message to stdout instead of sending it.
    transporter = nodemailer.createTransport({ jsonTransport: true });
  }
  return transporter;
};

/**
 * Brevo's HTTPS API works on hosts that block outbound SMTP ports (for
 * example Render's free web services) and needs only a verified sender.
 */
const sendWithBrevo = async ({ to, subject, text, html }) => {
  const sender = parseFrom(process.env.MAIL_FROM);
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': process.env.BREVO_API_KEY,
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Brevo API rejected the email (${response.status}): ${detail.slice(0, 300)}`);
  }
  return response.json().catch(() => ({}));
};

export const sendMail = async ({ to, subject, text, html }) => {
  if (hasBrevo()) {
    return sendWithBrevo({ to, subject, text, html });
  }

  const tx = getTransporter();
  const info = await tx.sendMail({
    from: process.env.MAIL_FROM || 'Companionly <no-reply@companionly.test>',
    to,
    subject,
    text,
    html,
  });
  if (!hasSmtp()) {
    console.log('\n[mail:dev] (Email not configured - message printed instead of sent)');
    console.log(`[mail:dev] to: ${to}`);
    console.log(`[mail:dev] subject: ${subject}`);
    console.log(`[mail:dev] body: ${text}\n`);
  }
  return info;
};

export const sendVerificationEmail = async (user, code) => {
  await sendMail({
    to: user.email,
    subject: 'Verify your Companionly account',
    text: `Hi ${user.name},\n\nYour verification code is ${code}. It expires in 30 minutes.\n\nIf you did not create this account you can ignore this email.`,
    html: `<p>Hi ${user.name},</p><p>Your verification code is <strong>${code}</strong>. It expires in 30 minutes.</p>`,
  });
};

export const sendPasswordResetEmail = async (user, link) => {
  await sendMail({
    to: user.email,
    subject: 'Reset your Companionly password',
    text: `Hi ${user.name},\n\nReset your password using this link (valid for 30 minutes):\n${link}\n\nIf you did not request this, ignore this email.`,
    html: `<p>Hi ${user.name},</p><p><a href="${link}">Reset your password</a> (valid for 30 minutes).</p>`,
  });
};
