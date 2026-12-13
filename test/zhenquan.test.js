import { periodSummary } from '../src/plain.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzePeriods } from '../src/relations.js';
import { judgeChart } from '../src/zhenquan.js';
import { buildChart, solarMonthDates } from '../src/chart.js';

function pillars(text) {
  return text.split(' ').map((ganZhi) => ({ gan: ganZhi[0], zhi: ganZhi[1] }));
}

test('甲日酉月辛透、财印相隔，正官格成', () => {
  const reading = judgeChart(pillars('己巳 辛酉 甲子 壬申'));
  assert.equal(reading.pattern, '正官格');
  assert.equal(reading.usage, '顺用');
  assert.equal(reading.usefulGod, '正官');
  assert.equal(reading.status, '成格');
  assert.match(reading.reasons.join(''), /官逢财印/);
});

test('正官格见伤官则有破', () => {
  const reading = judgeChart(pillars('丁巳 辛酉 甲子 丙寅'));
  assert.equal(reading.pattern, '正官格');
  assert.equal(reading.status, '有破');
  assert.ok(reading.reasons.includes('伤官见官'));
});

test('官杀并透不成官格', () => {
  const reading = judgeChart(pillars('庚午 辛酉 甲子 己巳'));
  assert.equal(reading.status, '有破');
  assert.ok(reading.reasons.includes('官杀混杂'));
});

test('月令被冲则官格有破', () => {
  const reading = judgeChart(pillars('乙卯 辛酉 甲子 己巳'));
  assert.equal(reading.status, '有破');
  assert.ok(reading.reasons.includes('提纲被冲'));
});

test('甲日寅月是建禄，另取透出的食神', () => {
  const reading = judgeChart(pillars('丙寅 丙寅 甲子 乙亥'));
  assert.equal(reading.pattern, '建禄格');
  assert.equal(reading.usage, '月令另取');
  assert.equal(reading.usefulGod, '食神');
  assert.equal(reading.status, '未成');
});

test('建禄透官又透财则成', () => {
  const reading = judgeChart(pillars('己巳 丙寅 甲子 辛未'));
  assert.equal(reading.pattern, '建禄格');
  assert.equal(reading.usefulGod, '正官');
  assert.equal(reading.status, '成格');
});

test('甲日卯月是阳刃，不见官杀则破', () => {
  const reading = judgeChart(pillars('甲寅 乙卯 甲子 乙亥'));
  assert.equal(reading.pattern, '阳刃格');
  assert.equal(reading.usage, '逆用');
  assert.equal(reading.status, '有破');
  assert.ok(reading.reasons.includes('阳刃不见官杀'));
});

test('阳刃透杀又露财，不见伤官则成', () => {
  const reading = judgeChart(pillars('庚午 乙卯 甲子 己巳'));
  assert.equal(reading.pattern, '阳刃格');
  assert.equal(reading.status, '成格');
  assert.match(reading.reasons.join(''), /阳刃透官杀而露财印/);
});

test('杀格食神透、财印不透则成', () => {
  const reading = judgeChart(pillars('丙子 庚申 甲子 乙亥'));
  assert.equal(reading.pattern, '七杀格');
  assert.equal(reading.usage, '逆用');
  assert.equal(reading.status, '成格');
  assert.ok(reading.reasons.includes('食神制杀'));
  assert.match(reading.reasons.join(''), /合绊/);
});

test('杀格食神又见财，月令未会局时只算未纯，不叫煞印相生', () => {
  const reading = judgeChart(pillars('丙午 庚申 甲午 己巳'));
  assert.equal(reading.pattern, '七杀格');
  assert.equal(reading.status, '未纯');
  assert.ok(reading.reasons.includes('制杀又见财印资扶'));
  assert.equal(reading.reasons.some((line) => line.includes('煞印相生')), false);
});

test('申月见子辰，七杀透出也不能跳过三合会支', () => {
  const reading = judgeChart(pillars('丙子 庚申 甲子 戊辰'));
  assert.equal(reading.status, '待核');
  assert.match(reading.usefulText, /申子辰三合/);
  assert.match(reading.evidence.reveals, /庚透于月干/);
});

