import assert from 'node:assert/strict';
import test from 'node:test';
import { judgeChart } from '../src/zhenquan.js';
import { analyzePeriods } from '../src/relations.js';
import { chapterUrl } from '../src/classics.js';
import { annualForecast, forecastText } from '../src/fortune.js';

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
        assert.equal(row.tone, '暂不定向');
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
    assert.equal(predict(natal).rows[0].tone, '暂不定向');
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

test('合伤可存官，合官有碍，争合不能假定取清', () => {
  const save = yearly('甲子 丁酉 甲辰 辛未', '壬寅');
  assert.equal(save.tone, '偏吉');
  assert.match(save.reason, /合伤存官/);
  assert.equal(yearly(plain, '丙午').tone, '偏凶');
  assert.equal(yearly('甲子 丁酉 甲辰 丁未', '壬寅').pending, '干合');
  assert.equal(yearly('庚寅 乙酉 甲子 戊辰', '庚子').tone, '暂不定向');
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
  assert.equal(yearly(birth, '丙午').tone, '暂不定向');
  const dual = yearly(birth, '丙午 丙午');
  assert.equal(dual.tone, '偏凶');
  assert.match(dual.reason, /第二重冲/);
});

test('同是辰戌冲，土官透与辰中壬水为官分开，开库本身不能判吉', () => {
  const earth = yearly('戊寅 丙辰 癸巳 庚申', '庚戌');
  assert.match(earth.reason, /土正官.*四库冲动/);
  assert.equal(earth.tone, '暂不定向');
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
  assert.equal(predict(birth, '童限 乙亥').rows[0].tone, '暂不定向');
});

test('运中透清可以作为流年的条件，童限无上层可借，不回填先前运', () => {
  const birth = '庚戌 庚辰 己巳 辛未';
  const withLuck = yearly(birth, '乙亥 甲午');
  assert.match(withLuck.reason, /运中透清的七杀/);
  assert.equal(withLuck.tone, '偏凶');
  assert.equal(yearly(birth, '甲午').tone, '暂不定向');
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
    assert.equal(row.tone, '暂不定向');
    assert.equal(row.pending, '干合');
  }
});

test('四库冲动须另有合杀留官等证据才可取利，被合的劫财不算独立救应', () => {
  const saved = yearly('戊寅 壬戌 癸丑 己未', '乙丑 甲辰');
  assert.equal(saved.tone, '偏吉');
  assert.match(saved.reason, /合杀留官.*土正官已透/);
  assert.equal(yearly('己巳 甲戌 乙未 戊寅', '戊寅 丙辰').tone, '暂不定向');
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
  assert.match(positive.prediction, /考评/);
  assert.equal(predict(plain, '童限 丁未').tone, '偏凶');
  assert.equal(predict(plain, '童限 甲午').tone, '暂不定向');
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
      assert.deepEqual(row.chapters, ['论' + chapter + '取运']);
      assert.match(chapterUrl({ chapter: row.chapters[0] }), /\/\d{3}\/$/);
    }
  });
}

test('不同层相反则并列，大运方向不填入证据不足的流年，月日时不回填', () => {
  const report = predict(plain, '壬戌 丁未');
  assert.equal(report.tone, '吉凶并见');
  assert.deepEqual(report.rows.map(r => r.tone), ['偏吉', '偏吉', '偏凶']);
  assert.deepEqual(predict(plain, '壬戌 丁未 甲辰 辛巳 乙未'), report);
  const missing = predict(plain, '壬戌 乙未');
  assert.equal(missing.tone, '暂不定向');
  assert.match(missing.prediction, /仅就这步大运/);
});

test('月令三合和冲合并见须留待判断，单一月冲与合官判断留存依据', () => {
  assert.equal(predict(plain, '童限 丁丑').tone, '暂不定向');
  assert.equal(predict(plain, '童限 丁卯').tone, '暂不定向');
  const direct = predict('己巳 辛酉 甲子 戊寅', '童限 乙卯');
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
