// Site login at /login (see vercel.json): agents sign in with the accounts the admin creates;
// the admin can sign in with ADMIN_LOGIN / ADMIN_PASSWORD. middleware.js guards the document pages.
'use strict';
const acc = require('./_accounts.js');
const { readBody, send, redirect, cookieAttrs, wait, loginPage } = require('./admin.js').helpers;

const PAGE = { action: '/login', caption: 'Workspace', title: 'Вход в Estratto Studio', sub: 'Войдите своим логином и паролем, чтобы работать с документами.', back: false };
const page = extra => loginPage({ ...PAGE, ...extra });
// es_who is readable by the page: it keeps each agent's drafts and history separate in the browser.
const whoCookie = (value, secure, maxAge) => 'es_who=' + encodeURIComponent(value) + '; Path=/; SameSite=Strict; Max-Age=' + maxAge + (secure ? '; Secure' : '');

module.exports = async function handler(req, res) {
  const secure = String(req.headers['x-forwarded-proto'] || '').includes('https') || process.env.VERCEL === '1';
  const adminLogin = String(process.env.ADMIN_LOGIN || '').trim(), adminPassword = String(process.env.ADMIN_PASSWORD || '');
  const ready = Boolean(adminLogin && adminPassword);
  if (req.method === 'POST') {
    let form;
    try { form = new URLSearchParams(await readBody(req)); } catch (_) { return send(res, 413, page({ error: 'Слишком большой запрос.' })); }
    if (form.get('action') === 'logout') {
      res.setHeader('Set-Cookie', ['es_user=; Max-Age=0' + cookieAttrs(secure), whoCookie('', secure, 0)]);
      return redirect(res, '/login');
    }
    if (!ready) return send(res, 503, page({ notConfigured: true }));
    const rawLogin = String(form.get('login') || '').trim(), password = String(form.get('password') || '');
    let user = null;
    if (acc.same(rawLogin, adminLogin) & acc.same(password, adminPassword)) user = { u: adminLogin, r: 'admin', v: 0 };
    else if (acc.configured()) {
      try {
        const login = acc.normLogin(rawLogin), data = await acc.load(req.headers['x-vercel-oidc-token']);
        const a = data.accounts.find(x => x.login === login);
        if (a && a.active && acc.checkPassword(a, password)) user = { u: a.login, r: 'agent', v: a.pwv };
        else if (a && !a.active && acc.checkPassword(a, password)) { await wait(500); return send(res, 403, page({ error: 'Доступ отключён администратором.', login: rawLogin })); }
      } catch (_) { return send(res, 503, page({ error: 'Хранилище аккаунтов временно недоступно. Попробуйте позже.', login: rawLogin })); }
    }
    if (!user) { await wait(700); return send(res, 401, page({ error: 'Неверный логин или пароль.', login: rawLogin })); }
    res.setHeader('Set-Cookie', ['es_user=' + acc.makeSession(user) + '; Max-Age=' + acc.SESSION_SECONDS + cookieAttrs(secure), whoCookie(user.r === 'agent' ? user.u : '', secure, acc.SESSION_SECONDS)]);
    return redirect(res, '/');
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.statusCode = 405; res.setHeader('Allow', 'GET, POST'); return res.end(); }
  if (!ready) return send(res, 200, page({ notConfigured: true }));
  const s = acc.readSession(acc.parseCookies(req.headers.cookie).es_user);
  let ok = false;
  try { ok = await acc.sessionAllowed(s, req.headers['x-vercel-oidc-token']); } catch (_) { ok = Boolean(s); }
  if (ok) return redirect(res, '/');
  return send(res, 200, page());
};
