import assert from 'node:assert/strict';
import test from 'node:test';
import { buildChart, defaultSelection, flowDays, flowHours, solarMonthDates } from '../src/chart.js';
import { formatChartText } from '../src/export.js';
import { periodSummary } from '../src/plain.js';
import { analyzePeriods } from '../src/relations.js';
import { analyzeLuckDetailed, evaluateLuckMatch, judgeChart } from '../src/zhenquan.js';

const pillars = (text) => text.split(' ').map(([gan, zhi]) => ({ gan, zhi }));
const read = (text) => judgeChart(pillars(text));
const luckOf = (natalText, luckText) => {
  const natal = pillars(natalText);
  const reading = judgeChart(natal);
  const selected = pillars(luckText);
  const layers = analyzePeriods(natal, selected);
  return { reading, detailed: analyzeLuckDetailed(natal, reading, layers, selected) };
};

test('《论正官》《论正官取运》区分用财、佩印、财印相隔/紧贴、带伤用印、带杀与官露逢合', () => {
  // 正官用财：忌伤食破官，丙运且触官露逢合
  const { reading: guanCai, detailed: gcLuck } = luckOf('己巳 辛酉 甲子 己巳', '丁亥 丙戌');
  assert.equal(guanCai.subPattern.id, 'guan_cai');
  assert.equal(guanCai.subPattern.label, '正官用财');
  assert.match(guanCai.path, /正官用财相生/);
  assert.match(gcLuck[0].luckMatches.join(''), /切忌食伤破官/);
  assert.match(gcLuck[1].luckMatches.join(''), /官露逢合/);

  // 正官佩印：逢食伤不甚忌（与正官用财形成鲜明反例）
  const { reading: guanYin, detailed: gyLuck } = luckOf('癸亥 辛酉 甲寅 癸酉', '丙午');
  assert.equal(guanYin.subPattern.id, 'guan_yin');
  assert.match(guanYin.path, /正官佩印护官，伤食不甚为忌/);
  assert.match(gyLuck[0].luckMatches.join(''), /运逢食伤反可泄秀而不甚忌/);

  // 正官用财印：相隔 vs 紧贴
  const apart = read('己巳 辛酉 甲子 壬申');
  const tight = read('己巳 壬酉 甲子 辛未');
  assert.equal(apart.subPattern.id, 'guan_caiyin');
  assert.match(apart.path, /财印相隔/);
  assert.equal(tight.subPattern.id, 'guan_caiyin');
  assert.match(tight.path, /位置紧贴/);

  // 正官带伤用印：切忌财乡破印
  const { reading: shangYin, detailed: syLuck } = luckOf('丁巳 辛酉 甲子 壬申', '戊寅');
  assert.equal(shangYin.subPattern.id, 'guan_shang_yin');
  assert.match(syLuck[0].luckMatches.join(''), /切忌财乡破印/);

  // 正官带杀：运逢食伤不碍
  const { reading: daiSha, detailed: dsLuck } = luckOf('庚午 辛酉 甲子 乙亥', '丙寅');
  assert.equal(daiSha.subPattern.id, 'guan_daisha');
  assert.match(dsLuck[0].luckMatches.join(''), /食神.*制杀.*官星是否受合/);
});

