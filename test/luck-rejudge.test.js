import test from 'node:test';
import assert from 'node:assert/strict';
import { judgeChart, judgeRemaining } from '../src/zhenquan.js';
import { analyzePeriods } from '../src/relations.js';
import { annualForecast, forecastText } from '../src/fortune.js';

const pillars = s => s.split(' ').map(ganZhi => ganZhi === '童限' ? null :
  { ganZhi, gan: ganZhi[0], zhi: ganZhi[1] });
const forecast = (p, steps, r = judgeChart(p)) =>
  annualForecast(p, r, analyzePeriods(p, pillars(steps)), 2026);
const last = (birth, steps) => forecast(pillars(birth), steps).rows.at(-1);
function without(birth, ...omitted) {
  const p = pillars(birth);
  const natal = judgeChart(p);
  return judgeRemaining(p, natal.evidence.stems.filter(s => !omitted.includes(s.index)));
}

test('重判用同一套取格流程，不撤干时重现原局。空明干不等于缺时', () => {
  for (const birth of ['戊辰 庚申 戊申 壬戌','己巳 甲寅 甲子 庚午','丙戌 戊戌 辛未 壬辰','戊戌 辛卯 甲子 庚午']) {
    const p = pillars(birth);
    const r = judgeChart(p);
    const view = judgeRemaining(p, [...r.evidence.stems].reverse());
    for (const key of ['pattern','usefulGod','subPattern','strength','status','saves','breaks','phaseGod','reversals','purityNotes']) {
      assert.deepEqual(view[key], r[key], birth + ' ' + key);
    }
    const empty = judgeRemaining(p, []);
    assert.equal(empty.partial, false);
    assert.equal(empty.strength.day, p[2].gan);
    assert.equal(empty.strength.month, p[1].zhi);
    assert.equal(empty.evidence.stems.length, 0);
    assert.equal(judgeRemaining(p.slice(0,3), []), null);
    assert.equal(judgeRemaining([...p.slice(0,3), { ...p[3], estimated: true }], []), null);
    assert.throws(() => judgeRemaining(p, [{ index: 2, gan: p[2].gan }]), /干位/);
    assert.throws(() => judgeRemaining(p, [r.evidence.stems[0],r.evidence.stems[0]]), /干位/);
  }
});

test('兼透退回单透，四支不消失，保留时位，不把运干填回月干', () => {
  const p = pillars('戊辰 庚申 戊申 壬戌');
  const r = judgeChart(p);
  assert.equal(r.pattern, '多干并透');
  const left = r.evidence.stems.filter(s => s.index !== 1);
  const view = judgeRemaining(p, left);
  assert.equal(view.pattern, '偏财格');
  assert.match(view.evidence.reveals, /壬透于时干/);
  assert.deepEqual(view.evidence.stems.map(s => s.index), [0,3]);
  assert.deepEqual(view.evidence.same, r.evidence.same);
  const luck = judgeRemaining(p, [...left, { index: 4, gan: '庚' }]);
  assert.equal(luck.pattern, '多干并透');
  assert.match(luck.evidence.reveals, /庚透于大运干/);
  assert.doesNotMatch(luck.evidence.reveals, /月干/);
  assert.equal(luck.sequence?.direction || '', '');
});

test('阳刃合官留杀、禄劫撤财、生克先后与相神被合都不沿用旧分支', () => {
  const blade = without('戊戌 辛卯 甲子 庚午', 1);
  assert.equal(blade.pattern, '阳刃格');
  assert.equal(blade.usefulGod, '七杀');
  assert.equal(blade.subPattern.id, 'ren_sha');
  assert.deepEqual(blade.phaseGod.candidates.map(s => s.gan), ['庚']);
  const lu = without('己巳 甲寅 甲子 庚午', 0);
  assert.equal(lu.subPattern.id, 'lujie_sha');
  assert.deepEqual(lu.phaseGod.candidates, []);
  const order = without('丙戌 戊戌 辛未 壬辰', 1);
  assert.equal(order.pattern, '正官格');
  assert.deepEqual(order.reversals, []);
  const seal = without('丁卯 癸酉 甲辰 戊戌', 1);
  assert.equal(seal.subPattern.id, 'guan_shang');
  assert.equal(seal.status, '有破');
  assert.deepEqual(seal.phaseGod.warnings, []);
  assert.deepEqual(seal.combines, []);
});

test('甲用酉官的丁伤癸印戊财例，丁已不在时不能再援用原来的合印条件', () => {
  const p = pillars('丁卯 癸酉 甲辰 戊戌');
  assert.equal(judgeChart(p).combines[0].type, 'spaced');
  const left = without('丁卯 癸酉 甲辰 戊戌', 0);
  assert.equal(left.combines[0].type, 'blocked');
  assert.deepEqual(left.combines[0].indices, [1, 3]);
});

