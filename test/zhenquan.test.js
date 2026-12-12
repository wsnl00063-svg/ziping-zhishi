import assert from 'node:assert/strict';
import test from 'node:test';
import { judgeChart, luckRelation } from '../src/zhenquan.js';
import { buildChart } from '../src/chart.js';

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

test('杀格食神又见财，只算未纯，不叫煞印相生', () => {
  const reading = judgeChart(pillars('丙子 庚申 甲子 戊辰'));
  assert.equal(reading.pattern, '七杀格');
  assert.equal(reading.status, '未纯');
  assert.ok(reading.reasons.includes('制杀又见财印资扶'));
  assert.equal(reading.reasons.some((line) => line.includes('煞印相生')), false);
});

test('杂气本气不透，不把比劫当作用神', () => {
  const reading = judgeChart(pillars('丙寅 丙辰 甲子 乙亥'));
  assert.equal(reading.pattern, '偏财格');
  assert.equal(reading.status, '未纯');
  assert.ok(reading.reasons.includes('杂气用神要透干'));
});

test('大运只按十神对用神分成助用、犯忌、平', () => {
  const reading = judgeChart(pillars('己巳 辛酉 甲子 壬申'));
  assert.equal(luckRelation(reading, '正财'), '助用');
  assert.equal(luckRelation(reading, '正印'), '助用');
  assert.equal(luckRelation(reading, '伤官'), '犯忌');
  assert.equal(luckRelation(reading, '食神'), '平');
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