test('《论印绶》《论印绶取运》区分用七杀忌财、用食伤忌官、用官、官杀竞透与遇财劫护', () => {
  // 印用七杀见财，同时核对财与印、杀的关系
  const { reading: yinSha, detailed: ysLuck } = luckOf('庚寅 癸子 甲寅 癸亥', '戊辰');
  assert.equal(yinSha.subPattern.id, 'yin_sha');
  assert.match(yinSha.path, /印用七杀化杀生身，忌财星破印党杀/);
  assert.match(ysLuck[0].luckMatches.join(''), /印用七杀.*财克印与财生杀/);

  // 印格用食伤，分别核对正官和七杀
  const { reading: yinOut, detailed: yoLuck } = luckOf('丙寅 癸子 甲寅 乙亥', '辛巳 庚申');
  assert.equal(yinOut.subPattern.id, 'yin_shishang');
  assert.match(yinOut.path, /不宜再见正官/);
  assert.match(yoLuck[0].luckMatches.join(''), /遇正官.*伤官克官或食神合官/);
  assert.match(yoLuck[1].luckMatches.join(''), /遇七杀.*印能否化杀.*食伤能否制杀/);

  // 印格用官、官杀竞透、遇财逢劫护
  const yinGuan = read('辛未 癸子 甲寅 癸亥');
  assert.equal(yinGuan.subPattern.id, 'yin_guan');
  assert.match(yinGuan.path, /官印相生/);

  const { reading: yinBoth, detailed: ybLuck } = luckOf('庚寅 辛子 甲寅 癸亥', '戊辰');
  assert.equal(yinBoth.subPattern.id, 'yin_guansha');
  assert.match(ybLuck[0].luckMatches.join(''), /官杀竞透.*财克印与财生官杀/);

  const { reading: yinCai, detailed: ycLuck } = luckOf('戊辰 壬子 甲寅 乙亥', '乙卯');
  assert.equal(yinCai.subPattern.id, 'yin_cai');
  assert.match(ycLuck[0].luckMatches.join(''), /喜劫地制财护印/);
});

test('《论食神》《论食神取运》区分生财、带杀、食用杀印与带印透财', () => {
  // 食神生财：畏偏印、忌官杀
  const { reading: shiCai, detailed: scLuck } = luckOf('癸亥 辛酉 己未 癸酉', '丁巳 甲寅');
  assert.equal(shiCai.subPattern.id, 'shi_shengcai');
  assert.match(shiCai.path, /食神生财/);
  assert.match(scLuck[0].luckMatches.join(''), /畏偏印（枭神）夺食/);
  assert.match(scLuck[1].luckMatches.join(''), /食神生财遇正官.*财生官/);

  // 食神带杀（无财）：忌财乡党杀
  const { reading: shiSha, detailed: ssLuck } = luckOf('乙巳 辛酉 己亥 辛未', '壬子');
  assert.equal(shiSha.subPattern.id, 'shi_daisha');
  assert.match(shiSha.path, /食神带杀而无财/);
  assert.match(ssLuck[0].luckMatches.join(''), /最忌财乡党杀/);

  // 食神带印透财：忌再行印与官杀
  const { reading: shiYinCai, detailed: sycLuck } = luckOf('丁巳 辛酉 己亥 癸酉', '甲寅');
  assert.equal(shiYinCai.subPattern.id, 'shi_yin_cai');
  assert.match(sycLuck[0].luckMatches.join(''), /食神带印透财.*财能否生官、官能否生印/);

  // 食用杀印（弃食就杀）：忌财乡
  const { reading: shiShaYin, detailed: ssyLuck } = luckOf('乙亥 辛酉 己亥 丙寅', '壬子');
  assert.equal(shiShaYin.subPattern.id, 'shi_shaying');
  assert.match(ssyLuck[0].luckMatches.join(''), /切忌财乡坏印党杀/);
});

test('《论偏官》《论偏官取运》区分杀用印化、杀用食制、去印存食与杀带正官', () => {
  // 杀用印化，分别核对财克印、伤官合杀
  const { reading: shaYin, detailed: syLuck } = luckOf('癸亥 辛酉 乙亥 癸未', '戊寅 丙午');
  assert.equal(shaYin.subPattern.id, 'sha_yinhua');
  assert.match(shaYin.path, /杀用印化/);
  assert.match(syLuck[0].luckMatches.join(''), /杀用印绶.*克印、资杀/);
  assert.match(syLuck[1].luckMatches.join(''), /伤官.*兼制七杀/);
  assert.match(syLuck[1].luckMatches.join(''), /合杀留清/);

  // 杀用食制：忌正官混杂与偏印夺食
  const { reading: shaShi, detailed: ssLuck } = luckOf('丁亥 辛酉 乙亥 丁丑', '庚寅 癸亥');
  assert.equal(shaShi.subPattern.id, 'sha_shizhi');
  assert.match(shaShi.path, /食神制杀/);
  assert.match(ssLuck[0].luckMatches.join(''), /忌正官混杂/);
  assert.match(ssLuck[1].luckMatches.join(''), /畏印绶夺食/);

  // 杀逢食制兼财印（去印存食）：不利劫财夺财
  const { reading: shaQuYin, detailed: sqLuck } = luckOf('癸亥 丁酉 乙亥 戊寅', '甲寅');
  assert.equal(shaQuYin.subPattern.id, 'sha_cai_quyin');
  assert.match(shaQuYin.path, /去印存食/);
  assert.match(sqLuck[0].luckMatches.join(''), /不利劫财夺财/);

  // 杀带正官
  const shaGuan = read('庚午 辛酉 乙亥 丁丑');
  assert.equal(shaGuan.subPattern.id, 'sha_guan');
  assert.match(shaGuan.path, /官杀混杂/);
});

