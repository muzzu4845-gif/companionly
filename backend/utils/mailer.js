import nodemailer from 'nodemailer';

let transporter = null;

const hasSmtp = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);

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
    throw new Error('SMTP is not configured. Set SMTP_HOST, SMTP_USER and SMTP_PASS in production.');
  } else {
    // Development fallback: writes the message to stdout instead of sending it.
    transporter = nodemailer.createTransport({ jsonTransport: true });
  }
  return transporter;
};

export const sendMail = async ({ to, subject, text, html }) => {
  const tx = getTransporter();
  const info = await tx.sendMail({
    from: process.env.MAIL_FROM || 'Companionly <no-reply@companionly.test>',
    to,
    subject,
    text,
    html,
  });
  if (!hasSmtp()) {
    console.log('\n[mail:dev] (SMTP not configured - message printed instead of sent)');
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
