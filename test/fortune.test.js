import assert from 'node:assert/strict';
import test from 'node:test';
import { judgeChart } from '../src/zhenquan.js';
import { analyzePeriods } from '../src/relations.js';
import { chapterUrl } from '../src/classics.js';
import { annualForecast, forecastText } from '../src/fortune.js';
import { buildChart } from '../src/chart.js';
import { compareRoots, rootProfile } from '../src/luck-stems.js';
import { stemTransition } from '../src/luck-state.js';

const columns = text => text.split(' ').map(ganZhi =>
  ganZhi === '童限' ? null : { ganZhi, gan: ganZhi[0], zhi: ganZhi[1] });
const plain = '己巳 辛酉 甲子 戊辰';
function predict(natal = plain, steps = '童限 丁未', year = 2027) {
  const pillars = columns(natal);
  return annualForecast(pillars, judgeChart(pillars), analyzePeriods(pillars, columns(steps)), year);
}

// 仅检验正文所指的干位及月令，不把构造的四柱当成有公历生辰的古例。
for (const [kind, first, last] of [
  ['正官财伤', '丁亥 辛酉 甲子 戊辰', '戊亥 辛酉 甲子 丁辰'],
  ['印格财印', '己巳 甲子 甲辰 癸酉', '癸巳 甲子 甲辰 己酉'],
  ['食神财枭', '庚子 甲寅 壬辰 丙午', '丙子 甲寅 壬辰 庚午'],
  ['七杀财食', '癸巳 乙卯 己丑 辛未', '辛巳 乙卯 己丑 癸未'],
  ['丙日甲隔戊癸', '癸亥 甲寅 丙午 戊子', '甲子 癸寅 丙午 戊子'],
  ['丙日辛隔癸己', '癸酉 辛酉 丙辰 己丑', '己酉 癸酉 丙辰 辛丑'],
  ['辛日戊隔壬丙', '壬子 戊申 辛巳 丙子', '丙子 壬申 辛巳 戊子']
]) {
  test('生克先后 · ' + kind + '按干位区分正反例', () => {
    for (const [natal, tone] of [[first, '偏吉'], [last, '偏凶']]) {
      const reading = judgeChart(columns(natal));
      assert.equal(reading.sequence.source, '正文同例');
      assert.equal(reading.sequence.direction, tone);
      const row = predict(natal).rows[0];
      assert.ok(row.chapters.includes('论生克先后分吉凶'));
      if (!reading.usefulGod) {
        assert.equal(row.tone, '条件不足');
        assert.match(row.reason, /未定/);
      } else {
        assert.equal(row.tone, tone);
      }
    }
  });
}

test('年月已有逆序但后者不在时，重复和交错也不冒充正文反例', () => {
  for (const natal of ['戊辰 丁酉 甲子 辛巳', '辛未 丙申 壬子 丙午', '丁巳 戊酉 甲寅 丁亥']) {
    const r = judgeChart(columns(natal));
    assert.equal(r.sequence.direction, '');
    assert.match(r.sequence.note, /仅见于年月|同类重见/);
    assert.equal(predict(natal).rows[0].tone, '条件不足');
  }
});

// 以下只变换要核对的字，不为构造例虚设具体出生日期。
const yearly = (birth, step) => predict(birth, step.includes(' ') ? step : '童限 ' + step).rows.at(-1);

test('官露重见官、杀与行申支分别取证，不能把申当透庚', () => {
  const natal = '甲子 辛酉 甲午 戊午';
  const branch = yearly(natal, '甲申');
  assert.equal(branch.tone, '偏吉');
  assert.match(branch.reason, /辛.*添本气根/);
  assert.doesNotMatch(branch.reason, /混官|七杀/);
  assert.match(yearly(natal, '庚午').reason, /混官/);
  assert.match(yearly(natal, '辛巳').reason, /重官/);
  assert.equal(yearly(natal, '辛巳').tone, '偏凶');
});

test('食神带杀见财，核食杀根气，食重杀轻才反取财', () => {
  const heavy = yearly('庚申 甲申 戊辰 戊午', '壬戌');
  const ordinary = yearly('庚午 甲申 戊辰 戊午', '壬戌');
  assert.equal(heavy.tone, '偏吉');
  assert.match(heavy.reason, /食重杀轻/);
  assert.equal(ordinary.tone, '偏凶');
  assert.match(ordinary.reason, /助杀/);
});