test('《论伤官》《论伤官取运》区分佩印、生财、用杀印、带杀与用官', () => {
  // 伤官佩印见财、见官
  const { reading: shangYin, detailed: syLuck } = luckOf('戊寅 癸子 庚申 戊寅', '甲寅 丁巳');
  assert.equal(shangYin.subPattern.id, 'shang_peiyin');
  assert.match(shangYin.path, /伤官佩印.*忌财乡坏印/);
  assert.match(syLuck[0].luckMatches.join(''), /伤官佩印.*财能否克印/);
  assert.match(syLuck[1].luckMatches.join(''), /遇正官.*官能否生印/);

  // 伤官生财：遇正官易成伤官见官
  const { reading: shangCai, detailed: scLuck } = luckOf('甲寅 癸子 庚申 乙酉', '丁亥');
  assert.equal(shangCai.subPattern.id, 'shang_shengcai');
  assert.match(scLuck[0].luckMatches.join(''), /易成伤官见官/);

  // 伤官用杀印见财
  const { reading: shangShaYin, detailed: ssyLuck } = luckOf('丙寅 癸子 庚申 戊寅', '甲寅');
  assert.equal(shangShaYin.subPattern.id, 'shang_shaying');
  assert.match(ssyLuck[0].luckMatches.join(''), /伤官用杀印.*财克印、财生杀/);

  // 伤官带杀与伤官用官
  assert.equal(read('丙寅 癸子 庚申 丙戌').subPattern.id, 'shang_daisha');
  assert.equal(read('丁亥 癸子 庚申 戊寅').subPattern.id, 'shang_guan');
});

test('《论阳刃》《论阳刃取运》区分用官、用杀、官杀并出与未见官杀', () => {
  // 阳刃用官：忌伤食破官、合官
  const { reading: renGuan, detailed: rgLuck } = luckOf('辛未 乙卯 甲子 己巳', '丁亥 丙戌');
  assert.equal(renGuan.subPattern.id, 'ren_guan');
  assert.match(renGuan.path, /阳刃用官/);
  assert.match(rgLuck[0].luckMatches.join(''), /不喜伤食破官/);
  assert.match(rgLuck[1].luckMatches.join(''), /官露逢合/);

  // 阳刃用杀：杀重喜印绶
  const { reading: renSha, detailed: rsLuck } = luckOf('庚午 乙卯 甲子 己巳', '癸未');
  assert.equal(renSha.subPattern.id, 'ren_sha');
  assert.match(rsLuck[0].luckMatches.join(''), /喜印绶化杀护身/);

  // 阳刃官杀并出遇财
  const { reading: renBoth, detailed: rbLuck } = luckOf('庚午 辛卯 甲子 己巳', '戊戌');
  assert.equal(renBoth.subPattern.id, 'ren_guansha');
  assert.match(rbLuck[0].luckMatches.join(''), /阳刃官杀并出.*财生官杀.*制伏/);

  // 阳刃未见官杀：运逢正官提示制刃线索
  const { reading: renNone, detailed: rnLuck } = luckOf('甲寅 乙卯 甲子 乙亥', '辛巳');
  assert.equal(renNone.subPattern.id, 'ren_uncontrolled');
  assert.match(rnLuck[0].luckMatches.join(''), /运逢正官可核制刃成格线索/);
});

