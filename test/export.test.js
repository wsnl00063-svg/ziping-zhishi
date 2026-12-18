import assert from 'node:assert/strict';
import test from 'node:test';
import { buildChart, defaultSelection, flowDays, flowHours, solarMonthDates } from '../src/chart.js';
import { formatChartText } from '../src/export.js';
import { periodSummary } from '../src/plain.js';
import { analyzePeriods } from '../src/relations.js';

function makeExport(input, { note = '', now = Date.parse('2026-12-12T23:15:00+08:00') } = {}) {
  const chart = buildChart(input);
  chart.place = input.longitude == null ? '不校正（北京时间）' : '景德镇';
  const sel = defaultSelection(chart, now);
  const dayun = chart.dayun[sel.dayun];
  const year = dayun.years[sel.year];
  const month = year.months[sel.month];
  const dates = solarMonthDates(year.year);
  const days = flowDays(year.year, sel.month, chart.dayMaster, dates);
  const day = days[sel.day];
  const hours = flowHours(day, chart.dayMaster);
  const hour = hours[sel.hour];
  const summary = periodSummary(dayun, year, month, dates, sel.month, day, hour);
  const layers = analyzePeriods(chart.unknownHour ? chart.pillars.slice(0, 3) : chart.pillars, [
    dayun.detail,
    year.detail,
    month.detail,
    day.detail,
    hour.detail
  ]);
  return formatChartText({ chart, dayun, year, month, day, hour, summary, layers, note });
}

test('导出排盘纯文本包含四柱、真太阳时校正、岁运与干支关系', () => {
  const text = makeExport({
    name: '自己',
    gender: 'male',
    calendar: 'solar',
    year: 1990,
    month: 1,
    day: 27,
    hour: 8,
    minute: 30,
    leap: false,
    unknownHour: false,
    longitude: 117.18,
    sect: 2,
    yunSect: 1
  }, { note: '年度复盘' });

  assert.match(text, /【四柱排盘】/);
  assert.match(text, /盘主：自己（男）/);
  assert.match(text, /备注：年度复盘/);
  assert.match(text, /时间校正：景德镇，经度差 -11\.28 分钟/);
  assert.match(text, /四柱：己巳 {2}丁丑 {2}壬辰 {2}甲辰/);
  assert.match(text, /年柱：己巳（正官）｜藏干/);
  assert.match(text, /大运总览：/);
  assert.match(text, /【当前所选岁运】/);
  assert.match(text, /流年：丙午（2026年/);
  assert.match(text, /流月：庚子（大雪起/);
  assert.match(text, /流日：庚申（2026-12-12，农历冬月初四）/);
  assert.match(text, /流时：戊子（晚子 23:00–23:59）/);
  assert.match(text, /【《子平真诠》取格核对】/);
  assert.match(text, /参考篇目：/);
  assert.match(text, /【干支关系】/);
  assert.match(text, /流日 · 庚申：/);
  assert.match(text, /流时 · 戊子：/);
});

test('时辰不详时导出文本标明不详且干支关系不计时柱', () => {
  const text = makeExport({
    name: '',
    gender: 'female',
    calendar: 'solar',
    year: 2026,
    month: 12,
    day: 12,
    hour: 12,
    minute: 0,
    leap: false,
    unknownHour: true,
    longitude: null,
    sect: 2,
    yunSect: 1
  });

  assert.match(text, /盘主：未命名（女）/);
  assert.match(text, /四柱：丙午 {2}庚子 {2}庚申 {2}不详/);
  assert.match(text, /时柱：不详（按正午估算，干支关系不计时柱）/);
  assert.match(text, /（时辰不详，以下不计时柱）/);
  assert.match(text, /大运：未起运/);
});

test('晚子时交界盘导出纯文本注明换日模式并附对照盘四柱', () => {
  const input = {
    name: '交界盘',
    gender: 'male',
    calendar: 'solar',
    year: 2026,
    month: 12,
    day: 12,
    hour: 23,
    minute: 25,
    leap: false,
    unknownHour: false,
    longitude: 117.18,
    sect: 2,
    yunSect: 1
  };
  const chart = buildChart(input);
  chart.place = '景德镇';
  const altChart = buildChart({ ...input, sect: 1 });
  altChart.place = '景德镇';
  const sel = defaultSelection(chart, Date.parse('2026-12-12T23:25:00+08:00'));
  const dayun = chart.dayun[sel.dayun];
  const year = dayun.years[sel.year];
  const month = year.months[sel.month];
  const dates = solarMonthDates(year.year);
  const days = flowDays(year.year, sel.month, chart.dayMaster, dates);
  const day = days[sel.day];
  const hours = flowHours(day, chart.dayMaster);
  const hour = hours[sel.hour];
  const summary = periodSummary(dayun, year, month, dates, sel.month, day, hour);
  const layers = analyzePeriods(chart.pillars, [dayun.detail, year.detail, month.detail, day.detail, hour.detail]);
  const text = formatChartText({ chart, altChart, dayun, year, month, day, hour, summary, layers });

  assert.match(text, /晚子时交界：当前按子正换日（00:00 换日，当日日柱）推演/);
  assert.match(text, /交界对照盘（子初换日）：丙午 {2}庚子 {2}辛酉 {2}戊子（日主 辛金）/);
});