test('运支可补食根，运干不回填为原局，切换大运后重算', () => {
  const birth = '庚午 甲申 戊辰 戊午';
  const old = predict(birth, '童限 壬戌');
  const rooted = predict(birth, '戊申 壬戌');
  assert.deepEqual(old.rows[0], rooted.rows[0]);
  assert.equal(old.tone, '偏凶');
  assert.equal(rooted.tone, '偏吉');
  assert.match(rooted.rows.at(-1).reason, /食重杀轻/);
  assert.deepEqual(predict(birth, '童限 壬戌'), old);
});

test('合伤可存官，合官有碍，争合不能假定取清', () => {
  const save = yearly('甲子 丁酉 甲辰 辛未', '壬寅');
  assert.equal(save.tone, '偏吉');
  assert.match(save.reason, /合伤存官/);
  assert.equal(yearly(plain, '丙午').tone, '偏凶');
  assert.equal(yearly('甲子 丁酉 甲辰 丁未', '壬寅').pending, '干合');
  assert.equal(yearly('庚寅 乙酉 甲子 戊辰', '庚子').tone, '条件不足');
});

test('见合需分合杀存财、合杀留官与牵住相神', () => {
  assert.match(yearly('庚戌 乙酉 丁未 癸卯', '戊午').reason, /合杀存财/);
  assert.match(yearly('庚寅 乙酉 甲子 戊辰', '戊申').reason, /劫财合杀留官/);
  assert.equal(yearly('庚戌 庚辰 己巳 辛未', '乙亥 丙申').tone, '偏凶');
});

test('原有冲逢六合，新会又可牵走解冲的一支', () => {
  const saved = yearly('乙亥 辛酉 甲卯 戊午', '戊戌');
  assert.equal(saved.tone, '偏吉');
  assert.match(saved.reason, /卯戌六合/);
  const lost = yearly('庚戌 己卯 丁酉 丙午', '甲寅');
  assert.equal(lost.tone, '偏凶');
  assert.match(lost.reason, /寅午戌.*月令再受冲/);
});

test('两重月支先遇一冲，补第二重冲时再核', () => {
  const birth = '壬子 壬子 甲戌 壬申';
  assert.equal(yearly(birth, '丙午').tone, '平稳');
  const dual = yearly(birth, '丙午 丙午');
  assert.equal(dual.tone, '偏凶');
  assert.match(dual.reason, /第二重冲/);
});

test('同是辰戌冲，土官透与辰中壬水为官分开，开库本身不能判吉', () => {
  const earth = yearly('戊寅 丙辰 癸巳 庚申', '庚戌');
  assert.match(earth.reason, /土正官.*四库冲动/);
  assert.equal(earth.tone, '平稳');
  const water = yearly('壬子 庚辰 丁巳 甲寅', '庚戌');
  assert.equal(water.tone, '偏凶');
  assert.ok(water.chapters.includes('论墓库刑冲之说'));
});

test('原有午，寅运戌年三支全才按火动伤官，不把半合视作全局', () => {
  const birth = '乙亥 辛酉 甲午 甲子';
  const complete = yearly(birth, '甲寅 壬戌');
  assert.equal(complete.tone, '吉凶并见');
  assert.match(complete.reason, /寅午戌.*伤官由藏转动/);
  assert.doesNotMatch(yearly(birth, '甲子 壬戌').reason, /火局/);
  assert.equal(yearly(birth, '甲子 壬戌').tone, '偏吉');
});

test('月令成组须有透干配合，同一组不在后来重报', () => {
  const birth = '己酉 丁丑 丙申 庚寅';
  assert.match(yearly(birth, '丙子 丁巳').reason, /巳酉丑.*透财/);
  assert.doesNotMatch(yearly(birth, '丁巳 丁巳').reason, /补齐/);
  assert.equal(yearly(plain, '丁丑').pending, '会局');
});

test('杂气兼透分别核对，方向相同才给共识，不回写原盘', () => {
  const birth = '壬申 丁未 辛丑 己亥';
  const same = yearly(birth, '乙亥');
  assert.equal(same.tone, '偏凶');
  assert.match(same.reason, /分别推演均偏凶/);
  assert.equal(yearly(birth, '甲申').pending, '分支未合');
  assert.equal(predict(birth, '童限 乙亥').rows[0].tone, '条件不足');
});

test('运中透清可以作为流年的条件，童限无上层可借，不回填先前运', () => {
  const birth = '庚戌 庚辰 己巳 辛未';
  const withLuck = yearly(birth, '乙亥 甲午');
  assert.match(withLuck.reason, /运中透清的七杀/);
  assert.equal(withLuck.tone, '偏凶');
  assert.equal(yearly(birth, '甲午').tone, '条件不足');
  assert.deepEqual(predict(birth, '乙亥 甲午').rows.slice(0,2), predict(birth, '乙亥 壬子').rows.slice(0,2));
});

