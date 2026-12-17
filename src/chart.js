import { Lunar, LunarUtil, Solar } from 'lunar-javascript';
import { equationOfTime } from './solar-time.js';
import { judgeChart } from './zhenquan.js';
import { knownPillars } from './branches.js';

const JIE = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒'];
const ELEMENTS = ['木', '火', '土', '金', '水'];
const HOUR_NAMES = ['早子', '丑时', '寅时', '卯时', '辰时', '巳时', '午时', '未时', '申时', '酉时', '戌时', '亥时', '晚子'];
const DAY_SECONDS = 86400;

export function shiftClock(parts, deltaMinutes) {
  const utc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) + deltaMinutes * 60000;
  const date = new Date(utc);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes()
  };
}

export function beijingNow(now = Date.now()) {
  const date = new Date(now + 8 * 3600000);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes()
  };
}

function formatDateTimeSeconds(ms) {
  const date = new Date(ms + 8 * 3600000);
  return {
    text: `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`,
    timeText: `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`,
    hour: date.getUTCHours()
  };
}

// 计算当前时刻按指定经度校正后的实时真太阳时（精确到秒）。
export function liveSolarClock(longitude, now = Date.now()) {
  const clock = formatDateTimeSeconds(now);
  if (longitude == null || !Number.isFinite(longitude)) {
    return {
      corrected: false,
      solarText: clock.text,
      clockTime: clock.timeText,
      hour: clock.hour,
      isLateZi: clock.hour === 23,
      deltaMinutes: 0
    };
  }
  const bj = new Date(now + 8 * 3600000);
  const solar = Solar.fromYmdHms(
    bj.getUTCFullYear(),
    bj.getUTCMonth() + 1,
    bj.getUTCDate(),
    bj.getUTCHours(),
    bj.getUTCMinutes(),
    bj.getUTCSeconds()
  );
  const deltaMinutes = (longitude - 120) * 4 + equationOfTime(solar);
  const apparent = formatDateTimeSeconds(now + deltaMinutes * 60000);
  return {
    corrected: true,
    solarText: apparent.text,
    clockTime: clock.timeText,
    hour: apparent.hour,
    isLateZi: apparent.hour === 23,
    deltaMinutes
  };
}

function pad(value) {
  return String(value).padStart(2, '0');
}

