import { Lunar, LunarUtil, Solar } from 'lunar-javascript';
import { pillarStars } from './stars.js';

const JIE = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒'];
const ELEMENTS = ['木', '火', '土', '金', '水'];
const GUA = { 1: '坎', 2: '坤', 3: '震', 4: '巽', 6: '乾', 7: '兑', 8: '艮', 9: '离' };

export function shiftClock(parts, deltaMinutes) {
  const utc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) + Math.round(deltaMinutes) * 60000;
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

function natalPillar(eight, key) {
  const cap = key[0].toUpperCase() + key.slice(1);
  const gan = eight[`get${cap}Gan`]();
  const zhi = eight[`get${cap}Zhi`]();
  const hideGan = eight[`get${cap}HideGan`]();
  return {
    key,
    ganZhi: eight[`get${cap}`](),
    gan,
    zhi,
    ganGod: eight[`get${cap}ShiShenGan`](),
    hide: hideGan.map((item, index) => ({ gan: item, god: eight[`get${cap}ShiShenZhi`]()[index] })),
    starLuck: eight[`get${cap}DiShi`](),
    selfSeat: changSheng(gan, zhi),
    void: eight[`get${cap}XunKong`](),
    nayin: eight[`get${cap}NaYin`](),
    element: eight[`get${cap}WuXing`]()
  };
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

function lifeTrigram(year, male) {
  const tail = year % 100;
  let number = year >= 2000 ? (male ? 99 - tail : tail + 6) : (male ? 100 - tail : tail - 4);
  while (number > 9) {
    number = String(number).split('').reduce((sum, digit) => sum + Number(digit), 0);
  }
  if (number <= 0) number += 9;
  if (number === 5) number = male ? 2 : 8;
  const name = GUA[number];
  const east = '坎震巽离'.includes(name);
  return { name, group: east ? '东四命' : '西四命' };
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
  const delta = longitude == null ? 0 : (longitude - 120) * 4;
  const corrected = shiftClock(clock, delta);
  let solar;
  try {
    solar = Solar.fromYmdHms(corrected.year, corrected.month, corrected.day, corrected.hour, corrected.minute, 0);
  } catch (error) {
    throw new Error(DATE_ERROR);
  }
  const lunar = solar.getLunar();
  const eight = lunar.getEightChar();
  eight.setSect(input.sect === 1 ? 1 : 2);
  const gender = input.gender === 'female' ? 0 : 1;
  const yun = eight.getYun(gender, input.yunSect === 1 ? 1 : 2);
  const keys = ['year', 'month', 'day', 'time'];
  const pillars = keys.map((key) => natalPillar(eight, key));
  const stars = pillarStars(pillars, eight.getDayGan(), eight.getYearZhi(), eight.getMonthZhi());
  pillars.forEach((pillar, index) => {
    pillar.stars = stars[index];
  });
  const dayGan = eight.getDayGan();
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
    sect: eight.getSect(),
    yunSect: input.yunSect === 1 ? 1 : 2,
    unknownHour: Boolean(input.unknownHour),
    sourceCalendar: lunarCalendar ? 'lunar' : 'solar',
    clockText: formatClock(clock),
    correctedText: formatClock(corrected),
    corrected,
    deltaMinutes: Math.round(delta),
    solarText: solar.toYmdHms().slice(0, 16),
    lunarText: lunar.toString(),
    zodiac: lunar.getYearShengXiaoByLiChun(),
    sign: solar.getXingZuo(),
    dayMaster: dayGan,
    dayMasterElement: LunarUtil.WU_XING_GAN[dayGan],
    jie: {
      prev: `${prev.getName()} ${prev.getSolar().toYmdHms().slice(0, 16)}`,
      next: `${next.getName()} ${next.getSolar().toYmdHms().slice(0, 16)}`
    },
    taiYuan: eight.getTaiYuan(),
    taiXi: eight.getTaiXi(),
    mingGong: eight.getMingGong(),
    shenGong: eight.getShenGong(),
    trigram: lifeTrigram(corrected.year, gender === 1),
    elements: elementCount(pillars),
    pillars,
    yun: {
      forward: yun.isForward(),
      startYear: yun.getStartYear(),
      startMonth: yun.getStartMonth(),
      startDay: yun.getStartDay(),
      startHour: yun.getStartHour(),
      startText: yun.getStartSolar().toYmdHms().slice(0, 16)
    },
    dayun
  };
}