test('《论杂气如何取用》甲生辰月透乙，按月劫另取，不按戊土偏财', () => {
  const reading = judgeChart(pillars('丙寅 丙辰 甲子 乙亥'));
  assert.equal(reading.pattern, '月劫格');
  assert.equal(reading.usefulGod, '食神');
  assert.equal(reading.evidence.reveals, '乙透于时干');
});

test('《论杂气如何取用》甲生辰月见申子，水印会支与透干并看', () => {
  const reading = judgeChart(pillars('戊申 丙辰 甲子 乙亥'));
  assert.match(reading.usefulText, /申子辰三合，水属印/);
  assert.match(reading.evidence.reveals, /戊透于年干，乙透于时干/);
  assert.equal(reading.status, '待核');
});

test('《论财》汪学士例，甲见于未库，不能把乙写成同字透干', () => {
  const reading = judgeChart(pillars('甲子 辛未 辛酉 壬辰'));
  assert.equal(reading.pattern, '正财格');
  assert.equal(reading.evidence.reveals, '未为木库，年干见甲');
  assert.match(reading.reasons.join(''), /一位伤官和比劫/);
  assert.equal(reading.status, '待核');
});

test('月令多干并透或杂气无透会时，不用固定十神次序决定成败', () => {
  for (const text of ['庚寅 乙巳 壬子 丙午', '戊辰 癸辰 甲寅 丙子', '丙午 丙辰 甲戌 丁卯']) {
    const reading = judgeChart(pillars(text));
    assert.equal(reading.status, '待核');
    assert.equal(reading.usefulGod, '');
  }
});

test('财当令而两透伤官，仅见比肩不能推出比强或食伤化劫', () => {
  const reading = judgeChart(pillars('壬寅 乙巳 壬午 乙巳'));
  assert.equal(reading.pattern, '偏财格');
  assert.equal(reading.evidence.rootText, '原局四支均不藏水');
  assert.match(reading.reasons.join(''), /伤官两透/);
  assert.doesNotMatch(reading.reasons.join(''), /食伤化劫生财/);
  assert.equal(reading.status, '待核');
});

test('财用食生与财用伤官分开，见七杀另查合制', () => {
  const reading = judgeChart(pillars('丙午 甲午 壬寅 戊申'));
  const text = reading.reasons.join('');
  assert.match(text, /食神可生财/);
  assert.match(text, /合杀或制杀/);
  assert.doesNotMatch(text, /用伤官/);
});

test('同为戊运，申和午带来的根气、合冲不同', () => {
  const natal = pillars('丙寅 乙巳 壬午 乙巳');
  const [shen] = analyzePeriods(natal, pillars('戊申'));
  const [wu] = analyzePeriods(natal, pillars('戊午'));
  assert.match(shen.headline, /戊（七杀）透出.*得根/);
  assert.match(shen.notes.join(''), /庚偏印/);
  assert.match(shen.links.join(''), /与年支寅相冲.*与月支巳、时支巳六合.*寅巳申三刑.*能否解冲/);
  assert.doesNotMatch(JSON.stringify(wu), /得根|寅巳申三刑/);
  assert.doesNotMatch(JSON.stringify(shen), /助用|犯忌|合化水/);
});

test('流年联系大运，流月联系此前各层，不重报上层三刑，不用半局冒充全局', () => {
  const natal = pillars('壬寅 乙巳 壬午 乙巳');
  const [yun, year, month] = analyzePeriods(natal, pillars('戊申 丙午 庚子'));
  assert.match(year.headline, /财可生大运戊七杀/);
  assert.match(year.links.join(''), /日支午同支异干/);
  assert.match(month.headline, /庚与月干乙、时干乙有合/);
  assert.match(month.links.join(''), /子与日支午、流年午相冲/);
  assert.match(month.notes.join(''), /大运申.*藏庚/);
  assert.doesNotMatch(JSON.stringify([year, month]), /寅巳申三刑|申子辰三合/);
  const other = analyzePeriods(natal, pillars('戊申 丙午 癸巳'));
  assert.deepEqual(other.slice(0, 2), [yun, year]);
  assert.notDeepEqual(other[2], month);
  assert.doesNotMatch(analyzePeriods(natal, pillars('己酉 丙午 庚子'))[1].headline, /生大运戊/);
});

