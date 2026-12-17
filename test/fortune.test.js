import assert from 'node:assert/strict';
import test from 'node:test';
import { judgeChart } from '../src/zhenquan.js';
import { analyzePeriods } from '../src/relations.js';
import { chapterUrl } from '../src/classics.js';
import { annualForecast, forecastText } from '../src/fortune.js';
import { deleteReview, readReviews, reviewKey, reviewText, saveReview } from '../src/review-log.js';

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

test('缺时、估时、古例姓名和反馈不进入个人推演', () => {
  const p = columns(plain);
  const r = judgeChart(p);
  const layers = analyzePeriods(p, columns('童限 丁未'));
  assert.deepEqual(annualForecast(p, { ...r, name: '匿名', classic: { focus: '偏吉' }, feedback: '符合' }, layers, 2027), predict());
  p[3].estimated = true;
  assert.equal(annualForecast(p, r, layers, 2027), null);
  assert.equal(annualForecast(p.slice(0, 3), r, layers, 2027), null);
  assert.equal(annualForecast(columns(plain), judgeChart(p), layers, 2027), null);
});

function memory() {
  const data = new Map();
  return {
    getItem: k => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: k => data.delete(k)
  };
}
const input = { name: '甲', year: 1990, month: 1, day: 27, hour: 23, minute: 30, sect: 2, yunSect: 1 };
const key = reviewKey(input);
test('反馈按人、出生输入、换日法和年份分开，不参与后续推演', () => {
  const store = memory();
  const report = predict();
  saveReview(store, key, report, '不符合', '实际按期完成');
  for (const diff of [{ sect: 1 }, { name: '乙' }, { gender: 'female' }, { day: 28 }, { minute: 29 }]) {
    assert.deepEqual(readReviews(store, reviewKey({ ...input, ...diff })), []);
  }
  assert.deepEqual(predict(), report);
  saveReview(store, key, predict(plain, '童限 戊申', 2028), '待验证', '');
  assert.deepEqual(readReviews(store, key).map(x => x.year), [2028, 2027]);
  assert.equal(deleteReview(store, key, 2027)[0].year, 2028);
  deleteReview(store, key, 2028);
  assert.equal(store.getItem(key), null);
});

test('更新只改核对结果与经历，保留首次推演、时间和未命中反馈', () => {
  const store = memory();
  const original = predict();
  const now = new Date('2026-12-15T10:00:00Z');
  saveReview(store, key, original, '待验证', '', now);
  const rows = saveReview(store, key, { ...original, prediction: '后来的推测' }, '不符合', ' 未发生 ');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].date, now.toISOString());
  assert.equal(rows[0].original, '四柱　' + plain + '\n' + forecastText(original));
  assert.match(reviewText(rows[0]), /不符合[\s\S]*未发生/);
  assert.doesNotMatch(reviewText(rows[0]), /后来的推测/);
});

test('损坏或禁用存储、无效选项不写入，不静默覆盖反馈', () => {
  const store = memory();
  assert.throws(() => saveReview(store, key, predict(), '未知', ''));
  store.setItem(key, '[{}]');
  assert.throws(() => saveReview(store, key, predict(), '符合', ''));
  assert.equal(store.getItem(key), '[{}]');
  assert.throws(() => deleteReview(store, key, 2027));
  assert.throws(() => saveReview({ ...memory(), setItem() { throw Error('空间不足'); } }, key, predict(), '符合', ''), /空间不足/);
});
