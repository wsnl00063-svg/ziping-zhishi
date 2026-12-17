import { chartSignature } from './storage.js';
import { forecastText } from './fortune.js';

export const RESULTS = ['待验证', '符合', '部分符合', '不符合', '不适用'];
export const MAX_EXPERIENCE = 500;

// 反馈单独保存在本机，不写入排盘备份。晚子两盘即使出生输入相同，也各自对照。
export function reviewKey(input) {
  return 'zipan.reviews.v1.' + JSON.stringify([
    chartSignature(input), input.name?.trim() || '', input.sect === 1 ? 1 : 2, input.yunSect
  ]);
}

export function readReviews(storage, key) {
  const raw = storage.getItem(key);
  if (raw == null) return [];
  const rows = JSON.parse(raw);
  if (!Array.isArray(rows) || !rows.every(row => row && Number.isInteger(row.year) &&
    RESULTS.includes(row.result) && typeof row.experience === 'string' &&
    typeof row.original === 'string' && typeof row.date === 'string' && typeof row.updated === 'string')) {
    throw new Error('反馈记录无法识别');
  }
  return rows;
}

export function saveReview(storage, key, report, result, experience, now = new Date()) {
  if (!RESULTS.includes(result)) throw new Error('请选择核对结果');
  const rows = readReviews(storage, key);
  const previous = rows.find(item => item.year === report.year);
  const stamp = now.toISOString();
  const item = {
    year: report.year,
    date: previous?.date ?? stamp,
    original: previous?.original ?? '四柱　' + report.pillars + '\n' + forecastText(report),
    updated: stamp,
    result,
    experience: experience.trim().slice(0, MAX_EXPERIENCE)
  };
  const next = [item, ...rows.filter(row => row.year !== item.year)];
  storage.setItem(key, JSON.stringify(next));
  return next;
}

export function deleteReview(storage, key, year) {
  const rows = readReviews(storage, key).filter(item => item.year !== year);
  if (rows.length) storage.setItem(key, JSON.stringify(rows));
  else storage.removeItem(key);
  return rows;
}

export function reviewText(item) {
  const date = iso => new Date(iso).toLocaleDateString('zh-CN');
  return ['首次记录 ' + date(item.date), item.original, '核对结果　' + item.result,
    '实际经历　' + (item.experience || '未填写'), '最后更新 ' + date(item.updated)].join('\n');
}
