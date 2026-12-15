import '../config/env.js';
import { sendMail, mailProvider } from '../utils/mailer.js';

/**
 * Send a real test email with the configured provider.
 *
 *   npm run mail:test -- you@example.com
 *
 * Uses BREVO_API_KEY (HTTPS API) when present, otherwise SMTP.
 */
const to = process.argv[2] || process.env.MAIL_TEST_TO;
if (!to) {
  console.error('Usage: npm run mail:test -- you@example.com');
  process.exit(1);
}

const provider = mailProvider();
const labels = {
  brevo: 'Brevo HTTPS API',
  mailjet: 'Mailjet HTTPS API',
  smtp: `SMTP ${process.env.SMTP_HOST}:${process.env.SMTP_PORT || 587}`,
  none: 'none (production will fail)',
  console: 'development console (no provider configured)',
};

console.log(`[mail:test] provider: ${labels[provider]}`);
console.log(`[mail:test] from:     ${process.env.MAIL_FROM || '(default)'}`);
console.log(`[mail:test] to:       ${to}`);

try {
  const info = await sendMail({
    to,
    subject: 'Companionly email test',
    text: 'If you can read this, Companionly email delivery is working.',
    html: '<p>If you can read this, <strong>Companionly email delivery is working</strong>.</p>',
  });
  console.log('[mail:test] sent OK', info?.messageId ? `(id: ${info.messageId})` : '');
} catch (error) {
  console.error('[mail:test] FAILED:', error.message);
  process.exitCode = 1;
}