test('用官遇争合时，别处得根、会局都不能掩盖去留未明', () => {
  for (const [birth, step] of [
    ['壬申 甲辰 丁卯 丙午', '壬寅 丁亥'],
    ['甲戌 己巳 壬戌 庚戌', '戊辰 甲申'],
    ['己巳 乙亥 乙酉 庚辰', '庚午 乙丑'],
    ['戊子 癸亥 丙辰 甲午', '戊午 戊寅'],
    ['辛巳 甲午 丁未 壬寅', '壬辰 丁酉']
  ]) {
    const row = yearly(birth, step);
    assert.equal(row.tone, '条件不足');
    assert.equal(row.pending, '干合');
  }
});

test('四库冲动须另有合杀留官等证据才可取利，被合的劫财不算独立救应', () => {
  const saved = yearly('戊寅 壬戌 癸丑 己未', '乙丑 甲辰');
  assert.equal(saved.tone, '偏吉');
  assert.match(saved.reason, /合杀留官.*土正官已透/);
  assert.equal(yearly('己巳 甲戌 乙未 戊寅', '戊寅 丙辰').tone, '平稳');
});

test('禄劫不套正官格，新增配合与原局分列', () => {
  const birth = '壬戌 甲辰 甲子 乙丑';
  const r = yearly(birth, '壬寅 辛巳');
  assert.equal(r.tone, '偏吉');
  assert.match(r.reason, /只就本层.*禄劫新透官/);
  assert.equal(judgeChart(columns(birth)).subPattern, null);
});

test('巳酉丑会支不套正官顺序，干支交错不反改月令', () => {
  const r = judgeChart(columns('丁巳 戊酉 甲寅 丁丑'));
  assert.equal(r.pattern, '月令会支');
  assert.equal(r.sequence, null);
});

test('另取正官不当正官格，地支受冲不能被顺序上的救应覆盖', () => {
  assert.equal(judgeChart(columns('戊辰 丁寅 甲子 辛巳')).sequence, null);
  assert.equal(predict('癸酉 乙卯 己丑 辛未').rows[0].tone, '吉凶并见');
  const alt = judgeChart(columns('丙子 辛卯 癸丑 戊寅'));
  assert.equal(alt.sequence.source, '同格类推');
  assert.equal(alt.sequence.direction, '');
});

test('按格取运，童限没有大运，支藏丁不等于透丁', () => {
  const positive = predict(plain, '童限 壬戌');
  assert.equal(positive.rows.length, 2);
  assert.equal(positive.tone, '偏吉');
  assert.match(positive.prediction, /正官格局主线/);
  assert.doesNotMatch(positive.prediction, /考评|回款|交付|限期任务/);
  assert.equal(predict(plain, '童限 丁未').tone, '偏凶');
  assert.equal(predict(plain, '童限 甲午').tone, '条件不足');
  assert.match(forecastText(positive), /论正官取运/);
});

test('同为伤官运，正官用财与佩印分开论', () => {
  assert.equal(predict(plain, '童限 丁未').tone, '偏凶');
  assert.equal(predict('癸巳 辛酉 甲子 乙辰', '童限 丁未').tone, '偏吉');
});

for (const [chapter, birth, favorable, adverse] of [
  ['正官', '己酉 丁丑 壬寅 壬寅', '庚午', '乙丑'],
  ['财', '庚戌 己卯 辛丑 丙申', '戊辰', '丁卯'],
  ['印绶', '庚戌 辛巳 壬寅 丁未', '己巳', '丁卯'],
  ['食神', '丙辰 丙申 戊戌 癸丑', '庚午', '乙丑'],
  ['偏官', '庚戌 癸未 癸卯 己未', '庚午', '丙寅'],
  ['伤官', '庚戌 癸未 癸卯 甲寅', '庚午', '丙寅'],
  ['阳刃', '辛酉 丁酉 庚子 丁丑', '甲子', '癸酉'],
  ['建禄月劫', '辛亥 己亥 壬子 丙午', '丁卯', '戊辰']
]) {
  test('《论' + chapter + '取运》喜忌分查，分别回链正文', () => {
    for (const [gz, expected] of [[favorable, '偏吉'], [adverse, '偏凶']]) {
      const report = predict(birth, gz + ' 丙午');
      const row = report.rows[1];
      assert.equal(row.tone, expected);
      assert.equal(row.chapters[0], '论' + chapter + '取运');
      for (const name of row.chapters.slice(1)) assert.ok(['论支中喜忌逢运透清','论喜忌干支有别'].includes(name));
      assert.match(chapterUrl({ chapter: row.chapters[0] }), /\/\d{3}\/$/);
    }
  });
}