test('《论建禄月劫》《论建禄月劫取运》区分用官佩印/逢财、用财带食伤、用杀食制与用食伤', () => {
  // 禄劫用官佩印：喜财乡
  const { reading: luGuanYin, detailed: lgyLuck } = luckOf('癸亥 甲寅 甲子 辛未', '戊辰');
  assert.equal(luGuanYin.subPattern.id, 'lujie_guan_yin');
  assert.equal(luGuanYin.subPattern.chapter, '论建禄月劫取运');
  assert.match(lgyLuck[0].luckMatches.join(''), /运喜财乡生官/);

  // 禄劫用官逢财：喜印绶，畏伤食
  const { reading: luGuanCai, detailed: lgcLuck } = luckOf('己巳 甲寅 甲子 辛未', '癸亥 丁卯');
  assert.equal(luGuanCai.subPattern.id, 'lujie_guan_cai');
  assert.match(lgcLuck[0].luckMatches.join(''), /运喜印绶助身护官/);
  assert.match(lgcLuck[1].luckMatches.join(''), /畏伤食相侮破官/);

  // 禄劫用财带食伤遇官
  const { reading: luCaiOut, detailed: lcoLuck } = luckOf('己巳 丙寅 甲子 戊辰', '辛未');
  assert.equal(luCaiOut.subPattern.id, 'lujie_cai_shishang');
  assert.match(luCaiOut.path, /以食伤化劫生财，不宜再露正官/);
  assert.match(lcoLuck[0].luckMatches.join(''), /禄劫用财带食伤.*遇正官.*伤官克官/);

  // 禄劫用杀食制：防枭神夺食
  const { reading: luShaShi, detailed: lssLuck } = luckOf('庚午 丙寅 甲子 乙亥', '壬申');
  assert.equal(luShaShi.subPattern.id, 'lujie_sha_shi');
  assert.match(lssLuck[0].luckMatches.join(''), /须防枭神夺食/);

  // 禄劫用食伤：透官不美
  const { reading: luOut, detailed: loLuck } = luckOf('丙寅 丙寅 甲子 乙亥', '辛未');
  assert.equal(luOut.subPattern.id, 'lujie_shishang');
  assert.match(loLuck[0].luckMatches.join(''), /禄劫用食伤.*遇正官.*克合关系/);
});

test('边界情形：童限、杂气未透无定格不强行套用取运，导出纯文本包含成局分支与动态取运核对', () => {
  // 杂气无透会（usefulGod 为空）
  const undecided = read('丙午 丙辰 甲戌 丁卯');
  assert.equal(undecided.subPattern, null);
  assert.deepEqual(evaluateLuckMatch(undecided, { gan: '戊', zhi: '寅' }, '大运'), []);

  // 童限无大运干支
  const natal = pillars('己巳 辛酉 甲子 己巳');
  const r = judgeChart(natal);
  const layers = analyzePeriods(natal, [null, ...pillars('丁亥')]);
  const detailed = analyzeLuckDetailed(natal, r, layers, [null, ...pillars('丁亥')]);
  assert.deepEqual(detailed[0].luckMatches, []);
  assert.match(detailed[1].luckMatches.join(''), /切忌食伤破官/);

  // 完整排盘纯文本导出包含成局分支与依格取运条款
  const chart = buildChart({
    name: '核对盘',
    gender: 'male',
    calendar: 'solar',
    year: 1990,
    month: 1,
    day: 27,
    hour: 8,
    minute: 30,
    longitude: 117.18
  });
  chart.place = '景德镇';
  const sel = defaultSelection(chart, Date.parse('2026-12-12T23:15:00+08:00'));
  const dayun = chart.dayun[sel.dayun];
  const year = dayun.years[sel.year];
  const month = year.months[sel.month];
  const dates = solarMonthDates(year.year);
  const days = flowDays(year.year, sel.month, chart.dayMaster, dates);
  const day = days[sel.day];
  const hours = flowHours(day, chart.dayMaster);
  const hour = hours[sel.hour];
  const summary = periodSummary(dayun, year, month, dates, sel.month, day, hour);
  const pLayers = analyzePeriods(chart.pillars, [dayun.detail, year.detail, month.detail, day.detail, hour.detail]);
  const text = formatChartText({ chart, dayun, year, month, day, hour, summary, layers: pLayers });
  assert.match(text, /格局：正官格｜分支：正官用财/);
  assert.match(text, /依格取运（《论正官取运》 · 正官用财）：/);
});

