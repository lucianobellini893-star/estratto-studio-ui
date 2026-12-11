// Admin area: login form and protected panel at /admin (see the rewrite in vercel.json).
// Credentials live only in Vercel environment variables ADMIN_LOGIN and ADMIN_PASSWORD;
// they are never sent to the browser. A signed HttpOnly cookie keeps the session for 12 hours.
'use strict';
const crypto = require('crypto');
const payments = require('./_payments.js');
const acc = require('./_accounts.js');

const COOKIE = 'es_admin';
const SESSION_SECONDS = 12 * 60 * 60;

function settings() {
  const login = String(process.env.ADMIN_LOGIN || '').trim();
  const password = String(process.env.ADMIN_PASSWORD || '');
  return login && password ? { login, password } : null;
}
function key(cfg) { return crypto.createHash('sha256').update('estratto-admin|' + cfg.login + '|' + cfg.password).digest(); }
function sign(cfg, payload) { return crypto.createHmac('sha256', key(cfg)).update(payload).digest('base64url'); }
function same(a, b) {
  const x = crypto.createHash('sha256').update(String(a)).digest(), y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}
function makeToken(cfg) {
  const payload = Buffer.from(JSON.stringify({ u: cfg.login, e: Math.floor(Date.now() / 1000) + SESSION_SECONDS })).toString('base64url');
  return payload + '.' + sign(cfg, payload);
}
function readToken(cfg, token) {
  const [payload, mac] = String(token || '').split('.');
  if (!payload || !mac || !same(mac, sign(cfg, payload))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data && data.u === cfg.login && data.e > Date.now() / 1000 ? data : null;
  } catch (_) { return null; }
}
function cookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function readBody(req) {
  if (req.body !== undefined) return Promise.resolve(typeof req.body === 'string' ? req.body : Buffer.isBuffer(req.body) ? req.body.toString('utf8') : new URLSearchParams(req.body).toString());
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => { data += chunk; if (data.length > 10000) { reject(new Error('too large')); req.destroy(); } });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const wait = ms => new Promise(r => setTimeout(r, ms));
function send(res, status, html, extra = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self' data:; form-action 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; script-src 'unsafe-inline'");
  for (const [k, v] of Object.entries(extra)) res.setHeader(k, v);
  res.end(html);
}
function redirect(res, location, cookie) {
  res.statusCode = 303;
  res.setHeader('Location', location);
  res.setHeader('Cache-Control', 'no-store');
  if (cookie) res.setHeader('Set-Cookie', cookie);
  res.end();
}
const cookieAttrs = secure => '; Path=/; HttpOnly; SameSite=Strict' + (secure ? '; Secure' : '');

const BACKLINK = '<a class="back" href="/"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>Вернуться на сайт</a>';
const logoWith = caption => LOGO.replace('<em>Admin</em>', '<em>' + caption + '</em>');
const LOGO = '<span class="logo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/></svg><strong>estratto<span>studio</span></strong><i></i><em>Admin</em></span>';
const STYLE = `@font-face{font-family:Inter;src:url(/fonts/Inter-Regular.ttf)}@font-face{font-family:Inter;font-weight:500;src:url(/fonts/Inter-Medium.ttf)}@font-face{font-family:Inter;font-weight:600;src:url(/fonts/Inter-SemiBold.ttf)}
:root{--bg:#eceef1;--ink:#0b0d12;--ink2:#4a5263;--muted:#8a93a3;--line:#e6e8ee;--blue:#2f5bff;--blue2:#2149e6;--soft:#e8eeff}
*{box-sizing:border-box}html,body{margin:0;min-height:100%}body{background:var(--bg);color:var(--ink);font:400 14px/1.5 Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.logo{display:inline-flex;align-items:center;gap:10px;color:#141822;white-space:nowrap}.logo svg{width:20px;height:20px}.logo strong{font-size:18px;font-weight:600;letter-spacing:-.8px}.logo strong span{font-weight:400}.logo i{width:1px;height:22px;background:#d3d8e2;margin:0 6px}.logo em{font-style:normal;font-size:12px;color:#8390a1}
a{color:inherit}button{font:inherit;cursor:pointer}
.pill{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:42px;padding:10px 18px;border:0;border-radius:999px;background:#fff;color:var(--ink);font-weight:500;text-decoration:none}
.pill.blue{background:var(--blue);color:#fff;font-weight:600}.pill.blue:hover{background:var(--blue2)}.pill:focus-visible,input:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.pill svg{width:16px;height:16px}`;

