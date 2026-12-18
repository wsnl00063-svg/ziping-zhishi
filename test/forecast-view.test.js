import assert from 'node:assert/strict';
import test from 'node:test';
import { buildChart, solarMonthDates } from '../src/chart.js';
import { periodSummary } from '../src/plain.js';
import { forecastView, trialOptions, trialSummary } from '../src/forecast-view.js';
import { annualForecast, periodReason } from '../src/fortune.js';
import { formatChartText } from '../src/export.js';
import { analyzePeriods, relationMap } from '../src/relations.js';
import { judgeChart, judgeHypothesis, judgeRemaining, analyzeLuckDetailed } from '../src/zhenquan.js';

const input = { year: 1972, month: 7, day: 24, hour: 1, minute: 20, gender: 'male',
  longitude: null, sect: 2, yunSect: 1 };
const chart = buildChart(input);
const split = text => text.split(' ').map(ganZhi => ({ ganZhi, gan: ganZhi[0], zhi: ganZhi[1] }));

function select(chart, target, key = '') {
  const dayun = chart.dayun.find(d => d.years.some(y => y.year === target));
  const year = dayun.years.find(y => y.year === target);
  const month = year.months[0];
  const summary = periodSummary(dayun, year, month, solarMonthDates(target), 0);
  const details = [dayun.detail, year.detail, month.detail];
  const layers = analyzePeriods(chart.pillars, details);
  const view = forecastView(chart, dayun, year, layers, key);
  const rows = analyzeLuckDetailed(chart.pillars, view?.reading || chart.reading, layers, details, view?.report);
  const text = formatChartText({ chart, dayun, year, month, summary, layers, view });
  return { view, rows, text, layers };
}

test('大运已合住年干庚，流年与复制文本都按余干复核印绶遇财', () => {
  const fixed = buildChart({ ...input, year: 1980, month: 11, day: 17, hour: 8, gender: 'female' });
  const { view, rows, text } = select(fixed, 2001);
  assert.equal(fixed.reading.subPattern.id, 'yin_sha_shishang');
  assert.equal(view.report.tone, '偏吉');
  assert.equal(rows[0].verdict, view.report.rows[1]);
  assert.equal(rows[1].verdict, view.report.rows[2]);
  assert.match(periodReason(rows[1].verdict), /印绶遇财.*官印可护印/);
  assert(text.includes(periodReason(rows[1].verdict)));
  assert.match(text, /大运已牵住年干庚七杀/);
  assert.doesNotMatch(text, /逢正官易混杀又犯伤官/);
  assert.equal(rows[2].verdict, null);
  assert.equal(rows[2].headline, '只列干支关系');
  assert(rows.every(row => !row.luckMatches.length && !row.specialLuckMatches.length));
  assert.deepEqual(trialOptions(fixed), []);
});

test('岁运同字时以实际合前和各条留法的子格为准，不用原局标题解释合后作用', () => {
  const source = buildChart({ ...input, year: 1970, month: 2, day: 17, hour: 8, gender: 'female' });
  const { rows, text } = select(source, 1995);
  const reason = periodReason(rows[1].verdict);
  assert.match(reason, /岁运同字.*合前为印格待配，合后候选为印格用官.*官印相生/);
  assert.doesNotMatch(reason, /印格用食伤/);
  assert(text.includes(reason));
});

test('同年不同前提分别重判原局、运、年，流年作用与全年合断分开', () => {
  const base = select(chart, 1980).view;
  assert.equal(base.report.displayTone, '条件推演');
  const hurt = select(chart, 1980, '伤官');
  const peer = select(chart, 1980, '劫财');
  assert.equal(hurt.view.reading.pattern, '伤官格');
  assert.equal(hurt.rows[0].verdict.tone, '偏吉');
  assert.equal(hurt.rows[1].verdict.tone, '偏凶');
  assert.equal(hurt.view.report.tone, '吉凶并见');
  assert.match(hurt.text, /试算说明　单看流年为“偏凶”。全年还要合看大运/);
  assert.equal(peer.view.reading.pattern, '月劫格');
  assert.equal(peer.view.reading.usefulGod, '七杀');
  assert.equal(peer.view.report.tone, '偏吉');
  assert.equal(peer.view.reading.strength.verdict, '强弱未定');
  assert.deepEqual(hurt.view.baseline, base.report);
  assert.deepEqual(peer.view.baseline, base.report);
});

