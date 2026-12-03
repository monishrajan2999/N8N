#!/usr/bin/env node
// Usage:
//   npm run hash-password -- "my password"      -> prints scrypt.<salt>.<hash> for APP_USERS
//   echo my-password | npm run hash-password    -> same, without the password in shell history
//   npm run gen-secret                          -> prints a random SESSION_SECRET
import crypto from 'node:crypto';
import { hashPassword } from '../src/auth.js';

async function readStdin() {
  if (process.stdin.isTTY) return '';
  let data = '';
  for await (const chunk of process.stdin) data += chunk;
  return data.replace(/\r?\n$/, '');
}

const arg = process.argv[2];
if (arg === '--secret') {
  console.log(crypto.randomBytes(48).toString('base64url'));
} else {
  const password = arg ?? (await readStdin());
  if (!password) {
    console.error('Give a password as an argument or on stdin.');
    process.exit(1);
  }
  if (password.length < 10) console.error('Warning: use at least 10 characters.');
  console.log(hashPassword(password));
}
