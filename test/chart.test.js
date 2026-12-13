import assert from 'node:assert/strict';
import test from 'node:test';
import { buildChart, defaultSelection, flowDays, flowHours, hourIndexFromClock, hourPosition, liveSolarClock, shiftClock, solarMonthDates } from '../src/chart.js';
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
  assert.equal(sameDay.reading.status, '待核');
  assert.match(sameDay.reading.reasons.join(''), /比劫是否强/);
});

test('乌鲁木齐的真太阳时可以把巳时校正到卯时', () => {
  const clock = buildChart({ ...base, year: 1990, month: 1, day: 27, hour: 9, minute: 0, longitude: null });
  const corrected = buildChart({ ...base, year: 1990, month: 1, day: 27, hour: 9, minute: 0, longitude: 87.62 });
  assert.equal(clock.pillars[3].zhi, '巳');
  assert.equal(corrected.correctedText, '1990-01-27 06:37');
  assert.equal(corrected.pillars[3].zhi, '卯');
  assert.equal(corrected.pillars[0].ganZhi, clock.pillars[0].ganZhi);
  assert.equal(corrected.pillars[2].ganZhi, clock.pillars[2].ganZhi);
});

test('景德镇既计经度差也计均时差', () => {
  assert.equal(placeById('jingdezhen').lng, 117.18);
  const chart = buildChart({ ...base, year: 1990, month: 1, day: 27, hour: 8, minute: 30, longitude: 117.18 });
  assert.equal(chart.correctedText, '1990-01-27 08:06');
  assert.ok(Math.abs(chart.longitudeMinutes + 11.28) < 0.001);
  assert.ok(Math.abs(chart.equationMinutes + 12.65) < 0.02);
  assert.equal(chart.deltaMinutes, -24);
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
  assert.equal(shifted.correctedText, '1990-01-27 06:37');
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

test('同一北京时间跨经度不改变交节、年柱生肖、起运顺逆与大运', () => {
  // 2026 年立春为 04:02:08。分别令地方时跨到节前和节后。
  const birth = { ...base, year: 2026, month: 2, day: 4, hour: 4, yunSect: 1 };
  for (const [minute, longitude, year, month, zodiac, forward] of [
    [2, 135, '乙巳', '己丑', '蛇', false],
    [8, 117.18, '丙午', '庚寅', '马', true],
    [8, 87.62, '丙午', '庚寅', '马', true]
  ]) {
    const standard = buildChart({ ...birth, minute });
    const local = buildChart({ ...birth, minute, longitude });
    assert.deepEqual(local.pillars.slice(0, 2).map(p => p.ganZhi), [year, month]);
    assert.equal(local.zodiac, zodiac);
    assert.equal(standard.zodiac, zodiac);
    assert.equal(local.yun.forward, forward);
    assert.deepEqual(local.yun, standard.yun);
    assert.deepEqual(local.jie, standard.jie);
    assert.equal(local.taiYuan, standard.taiYuan);
    assert.equal(local.dayun[1].ganZhi, standard.dayun[1].ganZhi);
    if (longitude === 117.18) {
      assert.equal(local.correctedText, '2026-02-04 03:42');
      assert.equal(local.jie.prev, '立春 2026-02-04 04:02:08');
      assert.equal(local.mingGong, standard.mingGong);
      assert.equal(local.shenGong, standard.shenGong);
    }
    if (longitude === 87.62) assert.equal(local.pillars[3].zhi, '丑');
  }
});

test('普通交节也使用钟表时间，分钟法起运不因出生地变化', () => {
  const birth = { ...base, gender: 'female', year: 2026, month: 12, day: 7, hour: 10, minute: 54 };
  const standard = buildChart(birth);
  const local = buildChart({ ...birth, longitude: 87.62 });
  assert.equal(local.pillars[1].ganZhi, '庚子');
  assert.equal(local.pillars[3].zhi, '辰');
  assert.deepEqual(local.yun, standard.yun);
  assert.equal(local.reading.monthText, standard.reading.monthText);
});

test('校正前后跨午夜时，十神、星运和胎息统一用校正后的日干', () => {
  const birth = { ...base, year: 2026, month: 2, day: 5, hour: 0, minute: 25 };
  const chart = buildChart({ ...birth, longitude: 117.18 });
  const reference = buildChart({ ...birth, day: 4, hour: 23, minute: 59 });
  assert.equal(chart.correctedText, '2026-02-04 23:59');
  assert.equal(chart.solarText, '2026-02-05 00:25');
  assert.equal(chart.dayMaster, '己');
  assert.deepEqual(chart.pillars, reference.pillars);
  assert.equal(chart.taiXi, reference.taiXi);
  assert.deepEqual(chart.reading, reference.reading);
  assert.deepEqual(chart.yun, buildChart(birth).yun);
});

test('真太阳时支持正均时差，东经 120° 和不校正各有自己的含义', () => {
  const birth = { ...base, year: 2026, month: 11, day: 3, hour: 23, minute: 55 };
  const noCorrection = buildChart(birth);
  const apparent = buildChart({ ...birth, longitude: 120 });
  assert.equal(noCorrection.correctedText, noCorrection.clockText);
  assert.equal(noCorrection.equationMinutes, 0);
  assert.ok(Math.abs(apparent.equationMinutes - 16.45) < 0.02);
  assert.equal(apparent.correctedText, '2026-11-04 00:11');
  assert.equal(apparent.pillars[2].ganZhi, '壬午');
});

test('流月定位以北京时间交节的秒为界，过元旦仍在同一个流年', () => {
  const chart = buildChart({ ...base, year: 1997, month: 7, day: 1, hour: 12, minute: 0 });
  for (const [time, year, month] of [
    ['2026-12-07T10:52:31', '丙午', '己亥'],
    ['2026-12-07T10:52:32', '丙午', '庚子'],
    ['2026-12-12T21:00:00', '丙午', '庚子'],
    ['2027-01-01T00:00:00', '丙午', '庚子'],
    ['2027-01-05T22:09:58', '丙午', '辛丑'],
    ['2027-02-04T09:46:17', '丙午', '辛丑'],
    ['2027-02-04T09:46:18', '丁未', '壬寅']
  ]) {
    const selected = defaultSelection(chart, Date.parse(time + '+08:00'));
    const annual = chart.dayun[selected.dayun].years[selected.year];
    assert.equal(annual.ganZhi, year, time);
    assert.equal(annual.months[selected.month].ganZhi, month, time);
  }
});

test('出生当年即起运时，空童限不会成为可选项', () => {
  const chart = buildChart({ ...base, year: 2026, month: 8, day: 7, hour: 19, minute: 0, yunSect: 1 });
  assert.ok(chart.dayun.every(period => period.years.length > 0));
  const initial = defaultSelection(chart, Date.UTC(2026, 11, 12));
  assert.equal(chart.dayun[initial.dayun].years[initial.year].months[initial.month].ganZhi, '庚子');
});

test('流月用公历日期标识，大雪、小寒、次年立春跨年连续', () => {
  const dates = solarMonthDates(2026);
  assert.equal(dates.length, 13);
  assert.equal(dates[0].date, '2月4日');
  assert.equal(dates[10].date, '12月7日');
  assert.match(dates[11].exact, /^2027-01-05 /);
  assert.deepEqual(dates[12], solarMonthDates(2027)[0]);
  for (let i = 1; i < dates.length; i++) assert.ok(dates[i].exact > dates[i - 1].exact);
});

test('流日覆盖流月首尾交节公历日，流时按晚子时约定区分早子与晚子', () => {
  const chart = buildChart({ ...base, year: 1990, month: 1, day: 27, hour: 8, minute: 30 });
  const days = flowDays(2026, 10, chart.dayMaster); // 2026 大雪至 2027 小寒
  assert.equal(days[0].iso, '2026-12-07');
  assert.match(days[0].jieNote, /^大雪 /);
  assert.equal(days[days.length - 1].iso, '2027-01-05');
  assert.match(days[days.length - 1].jieNote, /^小寒 /);

  const dec12 = days.find((item) => item.iso === '2026-12-12');
  assert.equal(dec12.ganZhi, '庚申');
  assert.equal(dec12.lunarDate, '冬月初四');
  assert.equal(dec12.detail.ganGod, '偏印'); // 壬日见庚

  const hours = flowHours(dec12, chart.dayMaster);
  assert.equal(hours.length, 13);
  assert.equal(hours[0].name, '早子');
  assert.equal(hours[0].ganZhi, '丙子');
  assert.equal(hours[6].name, '午时');
  assert.equal(hours[6].ganZhi, '壬午');
  assert.equal(hours[12].name, '晚子');
  assert.equal(hours[12].ganZhi, '戊子');
  assert.equal(hours[12].detail.ganGod, '七杀'); // 壬日见戊
});

test('默认选择同步定位当前北京时间的流日与流时', () => {
  const chart = buildChart({ ...base, year: 1997, month: 7, day: 1, hour: 12, minute: 0 });
  const lateZi = defaultSelection(chart, Date.parse('2026-12-12T23:15:00+08:00'));
  const year = chart.dayun[lateZi.dayun].years[lateZi.year];
  const days = flowDays(year.year, lateZi.month, chart.dayMaster);
  const hours = flowHours(days[lateZi.day], chart.dayMaster);
  assert.equal(days[lateZi.day].iso, '2026-12-12');
  assert.equal(hours[lateZi.hour].name, '晚子');
  assert.equal(hours[lateZi.hour].ganZhi, '戊子');

  assert.equal(hourIndexFromClock(0), 0);
  assert.equal(hourIndexFromClock(1), 1);
  assert.equal(hourIndexFromClock(2), 1);
  assert.equal(hourIndexFromClock(22), 11);
  assert.equal(hourIndexFromClock(23), 12);
});

test('真太阳时校正退回亥时不触发晚子时交界，落入 23:00–23:59 时触发双盘对照', () => {
  // 2026-02-04 23:05 北京时间，景德镇（东经 117.18°）经度差 -11.28 分钟且二月均时差约 -14 分钟，真太阳时退回 22:xx 亥时
  const falseZi = buildChart({ ...base, year: 2026, month: 2, day: 4, hour: 23, minute: 5, longitude: 117.18 });
  assert.equal(falseZi.corrected.hour, 22);
  assert.equal(falseZi.lateZiBoundary, false);

  // 2026-12-12 23:25 北京时间，景德镇真太阳时落在 23:19，命中晚子时交界
  const trueZiZheng = buildChart({ ...base, year: 2026, month: 12, day: 12, hour: 23, minute: 25, longitude: 117.18, sect: 2 });
  const trueZiChu = buildChart({ ...base, year: 2026, month: 12, day: 12, hour: 23, minute: 25, longitude: 117.18, sect: 1 });
  assert.equal(trueZiZheng.corrected.hour, 23);
  assert.equal(trueZiZheng.lateZiBoundary, true);
  assert.equal(trueZiChu.lateZiBoundary, true);
  assert.notEqual(trueZiZheng.pillars[2].ganZhi, trueZiChu.pillars[2].ganZhi);
  assert.equal(trueZiZheng.pillars[3].ganZhi, trueZiChu.pillars[3].ganZhi);

  // 时辰不详时不触发晚子时交界
  const unknown = buildChart({ ...base, year: 2026, month: 12, day: 12, hour: 23, minute: 25, unknownHour: true, longitude: 117.18 });
  assert.equal(unknown.lateZiBoundary, false);
});

test('实时真太阳时按所选经度校正并准确识别晚子时交界', () => {
  const jdz = liveSolarClock(117.18, Date.parse('2026-12-12T23:25:00+08:00'));
  assert.equal(jdz.corrected, true);
  assert.equal(jdz.clockTime, '23:25:00');
  assert.equal(jdz.hour, 23);
  assert.equal(jdz.isLateZi, true);
  assert.match(jdz.solarText, /^2026-12-12 23:19:/);

  const raw = liveSolarClock(null, Date.parse('2026-12-13T00:45:10+08:00'));
  assert.equal(raw.corrected, false);
  assert.equal(raw.solarText, '2026-12-13 00:45:10');
  assert.equal(raw.isLateZi, false);
});

test('2027 年立春前后归属不同年月，巳时在交节当秒分开', () => {
  const chart = buildChart({ ...base, year: 1990, month: 1, day: 27, hour: 8, minute: 30 });
  function select(time) {
    const s = defaultSelection(chart, Date.parse('2027-02-04T' + time + '+08:00'));
    const year = chart.dayun[s.dayun].years[s.year];
    const day = flowDays(year.year, s.month, chart.dayMaster)[s.day];
    const hour = flowHours(day, chart.dayMaster)[s.hour];
    return [year.ganZhi, year.months[s.month].ganZhi, hour.ganZhi, hour.range];
  }
  assert.deepEqual(select('09:46:17'), ['丙午', '辛丑', '己巳', '09:00:00–09:46:17']);
  assert.deepEqual(select('09:46:18'), ['丁未', '壬寅', '己巳', '09:46:18–10:59:59']);
  assert.deepEqual(select('11:00:00'), ['丁未', '壬寅', '庚午', '11:00–12:59']);
  assert.deepEqual(select('00:05:00').slice(0, 2), ['丙午', '辛丑']);
});

test('十二次交节前后时段覆盖全天，无重叠、断档或错位', () => {
  for (let month = 0; month < 12; month++) {
    const previous = flowDays(month ? 2027 : 2026, (month + 11) % 12, '壬').at(-1);
    const [first, next] = flowDays(2027, month, '壬');
    assert.equal(previous.iso, first.iso);
    const before = flowHours(previous, '壬');
    const after = flowHours(first, '壬');
    const all = before.concat(after);
    assert.equal(all[0].startSecond, 0);
    assert.equal(all.at(-1).endSecond, 86400);
    assert.equal(after[0].start, solarMonthDates(2027)[month].exact.slice(11));
    all.forEach((hour, i) => {
      assert.ok(hour.startSecond < hour.endSecond);
      if (i) assert.equal(hour.startSecond, all[i - 1].endSecond);
    });
    assert.equal(hourPosition(next, after[0].index), after[0].index);
    assert.equal(hourPosition(first, 0), 0);
    assert.equal(hourPosition(previous, 12), before.length - 1);
  }
});

test('零点交节不生成空白流日，整时辰交节不生成空白流时', () => {
  const dates = [{ exact: '2027-02-04 23:00:00' }, { exact: '2027-02-06 00:00:00' }];
  const days = flowDays(2027, 0, '甲', dates);
  assert.deepEqual(days.map(day => day.iso), ['2027-02-04', '2027-02-05']);
  assert.deepEqual(flowHours(days[0], '甲').map(hour => hour.range), ['23:00–23:59']);
  assert.equal(flowHours(days[1], '甲').length, 13);
});

test('时辰不详时五行只计三柱，不将正午估时计入', () => {
  const chart = buildChart({ ...base, year: 1990, month: 1, day: 27, unknownHour: true });
  const total = chart.pillars.slice(0, 3).reduce((n, pillar) => n + 1 + pillar.hide.length, 0);
  assert.equal(chart.elements.reduce((n, item) => n + item.count, 0), total);
});
