import nodemailer from 'nodemailer';

/**
 * Sends the one-time codes. Configure SMTP_HOST (and usually SMTP_USER / SMTP_PASS) in backend/.env.
 * With no SMTP_HOST the code is written to the server console instead and `configured` is false,
 * so the sign-in page can say so. The code is never sent to the browser.
 */
export function createMailer(env = {}, logger = console) {
  const host = (env.SMTP_HOST || '').trim();
  if (!host) {
    return {
      configured: false,
      async send({ to, subject, text }) {
        logger.log(`\n[mail not configured] To: ${to}\n  Subject: ${subject}\n  ${text.replace(/\n/g, '\n  ')}\n`);
      },
    };
  }
  const port = Number(env.SMTP_PORT) || 587;
  const secure = String(env.SMTP_SECURE ?? port === 465).toLowerCase() === 'true';
  const user = (env.SMTP_USER || '').trim();
  const transport = nodemailer.createTransport({ host, port, secure, auth: user ? { user, pass: env.SMTP_PASS || '' } : undefined });
  const from = (env.SMTP_FROM || user || 'no-reply@localhost').trim();
  return {
    configured: true,
    async send({ to, subject, text, html }) {
      await transport.sendMail({ from, to, subject, text, html });
    },
  };
}
