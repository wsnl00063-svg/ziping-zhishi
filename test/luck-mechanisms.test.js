import assert from 'node:assert/strict';
import test from 'node:test';
import { binderOf, bindingOf, roots, hideOf } from '../src/branches.js';
import { natalEvidence, analyzePeriods } from '../src/relations.js';
import { judgeChart } from '../src/zhenquan.js';
import { rootProfile, compareRoots, stemSignal } from '../src/luck-stems.js';
import { unavailable } from '../src/luck-state.js';
import { commonJudgment } from '../src/luck-alternatives.js';
import { annualForecast, forecastText } from '../src/fortune.js';
import { independentSample, validationSample } from '../scripts/fortune-samples.mjs';

const columns = text => text.split(' ').map(ganZhi => ganZhi === '童限' ? null :
  { ganZhi, gan: ganZhi[0], zhi: ganZhi[1] });
const read = text => judgeChart(columns(text));
const report = (birth, periods) => {
  const p = columns(birth);
  return annualForecast(p, judgeChart(p), analyzePeriods(p, columns(periods)), 2026);
};
const last = (birth, periods) => report(birth, periods).rows.at(-1);

test('年庚月乙日乙、年丁月壬日丁，年月先合，本身之合不另算争合', () => {
  for (const text of ['庚辰 乙酉 乙亥 壬午','丁未 壬子 丁丑 庚寅']) {
    const r = read(text);
    const [a, b] = r.evidence.stems;
    assert.equal(bindingOf(a, r.evidence.stems, r.combines).status, 'paired');
    assert.equal(binderOf(a, r.evidence.stems, r.combines), b);
    assert.equal(unavailable(r, b), true);
    assert.ok(r.combines.some(c => c.type === 'self'));
    assert.ok(!r.combines.some(c => c.contested || c.type === 'multiple'));
  }
  const p = '庚辰 乙酉 乙亥 壬午';
  assert.equal(read(p).subPattern.id, 'sha_yinhua');
  assert.match(last(p, '童限 戊戌').reason, /财坏印/);
  assert.equal(read('庚辰 丙酉 乙亥 壬午').subPattern.id, 'sha_guan');
});

test('真争合没有唯一合主，也不能当作自由之干。中隔克制的另一合不来争', () => {
  const r = read('乙卯 庚辰 甲寅 乙亥');
  const stems = r.evidence.stems;
  const status = bindingOf(stems[1], stems, r.combines);
  assert.equal(status.status, 'contested');
  assert.equal(status.partners.length, 2);
  assert.equal(binderOf(stems[1], stems, r.combines), null);
  assert.ok(unavailable(r, stems[1]));
  const blocked = read('己酉 甲寅 乙未 己卯');
  const [first, middle, end] = blocked.evidence.stems;
  assert.equal(binderOf(middle, blocked.evidence.stems, blocked.combines), first);
  assert.ok(!unavailable(blocked, end));
});

test('阴长生有浅根，不能生成不存在的藏干、透清或阳干重根', () => {
  for (const [birth, gan, zhi] of [['庚辰 丁巳 乙未 癸巳','乙','午'], ['壬子 甲子 丁亥 庚申','丁','酉']]) {
    const p = columns(birth);
    assert.deepEqual(roots(gan, zhi), []);
    assert.ok(!hideOf(zhi).includes(gan));
    const before = rootProfile(p).byStem[gan];
    const after = rootProfile(p, zhi).byStem[gan];
    assert.equal(after.count, before.count + 1);
    assert.equal(after.deepCount, before.deepCount);
    const replaced = p.map((a, i) => i === 3 ? { gan: a.gan, zhi } : a);
    assert.match(natalEvidence(replaced).rootText, /阴长生浅根/);
    assert.ok(!natalEvidence(replaced).same.some(line => line.includes(zhi + '藏')));
  }
  const layers = analyzePeriods(columns('庚申 壬申 乙酉 辛巳'), columns('童限 甲午'));
  assert.match(layers[1].headline, /阴长生/);
  assert.doesNotMatch(layers[1].focus, /午中藏乙|中藏，/);
});

