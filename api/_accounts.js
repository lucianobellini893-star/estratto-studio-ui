// Agent accounts: storage (Vercel Blob, private), password hashing and signed sessions.
// Shared by api/admin.js, api/login.js and middleware.js. Not a route (underscore prefix).
'use strict';
const crypto = require('crypto');

const BLOB_PATH = 'estratto/accounts.json';
const SESSION_SECONDS = 12 * 60 * 60;

// ---------- storage ----------
function backend() {
  // Classic token, or a store connected via OIDC (BLOB_STORE_ID; the token comes with each request on Vercel).
  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) return 'blob';
  if (process.env.ACCOUNTS_FILE) return 'file'; // local testing only
  return null;
}
const configured = () => backend() !== null;
function empty() { return { version: 1, accounts: [] }; }
function clean(data) {
  const out = empty();
  if (data && Array.isArray(data.accounts)) {
    for (const a of data.accounts) {
      if (a && typeof a.login === 'string' && typeof a.salt === 'string' && typeof a.hash === 'string') {
        out.accounts.push({ login: a.login, name: String(a.name || ''), salt: a.salt, hash: a.hash, active: a.active !== false, pwv: Number(a.pwv) || 1, created: String(a.created || ''), updated: String(a.updated || '') });
      }
    }
  }
  return out;
}
// oidc: the x-vercel-oidc-token request header, passed explicitly so it also works where the SDK cannot see the request.
const auth = oidc => (!process.env.BLOB_READ_WRITE_TOKEN && oidc ? { oidcToken: String(oidc) } : {});
async function load(oidc) {
  const kind = backend();
  if (kind === 'file') {
    const fs = require('fs');
    try { return clean(JSON.parse(fs.readFileSync(process.env.ACCOUNTS_FILE, 'utf8'))); } catch (_) { return empty(); }
  }
  if (kind === 'blob') {
    const { get } = require('@vercel/blob');
    const result = await get(BLOB_PATH, { access: 'private', useCache: false, ...auth(oidc) });
    if (!result || !result.stream) return empty();
    const text = await new Response(result.stream).text();
    return clean(JSON.parse(text));
  }
  return empty();
}
async function save(data, oidc) {
  const body = JSON.stringify(clean(data));
  const kind = backend();
  if (kind === 'file') { require('fs').writeFileSync(process.env.ACCOUNTS_FILE, body); return; }
  if (kind === 'blob') {
    const { put } = require('@vercel/blob');
    await put(BLOB_PATH, body, { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json', ...auth(oidc) });
    return;
  }
  throw new Error('Хранилище аккаунтов не подключено.');
}

// ---------- passwords ----------
function hashPassword(password, salt) {
  salt = salt || crypto.randomBytes(16).toString('base64url');
  const hash = crypto.scryptSync(String(password), salt, 32, { N: 16384, r: 8, p: 1 }).toString('base64url');
  return { salt, hash };
}
function checkPassword(account, password) {
  const { hash } = hashPassword(password, account.salt);
  const a = Buffer.from(hash), b = Buffer.from(account.hash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function generatePassword() {
  const abc = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(12);
  let out = '';
  for (let i = 0; i < 12; i++) out += abc[bytes[i] % abc.length];
  return out.slice(0, 4) + '-' + out.slice(4, 8) + '-' + out.slice(8);
}
const normLogin = s => String(s || '').trim().toLowerCase();
const validLogin = s => /^[a-z0-9._-]{3,40}$/.test(s);

// ---------- sessions (site login for agents and admin) ----------
function secret() {
  const login = String(process.env.ADMIN_LOGIN || ''), password = String(process.env.ADMIN_PASSWORD || '');
  if (!login || !password) return null;
  return crypto.createHash('sha256').update('estratto-site|' + login + '|' + password).digest();
}
function same(a, b) {
  const x = crypto.createHash('sha256').update(String(a)).digest(), y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}
function sign(payload) { return crypto.createHmac('sha256', secret()).update(payload).digest('base64url'); }
function makeSession(user) {
  const payload = Buffer.from(JSON.stringify({ u: user.u, r: user.r, v: user.v || 0, e: Math.floor(Date.now() / 1000) + SESSION_SECONDS })).toString('base64url');
  return payload + '.' + sign(payload);
}
function readSession(token) {
  if (!secret()) return null;
  const [payload, mac] = String(token || '').split('.');
  if (!payload || !mac || !same(mac, sign(payload))) return null;
  try {
    const s = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return s && typeof s.u === 'string' && (s.r === 'agent' || s.r === 'admin') && s.e > Date.now() / 1000 ? s : null;
  } catch (_) { return null; }
}
// A session is valid only while the account is still active and its password was not reset.
async function sessionAllowed(s, oidc) {
  if (!s) return false;
  if (s.r === 'admin') return true;
  const data = await load(oidc);
  const a = data.accounts.find(x => x.login === s.u);
  return Boolean(a && a.active && a.pwv === s.v);
}
function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

module.exports = { BLOB_PATH, SESSION_SECONDS, configured, load, save, hashPassword, checkPassword, generatePassword, normLogin, validLogin, secret, same, makeSession, readSession, sessionAllowed, parseCookies };
