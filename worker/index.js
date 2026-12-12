import {
  clearCookie,
  clearFailures,
  cookieHeader,
  loginPage,
  noteFailure,
  parseCookie,
  safeNext,
  sessionToken,
  tokensMatch,
  tooManyAttempts
} from './gate.js';

function clientIp(request) {
  return request.headers.get('cf-connecting-ip') || 'unknown';
}

function html(body, status, headers = {}) {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      ...headers
    }
  });
}

async function authorized(request, env) {
  const secret = env.SITE_PASSWORD;
  if (!secret) return false;
  const expected = await sessionToken(secret);
  return tokensMatch(parseCookie(request.headers.get('cookie')), expected);
}

async function handleLogin(request, env) {
  const url = new URL(request.url);
  const form = await request.formData();
  const next = safeNext(String(form.get('next') || '/'));
  const password = String(form.get('password') || '');
  const secret = env.SITE_PASSWORD || '';
  const ip = clientIp(request);
  if (!secret) return html(loginPage({ error: '入口还没有设密码。', next }), 503);
  if (await tooManyAttempts(env.GATE, ip)) return html(loginPage({ error: '试得太勤，请过一刻钟再来。', next }), 429);
  const expected = await sessionToken(secret);
  const given = password ? await sessionToken(password) : '';
  if (!tokensMatch(given, expected)) {
    await noteFailure(env.GATE, ip);
    return html(loginPage({ error: '密码不对。', next }), 401);
  }
  await clearFailures(env.GATE, ip);
  return new Response(null, {
    status: 303,
    headers: {
      location: new URL(next, url).toString(),
      'set-cookie': cookieHeader(expected),
      'cache-control': 'no-store'
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/login') {
      if (request.method === 'GET') {
        return html(loginPage({ next: safeNext(url.searchParams.get('next') || '/') }));
      }
      if (request.method === 'POST') return handleLogin(request, env);
      return new Response('只接受表单提交。', { status: 405 });
    }
    if (url.pathname === '/logout' && request.method === 'POST') {
      return new Response(null, {
        status: 303,
        headers: { location: new URL('/login', url).toString(), 'set-cookie': clearCookie() }
      });
    }
    if (!(await authorized(request, env))) {
      const next = safeNext(url.pathname + url.search);
      return Response.redirect(`${url.origin}/login?next=${encodeURIComponent(next)}`, 302);
    }
    return env.ASSETS.fetch(request);
  }
};
