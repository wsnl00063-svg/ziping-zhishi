export const SAVED_KEY = 'zipan.charts.v1';
export const MAX_SAVED = 64;
export const MAX_NOTE_LENGTH = 80;
export const MAX_EVENTS = 48;
export const MAX_EVENT_LENGTH = 80;
export const EVENT_TAGS = ['变动', '顺遂', '坎坷', '节点'];

const NUMBER_FIELDS = ['year', 'month', 'day', 'hour', 'minute'];

export function sanitizeNote(note) {
  return String(note ?? '').trim().slice(0, MAX_NOTE_LENGTH);
}

export function sanitizeEvents(rawEvents) {
  if (!Array.isArray(rawEvents)) return [];
  const seen = new Set();
  const clean = [];
  rawEvents.forEach((raw, index) => {
    if (!raw || typeof raw !== 'object') return;
    const year = Number(raw.year);
    const text = String(raw.text ?? '').trim().slice(0, MAX_EVENT_LENGTH);
    if (!Number.isInteger(year) || year < 1900 || year > 2100 || !text) return;
    const tag = EVENT_TAGS.includes(raw.tag) ? raw.tag : '节点';
    const key = `${year}|${tag}|${text}`;
    if (seen.has(key)) return;
    seen.add(key);
    const id = typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim()
      : `ev-${year}-${index}-${Math.random().toString(36).slice(2, 6)}`;
    clean.push({ id, year, tag, text });
  });
  return clean.sort((a, b) => a.year - b.year || a.id.localeCompare(b.id)).slice(0, MAX_EVENTS);
}

export function normalizeInput(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const year = Number(raw.year);
  const month = Number(raw.month);
  const day = Number(raw.day);
  const hour = Number(raw.hour);
  const minute = Number(raw.minute);
  if (![year, month, day, hour, minute].every(Number.isFinite)) return null;
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  const placeId = typeof raw.placeId === 'string' && raw.placeId.trim() ? raw.placeId.trim() : 'jingdezhen';
  let longitude = null;
  if (raw.longitude !== null && raw.longitude !== undefined && raw.longitude !== '') {
    const parsed = Number(raw.longitude);
    if (!Number.isFinite(parsed) || parsed < -180 || parsed > 180) return null;
    longitude = parsed;
  }
  return {
    name: String(raw.name || '').trim().slice(0, 24),
    gender: raw.gender === 'female' ? 'female' : 'male',
    calendar: raw.calendar === 'lunar' ? 'lunar' : 'solar',
    year,
    month,
    day,
    hour,
    minute,
    leap: Boolean(raw.leap),
    unknownHour: Boolean(raw.unknownHour),
    placeId,
    longitude,
    sect: raw.sect === 1 ? 1 : 2,
    yunSect: raw.yunSect === 2 ? 2 : 1
  };
}

export function normalizeItem(raw, fallbackTime = Date.now()) {
  if (!raw || typeof raw !== 'object') return null;
  const input = normalizeInput(raw.input);
  if (!input) return null;
  const savedAt = Number.isFinite(Number(raw.savedAt)) ? Number(raw.savedAt) : fallbackTime;
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `${savedAt}-${Math.random().toString(36).slice(2, 7)}`;
  const note = sanitizeNote(raw.note);
  const events = sanitizeEvents(raw.events);
  const item = { id, savedAt, input };
  if (note) item.note = note;
  if (events.length) item.events = events;
  return item;
}

export function normalizeSavedList(list) {
  if (!Array.isArray(list)) return [];
  const items = [];
  list.forEach((raw, index) => {
    const item = normalizeItem(raw, Date.now() - index);
    if (item) items.push(item);
  });
  return items.slice(0, MAX_SAVED);
}

// 用来判断两份盘是否为同一出生记录，避免重复保存刷屏。
export function chartSignature(input) {
  const normalized = normalizeInput(input);
  if (!normalized) return '';
  const timePart = normalized.unknownHour
    ? 'unknown'
    : `${normalized.hour}:${normalized.minute}:${normalized.placeId}:${normalized.placeId === 'custom' ? normalized.longitude : ''}`;
  return [
    normalized.gender,
    normalized.calendar,
    normalized.leap ? 'leap' : 'normal',
    ...NUMBER_FIELDS.slice(0, 3).map((key) => normalized[key]),
    timePart
  ].join('|');
}