test('复制文本与所选交节时段、三会显示一致', () => {
  const input = { gender: 'male', calendar: 'solar', year: 1990, month: 1, day: 27, hour: 8, minute: 30, longitude: null };
  const before = makeExport(input, { now: Date.parse('2027-02-04T09:46:17+08:00') });
  const after = makeExport(input, { now: Date.parse('2027-02-04T09:46:18+08:00') });
  assert.match(before, /流月：辛丑.*[\s\S]*09:00:00–09:46:17/);
  assert.match(after, /流月：壬寅.*[\s\S]*09:46:18–10:59:59/);
  const summer = makeExport({ ...input, year: 1990, month: 5, day: 19 },
    { now: Date.parse('2027-02-04T10:00:00+08:00') });
  assert.match(summer.split('【干支关系】')[1], /流年 · 丁未：.*巳午未南方火局（三会）/);
});

test('复制文本有原局强弱与格局依据，不输出重复的岁运摘要', () => {
  const input = { gender: 'male', year: 1990, month: 1, day: 27, hour: 8, minute: 30, longitude: null };
  const complete = makeExport(input);
  const partial = makeExport({ ...input, unknownHour: true });
  assert.match(complete, /强弱依据　/);
  assert.match(complete, /【原局与岁运推演】[\s\S]*盘面走势参考[\s\S]*依据　《论/);
  assert.doesNotMatch(complete, /实际经历|核对结果|现实推测|考评|回款|交付/);
  assert.doesNotMatch(partial, /【原局与岁运推演】|盘面走势参考|现实推测|偏吉|偏凶/);
  assert.match(partial, /强弱未定　缺少时柱/);
  assert.match(partial, /初核：待核/);
  assert.doesNotMatch(partial.split('强弱依据　')[1].split('\n')[0], /时支|时干/);
  assert.ok((complete.split('【干支关系】')[0].match(/^大运 · /gm) || []).length <= 1);
});

test('公历复现 · 导出与年度推演共用四库冲和本命巳酉减冲的判断', () => {
  const first = makeExport({ gender: 'male', year: 1970, month: 4, day: 13, hour: 12, minute: 30, longitude: null });
  assert.match(first, /土正官已透，四库冲动不据此判破/);
  assert.doesNotMatch(first, /提纲被冲/);
  const second = makeExport({ gender: 'female', year: 1978, month: 9, day: 19, hour: 10, minute: 30, longitude: null },
    { now: Date.parse('2032-05-01T12:00:00+08:00') });
  assert.match(second, /2032年 · 壬子 · 偏吉/);
  assert.match(second, /〔平稳〕大运 · 乙卯.*巳酉相会/);
  assert.doesNotMatch(second, /未见解冲条件|暂不定向/);
});

test('个人盘只列印财先后及作用，不把原文人生结论带入导出', () => {
  const input = { year: 1991, month: 8, day: 10, hour: 12, minute: 0, longitude: null };
  for (const unknownHour of [true, false]) {
    const text = makeExport({ ...input, unknownHour });
    assert.match(text, /《论生克先后分吉凶》.*印先财后.*克印/);
    assert.doesNotMatch(text, /晚境|晚景|财在时干|其凶立至|反见其灾|逢财即危/);
  }
});

test('个人盘不导出从儿、见杀从财或未齐局的化木条款，保留原局和干支关系', () => {
  for (const [year, month, day, hour] of [[1993, 9, 25, 18], [1993, 9, 13, 0], [1992, 2, 21, 4]]) {
    const text = makeExport({ year, month, day, hour, minute: 0, longitude: null });
    assert.doesNotMatch(text, /从儿|杂格线索|杂格取运|《论杂格》|弃命从财|丁壬化木/);
    assert.match(text, /月令藏干/);
    assert.match(text, /【干支关系】/);
  }
});

test('缺时导出只列三柱，完整四柱的三刑仍作事实保留', () => {
  const partial = makeExport({ year: 1990, month: 2, day: 18, unknownHour: true });
  assert.match(partial, /日时用时（北京）：1990-02-18 12:00（估）/);
  assert.match(partial, /相神线索：仅见三柱，相神待核/);
  assert.match(partial, /已知三柱：/);
  assert.doesNotMatch(partial, /四支|时干|时支|成败救应：|依格取运|相神根气/);
  const full = makeExport({ year: 1991, month: 6, day: 24, hour: 20, minute: 0, longitude: null });
  assert.match(full, /原局：丑未戌三刑/);
  assert.doesNotMatch(full, /地支财局|因成得败：食神/);
});
