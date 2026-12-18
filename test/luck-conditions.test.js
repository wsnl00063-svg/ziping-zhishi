import test from 'node:test';
import assert from 'node:assert/strict';
import { annualForecast, forecastText } from '../src/fortune.js';
import { judgeChart } from '../src/zhenquan.js';
import { analyzePeriods } from '../src/relations.js';
import { chapterUrl } from '../src/classics.js';

const pillars = s => s.split(' ').map(ganZhi => ganZhi === '童限' ? null :
  { ganZhi, gan: ganZhi[0], zhi: ganZhi[1] });
function run(birth, steps) {
  const p = pillars(birth);
  const natal = judgeChart(p);
  const original = structuredClone(natal);
  const f = annualForecast(p, natal, analyzePeriods(p, pillars(steps)), 2026);
  assert.deepEqual(natal, original);
  return f;
}
const cases = f => f.conditions.paths.map(x => [x.label, x.tone]);

test('身强弱只有一路有依据，另一面不反断，不覆盖年度、不生成假设事件', () => {
  const f = run('己酉 丁丑 丙申 庚寅', '丙子 丙辰');
  assert.equal(f.pending, '轻重');
  assert.equal(f.tone, '条件不足');
  assert.equal(f.displayTone, '条件推演');
  assert.deepEqual(cases(f), [['若日主偏强',null],['若日主偏弱','偏吉']]);
  assert.match(f.conditions.lead, /透干相助与得根要分开看/);
  assert.match(f.conditions.scope, /大运另有未决条件/);
  assert.match(f.prediction, /^仅就原局长期倾向看，/);
  assert.doesNotMatch(f.prediction, /若日主|本年|流年/);
  assert.deepEqual(f.rows.at(-1).effects, []);
});

test('月令多候选得相反结论，列各自的理由，不能投票、相抵或并见', () => {
  const f = run('壬子 丁未 丙辰 己丑', '戊申 庚申');
  assert.equal(f.tone, '条件不足');
  assert.equal(f.pending, '分支未合');
  assert.deepEqual(cases(f), [['若取伤官','偏凶'],['若取劫财','偏吉']]);
  assert.match(f.conditions.paths[0].reason, /财又助杀/);
  assert.match(f.conditions.paths[1].reason, /食伤可化劫生财/);
  assert.doesNotMatch(f.basis, /吉凶并见/);
  assert.match(f.basis, /不能合并/);
  const row = f.rows.at(-1);
  assert.deepEqual(row.effects, []);
  assert.ok(!row.held?.length && !row.replaces?.length);
  assert.ok(f.rows.slice(0,-1).every(x => !x.conditions && !x.trials));
});

test('保留平稳、待核和规则未覆盖三种差别，取用相同缺项可合写一次', () => {
  const plain = run('戊辰 庚申 戊申 壬戌', '童限 甲戌');
  assert.deepEqual(cases(plain), [['若取食神','偏凶'],['若取偏财','平稳']]);
  const partial = run('庚戌 庚辰 己巳 辛未','乙亥 癸卯');
  assert.deepEqual(cases(partial), [['若取七杀','偏凶'],['若取偏财',null]]);
  assert.match(forecastText(partial), /若取偏财 → 待核/);
  const shared = run('己酉 丁丑 丙申 辛卯','丙子 丙辰');
  assert.deepEqual(cases(shared), [['无论取伤官或正财',null]]);
  assert.equal(shared.displayTone, '条件不足');
  const unsupported = run('丙辰 乙未 辛酉 辛卯','童限 甲子');
  assert.equal(unsupported.tone, '规则未覆盖');
  assert.equal(unsupported.conditions.paths[1].pending, '无条款');
  assert.match(unsupported.conditions.paths[1].reason, /未找到/);
});

test('杀食比较区分助食、助杀、相当，不把没有助益的另一方直接定凶', () => {
  const food = run('甲辰 庚申 甲戌 丙午', '童限 丙辰');
  const kill = run('丙子 庚申 甲午 丙子', '童限 庚午');
  assert.deepEqual(cases(food), [['若杀重食轻','偏吉'],['若食重杀轻',null],['若食杀相当',null]]);
  assert.deepEqual(cases(kill), [['若杀重食轻',null],['若食重杀轻','偏吉'],['若食杀相当',null]]);
  assert.deepEqual(food.conditions.chapters, ['论偏官取运']);
  assert.equal(food.pending,'轻重');
  assert.match(kill.conditions.scope, /仅看流年天干/);
});

test('日主强弱已有结论时只比较实际所需的财食、制护，不把日主再分两路', () => {
  const f = run('戊子 乙卯 乙卯 丙子','己未 壬申');
  assert.deepEqual(cases(f), [['若财食皆重','偏吉'],['若财食皆轻','偏凶']]);
  assert.deepEqual(f.conditions.chapters, ['论建禄月劫取运']);
  assert.match(f.conditions.lead,/日主偏强/);
  const seal = run('戊午 己未 癸酉 丙辰','癸亥 庚子');
  assert.deepEqual(cases(seal), [['若财不破印、杀能生印','偏吉'],['若财破印、转而助杀','偏凶']]);
  assert.equal(seal.tone,'条件不足');
  const limited = run('戊申 辛酉 乙巳 丙子','壬戌 壬子');
  assert.deepEqual(cases(limited), []);
  assert.match(limited.conditions.lead, /日主偏弱.*财不破印/);
});

test('月令没有可试分支时列真实藏干和待核对象，不能凭藏干编出多候选', () => {
  const f = run('庚戌 庚辰 己巳 辛未','己卯 甲寅');
  assert.equal(f.pending, '无分支');
  assert.equal(f.displayTone, f.tone);
  assert.deepEqual(cases(f), []);
  assert.match(f.conditions.lead,/辰月藏戊劫财、乙七杀、癸偏财.*透甲正官/);
  const g = run('庚戌 庚辰 己巳 辛未','癸酉 己未');
  assert.match(g.conditions.lead,/暂按偏财取用/);
});

test('导出保留前提、理由、范围和篇目，未定路径没有生效的干位和替代动作', () => {
  const f = run('壬子 丁未 丙辰 己丑','戊申 庚申');
  const t = forecastText(f);
  const { paths, chapters, question, lead, scope } = f.conditions;
  for (const x of [f.heading, f.basis, question, lead, scope]) assert.ok(t.includes(x));
  for (const p of paths) {
    assert.ok(t.includes(p.label + ' → ' + p.tone));
    assert.ok(t.includes(p.reason));
    assert.ok(!p.held && !p.replaces && !p.effects);
  }
  for (const chapter of chapters) {
    assert.ok(t.includes('《' + chapter + '》'));
    assert.match(chapterUrl({ chapter }), /\/\d{3}\/$/);
  }
});

test('原本同向时仍直接合判。缺时不试算，干合待核不借轻重条件越过', () => {
  const same = run('壬子 癸卯 庚戌 癸未', '丙午 甲申');
  assert.equal(same.tone,'偏吉');
  assert.equal(same.conditions,null);
  assert.equal(same.displayTone,same.tone);
  assert.match(forecastText(same), /若日主偏强.*\n若日主偏弱/);
  const f = run('辛酉 辛卯 乙酉 丙戌', '乙未 辛丑');
  assert.equal(f.pending,'干合');
  assert.equal(f.conditions,null);
  const p = pillars('甲辰 庚申 甲戌 丙午');
  p[3].estimated = true;
  assert.equal(annualForecast(p, judgeChart(p), [], 2026),null);
});