test('独立的相反证据并列，大运方向不填入证据不足的流年，月日时不回填', () => {
  const report = predict(plain, '壬戌 庚午');
  assert.equal(report.tone, '吉凶并见');
  assert.deepEqual(report.rows.map(r => r.tone), ['偏吉', '偏吉', '偏凶']);
  assert.deepEqual(predict(plain, '壬戌 庚午 甲辰 辛巳 乙未'), report);
  const missing = predict(plain, '壬戌 甲午');
  assert.equal(missing.tone, '条件不足');
  assert.match(missing.prediction, /仅就这步大运/);
});

test('甲用酉官，巳酉减冲，六合解除月冲仍须保留独立的伤官克官', () => {
  assert.equal(predict(plain, '童限 丁丑').tone, '条件不足');
  const hurt = yearly(plain, '丁卯');
  assert.equal(hurt.tone, '偏凶');
  assert.match(hurt.reason, /伤官.*酉辰六合/);
  const reduced = yearly('己巳 辛酉 甲子 戊寅', '乙卯');
  assert.equal(reduced.tone, '平稳');
  assert.match(reduced.reason, /巳酉相会.*冲无力/);
  assert.doesNotMatch(reduced.reason, /三合|未见解冲/);
  const direct = predict('己午 辛酉 甲子 戊寅', '童限 乙卯');
  assert.equal(direct.tone, '偏凶');
  assert.match(direct.rows.at(-1).reason, /卯冲月令酉/);
  assert.match(predict(plain, '童限 丙午').rows.at(-1).reason, /正官相合/);
});

test('缺时、估时和古例姓名不进入个人推演', () => {
  const p = columns(plain);
  const r = judgeChart(p);
  const layers = analyzePeriods(p, columns('童限 丁未'));
  assert.deepEqual(annualForecast(p, { ...r, name: '匿名', classic: { focus: '偏吉' } }, layers, 2027), predict());
  p[3].estimated = true;
  assert.equal(annualForecast(p, r, layers, 2027), null);
  assert.equal(annualForecast(p.slice(0, 3), r, layers, 2027), null);
  assert.equal(annualForecast(columns(plain), judgeChart(p), layers, 2027), null);
});

function calendarReport(year, month, day, hour, gender, selected) {
  const c = buildChart({ year, month, day, hour, minute: 30, gender, calendar: 'solar',
    longitude: null, sect: 2, yunSect: 1 });
  const step = c.dayun.find(s => s.years.some(y => y.year === selected));
  const y = step.years.find(t => t.year === selected);
  const layers = analyzePeriods(c.pillars, [step.detail, y.detail]);
  return { c, layers, report: annualForecast(c.pillars, c.reading, layers, selected) };
}

test('公历复现 · 癸日辰月戊官透，四库冲动不破官，另有印护才取助', () => {
  const { c, report } = calendarReport(1970, 4, 13, 12, 'male', 2026);
  assert.equal(c.pillars.map(p => p.ganZhi).join(' '), '庚戌 庚辰 癸亥 戊午');
  assert.equal(c.reading.conflict.type, 'earth');
  assert.deepEqual(c.reading.breaks, []);
  assert.equal(c.reading.status, '成格');
  assert.doesNotMatch(c.reading.quality.powerEvidence.join(), /根基受损/);
  assert.equal(report.rows[0].tone, '偏吉');
  assert.match(report.rows[0].reason, /印相护/);
  assert.ok(report.rows[0].chapters.includes('论墓库刑冲之说'));
  assert.doesNotMatch(forecastText(report), /提纲被冲|未见六合/);
  const water = predict('壬戌 庚辰 丁巳 甲寅').rows[0];
  assert.equal(water.tone, '偏凶');
  assert.match(water.reason, /辰中水根受累/);
  const other = judgeChart(columns('己未 甲丑 壬寅 甲申'));
  assert.equal(other.conflict.type, 'earth');
  assert.ok(!other.breaks.includes('提纲被冲'));
});

