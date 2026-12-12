import assert from 'node:assert/strict';
import test from 'node:test';
import { buildChart, shiftClock } from '../src/chart.js';
import { placeById } from '../src/places.js';

const base = {
  name: '',
  gender: 'male',
  calendar: 'solar',
  leap: false,
  unknownHour: false,
  longitude: null,
  sect: 2,
  yunSect: 2
};

test('立春前仍是上一年，时柱按钟表时间', () => {
  const chart = buildChart({ ...base, year: 1990, month: 1, day: 27, hour: 8, minute: 30 });
  assert.deepEqual(chart.pillars.map((item) => item.ganZhi), ['己巳', '丁丑', '壬辰', '甲辰']);
  assert.equal(chart.pillars[1].ganGod, '正财');
  assert.equal(chart.pillars[3].ganGod, '食神');
  assert.equal(chart.pillars[2].ganGod, '日主');
  assert.equal(chart.zodiac, '蛇');
  assert.equal(chart.yun.forward, false);
  assert.equal(chart.yun.startYear, 7);
  assert.equal(chart.dayun[1].ganZhi, '丙子');
  assert.equal(chart.dayun[1].years[0].ganZhi, '丁丑');
  assert.equal(chart.dayun[1].years[0].months[0].name, '立春');
  assert.equal(chart.dayun[1].years[0].months[0].ganZhi, '壬寅');
});

test('立春时刻换年柱和月柱', () => {
  const before = buildChart({ ...base, year: 1990, month: 2, day: 4, hour: 10, minute: 13 });
  const after = buildChart({ ...base, year: 1990, month: 2, day: 4, hour: 10, minute: 14 });
  assert.equal(before.pillars[0].ganZhi, '己巳');
  assert.equal(before.pillars[1].ganZhi[1], '丑');
  assert.equal(after.pillars[0].ganZhi, '庚午');
  assert.equal(after.pillars[1].ganZhi[1], '寅');
});

test('晚子时日柱可以算当天，换日只留在计算里', () => {
  const input = { ...base, gender: 'female', year: 1986, month: 5, day: 29, hour: 23, minute: 30 };
  const sameDay = buildChart({ ...input, sect: 2 });
  const nextDay = buildChart({ ...input, sect: 1 });
  assert.deepEqual(sameDay.pillars.map((item) => item.ganZhi), ['丙寅', '癸巳', '癸酉', '甲子']);
  assert.equal(nextDay.pillars[2].ganZhi, '甲戌');
  assert.equal(nextDay.pillars[3].ganZhi, '甲子');
  assert.equal(sameDay.yun.forward, false);
  assert.equal(sameDay.reading.pattern, '正财格');
  assert.equal(sameDay.reading.status, '未纯');
});

test('乌鲁木齐的真太阳时可以把巳时校正到卯时', () => {
  const clock = buildChart({ ...base, year: 1990, month: 1, day: 27, hour: 9, minute: 0, longitude: null });
  const corrected = buildChart({ ...base, year: 1990, month: 1, day: 27, hour: 9, minute: 0, longitude: 87.62 });
  assert.equal(clock.pillars[3].zhi, '巳');
  assert.equal(corrected.correctedText, '1990-01-27 06:50');
  assert.equal(corrected.pillars[3].zhi, '卯');
  assert.equal(corrected.pillars[0].ganZhi, clock.pillars[0].ganZhi);
  assert.equal(corrected.pillars[2].ganZhi, clock.pillars[2].ganZhi);
});

test('景德镇按东经 117.18° 把钟表拨回 11 分钟', () => {
  assert.equal(placeById('jingdezhen').lng, 117.18);
  const chart = buildChart({ ...base, year: 1990, month: 1, day: 27, hour: 8, minute: 30, longitude: 117.18 });
  assert.equal(chart.correctedText, '1990-01-27 08:19');
  assert.equal(chart.deltaMinutes, -11);
  assert.equal(chart.pillars[3].zhi, '辰');
  assert.equal(chart.sect, 2);
});

test('时辰不详时按正午估，并且不拿经度改年月日', () => {
  const chart = buildChart({
    ...base,
    year: 1990,
    month: 1,
    day: 27,
    hour: 3,
    minute: 20,
    unknownHour: true,
    longitude: 87.62
  });
  assert.equal(chart.unknownHour, true);
  assert.equal(chart.correctedText, '1990-01-27 12:00');
  assert.equal(chart.pillars[3].zhi, '午');
  assert.equal(chart.deltaMinutes, 0);
});

test('自坐按本柱干支，月令按子平真诠取正官', () => {
  const chart = buildChart({ ...base, year: 1990, month: 1, day: 27, hour: 8, minute: 30 });
  assert.equal(chart.pillars[3].selfSeat, '衰');
  assert.equal(chart.pillars[3].starLuck, '墓');
  assert.equal(chart.reading.pattern, '正官格');
  assert.equal(chart.reading.usage, '顺用');
  assert.equal(chart.reading.status, '成格');
  assert.equal(chart.pillars[0].stars, undefined);
});

test('农历正月初一换回同一张公历盘', () => {
  const lunar = buildChart({ ...base, calendar: 'lunar', year: 1990, month: 1, day: 1, hour: 8, minute: 30 });
  const solar = buildChart({ ...base, year: 1990, month: 1, day: 27, hour: 8, minute: 30 });
  assert.equal(lunar.solarText, '1990-01-27 08:30');
  assert.equal(lunar.clockText, '1990-01-27 08:30');
  assert.equal(lunar.sourceCalendar, 'lunar');
  assert.deepEqual(lunar.pillars.map((item) => item.ganZhi), solar.pillars.map((item) => item.ganZhi));
  const shifted = buildChart({ ...base, calendar: 'lunar', year: 1990, month: 1, day: 1, hour: 9, minute: 0, longitude: 87.62 });
  assert.equal(shifted.clockText, '1990-01-27 09:00');
  assert.equal(shifted.correctedText, '1990-01-27 06:50');
  assert.equal(shifted.pillars[3].zhi, '卯');
});

test('不存在的日期会说明排不出来', () => {
  assert.throws(() => buildChart({ ...base, year: 1990, month: 2, day: 31, hour: 8, minute: 0 }), /排不出来/);
});

test('钟表校正跨过午夜时日期跟着变', () => {
  assert.deepEqual(shiftClock({ year: 1990, month: 1, day: 1, hour: 0, minute: 10 }, -30), {
    year: 1989,
    month: 12,
    day: 31,
    hour: 23,
    minute: 40
  });
});
