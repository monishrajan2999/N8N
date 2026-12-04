import fs from 'node:fs';
import path from 'node:path';

/**
 * Small JSON file store for what the env config cannot hold: profile details and changed passwords.
 * Keyed by username; users themselves still come from APP_USERS. Without a directory it stays in memory.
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

  return {
    get(username) {
      const { displayName = '', email = '', jobTitle = '' } = data[username] ?? {};
      return { username, displayName, email, jobTitle };
    },
    update(username, fields) {
      data[username] = { ...data[username], ...fields };
      persist();
    },
    passwordHash(username) {
      return data[username]?.passwordHash ?? null;
    },
    setPasswordHash(username, hash) {
      data[username] = { ...data[username], passwordHash: hash };
      persist();
    },
  };
}
