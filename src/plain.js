// Use the year on each calendar date so the last two months are unambiguous.
export function periodSummary(dayun, year, month, dates, index, day = null, hour = null) {
  const start = dates[index].exact;
  const end = dates[index + 1].exact;
  const years = dayun.startYear === dayun.endYear
    ? dayun.startYear + '年' : dayun.startYear + '–' + dayun.endYear + '年';
  const periods = [
    { label: '大运', value: dayun.detail ? dayun.ganZhi : '未起运', date: years },
    { label: '流年', value: year.ganZhi, date: year.year + '年' },
    { label: '流月', value: month.ganZhi, date: month.name + '起' }
  ];
  if (day) {
    periods.push({ label: '流日', value: day.ganZhi, date: day.date });
  }
  if (hour) {
    periods.push({ label: '流时', value: hour.ganZhi, date: `${hour.name} ${hour.start}` });
  }
  return {
    periods,
    range: start.slice(0, 10) + ' 至 ' + end.slice(0, 10),
    exact: start + ' 至 ' + end,
    dayText: day ? `${day.iso}（${day.lunarDate}）${day.jieNote ? ` · ${day.jieNote}` : ''}` : '',
    hourText: hour ? `${hour.name} ${hour.range}` : ''
  };
}