test('第三支补齐才写三合，重复支与不相干的新支均不重报', () => {
  const natal = pillars('乙亥 丙寅 丁卯 丁未');
  const [yun, year, month] = analyzePeriods(natal, pillars('庚申 甲子 戊辰'));
  assert.doesNotMatch(JSON.stringify([yun, year]), /申子辰三合|亥卯未三合/);
  assert.match(JSON.stringify(month), /申子辰三合/);
  assert.doesNotMatch(JSON.stringify(month), /亥卯未三合/);
  assert.doesNotMatch(JSON.stringify(analyzePeriods(natal, pillars('庚申 甲子 丙子'))), /申子辰三合/);
});

test('童限无虚构大运。同柱和同支异干分开，日干本身不算透出', () => {
  const natal = pillars('己巳 丙寅 甲子 丁卯');
  const [child, year] = analyzePeriods(natal, [null, ...pillars('甲子')]);
  assert.equal(child.ganZhi, '童限');
  assert.match(year.headline, /甲（比肩）透出/);
  assert.match(year.links.join(''), /日柱干支相同/);
  assert.doesNotMatch(JSON.stringify(year), /再透|同支异干/);
});

test('时辰不详时，估算的时柱不参与取格、查根或岁运', () => {
  const chart = buildChart({ gender: 'male', calendar: 'solar', year: 1990, month: 1, day: 27, unknownHour: true });
  assert.equal(chart.reading.evidence.stems.length, 2);
  assert.doesNotMatch(JSON.stringify(chart.reading), /时干|时支/);
});

test('同一张盘，女命和男命的格局相同', () => {
  const input = { gender: 'male', calendar: 'solar', year: 1990, month: 1, day: 27, hour: 8, minute: 30, longitude: null, sect: 2, yunSect: 1 };
  const male = buildChart(input);
  const female = buildChart({ ...input, gender: 'female' });
  assert.equal(female.reading.pattern, male.reading.pattern);
  assert.equal(female.reading.status, male.reading.status);
  assert.equal(male.yunSect, 1);
  assert.equal(male.yun.startHour, 0);
  assert.equal(male.yun.startDay, 20);
  const byMinute = buildChart({ ...input, yunSect: 2 });
  assert.equal(byMinute.yun.startHour, 18);
});

test('干支对照只列原字和关系，不带格局评语与生活建议', () => {
  const natal = pillars('壬寅 乙巳 壬午 乙巳');
  const [yun, year, month] = analyzePeriods(natal, pillars('戊申 丙午 庚子'));
  assert.match(yun.facts.join(''), /年支寅、月支巳、时支巳均藏戊/);
  assert.match(yun.facts.join(''), /相冲.*六合.*寅巳申/);
  assert.match(year.facts.join(''), /日支午同支异干/);
  assert.match(month.facts.join(''), /大运申均藏庚.*月干乙、时干乙相合/);
  assert.doesNotMatch([yun, year, month].flatMap((p) => p.facts).join(''), /压力|成败|七杀|另看|制化|建议|比如/);
});

test('选择大运、流年、流月时保留跨年日期和精确交节时间', () => {
  const dates = solarMonthDates(2026);
  const d = { detail: {}, ganZhi: '甲子', startYear: 2021, endYear: 2030 };
  const y = { year: 2026, ganZhi: '丙午' };
  const m = { name: '大雪', ganZhi: '庚子' };
  const { periods, range, exact } = periodSummary(d, y, m, dates, 10);
  assert.deepEqual(periods.map((p) => p.value), ['甲子', '丙午', '庚子']);
  assert.equal(range, '2026-12-07 至 2027-01-05');
  assert.equal(exact, dates[10].exact + ' 至 ' + dates[11].exact);
  assert.equal(periodSummary(d, y, { name: '小寒', ganZhi: '辛丑' }, dates, 11).range, '2027-01-05 至 2027-02-04');
});