test('公历复现 · 甲用酉官，巳酉减冲仅不以卯冲作破，壬印另有护官依据', () => {
  const { c, layers, report } = calendarReport(1978, 9, 19, 10, 'female', 2032);
  assert.equal(c.pillars.map(p => p.ganZhi).join(' '), '戊午 辛酉 甲申 己巳');
  assert.deepEqual(layers.map(l => l.ganZhi), ['乙卯', '壬子']);
  assert.equal(layers[0].change.conflictType, 'weakened');
  assert.match(layers[0].focus, /巳酉相会/);
  assert.equal(layers[0].groups.length, 0);
  assert.equal(report.rows[1].tone, '平稳');
  assert.ok(report.rows[1].chapters.includes('论行运'));
  assert.equal(report.tone, '偏吉');
  assert.match(report.rows[2].reason, /印能护官/);
  assert.doesNotMatch(forecastText(report), /未见解冲|吉凶并见/);
  const noSi = predict('戊午 辛酉 甲申 己午', '乙卯 壬子');
  assert.equal(noSi.rows[1].tone, '偏凶');
  assert.equal(noSi.tone, '吉凶并见');
  const otherDay = analyzePeriods(columns('戊午 辛酉 乙申 己巳'), columns('乙卯'));
  assert.equal(otherDay[0].change.conflictType, 'direct');
});

for (const [name, natal, first, second] of [
  ['官格财伤', '甲午 辛酉 甲子 乙亥', '丁未', '戊午'],
  ['印格财印', '甲寅 甲子 甲寅 甲寅', '戊辰', '壬寅'],
  ['食神财枭', '壬子 甲寅 壬辰 壬子', '庚子', '丙辰'],
  ['杀格财食', '己巳 乙卯 己丑 己丑', '癸巳', '辛丑']
]) {
  test('岁运类推 · ' + name + '互换先后，重核同一制护关系', () => {
    const favorable = predict(natal, first + ' ' + second);
    const adverse = predict(natal, second + ' ' + first);
    assert.equal(favorable.tone, '偏吉');
    assert.equal(adverse.tone, '偏凶');
    for (const report of [favorable, adverse]) {
      const row = report.rows.at(-1);
      assert.match(row.reason, /大运.*在先.*流年.*在后.*类推/);
      assert.ok(row.chapters.includes('论生克先后分吉凶'));
      assert.doesNotMatch(row.reason, /时干|正文同例/);
    }
  });
}

test('合伤只解运干，流年再解月冲才撤去第二项，独立的合官仍保留', () => {
  const birth = '乙亥 辛酉 甲子 戊午';
  const both = predict(birth, '丁卯 壬戌');
  const one = predict(birth, '丁卯 壬申');
  assert.deepEqual(both.rows.slice(0, 2), one.rows.slice(0, 2));
  assert.equal(both.rows[1].tone, '偏凶');
  assert.equal(one.tone, '吉凶并见');
  assert.equal(both.tone, '偏吉');
  assert.match(both.rows[2].reason, /合伤存官.*卯戌六合/);
  assert.match(one.basis, /另有未解/);
  assert.equal(predict(birth, '丙卯 壬戌').tone, '吉凶并见');
  assert.equal(predict('甲子 辛酉 甲午 戊午', '庚午 乙未').tone, '偏吉');
});

test('原局先后救应与格局栏一致，制伤之相已被合时不能再取财解伤', () => {
  const first = judgeChart(columns('丁亥 辛酉 甲子 戊辰'));
  assert.equal(first.status, '成格');
  assert.deepEqual(first.breaks, []);
  assert.match(first.saves.join(), /解伤生官/);
  assert.ok(judgeChart(columns('戊亥 辛酉 甲子 丁辰')).breaks.includes('伤官见官'));
  const held = predict('丁巳 癸酉 甲子 戊辰').rows[0];
  assert.equal(held.tone, '偏凶');
  assert.match(held.reason, /癸印被戊财合住/);
  assert.ok(held.chapters.includes('论相神紧要'));
  assert.equal(yearly('丁巳 癸酉 甲子 乙辰', '戊午').tone, '偏凶');
});

test('先有运印与后来合伤分开，岁运原局争合不取清', () => {
  assert.equal(predict(plain, '丁未 壬戌').tone, '偏吉');
  assert.equal(predict(plain, '壬戌 丁未').tone, '平稳');
  assert.equal(yearly('甲午 辛酉 甲子 乙亥', '己丑 甲辰').pending, '岁运合');
  assert.equal(yearly('甲子 癸辰 甲寅 甲亥', '戊午').tone, '偏凶');
  assert.doesNotMatch(yearly('甲子 癸戌 甲寅 甲亥', '戊午').reason, /甲用辰月/);
});

