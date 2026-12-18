// 从已知历史提交只读载入对照组。仅本地审查使用，不进入前端、测试或部署。
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { registerHooks } from 'node:module';
import { originalSample, secondSample } from './fortune-samples.mjs';
import { buildChart } from '../src/chart.js';
import { annualForecast } from '../src/fortune.js';
import { analyzePeriods } from '../src/relations.js';

const base = 'd299a4553f9d4eec989c3a556cfce2e0246d800d';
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
for (const inputs of [originalSample(), secondSample()]) {
  const change = { 新增单向: 0, 撤回单向: 0, 单向反转: 0 };
  for (const input of inputs) {
    const old = chart.buildChart(input);
    const now = buildChart(input);
    assert.equal(old.dayun.length, now.dayun.length);
    assert.deepEqual(now.pillars.map(p => p.ganZhi), old.pillars.map(p => p.ganZhi));
    for (const [i, d] of old.dayun.entries()) {
      const step = now.dayun[i];
      assert.equal(step.ganZhi, d.ganZhi);
      assert.equal(d.years.length, step.years.length);
      const r = old.reading;
      const stem = d.detail && r.usefulGod && r.subPattern && rules.stemSignal(r,
        branches.tenGod(old.pillars[2].gan, d.ganZhi[0]), rules.rootProfile(old.pillars));
      for (const [j, y] of d.years.entries()) {
        const year = step.years[j];
        assert.equal(year.year, y.year);
        assert.equal(year.ganZhi, y.ganZhi);
        const prior = fortune.annualForecast(old.pillars, r, relations.analyzePeriods(old.pillars,
          [d.detail, y.detail]), y.year);
        const result = annualForecast(now.pillars, now.reading, analyzePeriods(now.pillars,
          [step.detail, year.detail]), year.year);
        const a = prior.tone;
        const b = result.tone;
        add(transitions[a] ??= {}, b);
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
  console.log(change);
}
assert.equal(Object.values(flagged).reduce((n, x) => n + x, 0), 274);
console.log('两组合计', transitions, '原有相反线索的 274 个盘年', flagged);