test('十年对照对每年独立计算，一致保留未决条件且不改写原盘', () => {
  const saved = JSON.stringify(chart);
  const { view, text } = select(chart, 1980, '伤官');
  assert.equal(view.years.length, 10);
  assert.equal(view.years.filter(t => ['偏吉','偏凶','吉凶并见'].includes(t.report.tone)).length, 5);
  assert.match(text, /【同运逐年对照 · 假设取伤官】/);
  assert.doesNotMatch(text, /盘面走势参考|现实推测|undefined/);
  for (const { report, baseline, item } of view.years) {
    const layers = analyzePeriods(chart.pillars, [chart.dayun[1].detail, item.detail]);
    assert.deepEqual(baseline, annualForecast(chart.pillars, chart.reading, layers, item.year));
    assert.deepEqual(report.rows, annualForecast(chart.pillars, view.reading, layers, item.year).rows);
    assert(text.includes(item.year + '年 ' + item.ganZhi + '　' + trialSummary(report)));
  }
  assert.equal(JSON.stringify(chart), saved);
  assert.doesNotMatch(select(chart, 1980).text, /假设取伤官|同运逐年对照/);
});

test('只选一个前提，选择强弱不替人决定主格，非法或组合前提回到默认', () => {
  assert.deepEqual(trialOptions(chart).map(o => o.key), ['偏强','偏弱','伤官','劫财']);
  const weak = select(chart, 1980, '偏弱').view;
  assert.equal(weak.reading.pattern, '杂气兼透');
  assert.equal(weak.reading.strength.verdict, '偏弱');
  assert.equal(weak.report.tone, '条件不足');
  for (const key of ['偏弱+伤官', '正官', '__proto__']) {
    const { view } = select(chart, 1980, key);
    assert.equal(view.trial, null);
    assert.equal(view.reading, chart.reading);
    assert.equal(view.report, view.baseline);
  }
});

test('身弱有据可试时仍允许身强一支未定，运中才出现的候选不作原局开关', () => {
  const source = buildChart({ ...input, year: 1970, month: 4, day: 19, hour: 14, gender: 'female' });
  assert.deepEqual(trialOptions(source).map(o => o.key), ['偏强', '偏弱']);
  assert.equal(select(source, 2039).view.report.displayTone, '条件推演');
  assert.equal(select(source, 2039, '偏弱').view.report.tone, '偏吉');
  assert.equal(select(source, 2039, '偏强').view.report.tone, '条件不足');
  assert.equal(source.reading.strength.verdict, '强弱未定');
});

test('合去仅有的透干后，不强留原先试取的伤官或同五行会支候选', () => {
  const hurt = select(chart, 1980, '伤官').view.reading;
  const left = hurt.evidence.stems.filter(s => s.gan !== '己');
  assert.equal(judgeRemaining(chart.pillars, left, [], hurt.assumption).pattern, '月劫格');
  const pillars = split('壬子 甲辰 壬午 戊申');
  const reading = judgeChart(pillars);
  const peer = trialOptions({ reading, pillars }).find(o => o.god === '比肩');
  assert.equal(peer.groupStem, '壬');
  assert.equal(judgeRemaining(pillars, reading.evidence.stems, [], peer).pattern, '月劫格');
  const remains = reading.evidence.stems.filter(s => s.gan !== '壬');
  assert.equal(judgeRemaining(pillars, remains, [], peer).pattern, '月令会支');
});

