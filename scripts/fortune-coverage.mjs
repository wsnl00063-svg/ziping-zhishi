// 只测规则覆盖，不使用真实生日、用户数据或古例答案，也不衡量应验率。
import assert from 'node:assert/strict';
import { buildChart } from '../src/chart.js';
import { annualForecast, forecastText } from '../src/fortune.js';
import { analyzePeriods } from '../src/relations.js';
import { chapterUrl } from '../src/classics.js';
import { unresolved } from '../src/luck-sequence.js';

function* originalSample() {
  for (let year = 1970; year < 2010; year += 2) {
    for (let month = 1; month <= 12; month++) {
      yield {
        year, month, day: 5 + (year + month) % 20, hour: (year + 3 * month) % 24,
        minute: 20, gender: month % 2 ? 'male' : 'female', longitude: 117.18, sect: 2, yunSect: 1
      };
    }
  }
}

function* secondSample() {
  let state = 404271;
  const pick = size => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return Math.floor(state / 4294967296 * size);
  };
  for (let i = 0; i < 480; i++) {
    yield {
      year: 1910 + pick(100), month: 1 + pick(12), day: 1 + pick(28),
      hour: pick(24), minute: pick(60), gender: pick(2) ? 'male' : 'female',
      longitude: [null, 87.62, 117.18, 121.47][pick(4)], sect: pick(2) + 1, yunSect: 1
    };
  }
}

function summarize(sample, expected) {
  let charts = 0;
  let years = 0;
  let withDirection = 0;
  const counts = { 偏吉: 0, 偏凶: 0, 吉凶并见: 0, 平稳: 0, 条件不足: 0, 原著未明: 0 };
  const pending = {};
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
        assert.equal(unresolved(row.tone), unresolved(report.tone));
        assert.equal(Boolean(row.pending), unresolved(report.tone));
        assert.equal(report.tone === '平稳', row.tone === '平稳');
        for (const item of report.rows) {
          assert(item.reason && item.chapters.length);
          for (const chapter of item.chapters) assert.match(chapterUrl({ chapter }), /\/\d{3}\/$/);
        }
        if (unresolved(row.tone)) {
          assert(row.pending);
          pending[row.pending] = (pending[row.pending] || 0) + 1;
        }
        counts[report.tone]++;
        years++;
      }
    }
    if (counts.偏吉 + counts.偏凶 > previous) withDirection++;
  }
  assert.equal(years, expected);
  const percent = count => (100 * count / years).toFixed(2) + '%';
  return { charts, withDirection, years, counts, pending,
    单向: percent(counts.偏吉 + counts.偏凶), 含并见: percent(counts.偏吉 + counts.偏凶 + counts.吉凶并见),
    平稳: percent(counts.平稳), 仍未定: percent(counts.条件不足 + counts.原著未明) };
}

console.log('原样本', summarize(originalSample(), 17993));
console.log('第二组', summarize(secondSample(), 36055));