export function upsertSaved(list, input, { now = Date.now(), id = String(now), note, events } = {}) {
  const normalized = normalizeInput(input);
  if (!normalized) throw new Error('这份盘的信息不完整，没法保存。');
  const signature = chartSignature(normalized);
  const existingIndex = list.findIndex((item) => chartSignature(item.input) === signature);
  const existing = existingIndex >= 0 ? list[existingIndex] : null;
  const mergedNote = note !== undefined ? sanitizeNote(note) : sanitizeNote(existing?.note);
  const mergedEvents = events !== undefined ? sanitizeEvents(events) : sanitizeEvents(existing?.events);
  const entry = {
    id: existing?.id || id,
    savedAt: now,
    input: normalized
  };
  if (mergedNote) entry.note = mergedNote;
  if (mergedEvents.length) entry.events = mergedEvents;
  const rest = existingIndex >= 0 ? list.filter((_, i) => i !== existingIndex) : list;
  return {
    saved: [entry, ...rest].slice(0, MAX_SAVED),
    item: entry,
    updated: existingIndex >= 0
  };
}

export function updateSavedNote(list, id, note) {
  const clean = sanitizeNote(note);
  return list.map((item) => {
    if (item.id !== id) return item;
    const next = { id: item.id, savedAt: item.savedAt, input: item.input };
    if (clean) next.note = clean;
    if (item.events?.length) next.events = item.events;
    return next;
  });
}

export function addChartEvent(list, input, event, { now = Date.now(), id = `ev-${now}` } = {}) {
  const year = Number(event?.year);
  const text = String(event?.text ?? '').trim().slice(0, MAX_EVENT_LENGTH);
  const tag = EVENT_TAGS.includes(event?.tag) ? event.tag : '节点';
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    throw new Error('流年年份须在 1900 到 2100 之间。');
  }
  if (!text) {
    throw new Error('请先写一句简短的实事说明。');
  }
  const ensured = upsertSaved(list, input, { now });
  const currentEvents = ensured.item.events || [];
  const nextEvents = sanitizeEvents([...currentEvents, { id, year, tag, text }]);
  const saved = ensured.saved.map((item) => {
    if (item.id !== ensured.item.id) return item;
    const next = { id: item.id, savedAt: item.savedAt, input: item.input };
    if (item.note) next.note = item.note;
    if (nextEvents.length) next.events = nextEvents;
    return next;
  });
  return {
    saved,
    item: saved.find((item) => item.id === ensured.item.id),
    createdChart: !ensured.updated
  };
}

export function removeChartEvent(list, chartId, eventId) {
  return list.map((item) => {
    if (item.id !== chartId) return item;
    const rest = (item.events || []).filter((ev) => ev.id !== eventId);
    const next = { id: item.id, savedAt: item.savedAt, input: item.input };
    if (item.note) next.note = item.note;
    if (rest.length) next.events = rest;
    return next;
  });
}

export function removeSaved(list, id) {
  return list.filter((item) => item.id !== id);
}

export function exportSavedPayload(list, exportedAt = new Date().toISOString()) {
  return JSON.stringify({
    app: 'zipan',
    version: 1,
    exportedAt,
    charts: normalizeSavedList(list)
  }, null, 2);
}

export function importSavedPayload(existingList, jsonText) {
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('文件不是有效的 JSON 格式。');
  }
  const rawCharts = Array.isArray(parsed) ? parsed : parsed?.charts;
  if (!Array.isArray(rawCharts)) {
    throw new Error('文件里没有找到排盘记录列表。');
  }
  const incoming = [];
  rawCharts.forEach((raw, index) => {
    const item = normalizeItem(raw, Date.now() - index);
    if (item) incoming.push(item);
  });
  if (!incoming.length) {
    throw new Error('文件里没有可导入的有效排盘记录。');
  }

  const bySignature = new Map();
  const base = normalizeSavedList(existingList);
  base.forEach((item) => {
    bySignature.set(chartSignature(item.input), item);
  });

  let added = 0;
  let updated = 0;
  incoming.forEach((item) => {
    const sig = chartSignature(item.input);
    const prev = bySignature.get(sig);
    if (!prev) {
      bySignature.set(sig, item);
      added += 1;
      return;
    }
    const newer = item.savedAt >= prev.savedAt ? item : prev;
    const older = newer === item ? prev : item;
    const merged = {
      id: prev.id,
      savedAt: Math.max(prev.savedAt, item.savedAt),
      input: newer.input
    };
    const note = sanitizeNote(newer.note || older.note);
    if (note) merged.note = note;
    const mergedEvents = sanitizeEvents([...(older.events || []), ...(newer.events || [])]);
    if (mergedEvents.length) merged.events = mergedEvents;
    bySignature.set(sig, merged);
    updated += 1;
  });

  const saved = Array.from(bySignature.values())
    .sort((a, b) => b.savedAt - a.savedAt)
    .slice(0, MAX_SAVED);

  return { saved, imported: incoming.length, added, updated };
}