function loginPage({ error = '', notConfigured = false, login = '', action = '/admin', title = 'Вход для администратора', sub = 'Введите логин и пароль, чтобы открыть админ-панель.', caption = 'Admin', back = true } = {}) {
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Вход · Estratto Studio ${esc(caption)}</title>
<style>${STYLE}
.wrap{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:32px 16px}
.card{width:100%;max-width:400px;margin-top:28px;padding:32px 28px 28px;border-radius:22px;background:#fff;box-shadow:0 1px 2px rgba(16,24,40,.04),0 20px 50px rgba(16,24,40,.06)}
.badge{display:inline-grid;place-items:center;width:44px;height:44px;border-radius:13px;background:var(--soft);color:var(--blue)}.badge svg{width:22px;height:22px}
h1{margin:16px 0 4px;font-size:26px;font-weight:400;letter-spacing:-.03em}p.sub{margin:0 0 22px;color:var(--muted);font-size:13px}
label{display:block;margin-bottom:14px;color:var(--ink2);font-size:12.5px;font-weight:500}
.field{position:relative;margin-top:6px}input{width:100%;min-height:46px;padding:11px 14px;border:1px solid #d9dde4;border-radius:12px;background:#fafbfc;color:var(--ink);font:400 14px Inter,sans-serif}
input:focus{border-color:var(--blue);background:#fff;box-shadow:0 0 0 3px var(--soft);outline:none}
.field input[type=password],.field input.pw{padding-right:46px}
.eye{position:absolute;right:6px;top:50%;transform:translateY(-50%);display:grid;place-items:center;width:34px;height:34px;border:0;border-radius:9px;background:transparent;color:var(--muted)}.eye:hover{color:var(--ink);background:#f1f3f6}.eye svg{width:18px;height:18px}
.err{margin:0 0 14px;padding:10px 12px;border-radius:12px;background:#fcecee;color:#b4232c;font-size:13px}
.note{margin:0 0 14px;padding:12px 14px;border-radius:12px;background:#fff4de;color:#7a4d00;font-size:13px;line-height:1.55}.note code{font-size:12px;background:#fff;padding:1px 5px;border-radius:5px}
.pill.blue{width:100%;margin-top:6px;min-height:46px}
.back{display:inline-flex;align-items:center;gap:6px;margin-top:18px;color:var(--muted);font-size:13px;text-decoration:none}.back:hover{color:var(--ink)}.back svg{width:15px;height:15px}
</style></head><body><main class="wrap">${logoWith(caption)}
<div class="card"><span class="badge"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 6v5c0 4.4 3 8.3 7 9.5 4-1.2 7-5.1 7-9.5V6z"/><path d="M9.5 12.5 11 14l3.5-3.5"/></svg></span>
<h1>${esc(title)}</h1><p class="sub">${esc(sub)}</p>
${notConfigured ? '<p class="note">Вход ещё не настроен. Добавьте в Vercel переменные окружения <code>ADMIN_LOGIN</code> и <code>ADMIN_PASSWORD</code> и сделайте Redeploy.</p>' : ''}
${error ? `<p class="err" role="alert">${esc(error)}</p>` : ''}
<form method="post" action="${action}" autocomplete="on">
<label for="login">Логин<div class="field"><input id="login" name="login" type="text" autocomplete="username" required maxlength="120" value="${esc(login)}" ${login ? '' : 'autofocus'}></div></label>
<label for="password">Пароль<div class="field"><input id="password" class="pw" name="password" type="password" autocomplete="current-password" required maxlength="200" ${login ? 'autofocus' : ''}><button type="button" class="eye" id="eye" aria-label="Показать пароль" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button></div></label>
<input type="hidden" name="action" value="login">
<button class="pill blue" type="submit"${notConfigured ? ' disabled' : ''}>Войти</button></form></div>
${back ? BACKLINK : ''}</main>
<script>document.getElementById('eye').addEventListener('click',function(){var i=document.getElementById('password'),s=i.type==='password';i.type=s?'text':'password';this.setAttribute('aria-pressed',String(s));this.setAttribute('aria-label',s?'Скрыть пароль':'Показать пароль');i.focus();});</script>
</body></html>`;
}

function panelPage(session) {
  const until = new Date(session.e * 1000);
  const pad = n => String(n).padStart(2, '0');
  const untilText = pad(until.getUTCHours()) + ':' + pad(until.getUTCMinutes()) + ' UTC';
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Учёт платежей · Estratto Studio Admin</title>
<style>${STYLE}
header{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:16px;min-height:76px;padding:14px 32px;background:rgba(236,238,241,.88);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
header .logo{min-width:236px}
.top-tabs{display:flex;gap:2px;margin:0 auto;padding:4px;border-radius:999px;background:#fff;box-shadow:0 1px 2px rgba(16,24,40,.04);overflow-x:auto;scrollbar-width:none}
.top-tabs::-webkit-scrollbar{display:none}
.top-tabs button{flex:none;min-height:38px;padding:8px 16px;border:0;border-radius:999px;background:transparent;color:var(--ink2);font:500 13px/20px Inter,sans-serif;white-space:nowrap}
.top-tabs button:hover{background:#f5f6f8;color:var(--ink)}.top-tabs button[aria-selected=true]{background:var(--blue);color:#fff;font-weight:600}
.right{display:flex;align-items:center;justify-content:flex-end;gap:8px;min-width:236px}
.icon-btn{display:grid;place-items:center;width:38px;height:38px;padding:0;border:0;border-radius:50%;background:#fff;color:var(--ink2);text-decoration:none}
.icon-btn:hover{color:var(--blue);box-shadow:0 2px 8px rgba(16,24,40,.08)}.icon-btn svg{width:17px;height:17px}
.av{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#c9dbf8;color:#1d2a44;font-size:12px;font-weight:600;border:2px solid var(--bg)}
form{margin:0}main{padding:8px 32px 48px}
.meta{margin-top:10px;color:var(--muted);font-size:12px}
${payments.CSS}
@media(max-width:1100px){header{flex-wrap:wrap;row-gap:10px}header .logo,.right{min-width:0}.top-tabs{order:3;flex-basis:100%;margin:0}.right{margin-left:auto}}
@media(max-width:640px){header{padding:10px 16px;min-height:0}.logo i,.logo em{display:none}main{padding:4px 16px 32px}.icon-btn,.av{width:34px;height:34px}.top-tabs button{flex:1;min-height:34px;padding:6px 12px;font-size:12.5px}}
</style></head><body>
<header>${LOGO}<nav class="top-tabs" role="tablist" aria-label="Разделы"><button type="button" role="tab" id="tab-all" aria-selected="true">Все переводы</button><button type="button" role="tab" id="tab-agents" aria-selected="false">Результаты агентов</button><button type="button" role="tab" id="tab-clients" aria-selected="false">Агенты</button><button type="button" role="tab" id="tab-access" aria-selected="false">Доступы</button></nav>
<div class="right"><a class="icon-btn" href="/" title="На сайт" aria-label="На сайт"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg></a>
<form method="post" action="/admin"><input type="hidden" name="action" value="logout"><button class="icon-btn" type="submit" title="Выйти" aria-label="Выйти"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3"/></svg></button></form>
<span class="av" title="${esc(session.u)}">${esc(session.u.slice(0, 2).toUpperCase())}</span></div></header>
<main>${payments.BODY}
<p class="meta">Вы вошли как ${esc(session.u)}. Сессия активна до ${untilText}.</p></main><script>${payments.SCRIPT}</script></body></html>`;
}

// JSON API for «Доступы»: agent accounts for the document site. Admin session + same-origin only.
function json(res, status, body) { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(body)); }
async function accountsApi(req, res, cfg) {
  if (!cfg || !readToken(cfg, cookies(req)[COOKIE])) return json(res, 401, { error: 'Сессия истекла. Войдите в админку заново.' });
  const origin = req.headers.origin, host = req.headers['x-forwarded-host'] || req.headers.host;
  if (origin && host && new URL(origin).host !== host) return json(res, 403, { error: 'Запрос с чужого сайта.' });
  let body;
  try {
    // On Vercel the JSON body arrives already parsed (req.body is an object); locally it is a raw stream.
    if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) body = req.body;
    else { const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : typeof req.body === 'string' ? req.body : await readBody(req); body = JSON.parse(raw || '{}'); }
  } catch (_) { return json(res, 400, { error: 'Неверный запрос.' }); }
  if (!body || typeof body !== 'object') return json(res, 400, { error: 'Неверный запрос.' });
  if (!acc.configured()) return json(res, 200, { configured: false, accounts: [] });
  const view = a => ({ login: a.login, name: a.name, active: a.active, created: a.created, updated: a.updated });
  try {
    const oidc = req.headers['x-vercel-oidc-token'];
    const data = await acc.load(oidc);
    const find = login => data.accounts.find(a => a.login === acc.normLogin(login));
    const now = new Date().toISOString();
    switch (body.action) {
      case 'list': return json(res, 200, { configured: true, accounts: data.accounts.map(view) });
      case 'create': {
        const login = acc.normLogin(body.login), name = String(body.name || '').trim().slice(0, 60);
        if (!acc.validLogin(login)) return json(res, 400, { error: 'Логин: 3–40 символов, латиница, цифры, точка, дефис или _.' });
        if (login === acc.normLogin(process.env.ADMIN_LOGIN)) return json(res, 400, { error: 'Этот логин занят администратором.' });
        if (find(login)) return json(res, 400, { error: 'Такой логин уже есть.' });
        const password = String(body.password || '') || acc.generatePassword();
        if (password.length < 8) return json(res, 400, { error: 'Пароль — минимум 8 символов.' });
        data.accounts.push({ login, name, ...acc.hashPassword(password), active: true, pwv: 1, created: now, updated: now });
        await acc.save(data, oidc);
        return json(res, 200, { ok: true, login, password, accounts: data.accounts.map(view) });
      }
      case 'reset': {
        const a = find(body.login); if (!a) return json(res, 404, { error: 'Аккаунт не найден.' });
        const password = String(body.password || '') || acc.generatePassword();
        if (password.length < 8) return json(res, 400, { error: 'Пароль — минимум 8 символов.' });
        Object.assign(a, acc.hashPassword(password), { pwv: a.pwv + 1, updated: now });
        await acc.save(data, oidc);
        return json(res, 200, { ok: true, login: a.login, password, accounts: data.accounts.map(view) });
      }
      case 'active': {
        const a = find(body.login); if (!a) return json(res, 404, { error: 'Аккаунт не найден.' });
        a.active = Boolean(body.active); a.updated = now;
        await acc.save(data, oidc);
        return json(res, 200, { ok: true, accounts: data.accounts.map(view) });
      }
      case 'rename': {
        const a = find(body.login); if (!a) return json(res, 404, { error: 'Аккаунт не найден.' });
        a.name = String(body.name || '').trim().slice(0, 60); a.updated = now;
        await acc.save(data, oidc);
        return json(res, 200, { ok: true, accounts: data.accounts.map(view) });
      }
      case 'delete': {
        const before = data.accounts.length;
        data.accounts = data.accounts.filter(a => a.login !== acc.normLogin(body.login));
        if (data.accounts.length === before) return json(res, 404, { error: 'Аккаунт не найден.' });
        await acc.save(data, oidc);
        return json(res, 200, { ok: true, accounts: data.accounts.map(view) });
      }
      default: return json(res, 400, { error: 'Неизвестное действие.' });
    }
  } catch (e) {
    return json(res, 500, { error: 'Хранилище аккаунтов недоступно: ' + String(e && e.message || e).slice(0, 160) });
  }
}

module.exports = async function handler(req, res) {
  const cfg = settings();
  const secure = String(req.headers['x-forwarded-proto'] || '').includes('https') || process.env.VERCEL === '1';
  if (req.method === 'POST' && String(req.headers['content-type'] || '').includes('application/json')) return accountsApi(req, res, cfg);
  if (req.method === 'POST') {
    let form;
    try { form = new URLSearchParams(await readBody(req)); } catch (_) { return send(res, 413, loginPage({ error: 'Слишком большой запрос.' })); }
    if (form.get('action') === 'logout') return redirect(res, '/admin', COOKIE + '=; Max-Age=0' + cookieAttrs(secure));
    if (!cfg) return send(res, 503, loginPage({ notConfigured: true }));
    const login = String(form.get('login') || '').trim(), password = String(form.get('password') || '');
    const ok = same(login, cfg.login) & same(password, cfg.password);
    if (!ok) { await wait(700); return send(res, 401, loginPage({ error: 'Неверный логин или пароль.', login })); }
    return redirect(res, '/admin', COOKIE + '=' + makeToken(cfg) + '; Max-Age=' + SESSION_SECONDS + cookieAttrs(secure));
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.statusCode = 405; res.setHeader('Allow', 'GET, POST'); return res.end(); }
  if (!cfg) return send(res, 200, loginPage({ notConfigured: true }));
  const session = readToken(cfg, cookies(req)[COOKIE]);
  return send(res, 200, session ? panelPage(session) : loginPage());
};
module.exports.helpers = { readBody, esc, wait, send, redirect, cookieAttrs, loginPage, STYLE, LOGO, logoWith };
