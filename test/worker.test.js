import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import worker from '../worker/index.js';

test('线上静态文件先经过登录检查，密码留在 Cloudflare', () => {
  const config = JSON.parse(readFileSync(new URL('../wrangler.json', import.meta.url)));
  assert.equal(config.name, 'z-yulanbot');
  assert.equal(config.main, 'worker/index.js');
  assert.equal(config.assets.run_worker_first, true);
  assert.equal(config.assets.binding, 'ASSETS');
  assert.ok(config.kv_namespaces.some(ns => ns.binding === 'GATE' && ns.id));
  assert.ok(!config.vars?.SITE_PASSWORD);
  assert.equal(config.build.command, 'npm test && npm run build');
});

test('未登录不能读取首页或静态文件，登录后可读取，退出时清除会话', async () => {
  const env = {
    SITE_PASSWORD: randomUUID(),
    GATE: { get: async () => null, delete: async () => {} },
    ASSETS: { fetch: async () => new Response('protected') }
  };
  const request = (path, init) => worker.fetch(new Request('https://example.org' + path, init), env);
  const paths = ['/', '/assets/index.js', '/assets/index.css'];
  for (const path of paths) {
    const response = await request(path);
    assert.equal(response.status, 302);
    assert.equal(new URL(response.headers.get('location')).pathname, '/login');
  }
  const login = await request('/login', {
    method: 'POST',
    body: new URLSearchParams({ password: env.SITE_PASSWORD, next: '/' })
  });
  assert.equal(login.status, 303);
  const headers = { cookie: login.headers.get('set-cookie').split(';')[0] };
  for (const path of paths) {
    assert.equal(await (await request(path, { headers })).text(), 'protected');
  }
  const logout = await request('/logout', { method: 'POST', headers });
  assert.match(logout.headers.get('set-cookie'), /Max-Age=0/);
});

test('未配置密码时，空密码不能登录，静态文件也不会放行', async () => {
  const env = {
    ASSETS: { fetch: async () => assert.fail('未设置密码时不应读取静态文件') }
  };
  const login = await worker.fetch(new Request('https://example.org/login', {
    method: 'POST',
    body: new URLSearchParams({ password: '', next: '/' })
  }), env);
  assert.equal(login.status, 503);
  assert.equal(login.headers.get('set-cookie'), null);

  const asset = await worker.fetch(new Request('https://example.org/assets/index.js'), env);
  assert.equal(asset.status, 302);
  assert.equal(new URL(asset.headers.get('location')).pathname, '/login');
});
