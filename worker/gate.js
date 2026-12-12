const COOKIE = 'zipan_auth';
const SESSION_LABEL = 'zipan-session-v1';
const FAIL_LIMIT = 10;
const FAIL_WINDOW = 900;

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

export function safeNext(value) {
  if (typeof value !== 'string') return '/';
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/';
  if (/[\r\n\0]/.test(value)) return '/';
  return value;
}

export function parseCookie(header, name = COOKIE) {
  if (!header) return '';
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return '';
}

function bufferToHex(buffer) {
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function sessionToken(secret) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(SESSION_LABEL));
  return bufferToHex(signature);
}

export function tokensMatch(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string' || left.length !== right.length || left.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return diff === 0;
}

export function cookieHeader(token) {
  return `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000`;
}

export function clearCookie() {
  return `${COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

export function loginPage({ error = '', next = '/' } = {}) {
  const notice = error ? `<p class="error">${escapeHtml(error)}</p>` : '';
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>进入排盘</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #f3ecdf; color: #241c16; font-family: "PingFang SC", "Noto Sans CJK SC", sans-serif; }
    form { width: min(420px, calc(100% - 32px)); background: #fffaf3; border: 1px solid #e2d5c3; padding: 28px 24px; }
    h1 { margin: 0 0 8px; font-family: "Songti SC", serif; font-weight: 560; font-size: 32px; }
    p { color: #6d6256; line-height: 1.6; }
    label { display: grid; gap: 6px; font-size: 13px; color: #6d6256; }
    input { border: 1px solid #e2d5c3; padding: 10px; font: inherit; }
    button { margin-top: 16px; border: 1px solid #241c16; background: #241c16; color: #fffaf3; padding: 10px 16px; font: inherit; cursor: pointer; }
    .error { color: #8d2f2a; }
  </style>
</head>
<body>
  <form method="post" action="/login">
    <h1>自用排盘</h1>
    <p>这是只给自己用的入口。密码留在服务端，排出来的盘仍只存在这台浏览器里。</p>
    ${notice}
    <input type="hidden" name="next" value="${escapeHtml(safeNext(next))}" />
    <label>密码<input type="password" name="password" autocomplete="current-password" required /></label>
    <button type="submit">进入</button>
  </form>
</body>
</html>`;
}

export async function tooManyAttempts(gate, ip) {
  if (!gate) return false;
  const count = Number(await gate.get(`fail:${ip}`) || '0');
  return count >= FAIL_LIMIT;
}

export async function noteFailure(gate, ip) {
  if (!gate) return;
  const key = `fail:${ip}`;
  const count = Number(await gate.get(key) || '0');
  await gate.put(key, String(count + 1), { expirationTtl: FAIL_WINDOW });
}

export async function clearFailures(gate, ip) {
  if (!gate) return;
  await gate.delete(`fail:${ip}`);
}

export { COOKIE, FAIL_LIMIT };