test('月时两乙隔日不妨年月合杀，原局位置不挪作岁运', () => {
  const birth = '庚午 乙酉 甲子 乙亥';
  const r = judgeChart(columns(birth));
  assert.ok(r.combines.some(c => c.type === 'separated'));
  assert.equal(r.phaseGod.candidates[0].rescueTarget, 0);
  assert.match(yearly(birth, '丁未').reason, /合杀留官/);
  assert.equal(yearly('庚午 乙酉 甲子 甲亥', '乙亥').pending, '干合');
});

test('甲生寅卯月时两辛，年丙可合一留一，独辛不能借用这个例外', () => {
  for (const month of ['寅', '卯']) {
    const two = predict('丙子 辛' + month + ' 甲午 辛亥').rows[0];
    assert.match(two.reason, /合一留一/);
    assert.ok(two.chapters.includes('论十干合而不合'));
    assert.doesNotMatch(predict('丙子 辛' + month + ' 甲午 乙亥').rows[0].reason, /合一留一/);
  }
});

test('禄劫用神未定，来干合杀才列局部救应，不凭合财、争合反推', () => {
  const birth = '戊辰 乙亥 壬午 丙午';
  assert.match(yearly(birth, '癸卯').reason, /只就本层.*合杀存财/);
  assert.equal(yearly(birth, '辛卯').tone, '条件不足');
  assert.equal(yearly(birth, '癸酉 癸卯').tone, '条件不足');
  assert.match(yearly('辛丑 庚寅 甲辰 甲子', '乙巳').reason, /合杀留官/);
  assert.equal(judgeChart(columns(birth)).usefulGod, '');
});

test('运印本可制伤，年财合印失护，与原局自身的合区分', () => {
  const birth = '丁巳 辛酉 甲子 乙午';
  const blocked = predict(birth, '癸未 戊午');
  assert.equal(blocked.rows[1].tone, '偏吉');
  assert.equal(blocked.tone, '偏凶');
  assert.match(blocked.rows[2].reason, /癸.*护官之印/);
  assert.equal(predict(birth, '癸丑 戊午').tone, '条件不足');
});

test('变格而不忌须有甲印，丁日辰月壬官会申子另查成格', () => {
  const birth = '壬子 甲辰 丁丑 辛亥';
  const protectedRow = yearly(birth, '戊午');
  assert.equal(protectedRow.tone, '平稳');
  assert.match(protectedRow.reason, /甲印制伤/);
  assert.ok(protectedRow.chapters.includes('论行运成格变格'));
  assert.equal(yearly('壬子 丙辰 丁丑 辛亥', '戊午').tone, '偏凶');
  assert.match(yearly(birth, '庚申').reason, /申子辰.*壬官/);
  assert.doesNotMatch(yearly('壬午 甲辰 丁丑 辛亥', '庚申').reason, /申子辰/);
});

test('大运补入财印分支，童限不借运，平稳、条件不足、规则未覆盖分别导出', () => {
  const added = yearly(plain, '壬戌 乙未');
  assert.equal(added.tone, '偏吉');
  assert.match(added.reason, /补入后.*正官用财印/);
  assert.equal(yearly(plain, '乙未').tone, '条件不足');
  for (const [report, tone] of [[predict(plain, '壬戌 丁未'), '平稳'],
    [predict(plain, '童限 甲午'), '条件不足'],
    [predict('甲午 辛酉 甲子 乙亥', '童限 甲午'), '规则未覆盖']]) {
    assert.equal(report.tone, tone);
    assert.ok(forecastText(report).startsWith('2027年 · ' + report.rows.at(-1).title.slice(-2) + ' · ' + tone));
    assert.doesNotMatch(forecastText(report), /暂不定向|undefined|NaN/);
  }
});

test('公历复现 · 运中会局待核仍保留财坏印，不只看流年印星', () => {
  const c = buildChart({ year: 1970, month: 7, day: 22, hour: 23, minute: 20,
    gender: 'male', calendar: 'solar', longitude: 117.18, sect: 2, yunSect: 1 });
  assert.equal(c.pillars.map(p => p.ganZhi).join(' '), '庚戌 癸未 癸卯 甲子');
  const step = c.dayun.find(d => d.years.some(y => y.year === 2010));
  const year = step.years.find(y => y.year === 2010);
  const f = annualForecast(c.pillars, c.reading, analyzePeriods(c.pillars, [step.detail, year.detail]), 2010);
  assert.equal(f.rows[1].pending, '会局');
  assert.deepEqual(f.rows[1].effects.map(e => [e.source, e.tone, e.targets]), [['stem', '偏凶', ['丁']]]);
  assert.equal(f.rows[2].tone, '偏吉');
  assert.equal(f.tone, '条件不足');
  assert.equal(f.pending, '运中待核');
  assert.match(forecastText(f), /大运仍待核对.*财破护身之印/);
  assert.doesNotMatch(f.prediction, /更可能/);
});

