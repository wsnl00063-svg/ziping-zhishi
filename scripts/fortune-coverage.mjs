// 只测规则覆盖，不使用真实生日、用户数据或古例答案，也不衡量应验率。
import assert from 'node:assert/strict';
import { buildChart } from '../src/chart.js';
import { annualForecast, forecastText } from '../src/fortune.js';
import { analyzePeriods } from '../src/relations.js';
import { chapterUrl } from '../src/classics.js';
import { unresolved } from '../src/luck-sequence.js';

import { originalSample, secondSample, independentSample, validationSample } from './fortune-samples.mjs';

function summarize(sample, expected) {
  let charts = 0;
  let years = 0;
  let withDirection = 0;
  const counts = { 偏吉: 0, 偏凶: 0, 吉凶并见: 0, 平稳: 0, 条件不足: 0, 规则未覆盖: 0 };
  const pending = {};
  const conditions = {};
  for (const input of sample) {
    const { pillars, dayun, reading } = buildChart(input);
    const previous = counts.偏吉 + counts.偏凶;
    charts++;
    for (const step of dayun) {
      for (const year of step.years) {
        const layers = analyzePeriods(pillars, [step.detail, year.detail]);
        const report = annualForecast(pillars, reading, layers, year.year);
        assert(Object.hasOwn(counts, report.tone));
        assert.doesNotMatch(forecastText(report), /undefined|NaN|\[object/);
        const row = report.rows.at(-1);
        const info = report.conditions;
        if (info) {
          assert(report.pending && info.question && info.lead && info.scope && info.chapters.length);
          const text = forecastText(report);
          for (const chapter of info.chapters) assert.match(chapterUrl({ chapter }), /\/\d{3}\/$/);
          for (const p of info.paths) {
            assert(p.label && p.reason && p.chapters.length && text.includes(p.label));
            assert(!p.tone || !unresolved(p.tone));
            assert(!p.effects && !p.replaces && !p.held);
          }
          const directions = info.paths.filter(p => ['偏吉','偏凶','吉凶并见'].includes(p.tone));
          const group = conditions[report.pending] ??= { 全部有方向: 0, 部分有方向: 0, 仅说明: 0, 吉凶相反: 0 };
          group[!directions.length ? '仅说明' : directions.length === info.paths.length ? '全部有方向' : '部分有方向']++;
          if (directions.some(p => p.tone === '偏吉') && directions.some(p => p.tone === '偏凶')) group.吉凶相反++;
          assert.equal(report.displayTone, directions.length ? '条件推演' : report.tone);
        }
        assert.equal(Boolean(row.pending), unresolved(row.tone));
        assert.equal(Boolean(report.pending), unresolved(report.tone));
        if (!report.pending) assert.equal(report.tone === '平稳', row.tone === '平稳');
        if (row.pending) assert.equal(report.pending, row.pending);
        if (report.pending === '运中待核') {
          assert(report.rows.length === 3 && report.rows[1].pending);
          assert(row.pending === '运中待核' || row.evidence.some(line => line.includes('大运仍待核对')));
          assert.doesNotMatch(report.prediction, /更可能/);
        }
        for (const item of report.rows.slice(1)) {
          assert(Array.isArray(item.effects));
          const review = item.review;
          if (review) {
            assert(review.paths.length && review.before.pattern && review.free.pattern);
            for (const path of review.paths) {
              const positions = path.after.visible.map(s => s.slice(0, 2));
              assert.equal(new Set(positions).size, positions.length);
              assert(path.after.pattern && path.after.status && path.after.strength && path.change);
            }
            if (review.paths.length > 1) assert(!item.held?.length);
            if (review.restored) {
              assert(item.replaces.includes('stem'));
              assert(review.paths.every(p => p.change.gained.includes(review.restored)));
            }
          }
          if (item.binding) {
            assert(item.evidence.includes(item.binding.detail));
            if (item === row && item.pending) assert(report.basis.includes(item.binding.summary));
            if (!['原干单合','岁运单合'].includes(item.binding.kind)) {
              assert(!item.held?.length);
              assert(!item.replaces?.includes('stem'));
            }
          }
          for (const effect of item.effects) {
            assert(effect.reason && effect.chapters.length && Array.isArray(effect.targets));
            assert(!unresolved(effect.tone));
          }
          if (!item.pending) assert(item.effects.length);
        }
        for (const item of report.rows) {
          assert(item.reason && item.chapters.length);
          for (const chapter of item.chapters) assert.match(chapterUrl({ chapter }), /\/\d{3}\/$/);
        }
        if (unresolved(report.tone)) {
          pending[report.pending] = (pending[report.pending] || 0) + 1;
        }
        counts[report.tone]++;
        years++;
      }
    }
    if (counts.偏吉 + counts.偏凶 > previous) withDirection++;
  }
  assert.equal(years, expected);
  const percent = count => (100 * count / years).toFixed(2) + '%';
  return { charts, withDirection, years, counts, pending, conditions,
    单向: percent(counts.偏吉 + counts.偏凶), 含并见: percent(counts.偏吉 + counts.偏凶 + counts.吉凶并见),
    平稳: percent(counts.平稳), 仍未定: percent(counts.条件不足 + counts.规则未覆盖) };
}

console.log('原样本', summarize(originalSample(), 17993));
console.log('第二组', summarize(secondSample(), 36055));
console.log('第三组复核', summarize(independentSample(), 27032));
console.log('独立验证', summarize(validationSample(), 18069));