test('阳刃重查余干后无官杀可取新杀制刃，合一留一有官时仍核官杀并出', () => {
  const absent = last('丙辰 辛卯 甲辰 己巳', '甲午 庚寅');
  assert.equal(absent.tone, '偏吉');
  assert.match(absent.reason, /补上制刃/);
  const kept = last('丙辰 辛卯 甲辰 辛巳', '甲午 庚寅');
  assert.equal(kept.tone, '偏凶');
  assert.match(kept.reason, /杀来并出/);
});

test('大运牵住唯一透干后重新按杂气核对，不能沿用原食神生财', () => {
  const p = pillars('癸丑 乙丑 辛酉 壬辰');
  const r = judgeChart(p);
  const original = structuredClone(r);
  const base = forecast(p, '童限 庚申', r);
  const f = forecast(p, '戊午 庚申', r);
  assert.equal(base.tone, '偏凶');
  assert.equal(f.pending, '无分支');
  assert.match(f.rows[2].reason, /杂气月/);
  assert.match(f.rows[2].evidence.join(''), /余下明干复核/);
  assert.deepEqual(r, original);
  assert.deepEqual(forecast(p, '童限 庚申', r), base);
});

test('合杀后印用杀转为印绶遇财，新官不再与已受合的杀混杂', () => {
  const p = pillars('庚申 丁亥 甲午 戊辰');
  const f = forecast(p, '乙酉 辛巳');
  const { before, paths } = f.rows[1].review;
  assert.equal(before.branch, '印用杀兼食伤');
  assert.equal(paths[0].after.branch, '印绶遇财');
  assert.ok(paths[0].change.lost.includes('财又转生七杀'));
  assert.equal(f.tone, '偏吉');
  assert.doesNotMatch(f.rows[2].reason, /混杀/);
  assert.equal(forecast(p, '童限 辛巳').tone, '偏凶');
});

test('当前合去七杀，地支不能再用已失去的印用杀分支取助身', () => {
  const row = last('丙辰 癸巳 戊午 甲子', '童限 己未');
  assert.equal(row.review.paths[0].after.branch, '印绶遇财');
  assert.doesNotMatch(row.reason, /合印用七杀|杀有根/);
  assert.ok(row.review.before.reversals.includes('cheng_to_bai'));
  assert.deepEqual(row.review.paths[0].after.reversals, []);
});

test('两位原伤官均逐一撤换，另一位仍伤官，不能径取合伤存官', () => {
  const row = last('甲子 丁酉 甲辰 丁未','童限 壬寅');
  assert.equal(row.pending, '干合');
  assert.deepEqual(row.held, []);
  assert.equal(row.review.paths.length, 2);
  assert.deepEqual(row.review.paths.map(x => x.left).sort(), ['0,1','0,3']);
  assert.ok(row.review.paths.every(p => p.after.links.includes('伤官克官')));
  assert.equal(row.review.signal, null);
});

test('无论留哪一位，同一救应恢复后只撤运干那一项，不把先失后复并列', () => {
  const p = pillars('己酉 丁丑 丙申 庚寅');
  const f = forecast(p, '乙亥 庚午');
  const row = f.rows.at(-1);
  assert.equal(f.rows[1].tone, '偏凶');
  assert.equal(row.review.restored, '伤官生财');
  assert.deepEqual(row.replaces, ['stem']);
  assert.deepEqual(row.held, []);
  assert.equal(f.tone, '偏吉');
  assert.equal(row.review.paths.length, 2);
  assert.ok(row.review.paths.every(x => x.change.gained.includes('伤官生财')));
  assert.ok(row.review.free.links.includes('伤官生财'));
  assert.ok(row.review.evidence.every(line => forecastText(f).includes(line)));
  assert.equal(forecast(p, '壬午 壬子').pending, '干合');
});

test('变格无共同依据、原干已合、运中冲合未决都保留具体原因', () => {
  for (const [p, steps, why] of [
    ['壬申 丁未 辛丑 己亥','童限 甲申',/取用改变/],
    ['壬申 丁未 乙酉 癸未','辛丑 癸亥',/原食先合/],
    ['甲子 辛未 辛亥 乙未','丁丑 壬戌',/运中变格或冲合/]
  ]) {
    const row = last(p, steps);
    assert.equal(row.tone, '条件不足');
    assert.match(row.review.outcome, why);
    assert.equal(row.review.signal, null);
  }
});

test('专条与合后制护相反时不取单向，不把同一个印的挡伤和耗用作两件事', () => {
  const disputed = last('甲子 癸酉 乙卯 丙戌','丁丑 戊申');
  assert.equal(disputed.pending, '干合');
  assert.match(disputed.review.outcome, /分歧/);
  assert.ok(!disputed.effects.some(x => x.source === 'stem'));
  const protectedRow = last('甲寅 丙子 丙戌 丁酉','癸酉 己卯');
  assert.equal(protectedRow.tone, '偏吉');
  assert.match(protectedRow.review.outcome, /已经发挥制护/);
});