test('公历复现 · 丙生子月亥年，透丙帮身，午来冲月不能照搬', () => {
  for (const year of [1996, 2016, 2026]) {
    const { c, report: f } = calendarReport(1995, 12, 11, 2, 'male', year);
    assert.equal(c.pillars.map(p => p.ganZhi).join(' '), '乙亥 戊子 丙子 己丑');
    assert.match(f.rows[2].reason, /丙日子月亥年.*帮身/);
    assert.ok(f.rows[2].chapters.includes('论行运'));
    if (year === 2026) {
      assert.equal(f.pending, '冲合');
      assert.match(f.rows[2].reason, /午冲子/);
    } else assert.equal(f.tone, '偏吉');
  }
});

test('合去唯一护官的印后，切换大运才可重新取印制伤', () => {
  const p = '丙辰 庚寅 乙巳 癸未';
  const lost = predict(p, '戊子 丙子');
  assert.deepEqual(lost.rows[1].held, [3]);
  assert.match(lost.rows[1].reason, /合住时干癸偏印/);
  assert.match(lost.rows[2].evidence.join(''), /余下明干/);
  assert.match(lost.rows[2].reason, /现有明干中未见印护/);
  assert.doesNotMatch(lost.rows[2].reason, /已有印护|护官之印|原局未见/);
  assert.equal(lost.tone, '偏凶');
  assert.equal(predict(p, '癸子 丙子').tone, '偏吉');
  assert.equal(predict(p, '戊子 丙子').tone, '偏凶');
});

test('原食已合不重复取枭夺食，伤官受合后也不再算作与新官相碍', () => {
  const tied = yearly('壬申 丁未 乙酉 癸未', '辛丑 癸亥');
  assert.equal(tied.pending, '干合');
  assert.match(tied.reason, /原透食神已与他干有合/);
  const p = '甲子 壬申 癸未 庚申';
  assert.equal(yearly(p, '戊子').tone, '偏凶');
  assert.match(yearly(p, '己巳 戊子').reason, /官印相生/);
});

test('五合只有一对才移出所合的干，原局重见、岁运争合均无确定的合后状态', () => {
  for (const [birth, steps, contested] of [
    ['甲子 丁酉 甲辰 辛未', '童限 壬寅', false],
    ['甲子 丁酉 甲辰 丁未', '童限 壬寅', true],
    ['甲子 丁酉 甲辰 辛未', '丁卯 壬寅', true]
  ]) {
    const p = columns(birth);
    const r = judgeChart(p);
    const [prior, current] = analyzePeriods(p, columns(steps));
    const snapshot = structuredClone(r.evidence.stems);
    const state = stemTransition(r, current, steps.startsWith('童限') ? null : prior);
    assert.equal(state.contested, contested);
    if (contested) assert.equal(state.after, null);
    else {
      assert.ok(state.before.has('伤'));
      assert.ok(!state.after.has('伤印'));
    }
    assert.deepEqual(r.evidence.stems, snapshot);
  }
});

test('子月卯刑、先刑后解、另有戌合，月官受制与有护分开', () => {
  const p = '辛亥 壬子 丙寅 庚寅';
  assert.equal(yearly(p, '辛卯').tone, '偏凶');
  const relief = predict(p, '辛卯 癸酉');
  assert.equal(relief.tone, '偏吉');
  assert.match(relief.rows[2].reason, /卯酉冲解子卯刑/);
  assert.match(yearly(p, '辛卯 癸丑').reason, /子丑六合解子卯刑/);
  assert.equal(yearly('辛亥 壬子 丙戌 庚寅', '辛卯').tone, '平稳');
  assert.doesNotMatch(yearly('辛亥 壬子 丙子 庚寅', '辛卯').reason, /未见解刑/);
});

test('二对一逢六合，只有合去重复一支才按一合一刑类推', () => {
  assert.match(yearly('壬卯 壬子 甲卯 壬寅', '甲戌').reason, /戌与两卯之一合，余卯刑子/);
  assert.doesNotMatch(yearly('壬卯 壬子 甲卯 壬酉', '甲戌').reason, /余卯刑子/);
  const p = '壬午 壬子 甲戌 壬申';
  const changed = predict(p, '丙午 乙未');
  assert.equal(changed.tone, '偏凶');
  assert.match(changed.rows[2].reason, /未合住两午之一.*类推/);
  assert.doesNotMatch(yearly(p, '丙午 乙亥').reason, /一合一刑/);
  assert.equal(yearly('壬子 壬子 甲戌 壬申', '丙午 乙丑').pending, '冲合');
});

