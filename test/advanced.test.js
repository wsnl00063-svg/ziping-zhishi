import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzePeriods } from '../src/relations.js';
import { analyzeLuckDetailed, judgeChart } from '../src/zhenquan.js';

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
  assert.match(yiWu.godShifts.yinYangNote, /不作实根论/);
  assert.ok(yiWu.chapters.includes('论阴阳生死'));

  const jiaHai = read('己巳 辛酉 甲子 乙亥');
  assert.equal(jiaHai.godShifts.yinYangNote, '');
});

test('《论杂格》与《论杂格取运》覆盖原著吴相公曲直格、丁壬化木一品格及外格准入反例', () => {
  // 1. 原著吴相公命：癸亥 乙卯 乙未 壬午（曲直格）
  const wuNatal = pillars('癸亥 乙卯 乙未 壬午');
  const wu = judgeChart(wuNatal);
  assert.equal(wu.specialPattern?.kind, 'mono');
  assert.match(wu.specialPattern.label, /曲直格/);
  assert.ok(wu.chapters.includes('论杂格'));
  assert.ok(wu.chapters.includes('论杂格取运'));

  const wuSel = pillars('庚申 壬子');
  const wuLayers = analyzePeriods(wuNatal, wuSel);
  const wuLuck = analyzeLuckDetailed(wuNatal, wu, wuLayers, wuSel);
  assert.match(wuLuck[0].specialLuckMatches.join(''), /最忌官杀逆旺/);
  assert.match(wuLuck[1].specialLuckMatches.join(''), /运喜印绶比劫/);

  // 2. 原著一品贵格命：甲戌 丁卯 壬寅 甲辰（丁壬化木格）
  const huaNatal = pillars('甲戌 丁卯 壬寅 甲辰');
  const hua = judgeChart(huaNatal);
  assert.equal(hua.specialPattern?.kind, 'hua');
  assert.match(hua.specialPattern.label, /丁壬化木格/);
  const huaSel = pillars('庚申 癸亥');
  const huaLayers = analyzePeriods(huaNatal, huaSel);
  const huaLuck = analyzeLuckDetailed(huaNatal, hua, huaLayers, huaSel);
  assert.match(huaLuck[0].specialLuckMatches.join(''), /不利官杀克损化神/);
  assert.match(huaLuck[1].specialLuckMatches.join(''), /助化神木及其印绶/);

  // 3. 反例：干头透七杀，严格遵循《论杂格》“如有官煞，无劳外格”
  const blocked = read('庚亥 乙卯 乙未 壬午');
  assert.equal(blocked.specialPattern, null);
});

test('《论宫分用神配六亲》《论妻子》妻宫喜忌互参与子星用阳长生查验', () => {
  // 印格妻宫坐财（不可执坐财必吉）
  const sealSpouseWealth = read('癸亥 癸子 甲辰 癸酉');
  assert.match(sealSpouseWealth.kinship.spouseNotes.join(''), /妻宫坐财而印格逢之/);

  // 偏财格妻宫坐伤官（反可生财，不可执坐伤必凶）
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