export function formatClock(parts) {
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)} ${pad(parts.hour)}:${pad(parts.minute)}`;
}

function changSheng(gan, zhi) {
  const offset = LunarUtil.CHANG_SHENG_OFFSET[gan];
  const zhiIndex = LunarUtil.ZHI.indexOf(zhi) - 1;
  const yang = LunarUtil.GAN.indexOf(gan) % 2 === 1;
  let index = offset + (yang ? zhiIndex : -zhiIndex);
  index = ((index % 12) + 12) % 12;
  return LunarUtil.CHANG_SHENG[index];
}

function hidden(dayGan, zhi) {
  return (LunarUtil.ZHI_HIDE_GAN[zhi] || []).map((gan) => ({
    gan,
    god: LunarUtil.SHI_SHEN[dayGan + gan]
  }));
}

function pillarFromGanZhi(ganZhi, dayGan) {
  if (!ganZhi) return null;
  const gan = ganZhi[0];
  const zhi = ganZhi[1];
  return {
    ganZhi,
    gan,
    zhi,
    ganGod: LunarUtil.SHI_SHEN[dayGan + gan],
    hide: hidden(dayGan, zhi),
    starLuck: changSheng(dayGan, zhi),
    selfSeat: changSheng(gan, zhi),
    void: LunarUtil.getXunKong(ganZhi),
    nayin: LunarUtil.NAYIN[ganZhi],
    element: LunarUtil.WU_XING_GAN[gan] + LunarUtil.WU_XING_ZHI[zhi]
  };
}

// 命宫、身宫同时使用节令年月与当地时支。按 lunar-javascript 1.7.9
// EightChar 的宫位算法组合，避免把经度校正后的年月带进来。
function palaces(yearGan, monthZhi, timeZhi) {
  const month = LunarUtil.MONTH_ZHI.indexOf(monthZhi);
  const sum = month + LunarUtil.MONTH_ZHI.indexOf(timeZhi);
  const ming = sum >= 14 ? 26 - sum : 14 - sum;
  const shen = (month + LunarUtil.ZHI.indexOf(timeZhi) - 1) % 12 + 1;
  const stem = LunarUtil.GAN.indexOf(yearGan) * 2;
  const palace = (i) => LunarUtil.GAN[(stem + i - 1) % 10 + 1] + LunarUtil.MONTH_ZHI[i];
  return { mingGong: palace(ming), shenGong: palace(shen) };
}

function elementCount(pillars) {
  const count = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  pillars.forEach((pillar) => {
    count[LunarUtil.WU_XING_GAN[pillar.gan]] += 1;
    pillar.hide.forEach((item) => {
      count[LunarUtil.WU_XING_GAN[item.gan]] += 1;
    });
  });
  return ELEMENTS.map((name) => ({ name, count: count[name] }));
}

const DATE_ERROR = '这个日期排不出来。请检查公历或农历，闰月要单独勾选。';

function partsFromSolar(solar) {
  return {
    year: solar.getYear(),
    month: solar.getMonth(),
    day: solar.getDay(),
    hour: solar.getHour(),
    minute: solar.getMinute()
  };
}

export function buildChart(input) {
  const entered = {
    year: Number(input.year),
    month: Number(input.month),
    day: Number(input.day),
    hour: input.unknownHour ? 12 : Number(input.hour),
    minute: input.unknownHour ? 0 : Number(input.minute)
  };
  if (entered.hour < 0 || entered.hour > 23 || entered.minute < 0 || entered.minute > 59) throw new Error(DATE_ERROR);
  const lunarCalendar = input.calendar === 'lunar';
  let clock = entered;
  if (lunarCalendar) {
    try {
      const month = input.leap ? -Math.abs(entered.month) : entered.month;
      clock = partsFromSolar(Lunar.fromYmdHms(entered.year, month, entered.day, entered.hour, entered.minute, 0).getSolar());
    } catch (error) {
      throw new Error(DATE_ERROR);
    }
  } else {
    const probe = new Date(Date.UTC(entered.year, entered.month - 1, entered.day));
    if (probe.getUTCFullYear() !== entered.year || probe.getUTCMonth() !== entered.month - 1 || probe.getUTCDate() !== entered.day) {
      throw new Error(DATE_ERROR);
    }
  }
  const longitude = input.unknownHour ? null : input.longitude;
  if (longitude != null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)) {
    throw new Error('手填经度要在 -180 到 180 之间。');
  }
  // 出生瞬间、交节和起运统一用北京时间。真太阳时只用于日、时两柱。
  const solar = Solar.fromYmdHms(clock.year, clock.month, clock.day, clock.hour, clock.minute, 0);
  const lunar = solar.getLunar();
  const civil = lunar.getEightChar();
  const longitudeMinutes = longitude == null ? 0 : (longitude - 120) * 4;
  const equationMinutes = longitude == null ? 0 : equationOfTime(solar);
  const delta = longitudeMinutes + equationMinutes;
  // 不预先四舍五入到整分，否则真太阳时 22:59:50 会被算作子时。
  const corrected = shiftClock(clock, delta);
  const local = Solar.fromYmdHms(corrected.year, corrected.month, corrected.day, corrected.hour, corrected.minute, 0)
    .getLunar().getEightChar();
  local.setSect(input.sect === 1 ? 1 : 2);
  const gender = input.gender === 'female' ? 0 : 1;
  const yun = civil.getYun(gender, input.yunSect === 1 ? 1 : 2);
  const dayGan = local.getDayGan();
  const columns = { year: civil.getYear(), month: civil.getMonth(), day: local.getDay(), time: local.getTime() };
  const pillars = Object.entries(columns).map(([key, ganZhi]) => {
    const pillar = pillarFromGanZhi(ganZhi, dayGan);
    if (key === 'day') pillar.ganGod = '日主';
    return { key, ...pillar };
  });
  if (input.unknownHour) pillars[3].estimated = true;
  const known = knownPillars(pillars);
  const reading = judgeChart(known);
  const dayun = yun.getDaYun(8).map((item) => {
    const ganZhi = item.getGanZhi();
    const detail = pillarFromGanZhi(ganZhi, dayGan);
    return {
      index: item.getIndex(),
      ganZhi: ganZhi || '童限',
      detail,
      startAge: item.getStartAge(),
      endAge: item.getEndAge(),
      startYear: item.getStartYear(),
      endYear: item.getEndYear(),
      years: item.getLiuNian().map((year) => ({
        year: year.getYear(),
        age: year.getAge(),
        ganZhi: year.getGanZhi(),
        detail: pillarFromGanZhi(year.getGanZhi(), dayGan),
        months: year.getLiuYue().map((month, monthIndex) => {
          const monthGanZhi = month.getGanZhi();
          return {
            name: JIE[monthIndex],
            ganZhi: monthGanZhi,
            detail: pillarFromGanZhi(monthGanZhi, dayGan)
          };
        })
      }))
    };
  });
  const prev = lunar.getPrevJie();
  const next = lunar.getNextJie();
  return {
    name: String(input.name || '').trim(),
    gender: gender === 1 ? '男' : '女',
    sect: local.getSect(),
    yunSect: input.yunSect === 1 ? 1 : 2,
    unknownHour: Boolean(input.unknownHour),
    sourceCalendar: lunarCalendar ? 'lunar' : 'solar',
    clockText: formatClock(clock),
    correctedText: formatClock(corrected),
    corrected,
    lateZiBoundary: !input.unknownHour && corrected.hour === 23,
    longitudeMinutes: longitude == null ? null : longitudeMinutes,
    equationMinutes,
    deltaMinutes: Math.round(delta),
    solarText: solar.toYmdHms().slice(0, 16),
    lunarText: lunar.toString(),
    zodiac: LunarUtil.SHENGXIAO[LunarUtil.ZHI.indexOf(pillars[0].zhi)],
    dayMaster: dayGan,
    dayMasterElement: LunarUtil.WU_XING_GAN[dayGan],
    jie: {
      prev: `${prev.getName()} ${prev.getSolar().toYmdHms()}`,
      next: `${next.getName()} ${next.getSolar().toYmdHms()}`
    },
    taiYuan: civil.getTaiYuan(),
    taiXi: local.getTaiXi(),
    ...(input.unknownHour ? { mingGong: '不详', shenGong: '不详' }
      : palaces(pillars[0].gan, pillars[1].zhi, pillars[3].zhi)),
    elements: elementCount(known),
    pillars,
    reading,
    yun: {
      forward: yun.isForward(),
      startYear: yun.getStartYear(),
      startMonth: yun.getStartMonth(),
      startDay: yun.getStartDay(),
      startHour: yun.getStartHour(),
      startText: yun.getStartSolar().toYmdHms().slice(0, 16)
    },
    dayun: dayun.filter((item) => item.years.length > 0)
  };
}

export function hourIndexFromClock(hour) {
  if (hour <= 0) return 0;
  if (hour >= 23) return 12;
  return Math.floor((hour + 1) / 2);
}

function parseIsoDate(iso) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function secondOfDay(exact) {
  const [h, m, s] = exact.slice(11).split(':').map(Number);
  return h * 3600 + m * 60 + s;
}

function slotStart(index) {
  return Math.max(0, 2 * index - 1) * 3600;
}

function timeLabel(second, precise) {
  const time = pad(Math.floor(second / 3600)) + ':' + pad(Math.floor(second / 60) % 60);
  return precise ? time + ':' + pad(second % 60) : time;
}

// 交节当秒归新月。所有区间含起点、不含终点，按北京时间计算。
export function flowDays(year, monthIndex, dayGan, dates = solarMonthDates(year)) {
  const startInfo = dates[monthIndex];
  const endInfo = dates[monthIndex + 1];
  const startIso = startInfo.exact.slice(0, 10);
  const endIso = endInfo.exact.slice(0, 10);
  const startJie = JIE[monthIndex];
  const endJie = JIE[(monthIndex + 1) % 12];
  const days = [];
  for (let ts = parseIsoDate(startIso), last = parseIsoDate(endIso); ts <= last; ts += 86400000) {
    const dt = new Date(ts);
    const y = dt.getUTCFullYear();
    const m = dt.getUTCMonth() + 1;
    const d = dt.getUTCDate();
    const iso = `${y}-${pad(m)}-${pad(d)}`;
    const startSecond = iso === startIso ? secondOfDay(startInfo.exact) : 0;
    const endSecond = iso === endIso ? secondOfDay(endInfo.exact) : DAY_SECONDS;
    if (startSecond >= endSecond) continue;
    const lunar = Solar.fromYmd(y, m, d).getLunar();
    const ganZhi = lunar.getDayInGanZhi();
    let jieNote = '';
    if (iso === startIso) jieNote = `${startJie} ${startInfo.exact.slice(11)}起`;
    else if (iso === endIso) jieNote = `${endJie} ${endInfo.exact.slice(11)}前`;
    days.push({
      year: y,
      month: m,
      day: d,
      iso,
      startSecond,
      endSecond,
      date: `${m}月${d}日`,
      lunarDate: `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
      ganZhi,
      detail: pillarFromGanZhi(ganZhi, dayGan),
      jieNote
    });
  }
  return days;
}

