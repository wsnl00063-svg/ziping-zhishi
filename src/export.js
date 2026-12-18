import { chapterUrl, compareClassic } from './classics.js';
import { readingRows } from './structure.js';
import { forecastText } from './fortune.js';
import { forecastView, trialSummary } from './forecast-view.js';
import { relationMap } from './relations.js';
import { evaluateLuckMatch } from './subpattern.js';
import { evaluateSpecialLuck } from './zhenquan-advanced.js';

const PILLAR_LABELS = ['年柱', '月柱', '日柱', '时柱'];

export function yunText(chart) {
  const hour = chart.yun.startHour ? `${chart.yun.startHour}小时` : '';
  return `${chart.yun.forward ? '顺行' : '逆行'}，${chart.yun.startYear}年${chart.yun.startMonth}月${chart.yun.startDay}天${hour}，${chart.yun.startText}`;
}

export function correctionText(chart) {
  if (chart.unknownHour) return '时辰不详，按北京时间正午估算';
  if (chart.longitudeMinutes == null) return '不校正，沿用北京时间';
  const signed = (minutes) => (minutes >= 0 ? '+' : '') + minutes.toFixed(2);
  return `${chart.place}，经度差 ${signed(chart.longitudeMinutes)} 分钟，均时差 ${signed(chart.equationMinutes)} 分钟`;
}

function formatPillarLine(pillar, index, unknownHour) {
  if (index === 3 && unknownHour) {
    return '时柱：不详（按正午估算，干支关系不计时柱）';
  }
  const hide = pillar.hide.map((item) => `${item.gan}${item.god}`).join(' ');
  return `${PILLAR_LABELS[index]}：${pillar.ganZhi}（${pillar.ganGod}）｜藏干 ${hide}｜星运 ${pillar.starLuck}｜自坐 ${pillar.selfSeat}｜空亡 ${pillar.void}｜纳音 ${pillar.nayin}`;
}

function formatDayunOverview(dayunList) {
  return dayunList.map((item) => {
    const years = item.startYear === item.endYear
      ? `${item.startYear}`
      : `${item.startYear}–${item.endYear}`;
    if (!item.detail) return `童限(${years})`;
    return `${item.ganZhi}(${years}, ${item.startAge}岁)`;
  }).join(' / ');
}

