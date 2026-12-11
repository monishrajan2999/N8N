import crypto from 'node:crypto';
import { hashPassword } from './auth.js';
import { createOtpStore } from './otp.js';

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const USERNAME = /^[A-Za-z0-9_.-]{3,30}$/;
const PHONE = /^\+?[0-9][0-9 ()-]{6,18}$/;

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const mask = (email) => email.replace(/^(.).*(@.*)$/, (m, a, b) => `${a}***${b}`);

/** Sign-up and forgot-password flows, both confirmed with a code sent by email. */
export function createRecovery({ config, auth, profiles, mailer, otp = createOtpStore(), logger = console }) {
  const resetTokens = new Map(); // token -> { user, exp }
  const lower = (s) => s.toLowerCase();

  const usernameTaken = (name) => {
    const n = lower(name);
    return [...config.auth.users.keys(), ...profiles.usernames()].some((u) => lower(u) === n);
  };
  const delivery = () => (mailer.configured ? 'email' : 'console');
  const note = () => (mailer.configured ? '' : ' Email is not set up on this server yet, so the code was written to the server console.');

  async function sendCode(to, code, purpose) {
    const what = purpose === 'register' ? 'finish creating your account' : 'reset your password';
    await mailer.send({
      to,
      subject: `${config.appName}: your verification code is ${code}`,
      text: `Your code to ${what} is ${code}.\nIt works for 10 minutes. If you did not ask for it, ignore this email.`,
      html: `<p>Your code to ${what}:</p><p style="font-size:28px;letter-spacing:6px"><b>${code}</b></p><p>It works for 10 minutes. If you did not ask for it, ignore this email.</p>`,
    });
  }

  const failMessage = (r) =>
    r.reason === 'wrong'
      ? `Incorrect code. ${r.left} attempt${r.left === 1 ? '' : 's'} left.`
      : 'That code has expired or was entered wrongly too many times. Request a new one.';

  function resolveUser(identifier) {
    const id = str(identifier, 200);
    if (!id) return null;
    const user = id.includes('@') ? profiles.findByEmail(id) : [...config.auth.users.keys(), ...profiles.usernames()].find((u) => lower(u) === lower(id));
    if (!user) return null;
    const email = profiles.get(user).email;
    return { user, email };
  }

  return {
    async registerStart(req, res) {
      const username = str(req.body?.username, 40);
      const email = str(req.body?.email, 200).toLowerCase();
      const phone = str(req.body?.phone, 25);
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const fieldErrors = {};
      if (!USERNAME.test(username)) fieldErrors.username = 'Use 3 to 30 letters, numbers, dots, dashes or underscores.';
      else if (usernameTaken(username)) fieldErrors.username = 'That username is already taken.';
      if (!EMAIL.test(email)) fieldErrors.email = 'Enter a valid email address.';
      else if (profiles.findByEmail(email)) fieldErrors.email = 'An account with this email already exists.';
      if (!PHONE.test(phone)) fieldErrors.phone = 'Enter a valid phone number, 7 to 15 digits.';
      if (password.length < 8 || password.length > 200) fieldErrors.password = 'The password must be 8 to 200 characters.';
      if (Object.keys(fieldErrors).length) return res.status(400).json({ error: 'Please fix the highlighted fields.', fieldErrors });

      const issued = otp.issue(`reg:${email}`, { username, email, phone, passwordHash: hashPassword(password) });
      if (issued.error) return res.status(429).json({ error: issued.error === 'wait' ? `Wait ${issued.waitSec} seconds before asking for another code.` : 'Too many codes requested. Try again in an hour.' });
      try {
        await sendCode(email, issued.code, 'register');
      } catch (err) {
        logger.error?.('Could not send the sign-up code:', err.message);
        otp.consume(`reg:${email}`);
        return res.status(502).json({ error: 'Could not send the email. Check the SMTP settings on the server.' });
      }
      res.json({ ok: true, email: mask(email), delivery: delivery(), message: `We sent a 6-digit code to ${mask(email)}.${note()}` });
    },

    registerVerify(req, res) {
      const email = str(req.body?.email, 200).toLowerCase();
      const r = otp.check(`reg:${email}`, req.body?.code);
      if (!r.ok) return res.status(400).json({ error: failMessage(r) });
      const p = r.payload;
      if (usernameTaken(p.username) || profiles.findByEmail(p.email)) {
        otp.consume(`reg:${email}`);
        return res.status(409).json({ error: 'That username or email was just taken. Start again.' });
      }
      otp.consume(`reg:${email}`);
      profiles.registerUser(p);
      auth.issue(res, p.username);
      res.json({ authenticated: true, user: p.username });
    },

    async forgotStart(req, res) {
      const generic = { ok: true, delivery: delivery(), message: `If that account has an email on file, we sent it a 6-digit code.${note()}` };
      const found = resolveUser(req.body?.identifier);
      if (!found?.email) return res.json(generic);
      const issued = otp.issue(`rst:${found.user}`);
      if (issued.error) return res.json(generic);
      try {
        await sendCode(found.email, issued.code, 'reset');
      } catch (err) {
        logger.error?.('Could not send the reset code:', err.message);
        otp.consume(`rst:${found.user}`);
      }
      res.json(generic);
    },

    forgotVerify(req, res) {
      const found = resolveUser(req.body?.identifier);
      const r = found ? otp.check(`rst:${found.user}`, req.body?.code) : { ok: false, reason: 'none' };
      if (!r.ok) return res.status(400).json({ error: failMessage(r) });
      otp.consume(`rst:${found.user}`);
      const token = crypto.randomBytes(24).toString('base64url');
      resetTokens.set(token, { user: found.user, exp: Date.now() + 10 * 60_000 });
      res.json({ ok: true, resetToken: token });
    },

    forgotReset(req, res) {
      const t = resetTokens.get(str(req.body?.resetToken, 100));
      const next = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
      if (!t || t.exp < Date.now()) return res.status(400).json({ error: 'This reset link has expired. Start again.' });
      if (next.length < 8 || next.length > 200) return res.status(400).json({ error: 'The new password must be 8 to 200 characters.' });
      resetTokens.delete(req.body.resetToken);
      profiles.setPasswordHash(t.user, hashPassword(next));
      profiles.bumpSessionVersion(t.user);
      auth.clearFails(t.user);
      res.json({ ok: true });
    },
  };
}
