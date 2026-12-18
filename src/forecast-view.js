import { annualForecast } from './fortune.js';
import { monthOptions } from './luck-month.js';
import { judgeHypothesis } from './zhenquan.js';
import { analyzePeriods, element, hideOf, monthMeet, tenGod } from './relations.js';

// 候选只来自出生盘。运年一过就消失的藏干不能成为整盘固定前提。
export function trialOptions(chart) {
  const { reading, pillars } = chart;
  if (chart.isClassic || chart.unknownHour || !reading || reading.partial) return [];
  const options = [];
  if (reading.strength.verdict === '强弱未定') {
    for (const strength of ['偏强', '偏弱']) {
      options.push({ key: strength, label: '身' + strength, strength });
    }
  }
  if (!['多干并透', '杂气兼透', '月令会支'].includes(reading.pattern)) return options;
  const gods = monthOptions(pillars, reading, null, null)?.gods || [];
  if (gods.length < 2) return options;
  const meet = monthMeet(pillars.map(p => p.zhi));
  const picks = [];
  for (const god of gods) {
    const source = reading.evidence.stems.find(s => s.god === god);
    const center = meet && hideOf(meet[1])[0];
    const fromGroup = center && (source ? element(source.gan) === element(center) :
      tenGod(reading.strength.day, center) === god);
    // 同局中透出的阴阳两干不能互代。由透干立的候选，合去后不能仅凭同五行继续沿用。
    const choice = { key: god, label: '取' + god, god,
      group: fromGroup ? meet : null, groupStem: fromGroup ? source?.gan : null };
    const trial = judgeHypothesis(pillars, choice);
    if (trial?.subPattern && trial.usefulGod) picks.push(choice);
  }
  return picks.length >= 2 ? [...options, ...picks] : options;
}

// 大运与逐年对照采用同一前提。默认盘、假设盘各自合看岁运，不能只替换标签。
export function forecastView(chart, dayun, year, layers, key = '') {
  if (chart.isClassic || chart.unknownHour || chart.reading?.partial || !year) return null;
  const options = trialOptions(chart);
  const trial = options.find(o => o.key === key) || null;
  const reading = trial ? judgeHypothesis(chart.pillars, trial) : chart.reading;
  function calculate(item) {
    const current = item.year === year.year ? layers : analyzePeriods(chart.pillars, [dayun.detail, item.detail]);
    const baseline = annualForecast(chart.pillars, chart.reading, current, item.year);
    if (!trial) return { item, report: baseline, baseline };
    const report = annualForecast(chart.pillars, reading, current, item.year);
    report.trial = '假设' + trial.label;
    report.defaultTone = baseline.tone;
    report.defaultDisplay = baseline.displayTone;
    report.heading = '试算 · ' + report.trial + ' · ' + report.heading;
    const annual = report.rows.at(-1);
    report.prediction = '单看流年为“' + annual.tone + '”。' +
      (dayun.detail ? '全年还要合看大运。' : '尚未起运，直接对照原局。') +
      '试算不用于推测现实事件。';
    return { item, report, baseline };
  }
  const years = (dayun.years || [year]).map(calculate);
  const current = years.find(y => y.item.year === year.year) || calculate(year);
  return { ...current, options, trial, reading, years };
}

export function trialSummary(report) {
  const describe = (tone, shown) => tone + (shown === tone ? '' : '（' + shown + '）');
  return report?.trial ? '默认全年' + describe(report.defaultTone, report.defaultDisplay) +
    '。' + report.trial + '，全年' + describe(report.tone, report.displayTone) + '。' : '';
}
