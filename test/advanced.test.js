import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzePeriods } from '../src/relations.js';
import { analyzeLuckDetailed, evaluateSpecialLuck, judgeChart } from '../src/zhenquan.js';

const pillars = (text) => text.split(' ').map(([gan, zhi]) => ({ gan, zhi }));
const read = (text) => judgeChart(pillars(text));

test('《论用神因成得败因败得成》四组原著经典命例准确识别', () => {
  // 1. 因成得败：辛生亥月，透丁为用，卯未会财党杀
  const ex1 = read('丁卯 辛亥 辛未 丁酉');
  assert.ok(ex1.reversals.some((r) => r.type === 'cheng_to_bai' && /财星党杀/.test(r.text)));
  assert.ok(ex1.chapters.includes('论用神因成得败因败得成'));

  // 2. 因成得败：癸生申月，秋金带财复逢七杀（煞印忌财）
  const ex2 = read('己未 庚申 癸亥 丙辰');
  assert.ok(ex2.reversals.some((r) => r.type === 'cheng_to_bai' && /煞印忌财/.test(r.text)));

  // 3. 因败得成：辛生戊戌月，年丙时壬，隔戊不克反泄秀
  const ex3 = read('丙寅 戊戌 辛亥 壬子');
  assert.ok(ex3.reversals.some((r) => r.type === 'bai_to_cheng' && /中隔月干戊正印阻挡/.test(r.text)));

  // 4. 因败得成：庚生酉月，年丙月丁，时上逢壬（食神合官留杀）
  const ex4 = read('丙午 丁酉 庚寅 壬午');
  assert.ok(ex4.reversals.some((r) => r.type === 'bai_to_cheng' && /合官留杀/.test(r.text)));
});

test('《论用神格局高低》按有力/无力与有情/无情客观列证', () => {
  // 正官格财印相隔且皆有根：有力且有情
  const high = read('己巳 辛酉 甲子 壬申');
  assert.equal(high.quality.powerLabel, '有力');
  assert.equal(high.quality.affectionLabel, '有情');
  assert.match(high.quality.powerEvidence.join(''), /在地支有根（有力）/);
  assert.match(high.quality.affectionEvidence.join(''), /两不相妨（有情）/);

  // 财印紧贴且相神虚浮/破格：偏无情或力偏轻
  const clash = read('乙卯 辛酉 甲子 己巳');
  assert.equal(clash.quality.affectionLabel, '情有碍');
  assert.match(clash.quality.powerEvidence.join(''), /用神根基受损/);

  const tight = read('己巳 壬酉 甲子 辛未');
  assert.match(tight.quality.affectionEvidence.join(''), /财印紧贴相克/);
});

test('《论四吉神能破格》《论四凶神能成格》与《论阴阳生死》辨伪', () => {
  // 四吉神破格：印格逢有根财（财破格）、杀逢食制透印（印破格）
  const wealthBreakSeal = read('戊辰 壬子 甲寅 乙亥');
  assert.ok(wealthBreakSeal.godShifts.jiBreaks.some((s) => /印用财破/.test(s)));
  assert.ok(wealthBreakSeal.chapters.includes('论四吉神能破格'));

  const sealBreakFood = read('癸亥 丁酉 乙亥 戊寅');
  assert.ok(sealBreakFood.godShifts.jiBreaks.some((s) => /印能破格/.test(s)));

  // 四凶神成格：印格透七杀无财（煞能成格）、阳刃配官杀（刃能成格）
  const killMakeSeal = read('庚寅 癸子 甲寅 癸亥');
  assert.ok(killMakeSeal.godShifts.xiongMakes.some((s) => /煞能成格/.test(s)));
  assert.ok(killMakeSeal.chapters.includes('论四凶神能成格'));

  const bladeMake = read('庚午 乙卯 甲子 己巳');
  assert.ok(bladeMake.godShifts.xiongMakes.some((s) => /刃能成格/.test(s)));

  // 《论阴阳生死》辨伪：乙见午、丁见酉触发提示，甲见亥不误触发
  const yiWu = read('丙午 乙卯 乙未 壬午');
  assert.match(yiWu.godShifts.yinYangNote, /阴干长生.*仍有力.*本站.*不作实根论/);
  assert.ok(yiWu.chapters.includes('论阴阳生死'));

  const jiaHai = read('己巳 辛酉 甲子 乙亥');
  assert.equal(jiaHai.godShifts.yinYangNote, '');
});