test('月令会支区分会局同气的明干和仅有会支，不能把庚当作丑中所藏的辛', () => {
  function pick(input, god) {
    const pillars = split(input);
    const choice = trialOptions({ pillars, reading: judgeChart(pillars) }).find(o => o.god === god);
    return judgeHypothesis(pillars, choice);
  }
  const shown = pick('庚午 己丑 癸酉 丁巳', '正印');
  assert.match(shown.usefulText, /巳酉丑三合且庚透干/);
  assert.doesNotMatch(shown.reasons.join(''), /要透干|未透干/);
  const hidden = pick('乙卯 己丑 癸酉 丁巳', '偏印');
  assert.match(hidden.reasons.join(''), /仅据巳酉丑三合试取偏印，未见偏印透干/);
});

test('起运前只核流年，不用流年占大运的位置', () => {
  const { rows, view, text } = select(chart, 1973, '伤官');
  assert.equal(view.years.length, 5);
  assert.equal(view.report.rows.length, 2);
  assert.equal(rows[0].verdict, undefined);
  assert.equal(rows[1].verdict, view.report.rows[1]);
  assert.match(text, /【起运前逐年对照 · 假设取伤官】/);
});

test('缺时盘与古例不开放个人试算，缺时导出不夹带时柱和吉凶', () => {
  const partial = buildChart({ ...input, unknownHour: true });
  const { view, text } = select(partial, 1980, '伤官');
  assert.equal(view, null);
  assert.deepEqual(trialOptions(partial), []);
  assert.doesNotMatch(text, /假设取伤官|偏吉|偏凶|时支|时干/);
  assert.deepEqual(trialOptions({ ...chart, isClassic: true }), []);
  assert.equal(forecastView({ ...chart, isClassic: true }, null, null, [], '偏弱'), null);
});

test('干支同字重见按干支位置分别关联，不把另一柱同字当成本次配对', () => {
  const p = split('甲子 甲戌 乙卯 己卯');
  const { sections } = relationMap(p, analyzePeriods(p, split('己丑')));
  assert.deepEqual(sections[1].items.filter(x => x.kind === '五合').map(x => x.targets),
    [['4-gan','0-gan'], ['4-gan','1-gan']]);
  assert.equal(sections[0].items.filter(x => x.kind === '相刑').length, 2);
  assert(!sections[0].items.some(x => x.kind === '透干' && x.targets.includes('2-gan')));
  assert(sections[1].items.some(x => x.kind === '六合' && x.targets.includes('0-zhi')));
});

test('缺时和童限保留空位，三刑只在首次补齐时列出，不引用之后的流月', () => {
  const p = split('丙寅 癸巳 丙子 庚申');
  p[3].estimated = true;
  const map = relationMap(p, analyzePeriods(p, [null, ...split('戊申 庚申')]));
  assert.deepEqual(map.positions.map(p => p.index), [0,1,2,5,6]);
  const all = map.sections.flatMap(s => s.items);
  assert.deepEqual(all.filter(x => x.kind === '三刑').map(x => x.targets), [['0-zhi','1-zhi','5-zhi']]);
  assert(!all.some(x => x.kind === '三合'));
  assert(!map.sections[1].items.some(x => x.targets.some(t => t.startsWith('6-'))));
  assert(map.sections[2].items.some(x => x.kind === '同支'));
  assert(all.some(x => x.kind === '透干' && x.targets.includes('5-gan')));
});

test('同层可补齐三合与三会，整柱重复标两字，复制文本和页面关系来自同一张表', () => {
  const p = split('壬申 甲子 丙寅 辛卯');
  const { sections } = relationMap(p, analyzePeriods(p, split('戊辰 戊辰')));
  assert.deepEqual(sections[1].items.filter(x => x.kind.startsWith('三')).map(x => x.targets),
    [['0-zhi','1-zhi','4-zhi'], ['2-zhi','3-zhi','4-zhi']]);
  assert.equal(sections[2].items.find(x => x.kind === '重见').targets.length, 4);
  const { layers, text } = select(chart, 1980);
  for (const { items } of relationMap(chart.pillars, layers).sections) {
    for (const item of items) assert(text.includes(item.text));
  }
});