// 同一个时辰可以跨节。保留它在本流月内的部分，时柱仍按原时辰计算。
export function flowHours(dayInfo, dayGan) {
  const hours = [];
  for (const [index, name] of HOUR_NAMES.entries()) {
    const from = slotStart(index);
    const until = Math.min(slotStart(index + 1), DAY_SECONDS);
    const startSecond = Math.max(from, dayInfo.startSecond ?? 0);
    const endSecond = Math.min(until, dayInfo.endSecond ?? DAY_SECONDS);
    if (startSecond >= endSecond) continue;
    const precise = startSecond !== from || endSecond !== until;
    const start = timeLabel(startSecond, precise);
    const eightChar = Solar.fromYmdHms(dayInfo.year, dayInfo.month, dayInfo.day, from / 3600, 0, 0)
      .getLunar().getEightChar();
    eightChar.setSect(2);
    const ganZhi = eightChar.getTime();
    hours.push({
      index, name, start, startSecond, endSecond,
      range: start + '–' + timeLabel(endSecond - 1, precise),
      ganZhi,
      detail: pillarFromGanZhi(ganZhi, dayGan)
    });
  }
  return hours;
}

// 切换流日尽量保持同一时辰。首尾日只展示部分时辰，不能复用数组下标。
export function hourPosition(day, slotIndex) {
  const first = hourIndexFromClock(Math.floor(day.startSecond / 3600));
  const last = hourIndexFromClock(Math.floor((day.endSecond - 1) / 3600));
  return Math.min(last, Math.max(first, slotIndex)) - first;
}

