import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { loginPage, parseCookie, safeNext, sessionToken, tokensMatch } from '../worker/gate.js';

test('会话凭据只跟密码有关，错误密码对不上', async () => {
  const token = await sessionToken('correct horse');
  assert.equal(await sessionToken('correct horse'), token);
  assert.equal(tokensMatch(token, await sessionToken('wrong horse')), false);
  assert.equal(tokensMatch('', token), false);
  assert.equal(tokensMatch(token.slice(0, -1) + (token.endsWith('0') ? '1' : '0'), token), false);
});

test('回跳只接受站内路径', () => {
  assert.equal(safeNext('/盘'), '/盘');
  assert.equal(safeNext('https://evil.example'), '/');
  assert.equal(safeNext('//evil.example'), '/');
  assert.equal(safeNext('/\\evil'), '/');
  assert.equal(safeNext('/ok?x=1'), '/ok?x=1');
});

test('登录页不把密码写进页面', () => {
  const page = loginPage({ error: '密码不对。', next: '/?a=1' });
  assert.match(page, /密码不对/);
  assert.match(page, /name="password"/);
  assert.doesNotMatch(page, /type="password"[^>]*value=/);
  assert.equal(parseCookie('a=1; zipan_auth=abc; b=2'), 'abc');
});

test('入口密码只从环境读取，不写在脚本里', () => {
  const worker = fs.readFileSync('worker/index.js', 'utf8');
  assert.match(worker, /env\.SITE_PASSWORD/);
  assert.doesNotMatch(worker, /SITE_PASSWORD\s*=\s*['"]/);
});