export function formatChartText({ chart, altChart = null, dayun, year = null, month = null, day = null, hour = null, summary = null, layers, note = '', view = null }) {
  const fourPillars = chart.pillars
    .map((pillar, i) => (i === 3 && chart.unknownHour ? '不详' : pillar.ganZhi))
    .join('  ');
  const elements = chart.elements.map((item) => `${item.name}${item.count}`).join('  ');

  const lines = [];
  if (chart.isClassic) {
    const ex = chart.classic;
    const comparison = compareClassic(ex, chart.reading);
    lines.push(
      '【《子平真诠》原著命例研学】',
      `出处：《${ex.chapter}》 · ${ex.title}（${chart.gender}）`,
      '书中大意　' + ex.focus,
      '程序判断　' + comparison.actual,
      comparison.state + '　' + comparison.detail,
      '原文短引　“' + ex.quote + '”',
      '原文出处　' + chapterUrl(ex),
      `日主：${chart.dayMaster}${chart.dayMasterElement}｜大运：${chart.yun.forward ? '顺行' : '逆行'}（古例无公历生辰，专核原局与大运取运）`,
      '',
      `四柱：${fourPillars}`,
      ...chart.pillars.map((pillar, i) => formatPillarLine(pillar, i, false)),
      '',
      `五行统计：${elements}`,
      `胎元：${chart.taiYuan}｜胎息：${chart.taiXi}｜命宫：${chart.mingGong}｜身宫：${chart.shenGong}`,
      `大运序列：${chart.dayun.map((item) => `${item.stepLabel}${item.ganZhi}`).join(' / ')}`,
      '',
      `【当前所选大运】`,
      `大运：${dayun.stepLabel} · ${dayun.ganZhi}`
    );
  } else {
    const clockLabel = `${chart.unknownHour ? `${chart.clockText}（估）` : chart.clockText}${chart.sourceCalendar === 'lunar' ? '，由农历换算' : ''}`;
    const localLabel = chart.longitudeMinutes == null ? '日时用时（北京）' : '日时用时（真太阳时）';
    lines.push(
      '【四柱排盘】',
      `盘主：${chart.name || '未命名'}（${chart.gender}）`
    );
    if (note) lines.push(`备注：${note}`);
    lines.push(
      `钟表时间（北京）：${clockLabel}`,
      `${localLabel}：${chart.correctedText}${chart.unknownHour ? '（估）' : ''}`,
      `时间校正：${correctionText(chart)}`
    );
    if (chart.lateZiBoundary) {
      const modeLabel = chart.sect === 1 ? '子初换日（23:00 换日，次日日柱）' : '子正换日（00:00 换日，当日日柱）';
      lines.push(`晚子时交界：当前按${modeLabel}推演`);
      if (altChart) {
        const altMode = altChart.sect === 1 ? '子初换日' : '子正换日';
        const altFour = altChart.pillars.map((pillar) => pillar.ganZhi).join('  ');
        lines.push(`交界对照盘（${altMode}）：${altFour}（日主 ${altChart.dayMaster}${altChart.dayMasterElement}）`);
      }
    }
    lines.push(
      `公历：${chart.unknownHour ? chart.solarText.slice(0, 10) : chart.solarText}`,
      `农历：${chart.lunarText}`,
      `年柱生肖：${chart.zodiac}｜日主：${chart.dayMaster}${chart.dayMasterElement}`,
      `节气（北京）：${chart.jie.prev} → ${chart.jie.next}`,
      `起运（北京）：${yunText(chart)}${chart.unknownHour ? '（估）' : ''}`,
      '',
      `四柱：${fourPillars}`,
      ...chart.pillars.map((pillar, i) => formatPillarLine(pillar, i, chart.unknownHour)),
      '',
      `五行统计${chart.unknownHour ? '（仅已知三柱）' : ''}：${elements}`,
      `胎元：${chart.taiYuan}｜胎息：${chart.taiXi}｜命宫：${chart.unknownHour ? '不详' : chart.mingGong}｜身宫：${chart.unknownHour ? '不详' : chart.shenGong}`,
      `大运总览：${formatDayunOverview(chart.dayun)}`,
      '',
      '【当前所选岁运】',
      `大运：${dayun.detail ? dayun.ganZhi : '未起运'}（${summary.periods[0].date}）`,
      `流年：${year.ganZhi}（${year.year}年，${year.age}岁）`,
      `流月：${month.ganZhi}（${month.name}起，${summary.range}）`,
      `流月起止（北京）：${summary.exact}`
    );
    if (day) {
      lines.push(`流日：${day.ganZhi}（${day.iso}，农历${day.lunarDate}${day.jieNote ? `，${day.jieNote}` : ''}）`);
    }
    if (hour) {
      lines.push(`流时：${hour.ganZhi}（${hour.name} ${hour.range}）`);
    }
  }
  if (chart.reading) {
    const active = chart.isClassic || chart.unknownHour || !year ? null :
      view || forecastView(chart, dayun, year, layers);
    const r = active?.reading || chart.reading;
    if (active) {
      lines.push('', '【原局与岁运推演】');
      if (active.trial) lines.push('本次为假设试算，未修改默认排盘。', trialSummary(active.report));
      lines.push(forecastText(active.report));
      if (active.trial) {
        lines.push('【' + (dayun.detail ? '同运' : '起运前') + '逐年对照 · ' + active.report.trial + '】',
          ...active.years.map(({ item, report }) => item.year + '年 ' + item.ganZhi + '　' + trialSummary(report)));
      }
    }
    const chapters = (r.chapters || []).map((c) => `《${c}》`).join('、');
    lines.push(
      '',
      active?.trial ? '【取格核对 · ' + active.report.trial + '】' : '【《子平真诠》取格核对】',
      ...readingRows(r, active ? [] : layers).map(({ title, body }) => title + '　' + body),
      '强弱依据　' + r.strength.evidence,
      `格局：${r.pattern}${r.subPattern ? `｜分支：${r.subPattern.label}` : ''}｜取用：${r.usage}｜初核：${r.status}${r.usefulText ? `｜用神：${r.usefulText}` : ''}`,
      `月令藏干：${r.monthText}`,
      `月令透出：${r.evidence.reveals}`,
      `日主根气：${r.evidence.rootText}`,
      `相神线索：${r.phaseGod?.summary || '—'}`,
      `气候调候：${r.climate ? `${r.climate.season}令，${r.climate.foundText}` : '—'}`,
      `${r.partial ? '已知三柱' : '成败救应'}：${r.reasons.join('；')}`
    );
    const deep = [
      ...(r.purityNotes || []),
      ...(r.phaseGod?.warnings || []),
      ...(r.sequenceNotes || []),
      ...(r.combines || []).map((item) => item.text),
      ...(r.tombNotes || []),
      ...(r.reversals || []).map((item) => `${item.tag}：${item.text}`),
      ...(r.godShifts?.jiBreaks || []),
      ...(r.godShifts?.xiongMakes || []),
      ...(r.godShifts?.yinYangNote ? [r.godShifts.yinYangNote] : [])
    ];
    if (r.quality) {
      lines.push(`格局高低（《论用神格局高低》）：${r.quality.summary}`);
    }
    if (r.quality?.phaseEvidence?.length) lines.push('相神根气　' + r.quality.phaseEvidence.join('；'));
    if (r.specialPattern) {
      lines.push(`杂格线索（《${r.specialPattern.chapter}》）：${r.specialPattern.label}｜${r.specialPattern.reason}`);
    }
    if (deep.length) lines.push(`原局细核：${deep.join('；')}`);
    if (chart.isClassic && r.subPattern) {
      const luckChecks = [
        ...evaluateLuckMatch(r, dayun?.detail, '大运'),
        ...evaluateLuckMatch(r, year?.detail, '流年'),
        ...evaluateLuckMatch(r, month?.detail, '流月')
      ];
      if (luckChecks.length) {
        lines.push(`依格取运（《${r.subPattern.chapter}》 · ${r.subPattern.label}）：${luckChecks.join('；')}`);
      }
    }
    if (chart.isClassic && r.specialPattern) {
      const specialChecks = [
        ...evaluateSpecialLuck(r.specialPattern, dayun?.detail, '大运'),
        ...evaluateSpecialLuck(r.specialPattern, year?.detail, '流年'),
        ...evaluateSpecialLuck(r.specialPattern, month?.detail, '流月')
      ];
      if (specialChecks.length) {
        lines.push(`按《${r.specialPattern.chapter}》核对岁运（${r.specialPattern.label}）：${specialChecks.join('；')}`);
      }
    }
    if (chapters) lines.push(`参考篇目：${chapters}`);
  }
  lines.push(
    '',
    '【干支关系】'
  );

  if (chart.unknownHour) {
    lines.push('（时辰不详，以下不计时柱）');
  }
  for (const { label, items } of relationMap(chart.pillars, layers).sections) {
    const text = items.map(({ kind, text }) =>
      ['三合', '三会', '三刑'].includes(kind) ? text : kind + ' · ' + text);
    lines.push(label + '：' + (text.join('；') || '—'));
  }

  return lines.join('\n');
}