test('伤官生财时来杀有劫相合可存财，运年争合时不能重复取清', () => {
  const p = '己酉 丁丑 丙申 庚寅';
  const row = last(p, '童限 壬子');
  assert.equal(row.tone, '偏吉');
  assert.ok(row.chapters.includes('论十干配合性情'));
  assert.match(row.reason, /劫合来杀/);
  assert.equal(last(p, '壬午 壬子').pending, '干合');
});

test('合去独食与另有争合分查，不能把一切五合都当作救应', () => {
  const p = '癸酉 甲子 辛卯 庚寅';
  const row = last(p, '丁巳 戊子');
  assert.equal(row.tone, '偏凶');
  assert.match(row.reason, /独食受合/);
  assert.equal(last(p, '戊巳 戊子').pending, '干合');
});

test('相对轻重以双方可能范围为限，有冲根不判相当，方向可被冲根逆转时待核', () => {
  const weak = { deepCount: 0, count: 1, disturbed: true, maxCount: 2, maxDeep: 1 };
  const strong = { deepCount: 2, count: 3, maxCount: 3, maxDeep: 2 };
  assert.equal(compareRoots(weak, strong), '右重');
  assert.equal(compareRoots(strong, weak), '左重');
  assert.equal(compareRoots(weak, { ...strong, deepCount: 1 }), '待核');
  assert.equal(compareRoots(weak, weak), '待核');
  assert.equal(compareRoots(strong, { ...strong, maxDeep: 3 }), '待核');
  assert.equal(compareRoots(strong, strong), '相当');
});

test('财食皆有重根时可局部取助身，不改写原局强弱', () => {
  const p = '壬子 癸卯 庚戌 癸未';
  assert.equal(read(p).strength.verdict, '强弱未定');
  assert.match(last(p, '甲辰 庚申').reason, /财食皆有重根/);
  assert.equal(read(p).strength.verdict, '强弱未定');
  assert.doesNotMatch(last(p, '乙巳 壬午').reason, /财食皆有重根/);
});

test('有根之财初透与再透有别，冲动提纲也须另查', () => {
  const p = '壬子 壬寅 庚辰 辛巳';
  assert.match(last(p, '童限 甲寅').reason, /财得清用/);
  assert.doesNotMatch(last(p, '甲寅 甲寅').reason, /初透一位/);
  assert.equal(last(p, '童限 甲申').pending, '冲合');
});

test('流年添根须有确立的运干喜忌，运中会局未决不能借用', () => {
  const p = '庚戌 癸未 癸卯 甲子';
  const y = last(p, '丙戌 癸未');
  assert.equal(y.tone, '偏凶');
  assert.match(y.reason, /丙正财添余气根/);
  assert.ok(y.effects.some(e => e.source === 'branch' && e.targets.includes('丙')));
  assert.doesNotMatch(last(p, '丁亥 癸未').reason, /运干原有作用得根/);
});

test('互用兼看可合伤存官、合杀存财，年干另有争合则待核', () => {
  for (const [p, steps, disputed, proof] of [
    ['戊寅 甲寅 癸未 戊午', '癸丑 己卯', '己丑 己卯', /合伤存官/],
    ['甲申 丙寅 庚申 乙酉', '己未 辛卯', '辛未 辛卯', /合杀存财/]
  ]) {
    assert.equal(report(p, steps).tone, '偏吉');
    assert.match(last(p, steps).reason, proof);
    assert.equal(report(p, disputed).tone, '条件不足');
    assert.equal(read(p).usefulGod, '');
  }
});

test('财食并透虽相生，遇杀一篇不忌、一篇不美，仍须保留分歧', () => {
  const p = '戊辰 庚申 戊申 壬戌';
  const row = last(p, '童限 甲戌');
  assert.equal(row.pending, '分支未合');
  assert.match(row.reason, /食神生财.*偏凶.*平稳/);
  assert.equal(last(p, '童限 戊辰').pending, '分支未合');
});

test('大运补出官星方可按财官配印看，童限没有运干', () => {
  const p = '庚戌 壬午 壬申 庚戌';
  assert.match(last(p, '己卯 庚辰').reason, /己正官已透.*财旺生官/);
  assert.equal(last(p, '童限 庚辰').tone, '条件不足');
});

