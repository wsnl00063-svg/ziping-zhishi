// 从已知历史提交只读载入对照组。仅本地审查使用，不进入前端、测试或部署。
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { registerHooks } from 'node:module';
import { originalSample, secondSample, independentSample, validationSample } from './fortune-samples.mjs';
import { buildChart } from '../src/chart.js';
import { annualForecast } from '../src/fortune.js';
import { analyzePeriods } from '../src/relations.js';
import { bindingType, stemTransition } from '../src/luck-state.js';

const historical = process.argv.includes('--historical');
const bindings = process.argv.includes('--bindings');
assert(!(bindings && historical), '请分别运行 --bindings 和 --historical');
const base = bindings ? '7c7593cbd18396a1437bf8c36cc7abd231a8698b' :
  historical ? 'd299a4553f9d4eec989c3a556cfce2e0246d800d' : '7ca49247943374ff914abcd52cb5638167fe6a37';
const root = new URL('../src/', import.meta.url).href;
const hooks = registerHooks({
  resolve(specifier, context, next) {
    const result = next(specifier, context);
    if (context.parentURL?.endsWith('?base') && result.url.startsWith(root)) result.url += '?base';
    return result;
  },
  load(url, context, next) {
    if (!url.startsWith(root) || !url.endsWith('?base')) return next(url, context);
    const file = url.slice(root.length, -5);
    assert.match(file, /^[a-z-]+\.js$/);
    return { format: 'module', shortCircuit: true, source: execFileSync('git', ['show', base + ':src/' + file]) };
  }
});
const [chart, fortune, relations, rules, branches] = await Promise.all([
  import('../src/chart.js?base'), import('../src/fortune.js?base'), import('../src/relations.js?base'),
  import('../src/luck-stems.js?base'), import('../src/branches.js?base')
]);
hooks.deregister();

const single = t => ['偏吉','偏凶'].includes(t);
const add = (counts, key) => { counts[key] = (counts[key] || 0) + 1; };
const flagged = {};
const transitions = {};
const samples = [originalSample(), secondSample()];
if (!historical) samples.push(independentSample(), validationSample());
const seen = new Set();
const directional = t => single(t) || t === '吉凶并见';
const pendingBinding = f => ['干合','岁运合'].includes(f.pending);
const bindingAudit = () => ({ 旧版待核: {}, 复核结果: {}, 新增待核: {}, 本版待核: {} });
const originalBindings = bindingAudit();
function trace(audit, prior, result, reading, layers) {
  if (pendingBinding(prior)) {
    const luck = prior.rows.length === 3 ? prior.rows[1] : null;
    const parent = luck && { ...layers[0], judgment: luck, held: luck.held };
    const state = stemTransition(reading, layers[1], parent);
    const kind = bindingType(state) || '原食已合';
    add(audit.旧版待核, kind);
    add(audit.复核结果, result.pending || result.tone);
  } else if (pendingBinding(result)) add(audit.新增待核, prior.pending || prior.tone);
  if (pendingBinding(result)) add(audit.本版待核, result.pending);
}
for (const [index, inputs] of samples.entries()) {
  const audit = bindingAudit();
  const counts = { before: {}, after: {} };
  const change = { 新增单向: 0, 撤回单向: 0, 单向反转: 0, 新增含并见: 0, 撤回含并见: 0 };
  for (const input of inputs) {
    const old = chart.buildChart(input);
    const now = buildChart(input);
    const fingerprint = old.pillars.map(p => p.ganZhi).join(' ');
    assert(!seen.has(fingerprint), '各组内及跨组均不得重复四柱');
    seen.add(fingerprint);
    assert.equal(old.dayun.length, now.dayun.length);
    assert.deepEqual(now.pillars.map(p => p.ganZhi), old.pillars.map(p => p.ganZhi));
    for (const [i, d] of old.dayun.entries()) {
      const step = now.dayun[i];
      assert.equal(step.ganZhi, d.ganZhi);
      assert.equal(d.years.length, step.years.length);
      const r = old.reading;
      const stem = historical && d.detail && r.usefulGod && r.subPattern && rules.stemSignal(r,
        branches.tenGod(old.pillars[2].gan, d.ganZhi[0]), rules.rootProfile(old.pillars));
      for (const [j, y] of d.years.entries()) {
        const year = step.years[j];
        assert.equal(year.year, y.year);
        assert.equal(year.ganZhi, y.ganZhi);
        const layers = relations.analyzePeriods(old.pillars, [d.detail, y.detail]);
        const prior = fortune.annualForecast(old.pillars, r, layers, y.year);
        const result = annualForecast(now.pillars, now.reading, analyzePeriods(now.pillars,
          [step.detail, year.detail]), year.year);
        const a = prior.tone;
        const b = result.tone;
        if (bindings) {
          trace(audit, prior, result, r, layers);
          if (index < 2) trace(originalBindings, prior, result, r, layers);
        }
        add(counts.before, a);
        add(counts.after, b);
        if (index < 2) add(transitions[a] ??= {}, b);
        if (directional(a) && !directional(b)) change.撤回含并见++;
        if (!directional(a) && directional(b)) change.新增含并见++;
        if (single(a) && !single(b)) change.撤回单向++;
        if (!single(a) && single(b)) change.新增单向++;
        if (single(a) && single(b) && a !== b) {
          change.单向反转++;
          if (process.argv.includes('--examples')) console.log('改向', now.pillars.map(p => p.ganZhi).join(' '),
            step.ganZhi, year.ganZhi, a, b, prior.rows.at(-1).reason, result.rows.at(-1).reason);
        }
        // 重放旧版筛选条件，不把这份清单当作新规则的答案。
        const row = prior.rows[1];
        if (stem && single(a) && ['会局','冲合','库冲'].includes(row.pending) &&
            stem.tone !== a && row.reason.includes(stem.reason) && !prior.rows.at(-1).replaces?.includes('stem')) {
          add(flagged, b);
          if (process.argv.includes('--examples')) console.log(
            now.pillars.map(p => p.ganZhi).join(' '), step.ganZhi, year.year, a, b, result.basis);
        }
      }
    }
  }
  console.log('第' + (index + 1) + '组', counts, change);
  if (bindings) console.log('干合去留', audit);
}
if (bindings) {
  assert.equal(Object.values(originalBindings.旧版待核).reduce((a, b) => a + b), 11502);
  console.log('原两组干合去留', originalBindings);
}
console.log('原两组合计', transitions);
if (historical) {
  assert.equal(Object.values(flagged).reduce((n, x) => n + x, 0), 274);
  console.log('原有相反线索的 274 个盘年', flagged);
} else {
  assert.equal(seen.size, 240 + 480 + 360 + 240);
}