test('《论杂格》正文两例只作候选，单列取运关系并保留月令原判', () => {
  for (const [text, pattern, kind, label, relation] of [
    ['癸亥 乙卯 乙未 壬午', '月令会支', 'mono', /五行一方秀气.*木/, /木局/],
    ['甲戌 丁卯 壬寅 甲辰', '伤官格', 'hua', /丁壬化木/, /所化之木/]
  ]) {
    const natal = pillars(text);
    const r = judgeChart(natal);
    assert.equal(r.pattern, pattern);
    assert.equal(r.specialPattern.kind, kind);
    assert.match(r.specialPattern.label, label);
    assert.match(r.specialPattern.label, /待核/);
    assert.match(r.specialPattern.reason, /亥卯未|寅卯辰/);
    assert.equal(r.specialPattern.chapter, '论杂格');
    assert.ok(r.chapters.includes('论杂格'));
    assert.doesNotMatch(r.chapters.join(''), /论杂格取运/);
    assert.match(r.outerPatternNote, /保留月令取格/);
    const selected = pillars('庚申 壬子');
    const luck = analyzeLuckDetailed(natal, r, analyzePeriods(natal, selected), selected);
    assert.match(luck[0].specialLuckMatches.join(''), /金克木/);
    assert.match(luck[1].specialLuckMatches.join(''), /水生木/);
    for (const layer of luck) assert.match(layer.specialLuckMatches.join(''), relation);
  }
});

test('一方秀气须春木全局，月令另有取用、缺时、财官杀透或仅凭土支数均不入', () => {
  for (const text of [
    '癸亥 乙卯 乙未', '癸亥 乙卯 乙卯 壬午', '癸亥 乙未 乙卯 壬午',
    '辛亥 乙卯 乙未 壬午', '庚寅 乙卯 乙未 癸亥', '己亥 乙卯 乙未 壬午',
    '癸亥 乙卯 乙未 丁亥', '戊辰 己丑 戊戌 丙午'
  ]) assert.equal(read(text).specialPattern, null, text);
  assert.equal(read('甲寅 甲寅 乙卯 壬辰').specialPattern?.kind, 'mono');
});

test('丁壬从化须得时、邻合、木局齐全，重复支、争合或干头另有官杀不替代条件', () => {
  for (const text of [
    '壬申 壬寅 丁卯 壬寅', '甲戌 丁卯 壬寅 甲寅', '甲辰 丁酉 壬寅 癸卯',
    '丁卯 甲寅 壬辰 甲戌', '丁卯 丁卯 壬寅 甲辰', '甲午 丁卯 壬寅 甲辰',
    '甲戌 丁卯 壬寅 壬辰', '甲辰 丁卯 壬寅 丙午',
    '戊戌 丁卯 壬寅 甲辰', '己卯 丁卯 壬寅 甲辰', '庚戌 丁卯 壬寅 甲辰'
  ]) assert.equal(read(text).specialPattern, null, text);
  assert.equal(read('甲寅 丁亥 壬午 癸卯').specialPattern, null);
  assert.equal(read('乙未 丁亥 壬寅 癸卯').specialPattern?.kind, 'hua');
});

test('月令所取之干已透，成格或受破都不能仅凭丁壬合和完整木局另列从化', () => {
  for (const text of ['乙亥 丁卯 壬寅 乙辰', '乙酉 丁卯 壬寅 甲辰', '甲寅 甲寅 壬辰 丁卯']) {
    const r = read(text);
    assert.ok(r.evidence.stems.some(s => s.god === r.usefulGod));
    assert.ok(r.evidence.groups.some(g => g.branches === '寅卯辰'));
    assert.ok(r.combines.some(c => c.type === 'self'));
    assert.equal(r.specialPattern, null, text);
  }
});

test('弃命从财逐支检查，明印、官杀、同气根与财未齐均拦截', () => {
  const pure = read('辛酉 庚申 丙申 辛酉');
  assert.equal(pure.specialPattern.id, 'special_cong_cai');
  assert.match(evaluateSpecialLuck(pure.specialPattern, pillars('戊戌')[0], '大运').join(''), /食伤生财/);
  for (const text of [
    '癸酉 辛酉 丁酉 庚子', '癸酉 辛酉 丁酉 辛酉', '壬申 辛酉 丁酉 庚申',
    '乙酉 庚申 丙申 辛酉', '辛酉 庚申 丙申 辛未', '辛酉 庚申 丙申 己丑',
    '辛酉 庚申 丙申', '己酉 戊申 丙申 己酉', '庚申 乙酉 丙申 己丑'
  ]) assert.equal(read(text).specialPattern, null, text);
});

test('弃命从煞另核四支、同气根、印与食伤，不能拿普通无官煞门槛覆盖专条', () => {
  const r = read('乙酉 乙酉 乙酉 甲申');
  assert.equal(r.specialPattern.id, 'special_cong_sha');
  assert.match(evaluateSpecialLuck(r.specialPattern, pillars('丙午')[0], '大运').join(''), /食伤制杀/);
  for (const text of [
    '丁酉 乙酉 乙酉 甲申', '癸酉 乙酉 乙酉 甲申', '乙酉 乙酉 乙卯 甲申',
    '辛酉 庚申 乙酉 辛丑'
  ]) assert.equal(read(text).specialPattern, null, text);
});

test('食伤集中不引入从儿或附论，旧分支不能复用杂格取运', () => {
  const natal = pillars('癸酉 辛酉 己酉 癸酉');
  const r = judgeChart(natal);
  assert.equal(r.pattern, '食神格');
  assert.equal(r.specialPattern, null);
  assert.ok(!r.chapters.includes('论杂格'));
  const selected = pillars('辛酉');
  const [layer] = analyzeLuckDetailed(natal, r, analyzePeriods(natal, selected), selected);
  assert.deepEqual(layer.specialLuckMatches, []);
  assert.deepEqual(evaluateSpecialLuck({ kind: 'cong', id: 'special_cong_er', targetElement: '金' },
    selected[0], '大运'), []);
});

