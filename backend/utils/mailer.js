import nodemailer from 'nodemailer';

let transporter = null;

const hasSmtp = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
const hasBrevo = () => Boolean(process.env.BREVO_API_KEY);
const hasMailjet = () => Boolean(process.env.MAILJET_API_KEY && process.env.MAILJET_SECRET);

/** Which provider will be used, without revealing any secret. */
export const mailProvider = () => {
  if (hasBrevo()) return 'brevo';
  if (hasMailjet()) return 'mailjet';
  if (hasSmtp()) return 'smtp';
  return process.env.NODE_ENV === 'production' ? 'none' : 'console';
};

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
      'Email is not configured. Set BREVO_API_KEY or MAILJET_API_KEY/MAILJET_SECRET (HTTPS APIs) in production.'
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

/**
 * Mailjet's HTTPS API. Same idea as Brevo: works on hosts that block outbound
 * SMTP ports and only needs a verified sender address.
 */
const sendWithMailjet = async ({ to, subject, text, html }) => {
  const sender = parseFrom(process.env.MAIL_FROM);
  const auth = Buffer.from(
    `${process.env.MAILJET_API_KEY}:${process.env.MAILJET_SECRET}`
  ).toString('base64');

  const response = await fetch('https://api.mailjet.com/v3.1/send', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      authorization: `Basic ${auth}`,
    },
    body: JSON.stringify({
      Messages: [
        {
          From: { Email: sender.email, Name: sender.name },
          To: [{ Email: to }],
          Subject: subject,
          TextPart: text,
          HTMLPart: html,
        },
      ],
    }),
    signal: AbortSignal.timeout(20000),
  });

  const detail = await response.text().catch(() => '');
  if (!response.ok) {
    throw new Error(`Mailjet API rejected the email (${response.status}): ${detail.slice(0, 300)}`);
  }

  // Mailjet answers 200 even when a message is refused, with a per-message status.
  // Treat a missing status (including an unreadable body) as a failure so the
  // caller never stores a credential for a mail that was not accepted.
  let parsed = {};
  try {
    parsed = JSON.parse(detail);
  } catch {
    /* ignore non-JSON bodies */
  }
  const status = parsed?.Messages?.[0]?.Status;
  if (status !== 'success') {
    throw new Error(`Mailjet rejected the email: ${detail.slice(0, 300)}`);
  }
  return { messageId: parsed?.Messages?.[0]?.To?.[0]?.MessageID };
};

export const sendMail = async ({ to, subject, text, html }) => {
  if (hasBrevo()) {
    return sendWithBrevo({ to, subject, text, html });
  }
  if (hasMailjet()) {
    return sendWithMailjet({ to, subject, text, html });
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

const escapeHtml = (value = '') =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);

export const sendVerificationEmail = async (user, code) => {
  const name = escapeHtml(user.name);
  await sendMail({
    to: user.email,
    subject: 'Verify your Companionly account',
    text: `Hi ${user.name},\n\nYour verification code is ${code}. It expires in 30 minutes.\n\nIf you did not create this account you can ignore this email.`,
    html: `<p>Hi ${name},</p><p>Your verification code is <strong>${escapeHtml(code)}</strong>. It expires in 30 minutes.</p>`,
  });
};

export const sendPasswordResetEmail = async (user, link) => {
  const name = escapeHtml(user.name);
  const safeLink = escapeHtml(link);
  await sendMail({
    to: user.email,
    subject: 'Reset your Companionly password',
    text: `Hi ${user.name},\n\nReset your password using this link (valid for 30 minutes):\n${link}\n\nIf you did not request this, ignore this email.`,
    html: `<p>Hi ${name},</p><p><a href="${safeLink}">Reset your password</a> (valid for 30 minutes).</p>`,
  });
};
