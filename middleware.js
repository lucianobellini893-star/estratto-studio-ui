// Routing Middleware: the document workspace (/) opens only after signing in at /login.
// Agents' accounts are created by the admin in /admin → «Доступы». Static scripts and styles stay public.
import acc from './api/_accounts.js';

export const config = { matcher: ['/', '/index', '/index.html'], runtime: 'nodejs' };

const pass = () => new Response(null, { headers: { 'x-middleware-next': '1' } });

export default async function middleware(request) {
  // Until ADMIN_LOGIN / ADMIN_PASSWORD are set, keep the site open so nobody is locked out.
  if (!acc.secret()) return pass();
  const session = acc.readSession(acc.parseCookies(request.headers.get('cookie')).es_user);
  let ok = false;
  try { ok = await acc.sessionAllowed(session, request.headers.get('x-vercel-oidc-token')); } catch (_) { ok = Boolean(session); }
  if (ok) return pass();
  return new Response(null, { status: 302, headers: { Location: new URL('/login', request.url).toString(), 'Cache-Control': 'no-store' } });
}