test('岁运相合去留不清，不能凭另一干得根判吉，也不反推失印必凶', () => {
  const report = predict('庚辰 己卯 乙丑 甲申', '壬午 丁巳');
  assert.equal(report.rows[1].tone, '偏吉');
  assert.equal(report.pending, '岁运合');
  assert.match(report.rows[2].reason, /岁运两干有合.*正官.*添长生根/);
  assert.equal(report.tone, '条件不足');
});

test('同类正偏两干分别取长生，交换年时不改根气，受冲不比较轻重', () => {
  const a = rootProfile(columns('庚巳 辛亥 丙子 甲午'));
  assert.ok(a.byStem.庚.disturbed);
  assert.equal(compareRoots(a.byStem.庚, a.byStem.甲), '待核');
  const b = rootProfile(columns('庚巳 甲子 丙子 辛未'));
  const c = rootProfile(columns('辛巳 甲子 丙子 庚未'));
  assert.equal(b.byStem.庚.deep, true);
  assert.equal(b.byStem.辛.deep, false);
  assert.equal(b.财.deep, false);
  assert.deepEqual(b.财, c.财);
  assert.equal(compareRoots(b.byStem.庚, b.byStem.辛), '左重');
  assert.equal(compareRoots(b.byStem.辛, b.byStem.庚), '右重');
});

test('乙辰申子会印，壬癸新透才补成，先透过或辰戌冲不重报', () => {
  const p = '庚申 甲辰 乙未 丙子';
  for (const step of ['壬申','癸丑']) {
    const row = yearly(p, step);
    assert.equal(row.tone, '偏吉');
    assert.ok(row.chapters.includes('论行运成格变格'));
    assert.match(row.reason, /申子辰印局已全/);
  }
  for (const step of ['壬戌', '壬子 癸亥']) assert.doesNotMatch(yearly(p, step).reason, /补成原来/);
  assert.doesNotMatch(yearly('庚寅 甲辰 乙未 丙子', '壬申').reason, /印局已全/);
});

test('兼透须分官印相生与官伤相克，另有印不套无救条文', () => {
  const right = yearly('甲寅 乙辰 丙子 甲寅', '癸酉');
  assert.match(right.reason, /兼用，官印相生/);
  assert.equal(right.tone, '偏吉');
  const p = '壬寅 己未 壬子 壬卯';
  assert.match(yearly(p, '乙巳').reason, /兼用，官伤相克/);
  assert.match(yearly(p, '癸亥').reason, /亥卯未伤官局相背/);
  assert.doesNotMatch(yearly('庚申 己未 壬午 辛卯', '丁亥').reason, /未见制伤之印/);
  assert.match(yearly('己酉 己丑 甲午 壬申', '辛巳').reason, /己财生官/);
});

test('三会单列盘面事实，不以方位改格，也不遮住独立的合官作用', () => {
  const row = yearly('甲戌 辛酉 甲子 戊子', '丙申');
  assert.equal(row.tone, '偏凶');
  assert.match(row.reason, /正官相合/);
  assert.match(row.evidence.join(''), /申酉戌.*只列作地支关系/);
  assert.equal(yearly(plain, '丁丑').pending, '会局');
});

test('候选分歧分别列明推理，复制文本与页面采用同一证据', () => {
  const f = predict('壬申 丁未 辛丑 己亥', '童限 甲申');
  const row = f.rows.at(-1);
  assert.equal(f.pending, '分支未合');
  assert.equal(row.evidence.length, 2);
  for (const line of row.evidence) assert.ok(forecastText(f).includes(line));
});

test('运支待核时，计入与暂不计入运干若会改向，保留两种依据', () => {
  const p = '丙辰 丙申 丁亥 辛亥';
  const f = predict(p, '壬寅 戊午');
  assert.equal(f.pending, '运中待核');
  assert.equal(f.tone, '条件不足');
  assert.match(forecastText(f), /化劫生财/);
  assert.match(forecastText(f), /伤官克财所生的官/);
  assert.equal(yearly(p, '戊午').tone, '偏吉');
  for (const [birth, steps] of [['壬寅 壬寅 丁亥 辛亥', '戊申 己亥'],
    ['丙寅 乙未 丙辰 乙未', '己丑 癸亥'], ['丙戌 戊戌 丁巳 戊申', '甲辰 庚寅']]) {
    assert.equal(predict(birth, steps).pending, '运中待核');
  }
});