// 用当前北京时间的精确节令定位，避免按公历元旦换流年、每次选到寅月。
// 超出这张盘的年份范围时沿用首个正式大运的起点。
export function defaultSelection(chart, now = Date.now()) {
  if (chart.isClassic) {
    return { dayun: 0, year: 0, month: 0, day: 0, hour: 0 };
  }
  const clock = beijingNow(now);
  const lunar = Solar.fromYmdHms(clock.year, clock.month, clock.day, clock.hour, clock.minute,
    new Date(now).getUTCSeconds()).getLunar();
  const monthGz = lunar.getMonthInGanZhiExact();
  const solarYear = clock.year - (clock.month <= 2 && '子丑'.includes(monthGz[1]) ? 1 : 0);
  const dayun = chart.dayun.findIndex((item) => solarYear >= item.startYear && solarYear <= item.endYear);
  if (dayun < 0) {
    return { dayun: Math.max(0, chart.dayun.findIndex((item) => item.detail)), year: 0, month: 0, day: 0, hour: 0 };
  }
  const years = chart.dayun[dayun].years;
  const year = years.findIndex((item) => item.year === solarYear);
  const month = Math.max(0, years[year].months.findIndex((item) => item.ganZhi === monthGz));
  const todayIso = `${clock.year}-${pad(clock.month)}-${pad(clock.day)}`;
  const days = flowDays(solarYear, month, chart.dayMaster);
  const day = Math.max(0, days.findIndex((item) => item.iso === todayIso));
  const hour = hourPosition(days[day], hourIndexFromClock(clock.hour));
  return { dayun, year, month, day, hour };
}

