import { periodSummary } from '../src/plain.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzePeriods } from '../src/relations.js';
import { analyzeLuckDetailed, judgeChart } from '../src/zhenquan.js';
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

test('春木建禄，有两处强根，食神透出泄秀，无须另见财星', () => {
  const reading = judgeChart(pillars('丙寅 丙寅 甲子 乙亥'));
  assert.equal(reading.pattern, '建禄格');
  assert.equal(reading.usage, '月令另取');
  assert.equal(reading.usefulGod, '食神');
  assert.equal(reading.status, '成格');
  assert.match(reading.path, /春木生火/);
  const lighter = judgeChart(pillars('丙辰 丙寅 甲午 乙丑'));
  assert.equal(lighter.status, '未成');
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
  // 对照《论刑冲会合解法》酉辰合例，留待核对，不再仅因月支逢冲判破。
  assert.equal(clashWithPair.status, '待核');
  assert.equal(clashWithPair.conflict.type, 'relief');
  assert.ok(!clashWithPair.reasons.includes('提纲被冲'));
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

test('《论十干合而不合》区分本身之合、隔位受间与年时遥隔', () => {
  // 本身之合：乙日合月干庚官
  const selfHe = judgeChart(pillars('丙午 庚寅 乙亥 丁丑'));
  assert.ok(selfHe.combines.some((c) => c.type === 'self' && /本身之合/.test(c.text)));

  // 隔于有所间：年干甲、月干庚克甲、时干己
  const blocked = judgeChart(pillars('甲午 庚申 丙子 己丑'));
  assert.ok(blocked.combines.some((c) => c.type === 'blocked' && /隔于有所间/.test(c.text)));

  // 隔位太远：年干甲、月干丙、日干壬、时干己（无克甲己之干阻隔）
  const far = judgeChart(pillars('甲寅 丙寅 壬子 己酉'));
  assert.ok(far.combines.some((c) => c.type === 'far' && /隔位太远/.test(c.text)));
});

test('《论用神纯杂》区分并透“两相得”与“两不相谋”', () => {
  // 原文：辛生寅月，甲丙并透，财与官相生，两相得也
  const pure = judgeChart(pillars('甲子 丙寅 辛酉 戊子'));
  assert.equal(pure.pattern, '多干并透');
  assert.match(pure.purityNotes.join(''), /互用而两相得/);

  // 原文：壬生未月，乙己并透，官与伤相克，两不相谋也
  const mixed = judgeChart(pillars('乙亥 己未 壬子 庚子'));
  assert.equal(mixed.pattern, '杂气兼透');
  assert.match(mixed.purityNotes.join(''), /两不相谋/);
});

test('《论生克先后分吉凶》按年→月→时顺序区分先后', () => {
  // 原文：甲用酉官，丁先戊后 vs 戊先丁在时
  const hurtFirst = judgeChart(pillars('丁亥 辛酉 甲子 戊辰'));
  assert.match(hurtFirst.sequenceNotes.join(''), /伤官在先、财星在后，后财可解伤生官/);

  const wealthFirst = judgeChart(pillars('戊辰 辛酉 甲子 丁卯'));
  assert.match(wealthFirst.sequenceNotes.join(''), /财星在先、伤官在后.*财生官与伤官克官/);

  // 原文：己生卯月，癸先辛后（财先食后，先财助杀而后食制杀）
  const killSeq = judgeChart(pillars('癸酉 乙卯 己丑 辛未'));
  assert.match(killSeq.sequenceNotes.join(''), /财先食后，先财助杀而后食制杀/);
});

test('《论用神配气候得失》《论相神紧要》《论墓库刑冲之说》《论外格用舍》', () => {
  // 冬木见火调候
  const winterWood = judgeChart(pillars('丙午 庚子 甲寅 丁卯'));
  assert.equal(winterWood.climate.season, '冬');
  assert.equal(winterWood.climate.hasClimateGod, true);
  assert.match(winterWood.climate.principle, /冬木逢水/);

  // 《论相神紧要》原文：甲用酉官，透丁逢癸护官，而又逢戊合癸，癸水之相伤
  const phaseHurt = judgeChart(pillars('丁巳 癸酉 甲子 戊辰'));
  assert.match(phaseHurt.phaseGod.warnings.join(''), /相神被合伤/);

  // 《论墓库刑冲之说》原文：丁生辰月透壬为官，遇戌冲反累水官
  const tombWater = judgeChart(pillars('壬戌 甲辰 丁丑 庚戌'));
  assert.match(tombWater.tombNotes.join(''), /其他藏干是否受冲.*不能仅据刑冲认定成格/);

  // 《论墓库刑冲之说》原文：甲用辰月戊财，辰戌冲则土冲可灵
  const tombEarth = judgeChart(pillars('戊戌 丙辰 甲寅 丙寅'));
  assert.match(tombEarth.tombNotes.join(''), /土冲可灵/);

  // 《论外格用舍》：建禄无财官杀食方可另核外格；一般格局不弃月令
  const outerOk = judgeChart(pillars('甲寅 甲寅 甲子 乙亥'));
  assert.match(outerOk.outerPatternNote, /方可进一步核查外格/);
  assert.match(winterWood.outerPatternNote, /不弃月令另寻外格/);
});

test('《论喜忌干支有别》与《论行运成格变格》检出干支分看、三会方局与变格线索', () => {
  // 原文：丁生辰月透壬为官，运逢戊透出辰中伤官（变格线索）
  const natal = pillars('壬子 甲辰 丁丑 辛亥');
  const reading = judgeChart(natal);
  const selected = pillars('戊寅 丙午 庚子');
  const layers = analyzePeriods(natal, selected);
  const detailed = analyzeLuckDetailed(natal, reading, layers, selected);
  assert.match(detailed[0].stemNote, /自月令辰透清/);
  assert.match(detailed[0].transformNotes.join(''), /变格线索.*透出月令另一藏干戊伤官/);

  // 壬生亥月，原局有子，运逢丑补齐亥子丑北方水局（三会方局）
  const natalWater = pillars('己巳 乙亥 壬子 辛亥');
  const readingWater = judgeChart(natalWater);
  const selWater = pillars('癸丑');
  const layersWater = analyzePeriods(natalWater, selWater);
  const detWater = analyzeLuckDetailed(natalWater, readingWater, layersWater, selWater);
  assert.match(detWater[0].branchNote, /补齐亥子丑北方水局/);
  assert.match(detWater[0].transformNotes.join(''), /成格\/变格线索.*亥子丑北方水局/);
});

test('三会按补齐的层次列示，格局核对和干支关系共用同一结果', () => {
  for (const [natalText, next, name] of [
    ['庚寅 己卯 甲子 辛未', '戊辰', '寅卯辰东方木局'],
    ['壬寅 乙巳 壬午 乙巳', '丁未', '巳午未南方火局'],
    ['庚申 乙酉 甲子 丙寅', '戊戌', '申酉戌西方金局'],
    ['乙亥 戊子 甲午 丙寅', '癸丑', '亥子丑北方水局']
  ]) {
    const natal = pillars(natalText);
    const selected = [null, ...pillars(next + ' ' + next)];
    const layers = analyzePeriods(natal, selected);
    const detail = analyzeLuckDetailed(natal, judgeChart(natal), layers, selected);
    const expected = name + '（三会）';
    assert.ok(layers[1].facts.includes(expected));
    assert.ok(detail[1].branchNote.includes(expected));
    assert.ok(detail[1].transformNotes.join('').includes(expected));
    assert.match(detail[1].focus, /凑齐三会/);
    assert.deepEqual(layers[2].groups, []);
    assert.doesNotMatch(detail[2].branchNote, /补齐/);
  }
});

test('三会与三合可同层补齐，不回填原局、不在下一层重复', () => {
  const natal = pillars('庚寅 乙卯 庚申 丙子');
  const periods = analyzePeriods(natal, [null, null, null, ...pillars('戊辰 庚辰')]);
  assert.deepEqual(judgeChart(natal).evidence.groups, []);
  assert.match(periods[3].facts.join(''), /申子辰三合水局/);
  assert.match(periods[3].facts.join(''), /寅卯辰东方木局/);
  assert.deepEqual(periods[4].groups, []);
  const full = pillars('庚寅 乙卯 戊辰 丙子');
  assert.equal(judgeChart(full).evidence.groups[0].kind, '三会');
  assert.deepEqual(analyzePeriods(full, pillars('甲辰'))[0].groups, []);
});

test('同一运支添根又有冲合时，同时列出依据，不直接断解冲或成化', () => {
  const natal = pillars('壬寅 乙巳 壬午 乙巳');
  const [yun, year] = analyzePeriods(natal, pillars('戊申 丁未'));
  assert.match(yun.focus, /申中藏壬.*申冲寅.*与巳合.*不能/);
  assert.match(yun.facts.join(''), /寅巳申三刑/);
  assert.match(year.focus, /原局已有巳、午.*流年.*未.*三会/);
  assert.doesNotMatch(year.facts.join(''), /三刑|最重|解冲/);
});

test('缺时正午占位不进入判格、岁运、宫位或相神，直接传入完整展示数组也安全', () => {
  const chart = buildChart({ year: 1990, month: 2, day: 18, unknownHour: true, longitude: 87.62 });
  assert.equal(chart.pillars[3].estimated, true);
  assert.equal(chart.mingGong, '不详');
  assert.equal(chart.shenGong, '不详');
  const known = chart.pillars.slice(0, 3);
  const selected = pillars('甲子 乙丑 辛酉');
  const layers = analyzePeriods(known, selected);
  const proof = analyzeLuckDetailed(known, chart.reading, layers, selected);
  for (const gz of ['丙午', '庚申', '戊戌']) {
    const raw = [...known, { ...chart.pillars[3], gan: gz[0], zhi: gz[1] }];
    assert.deepEqual(judgeChart(raw), chart.reading);
    assert.deepEqual(analyzePeriods(raw, selected), layers);
    assert.deepEqual(analyzeLuckDetailed(raw, chart.reading, layers, selected), proof);
  }
  assert.equal(chart.reading.subPattern, null);
  assert.equal(chart.reading.strength.verdict, '强弱未定');
  assert.equal(chart.reading.status, '待核');
  assert.deepEqual(chart.reading.phaseGod.candidates, []);
  assert.deepEqual(chart.reading.reversals, []);
  assert.ok(proof.every(l => !l.luckMatches.length && !l.transformNotes.length));
  assert.doesNotMatch(JSON.stringify(chart.reading), /时干|时支|四支|时柱子女宫/);
});

test('财印、财枭先后写实际干位，后见于月干和后见于时干分开', () => {
  for (const [natal, atMonth, atHour, order] of [
    ['辛未 丙申 壬子', '月干丙偏财', '时干丙偏财', '印先财后'],
    ['丙子 辛卯 癸丑', '月干辛偏印', '时干辛偏印', '财先枭后']
  ]) {
    const r = judgeChart(pillars(natal));
    assert.ok(r.sequenceNotes[0].includes(atMonth));
    assert.ok(r.sequenceNotes[0].includes(order));
    assert.doesNotMatch(r.sequenceNotes[0], /时干/);
    const complete = judgeChart(pillars(natal + (atHour.includes('丙') ? ' 丙午' : ' 辛酉')));
    assert.ok(complete.sequenceNotes[0].includes(atHour));
  }
});