test('未起运和出生时辰不详不额外添加干支', () => {
  const natal = pillars('壬寅 乙巳 壬午');
  const [child, year] = analyzePeriods(natal, [null, ...pillars('戊申')]);
  assert.deepEqual(child.facts, []);
  assert.doesNotMatch(year.facts.join(''), /时支|时干|大运/);
  const summary = periodSummary({ detail: null, startYear: 2026, endYear: 2026 },
    { year: 2026, ganZhi: '丙午' }, { name: '立春', ganZhi: '庚寅' }, solarMonthDates(2026), 0);
  assert.deepEqual(summary.periods[0], { label: '大运', value: '未起运', date: '2026年' });
});

test('《论用神成败救应》正官格遇伤透印、杂杀合杀与提纲遇冲查会合', () => {
  // 官逢伤而透印
  const withSeal = judgeChart(pillars('丁巳 辛酉 甲子 壬申'));
  assert.equal(withSeal.pattern, '正官格');
  assert.equal(withSeal.status, '未纯');
  assert.match(withSeal.reasons.join(''), /官逢伤而透印/);
  assert.ok(withSeal.chapters.includes('论正官'));
  assert.ok(withSeal.luckGuide.length >= 2);

  // 官杀混杂，乙合庚杀（合杀留官）
  const combineKill = judgeChart(pillars('庚午 辛酉 甲子 乙亥'));
  assert.equal(combineKill.pattern, '正官格');
  assert.equal(combineKill.status, '未纯');
  assert.match(combineKill.reasons.join(''), /合杀留官/);

  // 提纲遇冲（卯酉冲），另见辰支（酉辰六合）
  const clashWithPair = judgeChart(pillars('乙卯 辛酉 甲辰 己巳'));
  assert.equal(clashWithPair.status, '有破');
  assert.match(clashWithPair.reasons.join(''), /提纲遇冲另见酉辰六合/);
});

test('《论用神成败救应》印格劫护与泄秀、食神制杀、杀用印化与阳刃重印', () => {
  // 印格见有根之财（戊土坐辰），另透乙劫财护印（甲日子月本气癸为正印）
  const sealProtected = judgeChart(pillars('戊辰 壬子 甲寅 乙亥'));
  assert.equal(sealProtected.pattern, '正印格');
  assert.equal(sealProtected.status, '未纯');
  assert.match(sealProtected.reasons.join(''), /印逢财而透劫财/);

  // 印格未见官杀而见食伤，保留待核泄秀
  const sealDrain = judgeChart(pillars('丙寅 癸子 甲寅 乙亥'));
  assert.equal(sealDrain.pattern, '正印格');
  assert.equal(sealDrain.status, '待核');
  assert.match(sealDrain.reasons.join(''), /印用食伤泄秀/);

  // 食神带杀而无财（己日酉月独藏辛食神，透辛见乙杀无财无枭且月令未会局）
  const foodMonthKill = judgeChart(pillars('乙巳 辛酉 己亥 辛未'));
  assert.equal(foodMonthKill.pattern, '食神格');
  assert.equal(foodMonthKill.status, '成格');
  assert.match(foodMonthKill.reasons.join(''), /食神制杀/);
  assert.ok(foodMonthKill.chapters.includes('论食神'));

  // 七杀格无食神，以有根印星化杀（乙日酉月独藏辛杀，癸印坐亥有根且无财无食）
  const killWithSeal = judgeChart(pillars('癸亥 辛酉 乙亥 癸未'));
  assert.equal(killWithSeal.pattern, '七杀格');
  assert.equal(killWithSeal.status, '成格');
  assert.match(killWithSeal.reasons.join(''), /杀用印化，印有根/);

  // 阳刃透官杀带伤官，另见印星提示护官杀
  const bladeWithSeal = judgeChart(pillars('庚午 乙卯 甲子 丁亥'));
  assert.equal(bladeWithSeal.pattern, '阳刃格');
  assert.equal(bladeWithSeal.status, '未纯');
  const bladeRescued = judgeChart(pillars('庚午 癸卯 甲子 丁卯'));
  assert.match(bladeRescued.reasons.join(''), /重印能否制伤护官杀/);
});