// A solar-term year starts in February. The last 小寒 and the next 立春
// are the following January and February, not the beginning of this calendar year.
export function solarMonthDates(year) {
  const table = Solar.fromYmd(year, 6, 1).getLunar().getJieQiTable();
  return [...JIE.slice(0, 11), 'XIAO_HAN', 'LI_CHUN'].map((name) => {
    const solar = table[name];
    return { date: solar.getMonth() + '月' + solar.getDay() + '日', exact: solar.toYmdHms() };
  });
}

// 依据原著四柱直接构建研学盘（不虚构公历生辰，顺逆排 8 步标准大运供《取运》对照）
export function buildClassicChart(example) {
  const parts = String(example.pillars || '').trim().split(/\s+/);
  if (parts.length !== 4 || parts.some((gz) => !LunarUtil.JIA_ZI.includes(gz))) {
    throw new Error('原著四柱干支格式无效：' + example.pillars);
  }
  const dayGan = parts[2][0];
  const keys = ['year', 'month', 'day', 'time'];
  const pillars = parts.map((ganZhi, i) => {
    const pillar = pillarFromGanZhi(ganZhi, dayGan);
    if (i === 2) pillar.ganGod = '日主';
    return { key: keys[i], ...pillar };
  });
  const reading = judgeChart(pillars);
  const yearGanIdx = LunarUtil.GAN.indexOf(pillars[0].gan);
  const yearYang = yearGanIdx % 2 === 1;
  const isMale = example.gender !== 'female';
  const forward = (yearYang && isMale) || (!yearYang && !isMale);
  const monthIdx = LunarUtil.JIA_ZI.indexOf(parts[1]);
  const dayun = Array.from({ length: 8 }, (_, i) => {
    const step = i + 1;
    const gz = LunarUtil.JIA_ZI[(monthIdx + (forward ? step : -step) + 60) % 60];
    return {
      index: step,
      stepLabel: `第${step}运`,
      ganZhi: gz,
      detail: pillarFromGanZhi(gz, dayGan),
      years: []
    };
  });

  const ganIndex = (g) => LunarUtil.GAN.indexOf(g) - 1;
  const zhiIndex = (z) => LunarUtil.ZHI.indexOf(z) - 1;
  const taiYuan = LunarUtil.GAN[((ganIndex(pillars[1].gan) + 1) % 10) + 1]
    + LunarUtil.ZHI[((zhiIndex(pillars[1].zhi) + 3) % 12) + 1];
  const taiXi = LunarUtil.GAN[((ganIndex(pillars[2].gan) + 5) % 10) + 1]
    + LunarUtil.ZHI[((13 - zhiIndex(pillars[2].zhi)) % 12) + 1];

  return {
    isClassic: true,
    classic: example,
    name: example.title,
    gender: isMale ? '男' : '女',
    unknownHour: false,
    lateZiBoundary: false,
    dayMaster: dayGan,
    dayMasterElement: LunarUtil.WU_XING_GAN[dayGan],
    zodiac: LunarUtil.SHENGXIAO[LunarUtil.ZHI.indexOf(pillars[0].zhi)],
    taiYuan,
    taiXi,
    ...palaces(pillars[0].gan, pillars[1].zhi, pillars[3].zhi),
    elements: elementCount(pillars),
    pillars,
    reading,
    yun: { forward },
    dayun
  };
}
