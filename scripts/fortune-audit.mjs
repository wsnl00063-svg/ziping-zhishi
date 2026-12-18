// 从已知历史提交只读载入对照组。仅本地审查使用，不进入前端、测试或部署。
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { registerHooks } from 'node:module';
import { writeFileSync } from 'node:fs';
import { originalSample, secondSample, independentSample, validationSample } from './fortune-samples.mjs';
import { buildChart } from '../src/chart.js';
import { annualForecast } from '../src/fortune.js';
import { analyzePeriods } from '../src/relations.js';
import { bindingType, stemTransition } from '../src/luck-state.js';

const historical = process.argv.includes('--historical');
const bindings = process.argv.includes('--bindings');
const rejudge = process.argv.includes('--rejudge');
const conditions = process.argv.includes('--conditions');
const trials = process.argv.includes('--trials');
const detail = process.argv.find(s => s.startsWith('--csv='))?.slice(6);
assert([bindings, historical, rejudge, conditions, trials].filter(Boolean).length <= 1, '请每次选择一个对照版本');
assert(!detail || bindings, '明细固定追踪最初的干合待核样本，请用 --bindings --csv=文件名');
const base = trials ? 'a8c72a1bcf66e442a795a66dee078f9cf09545c7' :
  conditions ? '759bbf8b035e7bc48102c7e35774d0571999a246' :
  rejudge ? 'f00fc106a223207ecf35e0c4844d2990e025a08b' :
  bindings ? '7c7593cbd18396a1437bf8c36cc7abd231a8698b' :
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
const reviewed = new Set();
const cases = [['组别','四柱','大运','年份','流年','原待核原因','干合关系','合前取格与成败','假设来干独立','各留法重判',
  '结论','未定原因','合后复核结果','依据与保留条件','原著篇目']];
const reviewCounts = {};
const compact = d => [d.pattern, d.use || '取用待核', d.branch, d.status, d.strength,
  '明干 ' + (d.visible.join('、') || '无'), '相神候选 ' + (d.helpers.join('、') || '无'),
  '成救 ' + (d.saves.join('、') || '无'), '破 ' + (d.breaks.join('、') || '无')].filter(Boolean).join(' · ');
function verifyCase(index, fingerprint, step, year, prior, result) {
  const key = [fingerprint, step.ganZhi, year.year].join('/');
  assert(!reviewed.has(key), key);
  reviewed.add(key);
  const annual = result.rows.at(-1);
  const review = annual.review;
  assert(review?.paths.length && review.before && review.free, key + ' 缺少前后判格');
  for (const path of review.paths) {
    assert(path.after.pattern && path.after.status && path.change && path.after.strength, key);
    assert(!path.after.visible.some(x => x.startsWith('日干')), key);
  }
  add(reviewCounts, result.pending ? (annual.pending === '干合' || annual.pending === '岁运合' ?
    review.outcome : result.pending) : result.tone);
  if (detail) cases.push([index + 1, fingerprint, step.ganZhi, year.year, year.ganZhi, prior.pending,
    review.kind, compact(review.before), compact(review.free),
    review.paths.map(p => (p.pairs.join('、') || '原食已合') + ' → ' + compact(p.after)).join(' | '),
    result.tone, result.pending || '', review.outcome, [annual.reason, ...(annual.evidence || []), ...review.evidence].join(' '),
    annual.chapters.join('、')]);
}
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
        if (trials) {
          // 新增的取运篇名和子格只作展示，默认条件路径与全年合断须逐项保持一致。
          const comparable = f => ({ ...f, rows: f.rows.map(({ basisPattern, ...row }) => row) });
          assert.deepEqual(comparable(result), comparable(prior), fingerprint + '/' + year.year);
        }
        if (conditions) {
          // 条件结论不得写回整年，也不得改变大运中可供流年承接的作用。
          const facts = f => [f.tone, f.pending, f.prediction, f.rows.map(x =>
            [x.tone, x.pending, x.effects, x.held, x.replaces, x.reason])];
          assert.deepEqual(facts(result), facts(prior), fingerprint + '/' + year.year);
        }
        if (bindings || rejudge) {
          trace(audit, prior, result, r, layers);
          if (index < 2) trace(originalBindings, prior, result, r, layers);
          if (bindings && index < 2 && pendingBinding(prior)) verifyCase(index, fingerprint, step, year, prior, result);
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
  if (bindings || rejudge) console.log('干合去留', audit);
}
if (bindings || rejudge) {
  assert.equal(Object.values(originalBindings.旧版待核).reduce((a, b) => a + b), bindings ? 11502 : 11393);
  console.log('原两组干合去留', originalBindings);
}
if (bindings) {
  assert.equal(reviewed.size, 11502);
  console.log('原 11,502 个盘年逐一重判', reviewed.size, reviewCounts);
  if (detail) {
    const field = x => '"' + String(x).replaceAll('"', '""') + '"';
    writeFileSync(detail, '\uFEFF' + cases.map(row => row.map(field).join(',')).join('\r\n'), { flag: 'wx' });
  }
}
console.log('原两组合计', transitions);
if (historical) {
  assert.equal(Object.values(flagged).reduce((n, x) => n + x, 0), 274);
  console.log('原有相反线索的 274 个盘年', flagged);
} else {
  assert.equal(seen.size, 240 + 480 + 360 + 240);
}
