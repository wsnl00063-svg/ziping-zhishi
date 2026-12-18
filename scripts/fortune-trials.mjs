// 仅供本地复核。各试算都从同一张原盘开始，不选取最有利的年份拼成新结论。
import assert from 'node:assert/strict';
import { originalSample, secondSample, independentSample, validationSample } from './fortune-samples.mjs';
import { buildChart } from '../src/chart.js';
import { analyzePeriods } from '../src/relations.js';
import { forecastView, trialOptions } from '../src/forecast-view.js';
import { analyzeLuckDetailed } from '../src/zhenquan.js';
import { forecastText, periodReason } from '../src/fortune.js';

let charts = 0, years = 0, trials = 0, differing = 0;
let changedYears = 0, additional = 0, opposite = 0;
const directed = tone => ['偏吉', '偏凶', '吉凶并见'].includes(tone);
for (const samples of [originalSample, secondSample, independentSample, validationSample]) {
  for (const input of samples()) {
    const chart = buildChart(input);
    const saved = JSON.stringify(chart.reading);
    const options = trialOptions(chart);
    charts++;
    for (const step of chart.dayun) {
      const year = step.years[0];
      if (!year) continue;
      const layers = analyzePeriods(chart.pillars, [step.detail, year.detail]);
      const plain = forecastView(chart, step, year, layers);
      const outcomes = plain.years.map(() => new Set());
      for (const { item, report } of plain.years) {
        const details = [step.detail, item.detail];
        const selected = analyzePeriods(chart.pillars, details);
        const [luck, flow] = analyzeLuckDetailed(chart.pillars, chart.reading, selected, details, report);
        assert.equal(flow.verdict, report.rows.at(-1));
        if (step.detail) assert.equal(luck.verdict, report.rows[1]);
        assert(!flow.luckMatches.length && !luck.luckMatches.length);
        assert(forecastText(report).includes(periodReason(flow.verdict)));
        assert(!report.trial);
        years++;
      }
      for (const option of options) {
        const view = forecastView(chart, step, year, layers, option.key);
        assert.equal(view.trial.key, option.key);
        assert.equal(view.years.length, step.years.length);
        for (const [i, { report, baseline }] of view.years.entries()) {
          assert.equal(report.defaultTone, plain.years[i].report.tone);
          assert.equal(report.defaultDisplay, plain.years[i].report.displayTone);
          assert.equal(baseline.heading, plain.years[i].report.heading);
          assert.equal(report.trial, '假设' + option.label);
          const copy = forecastText(report);
          assert.doesNotMatch(copy, /undefined|NaN|\[object Object\]|现实推测（待验证）/);
          assert(copy.includes(report.trial));
          if (report.tone !== baseline.tone) differing++;
          outcomes[i].add(report.tone);
          trials++;
        }
      }
      // 同一盘年最多计一次。已标「条件推演」、已有方向或平稳的年份不算新增。
      for (const [i, tones] of outcomes.entries()) {
        const base = plain.years[i].report;
        if ([...tones].some(t => t !== base.tone)) changedYears++;
        if (['条件不足', '规则未覆盖'].includes(base.displayTone) && [...tones].some(directed)) {
          additional++;
          if (tones.has('偏吉') && tones.has('偏凶')) opposite++;
        }
      }
    }
    assert.equal(JSON.stringify(chart.reading), saved);
  }
}
assert.equal(charts, 1320);
assert.equal(years, 99149);
console.log({ charts, years, trials, differing, changedYears, additional, opposite });
