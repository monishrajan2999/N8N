import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');

/**
 * Small JSON file for what the env config cannot hold: profile details, a changed password,
 * two-step verification and the session version. Users still come from APP_USERS; this file
 * only adds to them. Pass no directory to keep everything in memory (used by tests).
 */
export function createProfiles(dir) {
  const file = dir ? path.join(dir, 'profiles.json') : null;
  let data = {};
  if (file) {
    try {
      data = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      data = {};
    }
  }

  function persist() {
    if (!file) return;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, file);
  }
  const avatarDir = dir ? path.join(dir, 'avatars') : null;
  const memAvatars = new Map();
  const avatarFile = (u) => `${sha(u).slice(0, 32)}.img`;
  const rec = (u) => (data[u] ||= {});
  const set = (u, fields) => {
    Object.assign(rec(u), fields);
    persist();
  };

  return {
    get(username) {
      const r = data[username] ?? {};
      return {
        username,
        displayName: r.displayName ?? '',
        email: r.email ?? '',
        phone: r.phone ?? '',
        hasAvatar: Boolean(r.avatar),
        avatarVersion: r.avatar?.v ?? 0,
        jobTitle: r.jobTitle ?? '',
        passwordChangedAt: r.passwordChangedAt ?? null,
        totpEnabled: Boolean(r.totp?.enabled),
        recoveryCodesLeft: r.totp?.enabled ? (r.totp.recovery?.length ?? 0) : 0,
      };
    },
    update: (u, fields) => set(u, fields),

    /** Profile picture: bytes in data/avatars (or memory in tests), type and version in the profile. */
    setAvatar(u, buf, mime) {
      if (avatarDir) {
        fs.mkdirSync(avatarDir, { recursive: true });
        fs.writeFileSync(path.join(avatarDir, avatarFile(u)), buf, { mode: 0o600 });
      } else memAvatars.set(u, buf);
      set(u, { avatar: { mime, v: Date.now() } });
    },
    getAvatar(u) {
      const a = data[u]?.avatar;
      if (!a) return null;
      try {
        return { mime: a.mime, buf: avatarDir ? fs.readFileSync(path.join(avatarDir, avatarFile(u))) : memAvatars.get(u) };
      } catch {
        return null;
      }
    },
    removeAvatar(u) {
      if (avatarDir) fs.rmSync(path.join(avatarDir, avatarFile(u)), { force: true });
      memAvatars.delete(u);
      set(u, { avatar: null });
    },

    /** Accounts created on the sign-up page (the env users are not in this list). */
    registerUser({ username, passwordHash, email, phone }) {
      set(username, { registered: true, passwordHash, email, phone, displayName: username, emailVerified: true, passwordChangedAt: new Date().toISOString(), createdAt: new Date().toISOString() });
    },
    isRegistered: (u) => Boolean(data[u]?.registered),
    usernames: () => Object.keys(data).filter((u) => data[u]?.registered),
    findByEmail(email) {
      const e = String(email).trim().toLowerCase();
      return Object.keys(data).find((u) => String(data[u]?.email ?? '').toLowerCase() === e) ?? null;
    },

    passwordHash: (u) => data[u]?.passwordHash ?? null,
    setPasswordHash(u, hash) {
      set(u, { passwordHash: hash, passwordChangedAt: new Date().toISOString() });
    },

    /** Bumping this signs the user out everywhere: sessions carry the version they were issued under. */
    sessionVersion: (u) => data[u]?.sessionVersion ?? 0,
    bumpSessionVersion: (u) => set(u, { sessionVersion: (data[u]?.sessionVersion ?? 0) + 1 }),

    totp: (u) => data[u]?.totp ?? null,
    setPendingTotp: (u, secret) => set(u, { totp: { secret, enabled: false, recovery: [], lastCounter: 0 } }),
    enableTotp(u, counter) {
      const codes = Array.from({ length: 8 }, () => {
        const h = crypto.randomBytes(5).toString('hex');
        return `${h.slice(0, 5)}-${h.slice(5)}`;
      });
      set(u, { totp: { ...rec(u).totp, enabled: true, lastCounter: counter, recovery: codes.map(sha) } });
      return codes;
    },
    markTotpUsed: (u, counter) => set(u, { totp: { ...rec(u).totp, lastCounter: counter } }),
    /** One-time recovery code: valid once, then removed. */
    useRecoveryCode(u, code) {
      const t = data[u]?.totp;
      const h = sha(String(code || '').trim().toLowerCase());
      if (!t?.enabled || !t.recovery?.includes(h)) return false;
      set(u, { totp: { ...t, recovery: t.recovery.filter((x) => x !== h) } });
      return true;
    },
    disableTotp: (u) => set(u, { totp: null }),
  };
}