test('强弱两路同向时列出依据，只有一路能判断时不采用', () => {
  const p = '壬子 癸卯 庚戌 癸未';
  const f = report(p, '丙午 甲申');
  assert.equal(f.tone, '偏吉');
  assert.match(forecastText(f), /若日主偏强.*\n若日主偏弱/);
  assert.equal(report('己酉 丁丑 丙申 庚寅', '丙子 丙辰').tone, '条件不足');
});

test('合与不合、冲与不冲分别推演，只取独立作用相同的方向', () => {
  const joined = report('丁卯 庚戌 庚子 丙戌', '丁未 乙未');
  assert.match(forecastText(joined), /若两干受合.*\n若仍能各自作用/);
  const clash = report('壬戌 壬子 丙子 己丑', '乙巳 庚午');
  assert.equal(clash.tone, '偏凶');
  assert.match(forecastText(clash), /若冲有效.*\n若冲受牵制/);
  assert.equal(report('乙亥 戊子 丙子 己丑', '甲申 丙午').pending, '冲合');
});

test('假设间一吉一凶不能算并见，缺证、不一致撤销、单边证据均不算共识', () => {
  const path = (tone, replaces = []) => ({ label: '假定', result: {
    tone, reason: '条件', chapters: ['论行运'], replaces,
    effects: [{ source: 'stem', tone, reason: '条件', targets: ['甲'] }]
  } });
  const agree = (...paths) => commonJudgment(paths, '复核', '论行运');
  assert.equal(agree(path('偏吉'), path('偏凶')), null);
  assert.equal(agree(path('偏吉'), path('规则未覆盖')), null);
  assert.equal(agree(path('偏吉'), path('偏吉', ['stem'])), null);
  assert.equal(agree(path('吉凶并见'), path('吉凶并见')), null);
  assert.equal(agree(path('偏吉')), null);
  assert.equal(agree(path('偏凶'), path('偏凶')).tone, '偏凶');
});

test('印用官带伤食，印重未证不等于印轻。另有官根时须保留支上证据', () => {
  const p = '丙申 癸巳 己亥 甲戌';
  assert.match(last(p, '庚子 癸卯').reason, /卯为时干甲.*添本气根/);
  assert.equal(last(p, '庚子 癸酉').tone, '条件不足');
  const birth = '丙午 己亥 乙酉 庚辰';
  const r = read(birth);
  const profile = rootProfile(columns(birth));
  assert.equal(r.subPattern.id, 'yin_guan_shishang');
  assert.equal(profile.印.heavy, false);
  assert.equal(profile.印.light, false);
  assert.equal(stemSignal(r, '偏财', profile), null);
  assert.equal(last(birth, '童限 己丑').tone, '规则未覆盖');
  assert.match(last(birth, '童限 己酉').reason, /酉为时干庚.*添本气根/);
  const light = { ...profile, 印: { deep: false, heavy: false, light: true, count: 1, deepCount: 0 } };
  assert.match(stemSignal(r, '偏财', light).reason, /印轻逢财/);
});

test('第三组固定种子、按月分层，覆盖闰日且与旧样本出生年份隔离', () => {
  const group = [...independentSample()];
  assert.equal(group.length, 360);
  assert.deepEqual(group, [...independentSample()]);
  assert.equal(group.filter(x => x.gender === 'male').length, 180);
  assert.ok(group.every(x => x.year >= 2011 && x.year <= 2025));
  assert.ok(group.some(x => x.month === 2 && x.day === 29));
});

test('第四组单独留作验证，夜间四个小时和换日口径均衡', () => {
  const group = [...validationSample()];
  assert.equal(group.length, 240);
  assert.deepEqual(group, [...validationSample()]);
  assert.equal(group.filter(x => x.gender === 'male').length, 120);
  for (const hour of [22, 23, 0, 1]) {
    for (const sect of [1, 2]) assert.equal(group.filter(x => x.hour === hour && x.sect === sect).length, 30);
  }
});