test('《论建禄月劫》袁内阁与娄参政两例区分合杀存财、合财存杀，取运分别核对', () => {
  const yuan = luckOf('戊辰 癸亥 壬午 丙午', '甲寅');
  const lou = luckOf('丁巳 壬子 癸卯 己未', '乙卯');
  for (const [example, god, branch, relation, helper] of [
    [yuan, '偏财', 'lujie_cai_sha', '合杀存财', '月干癸劫财'],
    [lou, '七杀', 'lujie_sha_cai', '合财存杀', '月干壬劫财']
  ]) {
    const r = example.reading;
    assert.equal(r.pattern, '建禄格');
    assert.equal(r.usefulGod, god);
    assert.equal(r.subPattern.id, branch);
    assert.equal(r.status, '待核');
    assert.ok(r.path.includes(relation));
    assert.ok(r.phaseGod.summary.includes(helper));
    assert.deepEqual(r.phaseGod.warnings, []);
    assert.doesNotMatch(r.reasons.join(''), /财星资杀/);
    assert.ok(example.detailed[0].luckMatches.join('').includes(relation));
  }
  assert.doesNotMatch(lou.reading.path, /卯未三合/);
  const monthly = read('壬寅 丁亥 癸丑 己未');
  assert.equal(monthly.pattern, '月劫格');
  assert.equal(monthly.subPattern.id, 'lujie_sha_cai');
  assert.equal(monthly.usefulGod, '七杀');
  assert.match(monthly.phaseGod.summary, /年干壬劫财/);
});

test('《论十干配合性情》年己月甲先合，日主甲不争，禄劫须再查余杀制伏', () => {
  const r = read('己巳 甲寅 甲子 庚午');
  assert.equal(r.usefulGod, '七杀');
  assert.equal(r.subPattern.id, 'lujie_sha_cai');
  assert.equal(r.status, '待核');
  assert.match(r.path, /合财存杀/);
  assert.ok(!r.combines.some(c => c.contested));
});

test('禄劫财杀无合、遥合、日干自合均不代替合杀存财的证据', () => {
  for (const text of [
    '戊辰 乙亥 壬午 丙午', '戊辰 丙亥 壬午 癸卯',
    '戊辰 丁亥 壬午 甲辰', '己巳 庚寅 甲子 甲戌'
  ]) {
    const r = read(text);
    assert.equal(r.pattern, '建禄格');
    assert.equal(r.status, '待核');
    assert.equal(r.usefulGod, '', text);
    assert.equal(r.subPattern, null);
    assert.deepEqual(evaluateLuckMatch(r, pillars('甲寅')[0], '大运'), []);
  }
});

test('《论建禄月劫》官杀并透先核去留，食神制杀不因年时遥合改成合官留杀', () => {
  const clear = read('辛丑 庚寅 甲辰 乙亥');
  const control = read('辛亥 庚寅 甲申 丙寅');
  const open = read('辛丑 庚寅 甲辰 甲子');
  for (const r of [clear, control, open]) assert.equal(r.subPattern.id, 'lujie_guansha');
  assert.match(clear.path, /合杀留官/);
  assert.match(control.path, /制杀留官/);
  assert.doesNotMatch(JSON.stringify(control.reversals), /合官留杀/);
  assert.equal(open.usefulGod, '');
  assert.equal(open.status, '待核');
});

test('禄劫无财官杀可另查伤官，透财带食伤和透杀带印分别处理', () => {
  for (const [text, pattern] of [['丁亥 甲寅 甲子 乙丑', '建禄格'], ['丙午 甲寅 乙亥 乙巳', '月劫格']]) {
    const r = read(text);
    assert.equal(r.pattern, pattern);
    assert.equal(r.usefulGod, '伤官');
    assert.equal(r.subPattern.id, 'lujie_shishang');
    assert.doesNotMatch(r.outerPatternNote, /方可进一步/);
  }
  const wealth = read('甲子 丙子 癸丑 壬辰');
  assert.equal(wealth.subPattern.id, 'lujie_cai_shishang');
  assert.match(wealth.phaseGod.summary, /化劫生财.*年干甲伤官/);
  const withSeal = read('壬戌 庚寅 甲子 乙亥');
  assert.notEqual(withSeal.status, '成格');
  assert.doesNotMatch(withSeal.phaseGod.summary, /化杀之相/);
});