test('《论宫分用神配六亲》《论妻子》妻宫喜忌互参与子星用阳长生查验', () => {
  // 印格妻宫坐财
  const sealSpouseWealth = read('癸亥 癸子 甲辰 癸酉');
  assert.match(sealSpouseWealth.kinship.spouseNotes.join(''), /妻宫坐财而印格逢之/);

  // 偏财格妻宫坐伤官
  const wealthSpouseHurt = read('戊申 戊戌 甲午 丙申');
  assert.match(wealthSpouseHurt.kinship.spouseNotes.join(''), /妻宫坐伤官.*生财/);

  // 《论妻子》“用阳不用阴”：甲日与乙日查子息均用庚金顺查时支（巳处长生）
  const jiaSi = read('己巳 辛酉 甲子 己巳');
  const yiSi = read('癸亥 辛酉 乙丑 辛巳');
  assert.match(jiaSi.kinship.childNotes.join(''), /以阳干庚.*查时支巳，处【长生】位/);
  assert.match(yiSi.kinship.childNotes.join(''), /以阳干庚.*查时支巳，处【长生】位/);

  // 时辰不详时不越界查时柱
  const partial = judgeChart(pillars('己巳 辛酉 甲子'));
  assert.match(partial.kinship.childNotes.join(''), /时辰不详/);
});

test('三刑和半合不构成财局，只有完整三合或三会且五行为财才列会财', () => {
  for (const [text, kind] of [
    ['辛未 甲午 乙丑 丙戌', '丑未戌三刑'],
    ['戊申 乙卯 壬寅 乙巳', '寅巳申三刑'],
    ['丁巳 庚子 辛酉 己丑', '巳酉丑三合金局'], // 辛日财属木，金局不是财局
    ['丁卯 辛亥 辛酉 庚子', null], // 亥卯缺未
    ['丁卯 庚子 辛丑 庚寅', null]  // 寅卯缺辰
  ]) {
    const r = read(text);
    assert.ok(['食神', '伤官'].includes(r.usefulGod));
    assert.ok(r.evidence.stems.some(s => s.god === '七杀'));
    assert.deepEqual(r.evidence.groups.map(g => g.name), kind ? [kind] : []);
    assert.doesNotMatch(JSON.stringify(r.reversals), /地支财局|财星党杀/, text);
  }
  const he = read('丁卯 辛亥 辛未 丁酉');
  const hui = read('丙寅 庚子 庚辰 己卯');
  assert.match(he.reversals[0].text, /地支财局.*亥卯未三合木局.*财星党杀/);
  assert.match(hui.reversals[0].text, /地支财局.*寅卯辰东方木局.*财星党杀/);
});

test('三刑与透财可以并见，透财依据和地支会局分开', () => {
  const r = read('戊申 乙卯 壬寅 丁巳');
  assert.equal(r.evidence.groups[0].kind, '三刑');
  assert.match(r.reversals[0].text, /透财（时干丁）.*财星党杀/);
  assert.doesNotMatch(r.reversals[0].text, /地支财局/);
});

test('《论相神紧要》合伤、合杀、合印的救应不把同一对合再作相伤', () => {
  for (const [text, role, helper] of [
    ['丁巳 壬酉 甲子 乙亥', '合伤存官', '月干壬偏印'],
    ['甲申 己子 戊午 庚午', '合杀存财', '月干己劫财'],
    ['丁巳 癸酉 乙卯 戊辰', '合印存食', '时干戊正财']
  ]) {
    const r = read(text);
    assert.equal(r.phaseGod.candidates.length, 1);
    assert.ok(r.phaseGod.summary.includes(role) && r.phaseGod.summary.includes(helper));
    assert.ok(r.quality.phaseEvidence.join('').includes(helper));
    assert.deepEqual(r.phaseGod.warnings, []);
    assert.doesNotMatch(JSON.stringify(r.reversals), /护官相神.*受损/);
  }
});

test('《论相神紧要》护官、制杀之相另逢合，合伤提示只指向实际相神', () => {
  for (const [text, helper, other] of [
    ['丁巳 癸酉 甲子 戊辰', '月干癸正印', '时干戊偏财'],
    ['癸卯 己酉 丁丑 甲辰', '月干己食神', '时干甲正印']
  ]) {
    const r = read(text);
    assert.ok(r.phaseGod.summary.includes(helper));
    assert.equal(r.phaseGod.warnings.length, 1);
    assert.ok(r.phaseGod.warnings[0].includes(other));
    assert.ok(r.quality.phaseEvidence.join('').includes(helper));
    assert.ok(!r.quality.phaseEvidence.join('').includes(other));
    assert.match(r.quality.affectionEvidence.join(''), /相神被合伤/);
  }
});
