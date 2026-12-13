import { readingRows } from './structure.js';
import { beijingNow, buildChart, buildClassicChart, defaultSelection, flowDays, flowHours, hourPosition, liveSolarClock, solarMonthDates } from './chart.js';
import { CLASSIC_CASES, CLASSIC_GROUPS } from './classics.js';
import { correctionText, formatChartText, yunText } from './export.js';
import { PLACES, placeById } from './places.js';
import { periodSummary } from './plain.js';
import { analyzePeriods } from './relations.js';
import { analyzeLuckDetailed, evaluateLuckMatch, evaluateSpecialLuck } from './zhenquan.js';
import {
  EVENT_TAGS,
  MAX_EVENT_LENGTH,
  MAX_NOTE_LENGTH,
  SAVED_KEY,
  addChartEvent,
  chartSignature,
  exportSavedPayload,
  importSavedPayload,
  normalizeSavedList,
  removeChartEvent,
  removeSaved,
  updateSavedNote,
  upsertSaved
} from './storage.js';

const LAST_KEY = 'zipan.last.v2';
const ELEMENT = {
  甲: 'wood', 乙: 'wood', 寅: 'wood', 卯: 'wood',
  丙: 'fire', 丁: 'fire', 巳: 'fire', 午: 'fire',
  戊: 'earth', 己: 'earth', 辰: 'earth', 戌: 'earth', 丑: 'earth', 未: 'earth',
  庚: 'metal', 辛: 'metal', 申: 'metal', 酉: 'metal',
  壬: 'water', 癸: 'water', 亥: 'water', 子: 'water'
};

const app = document.querySelector('#app');
const now = beijingNow();
let saved = readSaved();
let lastChart = null;
let lastInput = null;
let activeClassic = null;
let classicGroup = '全部';
let activeSect = 2;
let selection;
let editingNoteId = null;
let confirmingClear = false;
let savedFeedback = { text: '', error: false };
let formStatusTimer = null;
let copyStatusTimer = null;

app.append(
  header(),
  formView(),
  errorNode(),
  savedView(),
  classicsView(),
  resultNode(),
  footer()
);

const form = app.querySelector('form');
const importInput = app.querySelector('[data-import-input]');

fillForm(readLast() || {
  name: '',
  gender: 'male',
  calendar: 'solar',
  year: now.year,
  month: now.month,
  day: now.day,
  hour: now.hour,
  minute: now.minute,
  leap: false,
  unknownHour: false,
  placeId: 'jingdezhen',
  longitude: '',
  sect: 2,
  yunSect: 1
});
syncForm();
submitForm();
renderLiveClock();
setInterval(renderLiveClock, 1000);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  submitForm();
});
form.addEventListener('change', () => {
  syncForm();
  renderLiveClock();
});
form.elements.longitude.addEventListener('input', renderLiveClock);
app.querySelector('[data-save]').addEventListener('click', saveCurrent);
importInput.addEventListener('change', handleImportFile);

function header() {
  return h('header', { class: 'masthead' }, [
    h('div', {}, [
      h('div', { class: 'mark' }, '盘'),
      h('h1', {}, '自用排盘')
    ]),
    h('div', { class: 'live-clock', 'data-live-clock': 'true' })
  ]);
}

function activeClockPlace() {
  const placeId = form.elements.placeId?.value || 'jingdezhen';
  if (placeId === 'custom') {
    const lng = form.elements.longitude?.valueAsNumber;
    if (Number.isFinite(lng) && lng >= -180 && lng <= 180) {
      return { name: `东经 ${lng}°`, lng };
    }
    return { name: '手填经度未就绪', lng: null };
  }
  const place = placeById(placeId);
  return { name: place.name, lng: place.lng };
}

function renderLiveClock() {
  const node = app.querySelector('[data-live-clock]');
  if (!node) return;
  const { name, lng } = activeClockPlace();
  const info = liveSolarClock(lng);
  const signed = (minutes) => (minutes >= 0 ? '+' : '') + minutes.toFixed(1);
  const label = info.corrected ? `${name} · 实时真太阳时` : '实时北京时间';
  const sub = info.corrected
    ? `北京时间 ${info.clockTime} · 校正 ${signed(info.deltaMinutes)} 分钟`
    : '当前未做经度与均时差校正';
  node.replaceChildren(
    h('div', { class: 'live-clock-head' }, [
      h('span', {}, label),
      info.isLateZi ? h('em', { class: 'live-clock-tag' }, '子时交界') : null
    ]),
    h('strong', { class: 'live-clock-time' }, info.solarText),
    h('small', { class: 'live-clock-sub' }, sub)
  );
}

function formView() {
  return h('form', { class: 'sheet' }, [
    h('div', { class: 'grid' }, [
      h('div', { class: 'span-2' }, [field('称呼，可不填', h('input', { name: 'name', maxlength: '24', placeholder: '例如：自己' }))]),
      choiceField('性别', 'gender', [['male', '男'], ['female', '女']], 'span-2'),
      choiceField('历法', 'calendar', [['solar', '公历'], ['lunar', '农历']], 'span-2'),
      field('年', h('input', { name: 'year', type: 'number', min: '1900', max: '2100', required: 'true' })),
      field('月', h('input', { name: 'month', type: 'number', min: '1', max: '12', required: 'true' })),
      field('日', h('input', { name: 'day', type: 'number', min: '1', max: '31', required: 'true' })),
      field('时', h('input', { name: 'hour', type: 'number', min: '0', max: '23', required: 'true' })),
      field('分', h('input', { name: 'minute', type: 'number', min: '0', max: '59', required: 'true' })),
      field('出生地', h('select', { name: 'placeId' }, PLACES.map((place) => h('option', { value: place.id }, place.name)).concat(h('option', { value: 'custom' }, '手填经度'))))
    ]),
    h('div', { class: 'grid', 'data-longitude-row': 'true' }, [
      h('div', { class: 'span-2' }, [field('东经', h('input', { name: 'longitude', type: 'number', min: '-180', max: '180', step: '0.01', placeholder: '手填时填写' }))])
    ]),
    h('div', { class: 'checks' }, [
      check('leap', '农历闰月', { 'data-leap': 'true' }),
      check('unknownHour', '时辰不详，按正午估算')
    ]),
    h('p', { class: 'note form-note' }, '请填北京时间。选出生地后，程序会按当地太阳的位置调整时间。已经换算过的时间，请选“不校正”。'),
    h('div', { class: 'actions' }, [
      h('button', { type: 'submit' }, '排盘'),
      h('button', { type: 'button', class: 'quiet', 'data-save': 'true' }, '记在这台浏览器'),
      h('span', { class: 'inline-status', 'data-form-status': 'true', 'aria-live': 'polite' })
    ])
  ]);
}

function savedView() {
  return h('section', { class: 'saved' }, [
    h('div', { class: 'saved-head' }, [
      h('h2', { 'data-saved-title': 'true' }, '记在本地的盘'),
      h('div', { class: 'saved-tools', 'data-saved-tools': 'true' })
    ]),
    h('input', {
      type: 'file',
      accept: '.json,application/json',
      hidden: 'true',
      'data-import-input': 'true'
    }),
    h('p', { class: 'saved-feedback', 'data-saved-feedback': 'true', 'aria-live': 'polite', hidden: 'true' }),
    h('div', { class: 'saved-list', 'data-saved': 'true' })
  ]);
}

function classicsView() {
  return h('section', { class: 'classics-shell' }, [
    h('details', { class: 'classics-drawer', 'data-classics-drawer': 'true' }, [
      h('summary', {}, `研读《子平真诠》原著经典命例（${CLASSIC_CASES.length} 例）`),
      h('p', { class: 'note classics-lead' }, '收录沈孝瞻原著各篇经典四柱（不虚构公历生辰），点击任意古例即可直接对照原著评语、48 篇格局核对与大运《取运》推演。'),
      h('div', { class: 'classics-tabs', 'data-classics-tabs': 'true' }),
      h('div', { class: 'classics-grid', 'data-classics-grid': 'true' })
    ])
  ]);
}

function renderClassics() {
  const tabs = app.querySelector('[data-classics-tabs]');
  const grid = app.querySelector('[data-classics-grid]');
  if (!tabs || !grid) return;

  tabs.replaceChildren(...CLASSIC_GROUPS.map((group) => h('button', {
    type: 'button',
    class: `classic-tab${classicGroup === group ? ' is-active' : ''}`,
    'aria-pressed': classicGroup === group ? 'true' : 'false',
    onclick: () => {
      classicGroup = group;
      renderClassics();
    }
  }, group)));

  const items = classicGroup === '全部'
    ? CLASSIC_CASES
    : CLASSIC_CASES.filter((item) => item.chapter === classicGroup);

  grid.replaceChildren(...items.map((item) => h('button', {
    type: 'button',
    class: `classic-card${activeClassic?.id === item.id ? ' is-active' : ''}`,
    'data-classic-id': item.id,
    onclick: () => openClassic(item)
  }, [
    h('div', { class: 'classic-card-head' }, [
      h('strong', {}, item.title),
      h('span', { class: 'classic-chapter' }, `《${item.chapter}》`)
    ]),
    h('div', { class: 'classic-pillars' }, item.pillars),
    h('div', { class: 'classic-focus' }, item.focus)
  ])));
}

function openClassic(example) {
  activeClassic = example;
  lastChart = buildClassicChart(example);
  selection = defaultSelection(lastChart);
  app.querySelector('[data-error]').hidden = true;
  renderClassics();
  renderResult({ autoOpenZhenquan: true });
  app.querySelector('[data-result]')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function exitClassic() {
  activeClassic = null;
  renderClassics();
  submitForm();
}

function errorNode() {
  return h('p', { class: 'error', 'data-error': 'true', hidden: 'true' });
}

function resultNode() {
  return h('section', { class: 'result', 'data-result': 'true' });
}

function footer() {
  return h('footer', {}, [
    '排盘记录只保存在当前浏览器，支持导出 JSON 备份。',
    h('form', { method: 'post', action: '/logout', class: 'logout' }, [
      h('button', { type: 'submit', class: 'quiet' }, '退出登录')
    ])
  ]);
}

function submitForm({ preserveSelection = false } = {}) {
  const error = app.querySelector('[data-error]');
  try {
    activeClassic = null;
    const input = readForm();
    let chart = buildChart(input);
    if (!chart.lateZiBoundary && activeSect !== 2) {
      activeSect = 2;
      input.sect = 2;
      chart = buildChart(input);
    }
    lastInput = input;
    lastChart = chart;
    lastChart.place = input.placeId === 'custom' ? `经度 ${input.longitude}°` : placeById(input.placeId).name;
    if (!preserveSelection || !selection) {
      selection = defaultSelection(lastChart);
    } else {
      const dIdx = Math.min(Math.max(0, selection.dayun || 0), lastChart.dayun.length - 1);
      const yIdx = Math.min(Math.max(0, selection.year || 0), lastChart.dayun[dIdx].years.length - 1);
      const mIdx = Math.min(Math.max(0, selection.month || 0), lastChart.dayun[dIdx].years[yIdx].months.length - 1);
      selection = { ...selection, dayun: dIdx, year: yIdx, month: mIdx };
    }
    localStorage.setItem(LAST_KEY, JSON.stringify(input));
    error.hidden = true;
    renderClassics();
    renderResult();
  } catch (err) {
    error.hidden = false;
    error.textContent = err.message || '排盘失败';
  }
}

function switchBoundarySect(targetSect) {
  if (!lastInput || activeSect === targetSect) return;
  activeSect = targetSect;
  submitForm({ preserveSelection: true });
}

function persistSaved() {
  if (saved.length) {
    localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
  } else {
    localStorage.removeItem(SAVED_KEY);
  }
}

function showFormStatus(text) {
  const status = app.querySelector('[data-form-status]');
  if (!status) return;
  status.textContent = text;
  clearTimeout(formStatusTimer);
  if (text) {
    formStatusTimer = setTimeout(() => {
      status.textContent = '';
    }, 2400);
  }
}

function setSavedFeedback(text, error = false) {
  savedFeedback = { text, error };
  renderSavedFeedback();
}

function renderSavedFeedback() {
  const node = app.querySelector('[data-saved-feedback]');
  if (!node) return;
  node.hidden = !savedFeedback.text;
  node.textContent = savedFeedback.text;
  node.className = savedFeedback.error ? 'saved-feedback is-error' : 'saved-feedback';
}

function saveCurrent() {
  submitForm();
  if (!lastChart || !app.querySelector('[data-error]').hidden) return;
  try {
    const input = readForm();
    const result = upsertSaved(saved, input);
    saved = result.saved;
    lastInput = input;
    confirmingClear = false;
    persistSaved();
    renderSaved();
    showFormStatus(result.updated ? '已更新本地记录' : '已记在这台浏览器');
    setSavedFeedback('');
  } catch (err) {
    setSavedFeedback(err.message || '保存失败。', true);
  }
}

function currentSavedItem() {
  if (!lastInput) return null;
  const sig = chartSignature(lastInput);
  return saved.find((item) => chartSignature(item.input) === sig) || null;
}

function formatSavedDate(input) {
  const pad = (n) => String(n).padStart(2, '0');
  const date = `${input.year}-${pad(input.month)}-${pad(input.day)}`;
  const cal = input.calendar === 'lunar' ? (input.leap ? '农历闰' : '农历 ') : '';
  const time = input.unknownHour ? '时辰不详' : `${pad(input.hour)}:${pad(input.minute)}`;
  const gender = input.gender === 'female' ? '女' : '男';
  return `${gender} · ${cal}${date} ${time}`;
}

function renderSaved() {
  const title = app.querySelector('[data-saved-title]');
  const tools = app.querySelector('[data-saved-tools]');
  const list = app.querySelector('[data-saved]');

  title.textContent = saved.length ? `记在本地的盘（${saved.length}）` : '记在本地的盘';
  tools.replaceChildren();
  tools.append(
    h('button', {
      type: 'button',
      class: 'quiet btn-sm',
      'data-import': 'true',
      onclick: () => {
        importInput.value = '';
        importInput.click();
      }
    }, '导入')
  );
  if (saved.length) {
    tools.append(
      h('button', {
        type: 'button',
        class: 'quiet btn-sm',
        'data-export': 'true',
        onclick: exportSavedFile
      }, '导出')
    );
    if (confirmingClear) {
      tools.append(
        h('button', {
          type: 'button',
          class: 'danger btn-sm',
          'data-confirm-clear': 'true',
          onclick: () => {
            saved = [];
            editingNoteId = null;
            confirmingClear = false;
            persistSaved();
            setSavedFeedback('已清空本地排盘记录。');
            renderSaved();
          }
        }, '确认清空'),
        h('button', {
          type: 'button',
          class: 'quiet btn-sm',
          onclick: () => {
            confirmingClear = false;
            renderSaved();
          }
        }, '取消')
      );
    } else {
      tools.append(
        h('button', {
          type: 'button',
          class: 'quiet btn-sm',
          'data-clear': 'true',
          onclick: () => {
            confirmingClear = true;
            renderSaved();
          }
        }, '清空')
      );
    }
  }

  renderSavedFeedback();
  list.replaceChildren();
  if (!saved.length) {
    list.append(h('p', { class: 'saved-empty' }, '还没有记下的盘。'));
    return;
  }

  const activeSig = lastInput ? chartSignature(lastInput) : '';
  saved.forEach((item) => {
    const isActive = activeSig && chartSignature(item.input) === activeSig;
    const isEditing = editingNoteId === item.id;
    const card = h('div', { class: `saved-item${isActive ? ' is-active' : ''}` }, [
      h('div', { class: 'saved-row' }, [
        h('button', {
          type: 'button',
          class: 'saved-open',
          onclick: () => openSaved(item)
        }, [
          h('strong', {}, item.input.name || '未命名'),
          h('span', { class: 'saved-meta' }, `${formatSavedDate(item.input)}${item.events?.length ? ` · ${item.events.length}条实事` : ''}`)
        ]),
        h('div', { class: 'saved-item-actions' }, [
          h('button', {
            type: 'button',
            class: 'text-btn',
            'aria-expanded': isEditing ? 'true' : 'false',
            onclick: () => {
              editingNoteId = isEditing ? null : item.id;
              renderSaved();
            }
          }, item.note ? '改备注' : '备注'),
          h('button', {
            type: 'button',
            class: 'text-btn is-danger',
            onclick: () => {
              saved = removeSaved(saved, item.id);
              if (editingNoteId === item.id) editingNoteId = null;
              if (!saved.length) confirmingClear = false;
              persistSaved();
              setSavedFeedback(`已删除“${item.input.name || '未命名'}”。`);
              renderSaved();
            }
          }, '删除')
        ])
      ]),
      !isEditing && item.note ? h('p', { class: 'saved-note' }, item.note) : null,
      isEditing ? noteEditor(item) : null
    ]);
    list.append(card);
  });

  if (editingNoteId) {
    const inputEl = list.querySelector('[data-note-input]');
    if (inputEl) {
      inputEl.focus();
      inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
    }
  }
}

function noteEditor(item) {
  const inputEl = h('input', {
    type: 'text',
    maxlength: String(MAX_NOTE_LENGTH),
    placeholder: '简短备注，例如：本人、换工作时参考',
    'data-note-input': 'true'
  });
  inputEl.value = item.note || '';

  const saveNote = () => {
    saved = updateSavedNote(saved, item.id, inputEl.value);
    editingNoteId = null;
    persistSaved();
    setSavedFeedback('备注已保存。');
    renderSaved();
  };

  inputEl.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      saveNote();
    } else if (event.key === 'Escape') {
      editingNoteId = null;
      renderSaved();
    }
  });

  return h('div', { class: 'saved-note-editor' }, [
    inputEl,
    h('button', { type: 'button', class: 'btn-sm', onclick: saveNote }, '保存'),
    h('button', {
      type: 'button',
      class: 'quiet btn-sm',
      onclick: () => {
        editingNoteId = null;
        renderSaved();
      }
    }, '取消')
  ]);
}

function exportSavedFile() {
  const payload = exportSavedPayload(saved);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const today = beijingNow();
  const pad = (n) => String(n).padStart(2, '0');
  const link = h('a', {
    href: url,
    download: `zipan-charts-${today.year}-${pad(today.month)}-${pad(today.day)}.json`
  });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setSavedFeedback(`已导出 ${saved.length} 条记录。`);
}

async function handleImportFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const result = importSavedPayload(saved, text);
    saved = result.saved;
    confirmingClear = false;
    editingNoteId = null;
    persistSaved();
    const detail = [];
    if (result.added) detail.push(`新增 ${result.added} 条`);
    if (result.updated) detail.push(`更新 ${result.updated} 条`);
    setSavedFeedback(`已导入 ${result.imported} 条记录（${detail.join('，')}）。`);
    renderSaved();
  } catch (err) {
    setSavedFeedback(err.message || '导入失败，请检查文件格式。', true);
  }
}

function openSaved(item) {
  fillForm(item.input);
  syncForm();
  renderLiveClock();
  submitForm();
  setSavedFeedback('');
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 某些非安全上下文下回退到 execCommand
    }
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', 'true');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.append(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

function renderResult({ autoOpenZhenquan = false } = {}) {
  const chart = lastChart;
  const root = app.querySelector('[data-result]');
  if (chart.isClassic) {
    renderClassicResult(chart, root, { autoOpenZhenquan });
    return;
  }
  const dayun = chart.dayun[selection.dayun];
  const year = dayun.years[selection.year];
  const month = year.months[selection.month];
  const dates = solarMonthDates(year.year);
  const days = flowDays(year.year, selection.month, chart.dayMaster, dates);
  selection.day = Math.min(Math.max(0, selection.day || 0), days.length - 1);
  const day = days[selection.day];
  const hours = flowHours(day, chart.dayMaster);
  selection.hour = Math.min(Math.max(0, selection.hour || 0), hours.length - 1);
  const hour = hours[selection.hour];
  const summary = periodSummary(dayun, year, month, dates, selection.month, day, hour);
  const layers = analyzePeriods(chart.unknownHour ? chart.pillars.slice(0, 3) : chart.pillars,
    [dayun.detail, year.detail, month.detail, day.detail, hour.detail]);
  const altChart = chart.lateZiBoundary && lastInput
    ? Object.assign(buildChart({ ...lastInput, sect: chart.sect === 2 ? 1 : 2 }), { place: chart.place })
    : null;
  const expanded = new Set(Array.from(root.querySelectorAll('details[open]'), (node) => node.dataset.section));
  const labelParts = [
    chart.name || '未命名',
    chart.gender,
    chart.unknownHour ? '时辰不详（估）' : (chart.longitudeMinutes == null ? '北京时间' : `${chart.place}真太阳时`)
  ];
  if (chart.lateZiBoundary) {
    labelParts.push(chart.sect === 1 ? '子初换日（次日日柱）' : '子正换日（当日日柱）');
  }

  const savedEntry = currentSavedItem();
  const chartEvents = savedEntry?.events || [];
  const eventYears = new Set(chartEvents.map((ev) => ev.year));

  const copyBtn = h('button', {
    type: 'button',
    class: 'quiet btn-sm',
    'data-copy': 'true',
    onclick: async () => {
      const text = formatChartText({
        chart,
        altChart,
        dayun,
        year,
        month,
        day,
        hour,
        summary,
        layers,
        note: savedEntry?.note || '',
        events: chartEvents
      });
      const ok = await copyText(text);
      copyBtn.textContent = ok ? '已复制' : '复制失败';
      clearTimeout(copyStatusTimer);
      copyStatusTimer = setTimeout(() => {
        copyBtn.textContent = '复制排盘文本';
      }, 1800);
    }
  }, '复制排盘文本');

  root.replaceChildren(...[
    h('div', { class: 'result-bar' }, [
      h('span', { class: 'result-caption' }, labelParts.join(' · ')),
      copyBtn
    ]),
    altChart ? lateZiCompareView(chart, altChart) : null,
    h('div', { class: 'birth-line' }, chart.pillars.map((pillar, i) => h('div', {}, [
      h('span', {}, ['出生年', '出生月', '出生日', '出生时辰'][i]),
      h('b', {}, i === 3 && chart.unknownHour ? '不详' : pillar.ganZhi)
    ]))),
    h('section', { class: 'periods', 'aria-live': 'polite' }, [
      h('div', { class: 'period-line' }, summary.periods.map((item) => h('div', {}, [
        h('span', {}, item.label),
        h('b', {}, item.value),
        h('small', {}, item.date)
      ]))),
      h('div', { class: 'range' }, [
        h('span', {}, `流月 ${summary.range}`),
        h('span', {}, `流日 ${summary.dayText}`),
        h('span', {}, `流时 ${summary.hourText}`)
      ])
    ]),
    h('details', { class: 'reference full-chart', 'data-section': 'chart' }, [
      h('summary', {}, '查看完整排盘与时间校正'),
      h('div', { class: 'facts' }, [
        fact('盘主', chart.name || '未命名'),
        fact('性别', chart.gender),
        fact('钟表时间（北京）', `${chart.unknownHour ? `${chart.clockText}（估）` : chart.clockText}${chart.sourceCalendar === 'lunar' ? '，由农历换算' : ''}`),
        fact(chart.longitudeMinutes == null ? '日时用时（北京）' : '日时用时（真太阳时）', chart.correctedText),
        fact('公历', chart.solarText),
        fact('农历', chart.lunarText),
        fact('年柱生肖', chart.zodiac),
        fact('日主', `${chart.dayMaster}${chart.dayMasterElement}`),
        fact('节气（北京）', `${chart.jie.prev} → ${chart.jie.next}`),
        fact('起运（北京）', yunText(chart) + (chart.unknownHour ? '（估）' : '')),
        fact('时间校正', correctionText(chart))
      ]),
      h('div', { class: 'pillars' }, chart.pillars.map((pillar, i) =>
        chart.unknownHour && i === 3 ? h('article', { class: 'pillar' }, '时柱不详') : pillarCard(pillar)
      )),
      chart.unknownHour && h('p', { class: 'note' }, '五行只统计已知三柱。起运时间按正午估算。'),
      h('div', { class: 'elements' }, chart.elements.map((item) => h('div', { class: elementClass(item.name) }, [
        item.name,
        h('b', {}, String(item.count)),
        h('div', { class: 'bar' }, [h('i', { style: `width:${Math.min(100, item.count * 12)}%` })])
      ]))),
      h('div', { class: 'extra' }, [
        fact('胎元', chart.taiYuan),
        fact('胎息', chart.taiXi),
        fact('命宫', chart.unknownHour ? '不详' : chart.mingGong),
        fact('身宫', chart.unknownHour ? '不详' : chart.shenGong)
      ])
    ]),
    h('div', { class: 'period-nav' }, [
      h('h2', {}, '选择时间'),
      h('button', { type: 'button', class: 'quiet', onclick: () => {
        selection = defaultSelection(chart);
        renderResult();
      } }, '恢复默认')
    ]),
    luckBlock('大运', chart.dayun.map((item, index) => luckButton(
      item.startYear === item.endYear ? item.startYear + '年' : item.startYear + '–' + item.endYear,
      item.detail,
      item.detail ? item.startAge + '岁起' : '未起运',
      index === selection.dayun,
      () => { selection = { dayun: index, year: 0, month: 0, day: 0, hour: 0 }; renderResult(); }
    ))),
    luckBlock('流年', dayun.years.map((item, index) => luckButton(
      item.year + '年',
      item.detail,
      item.age + '岁',
      index === selection.year,
      () => { selection = { ...selection, year: index, month: 0, day: 0, hour: 0 }; renderResult(); },
      eventYears.has(item.year)
    ))),
    luckBlock('流月', year.months.map((item, index) => luckButton(
      (index === 11 ? '次年' : '') + dates[index].date + '起',
      item.detail,
      item.name,
      index === selection.month,
      () => { selection = { ...selection, month: index, day: 0, hour: 0 }; renderResult(); }
    ))),
    luckBlock('流日', days.map((item, index) => luckButton(
      item.date,
      item.detail,
      item.jieNote || item.lunarDate,
      index === selection.day,
      () => { selection = { ...selection, day: index, hour: hourPosition(item, hour.index) }; renderResult(); }
    ))),
    luckBlock('流时', hours.map((item, index) => luckButton(
      item.name,
      item.detail,
      item.start,
      index === selection.hour,
      () => { selection = { ...selection, hour: index }; renderResult(); }
    ))),
    zhenquanSection(chart, layers, [dayun.detail, year.detail, month.detail]),
    eventsSection(chart, year, savedEntry),
    h('details', { class: 'reference relations', 'data-section': 'relations' }, [
      h('summary', {}, '查看干支关系'),
      chart.unknownHour && h('p', { class: 'note' }, '时辰不详，以下不计时柱。'),
      chart.reading.evidence.groups.length > 0 && h('div', { class: 'relation' }, [
        h('strong', {}, '原局'),
        h('div', {}, chart.reading.evidence.groups.map((group) => group.name).join('、'))
      ]),
      ...layers.map((layer) => h('div', { class: 'relation' }, [
        h('strong', {}, layer.label + ' · ' + layer.ganZhi),
        h('div', {}, layer.facts.length ? layer.facts.map((line) => h('div', {}, line)) : '—')
      ]))
    ]),
    h('details', { class: 'reference', 'data-section': 'cards' }, [
      h('summary', {}, '查看大运、流年、流月、流日、流时详情'),
      h('p', { class: 'note' }, `流月起止（北京时间）　${summary.exact}`),
      h('p', { class: 'note' }, `所选流日与流时　${summary.dayText} · ${summary.hourText}`),
      h('div', { class: 'flow-cards' }, [
        flowCard('大运', dayun.detail, dayun.ganZhi),
        flowCard('流年', year.detail, year.ganZhi),
        flowCard('流月', month.detail, `${month.name} ${month.ganZhi}`),
        flowCard('流日', day.detail, `${day.date} ${day.ganZhi}`),
        flowCard('流时', hour.detail, `${hour.name} ${hour.ganZhi}`)
      ])
    ])
  ].filter(Boolean));
  root.querySelectorAll('details').forEach((node) => { node.open = expanded.has(node.dataset.section); });
  // 流月列表在手机上需要横向滚动。只移动列表，不改变页面纵向位置。
  root.querySelectorAll('.luck').forEach((list) => {
    const active = list.querySelector('[aria-pressed="true"]');
    if (active) list.scrollLeft = active.getBoundingClientRect().left - list.getBoundingClientRect().left
      - (list.clientWidth - active.offsetWidth) / 2;
  });
  renderSaved();
}

function renderClassicResult(chart, root, { autoOpenZhenquan = false } = {}) {
  const example = chart.classic;
  const dayun = chart.dayun[selection.dayun] || chart.dayun[0];
  const layers = analyzePeriods(chart.pillars, [dayun.detail]);
  const expanded = new Set(Array.from(root.querySelectorAll('details[open]'), (node) => node.dataset.section));
  if (autoOpenZhenquan) expanded.add('zhenquan');

  const copyBtn = h('button', {
    type: 'button',
    class: 'quiet btn-sm',
    'data-copy': 'true',
    onclick: async () => {
      const text = formatChartText({ chart, dayun, layers });
      const ok = await copyText(text);
      copyBtn.textContent = ok ? '已复制' : '复制失败';
      clearTimeout(copyStatusTimer);
      copyStatusTimer = setTimeout(() => {
        copyBtn.textContent = '复制研学文本';
      }, 1800);
    }
  }, '复制研学文本');

  root.replaceChildren(...[
    h('div', { class: 'result-bar' }, [
      h('span', { class: 'result-caption' }, `原著研学 · 《${example.chapter}》 · ${example.title}（${chart.gender}）`),
      h('div', { class: 'result-bar-actions' }, [
        copyBtn,
        h('button', { type: 'button', class: 'quiet btn-sm', 'data-exit-classic': 'true', onclick: exitClassic }, '返回个人排盘')
      ])
    ]),
    h('section', { class: 'classic-banner', 'data-classic-banner': 'true' }, [
      h('div', { class: 'classic-banner-head' }, [
        h('strong', {}, `《${example.chapter}》 · ${example.title}`),
        h('span', { class: 'classic-banner-meta' }, `${chart.gender}命 · 大运${chart.yun.forward ? '顺行' : '逆行'} · 古例无公历生辰，专核原局与大运取运`)
      ]),
      h('blockquote', { class: 'classic-quote' }, example.quote),
      h('p', { class: 'classic-note' }, `核对看点：${example.focus}`)
    ]),
    h('div', { class: 'birth-line' }, chart.pillars.map((pillar, i) => h('div', {}, [
      h('span', {}, ['年柱', '月柱', '日柱', '时柱'][i]),
      h('b', {}, pillar.ganZhi)
    ]))),
    h('section', { class: 'periods', 'aria-live': 'polite' }, [
      h('div', { class: 'period-line is-classic' }, [
        h('div', {}, [
          h('span', {}, '所选大运'),
          h('b', {}, dayun.ganZhi),
          h('small', {}, `${dayun.stepLabel} · ${chart.yun.forward ? '顺行' : '逆行'}`)
        ]),
        h('div', {}, [
          h('span', {}, '日主'),
          h('b', {}, `${chart.dayMaster}${chart.dayMasterElement}`),
          h('small', {}, `月令 ${chart.pillars[1].zhi}`)
        ]),
        h('div', {}, [
          h('span', {}, '格局初核'),
          h('b', {}, chart.reading.pattern),
          h('small', {}, chart.reading.subPattern?.label || chart.reading.specialPattern?.label || chart.reading.status)
        ])
      ])
    ]),
    h('details', { class: 'reference full-chart', 'data-section': 'chart' }, [
      h('summary', {}, '查看完整四柱与藏干五行'),
      h('div', { class: 'pillars' }, chart.pillars.map((pillar) => pillarCard(pillar))),
      h('div', { class: 'elements' }, chart.elements.map((item) => h('div', { class: elementClass(item.name) }, [
        item.name,
        h('b', {}, String(item.count)),
        h('div', { class: 'bar' }, [h('i', { style: `width:${Math.min(100, item.count * 12)}%` })])
      ]))),
      h('div', { class: 'extra' }, [
        fact('胎元', chart.taiYuan),
        fact('胎息', chart.taiXi),
        fact('命宫', chart.mingGong),
        fact('身宫', chart.shenGong)
      ])
    ]),
    h('div', { class: 'period-nav' }, [
      h('h2', {}, `选择大运（${chart.yun.forward ? '顺排' : '逆排'} 8 步对照《取运》）`),
      h('button', { type: 'button', class: 'quiet', onclick: () => {
        selection = defaultSelection(chart);
        renderResult();
      } }, '回到第1运')
    ]),
    luckBlock('大运', chart.dayun.map((item, index) => luckButton(
      item.stepLabel,
      item.detail,
      chart.yun.forward ? '顺行' : '逆行',
      index === selection.dayun,
      () => { selection = { ...selection, dayun: index }; renderResult(); }
    ))),
    zhenquanSection(chart, layers, [dayun.detail]),
    h('details', { class: 'reference relations', 'data-section': 'relations' }, [
      h('summary', {}, '查看干支关系'),
      chart.reading.evidence.groups.length > 0 && h('div', { class: 'relation' }, [
        h('strong', {}, '原局'),
        h('div', {}, chart.reading.evidence.groups.map((group) => group.name).join('、'))
      ]),
      ...layers.map((layer) => h('div', { class: 'relation' }, [
        h('strong', {}, layer.label + ' · ' + layer.ganZhi),
        h('div', {}, layer.facts.length ? layer.facts.map((line) => h('div', {}, line)) : '—')
      ]))
    ]),
    h('details', { class: 'reference', 'data-section': 'cards' }, [
      h('summary', {}, '查看所选大运详情'),
      h('div', { class: 'flow-cards' }, [
        flowCard('大运', dayun.detail, `${dayun.stepLabel} ${dayun.ganZhi}`)
      ])
    ])
  ].filter(Boolean));

  root.querySelectorAll('details').forEach((node) => { node.open = expanded.has(node.dataset.section); });
  root.querySelectorAll('.luck').forEach((list) => {
    const active = list.querySelector('[aria-pressed="true"]');
    if (active) list.scrollLeft = active.getBoundingClientRect().left - list.getBoundingClientRect().left
      - (list.clientWidth - active.offsetWidth) / 2;
  });
  renderSaved();
}

function zhenquanStatusClass(status) {
  if (status === '成格') return 'is-ok';
  if (status === '有破') return 'is-break';
  if (status === '未纯') return 'is-mixed';
  return 'is-pending';
}

function zhenquanSection(chart, layers, selectedDetails) {
  const reading = chart.reading;
  const activePillars = chart.unknownHour ? chart.pillars.slice(0, 3) : chart.pillars;
  const luckLayers = analyzeLuckDetailed(activePillars, reading, layers.slice(0, 3), selectedDetails);
  const deepChecks = [
    ...(reading.purityNotes || []),
    ...(reading.phaseGod?.warnings || []),
    ...(reading.sequenceNotes || []),
    ...(reading.combines || []).map((item) => item.text),
    ...(reading.tombNotes || []),
    reading.outerPatternNote
  ].filter(Boolean);

  const shiftNotes = [
    ...(reading.godShifts?.jiBreaks || []),
    ...(reading.godShifts?.xiongMakes || []),
    reading.godShifts?.yinYangNote || ''
  ].filter(Boolean);

  return h('details', { class: 'reference zhenquan-box', 'data-section': 'zhenquan' }, [
    h('summary', {}, '查看《子平真诠》格局与行运核对'),
    chart.unknownHour && h('p', { class: 'note' }, '时辰不详，以下格局取用与岁运核对均不计时柱。'),
    h('dl', { class: 'reading-rows' }, readingRows(reading, layers).map(({ title, body }) =>
      h('div', {}, [h('dt', {}, title), h('dd', {}, body)])
    )),
    h('details', { class: 'zq-proof', 'data-section': 'proof' }, [
      h('summary', {}, '查看判断依据和原书篇目'),
      h('div', { class: 'zq-head' }, [
        h('div', { class: 'zq-title-group' }, [
          h('strong', { class: 'zq-pattern' }, reading.pattern),
          reading.subPattern ? h('span', { class: 'zq-subpattern' }, reading.subPattern.label) : null,
          reading.specialPattern ? h('span', { class: 'zq-special-badge' }, reading.specialPattern.label) : null,
          h('span', { class: `zq-status ${zhenquanStatusClass(reading.status)}` }, reading.status),
          h('span', { class: 'zq-meta' }, `${reading.usage}${reading.usefulText ? ` · ${reading.usefulText}` : ''}`)
        ]),
        h('div', { class: 'zq-chapters' }, (reading.chapters || []).map((name) => h('span', { class: 'zq-chapter' }, `《${name}》`)))
      ]),
      h('div', { class: 'facts zq-facts' }, [
        reading.subPattern && fact('成局分支', `${reading.subPattern.label}（《${reading.subPattern.chapter}》）`),
        reading.evidence.groups.length > 0 && fact('原局三支组合', reading.evidence.groups.map((group) => group.name).join('、')),
        reading.secondary && fact('兼看', reading.secondary),
        fact('月令藏干', reading.monthText),
        fact('月令透出', reading.evidence.reveals),
        fact('强弱依据', reading.strength.evidence),
        fact('天干十神', reading.evidence.stemText),
        fact('相神线索', reading.phaseGod?.summary || '—'),
        fact('气候调候', `${reading.climate?.season || ''}令 · ${reading.climate?.foundText || '—'}`)
      ]),
      h('div', { class: 'zq-section' }, [
        h('h3', {}, '成败救应与原局细核'),
        h('ul', { class: 'zq-list' }, reading.reasons.map((line) => h('li', {}, line))),
        reading.reversals?.length ? h('div', { class: 'zq-reversals' }, reading.reversals.map((item) => h('div', {
          class: `zq-reversal ${item.type === 'bai_to_cheng' ? 'is-save' : 'is-warn'}`
        }, [
          h('span', { class: 'zq-reversal-tag' }, item.tag),
          h('span', {}, item.text)
        ]))) : null,
        reading.specialPattern ? h('p', { class: 'zq-focus' }, `${reading.specialPattern.label}：${reading.specialPattern.reason}`) : null,
        deepChecks.length ? h('ul', { class: 'zq-sublist zq-deep-list' }, deepChecks.map((line) => h('li', {
          class: line.includes('相神被合伤') ? 'is-alert' : ''
        }, line))) : null,
        shiftNotes.length ? h('ul', { class: 'zq-sublist zq-shift-list' }, shiftNotes.map((line) => h('li', {}, line))) : null
      ]),
      reading.quality ? h('div', { class: 'zq-section' }, [
        h('h3', {}, '格局高低核对（《论用神格局高低》：有力无力 · 有情无情）'),
        h('div', { class: 'zq-quality-grid' }, [
          h('div', { class: 'zq-quality-card' }, [
            h('div', { class: 'zq-quality-head' }, [
              h('strong', {}, '有力与无力'),
              h('span', { class: 'zq-quality-tag' }, reading.quality.powerLabel)
            ]),
            h('ul', { class: 'zq-sublist' }, reading.quality.powerEvidence.map((line) => h('li', {}, line)))
          ]),
          h('div', { class: 'zq-quality-card' }, [
            h('div', { class: 'zq-quality-head' }, [
              h('strong', {}, '有情与无情'),
              h('span', { class: 'zq-quality-tag' }, reading.quality.affectionLabel)
            ]),
            h('ul', { class: 'zq-sublist' }, reading.quality.affectionEvidence.map((line) => h('li', {}, line)))
          ])
        ])
      ]) : null,
      h('div', { class: 'zq-section' }, [
        h('h3', {}, '气候调候与本格取运法度'),
        reading.climate?.principle ? h('p', { class: 'zq-climate' }, reading.climate.principle) : null,
        reading.luckGuide?.length ? h('ul', { class: 'zq-list' }, reading.luckGuide.map((line) => h('li', {}, line))) : null
      ]),
      h('div', { class: 'zq-section' }, [
        h('h3', {}, '所选岁运逐层核对（干支分看 · 依格取运 · 成格变格）'),
        h('div', { class: 'zq-layers' }, luckLayers.map((layer) => h('div', { class: 'zq-layer' }, [
          h('div', { class: 'zq-layer-head' }, [
            h('strong', {}, `${layer.label} · ${layer.ganZhi}`),
            h('span', {}, layer.headline)
          ]),
          h('div', { class: 'zq-split' }, [
            h('div', {}, [h('span', {}, '运干（动）'), layer.stemNote]),
            h('div', {}, [h('span', {}, '运支（静）'), layer.branchNote])
          ]),
          layer.luckMatches?.length && reading.subPattern ? h('div', { class: 'zq-luck-match' }, [
            h('div', { class: 'zq-luck-match-title' }, `按《${reading.subPattern.chapter}》核对 · ${reading.subPattern.label}`),
            h('ul', { class: 'zq-luck-match-list' }, layer.luckMatches.map((line) => h('li', {}, line)))
          ]) : null,
          layer.specialLuckMatches?.length && reading.specialPattern ? h('div', { class: 'zq-luck-match is-special' }, [
            h('div', { class: 'zq-luck-match-title' }, `按《论杂格取运》核对 · ${reading.specialPattern.label}`),
            h('ul', { class: 'zq-luck-match-list' }, layer.specialLuckMatches.map((line) => h('li', {}, line)))
          ]) : null,
          ...(layer.transformNotes || []).map((line) => h('p', { class: 'zq-focus' }, line)),
          (layer.links?.length || layer.notes?.length)
            ? h('ul', { class: 'zq-sublist' }, [...(layer.links || []), ...(layer.notes || [])].map((line) => h('li', {}, line)))
            : null
        ])))
      ]),
      reading.kinship ? h('details', { class: 'zq-subproof', 'data-section': 'kinship' }, [
        h('summary', {}, '查看宫分用神配六亲与妻子（《论宫分用神配六亲》《论妻子》）'),
        h('p', { class: 'zq-climate' }, reading.kinship.palaces),
        h('div', { class: 'zq-kinship-grid' }, [
          h('div', { class: 'zq-quality-card' }, [
            h('div', { class: 'zq-quality-head' }, [h('strong', {}, '干头六亲星')]),
            h('ul', { class: 'zq-sublist' }, reading.kinship.visibleStars.map((line) => h('li', {}, line)))
          ]),
          h('div', { class: 'zq-quality-card' }, [
            h('div', { class: 'zq-quality-head' }, [h('strong', {}, '夫妻宫与格局喜忌')]),
            h('ul', { class: 'zq-sublist' }, reading.kinship.spouseNotes.map((line) => h('li', {}, line)))
          ]),
          h('div', { class: 'zq-quality-card' }, [
            h('div', { class: 'zq-quality-head' }, [h('strong', {}, '子女宫与阳干长生查验')]),
            h('ul', { class: 'zq-sublist' }, reading.kinship.childNotes.map((line) => h('li', {}, line)))
          ])
        ])
      ]) : null,
      h('p', { class: 'note zq-disclaimer' }, '强弱、格局高低与六亲宫分均按原著可核对条件列示，不作宿命吉凶断语。用神在这里指取格所用的十神。')
    ])
  ]);
}

function lateZiCompareView(currentChart, altChart) {
  const ziZheng = currentChart.sect === 2 ? currentChart : altChart;
  const ziChu = currentChart.sect === 1 ? currentChart : altChart;
  const timeDesc = currentChart.longitudeMinutes == null
    ? `北京时间 ${currentChart.correctedText.slice(11)}`
    : `${currentChart.place}真太阳时 ${currentChart.correctedText.slice(11)}`;

  const renderOption = (targetChart, title, subtitle) => {
    const isCurrent = targetChart.sect === currentChart.sect;
    return h('div', { class: `boundary-card${isCurrent ? ' is-active' : ''}`, 'data-boundary-sect': String(targetChart.sect) }, [
      h('div', { class: 'boundary-card-head' }, [
        h('div', {}, [
          h('strong', {}, title),
          h('span', { class: 'boundary-sub' }, subtitle)
        ]),
        isCurrent
          ? h('span', { class: 'boundary-badge' }, '当前推演中')
          : h('button', {
            type: 'button',
            class: 'quiet btn-sm',
            onclick: () => switchBoundarySect(targetChart.sect)
          }, '切为此盘推演')
      ]),
      h('div', { class: 'boundary-pillars' }, targetChart.pillars.map((pillar, index) => h('div', { class: index === 2 ? 'is-diff' : '' }, [
        h('small', {}, pillar.ganGod),
        h('b', {}, pillar.ganZhi)
      ]))),
      h('div', { class: 'boundary-meta' }, `日主 ${targetChart.dayMaster}${targetChart.dayMasterElement} · 胎息 ${targetChart.taiXi}`)
    ]);
  };

  return h('section', { class: 'boundary-box', 'data-late-zi-compare': 'true' }, [
    h('p', { class: 'boundary-lead' }, [
      h('strong', {}, '晚子时交界双盘对照'),
      `：当前日时用时（${timeDesc}）落在 23:00–23:59 交界带。不预设哪派一定对，可将子正、子初两盘并排对照，切盘核对过往流年经历定盘。`
    ]),
    h('div', { class: 'boundary-grid' }, [
      renderOption(ziZheng, '子正换日（00:00 换日）', '日柱算当天，时柱按次日五鼠遁'),
      renderOption(ziChu, '子初换日（23:00 换日）', '23:00 起日柱与时柱同换次日')
    ])
  ]);
}

function pillarCard(pillar) {
  return h('article', { class: 'pillar' }, [
    h('div', { class: 'god' }, pillar.ganGod),
    h('div', { class: `char ${ELEMENT[pillar.gan]}` }, pillar.gan),
    h('div', { class: `char ${ELEMENT[pillar.zhi]}` }, pillar.zhi),
    h('div', { class: 'meta' }, [
      meta('藏干', pillar.hide.map((item) => `${item.gan}${item.god}`).join(' ')),
      meta('星运', pillar.starLuck),
      meta('自坐', pillar.selfSeat),
      meta('空亡', pillar.void),
      meta('纳音', pillar.nayin)
    ])
  ]);
}

function flowCard(label, detail, title) {
  if (!detail) return h('article', { class: 'pillar' }, [h('div', { class: 'god' }, label), h('div', { class: 'char' }, '童限'), h('p', { class: 'note' }, '这一段还没有大运干支。')]);
  return h('article', { class: 'pillar' }, [
    h('div', { class: 'god' }, `${label} · ${detail.ganGod}`),
    h('div', { class: `char ${ELEMENT[detail.gan]}` }, detail.gan),
    h('div', { class: `char ${ELEMENT[detail.zhi]}` }, detail.zhi),
    h('div', { class: 'meta' }, [
      meta('干支', title),
      meta('藏干', detail.hide.map((item) => `${item.gan}${item.god}`).join(' ')),
      meta('星运', detail.starLuck),
      meta('自坐', detail.selfSeat),
      meta('空亡', detail.void),
      meta('纳音', detail.nayin)
    ])
  ]);
}

function luckBlock(title, buttons) {
  return h('div', { class: 'block' }, [h('h2', {}, title), h('div', { class: 'luck' }, buttons)]);
}

function locateYearInChart(chart, targetYear) {
  for (let dIdx = 0; dIdx < chart.dayun.length; dIdx++) {
    const d = chart.dayun[dIdx];
    const yIdx = (d.years || []).findIndex((y) => y.year === targetYear);
    if (yIdx >= 0) {
      return { dayunIndex: dIdx, yearIndex: yIdx, dayun: d, year: d.years[yIdx] };
    }
  }
  return null;
}

function eventsSection(chart, currentYear, savedEntry) {
  const events = savedEntry?.events || [];
  const yearInput = h('input', {
    type: 'number',
    min: '1900',
    max: '2100',
    class: 'event-year-input',
    'data-event-year': 'true'
  });
  yearInput.value = String(currentYear.year);

  const tagSelect = h('select', { class: 'event-tag-select', 'data-event-tag': 'true' },
    EVENT_TAGS.map((tag) => h('option', { value: tag }, tag))
  );

  const textInput = h('input', {
    type: 'text',
    maxlength: String(MAX_EVENT_LENGTH),
    class: 'event-text-input',
    placeholder: '简记当年实事，例如：换工作、升学、置业、家庭变动',
    'data-event-text': 'true'
  });

  const feedback = h('p', { class: 'event-feedback', hidden: 'true' });

  const handleAdd = () => {
    if (!lastInput) return;
    try {
      const res = addChartEvent(saved, lastInput, {
        year: Number(yearInput.value),
        tag: tagSelect.value,
        text: textInput.value
      });
      saved = res.saved;
      persistSaved();
      renderResult();
      const box = app.querySelector('details[data-section="events"]');
      if (box) box.open = true;
    } catch (err) {
      feedback.hidden = false;
      feedback.textContent = err.message || '添加实事失败。';
    }
  };

  textInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleAdd();
    }
  });

  const rows = events.map((ev) => {
    const loc = locateYearInChart(chart, ev.year);
    const periodLabel = loc
      ? `${loc.dayun.detail ? `大运 ${loc.dayun.ganZhi}` : '童限'} · 流年 ${loc.year.ganZhi}（${loc.year.age}岁）`
      : '超出当前排盘大运年份范围';
    const yearCues = [];
    const dayunCues = [];
    if (loc && chart.reading) {
      yearCues.push(
        ...evaluateLuckMatch(chart.reading, loc.year.detail, '流年'),
        ...evaluateSpecialLuck(chart.reading.specialPattern, loc.year.detail, '流年')
      );
      dayunCues.push(
        ...evaluateLuckMatch(chart.reading, loc.dayun.detail, '大运'),
        ...evaluateSpecialLuck(chart.reading.specialPattern, loc.dayun.detail, '大运')
      );
    }
    const cues = [...yearCues.slice(0, 2), ...dayunCues.slice(0, 2)];
    return h('div', { class: 'event-item', 'data-event-year-item': String(ev.year) }, [
      h('div', { class: 'event-item-head' }, [
        h('div', { class: 'event-item-meta' }, [
          h('strong', {}, `${ev.year}年`),
          h('span', { class: `event-tag is-${ev.tag}` }, ev.tag),
          h('span', { class: 'event-period' }, periodLabel)
        ]),
        h('div', { class: 'event-item-actions' }, [
          loc ? h('button', {
            type: 'button',
            class: 'text-btn',
            onclick: () => {
              selection = { dayun: loc.dayunIndex, year: loc.yearIndex, month: 0, day: 0, hour: 0 };
              renderResult();
            }
          }, '定位此年') : null,
          savedEntry ? h('button', {
            type: 'button',
            class: 'text-btn is-danger',
            onclick: () => {
              saved = removeChartEvent(saved, savedEntry.id, ev.id);
              persistSaved();
              renderResult();
              const box = app.querySelector('details[data-section="events"]');
              if (box) box.open = true;
            }
          }, '删除') : null
        ])
      ]),
      h('p', { class: 'event-item-text' }, ev.text),
      cues.length ? h('ul', { class: 'zq-sublist event-cues' }, cues.map((line) => h('li', {}, line))) : null
    ]);
  });

  return h('details', { class: 'reference events-box', 'data-section': 'events' }, [
    h('summary', {}, events.length ? `实事节点复盘与定盘标注（已记 ${events.length} 条）` : '实事节点复盘与定盘标注'),
    h('p', { class: 'note event-lead' }, '将过往真实节点挂在对应流年上，与《子平真诠》动态《取运》条款同屏对照；晚子时交界盘切盘后保留全部节点，方便反推定盘。记录保存在当前浏览器并随 JSON 一同备份。'),
    h('div', { class: 'event-form' }, [
      yearInput,
      tagSelect,
      textInput,
      h('button', { type: 'button', class: 'btn-sm', 'data-event-add': 'true', onclick: handleAdd }, '记入复盘')
    ]),
    feedback,
    events.length
      ? h('div', { class: 'event-list' }, rows)
      : h('p', { class: 'saved-empty' }, '尚未记录实事节点。可先选一个曾发生重要变动的流年，在上方记一句简述并对照取运条款。')
  ]);
}

function luckButton(title, detail, sub, pressed, onclick, hasEvent = false) {
  const zhiGod = detail?.hide?.[0]?.god || '';
  return h('button', {
    type: 'button',
    class: hasEvent ? 'has-event' : '',
    'aria-pressed': pressed ? 'true' : 'false',
    onclick
  }, [
    h('span', { class: 'luck-title' }, [
      title,
      hasEvent ? h('i', { class: 'event-dot', title: '该流年已有实事复盘标注' }) : null
    ]),
    detail
      ? h('span', { class: 'luck-gods' }, [
        h('span', { class: 'luck-pair' }, [h('b', {}, detail.gan), detail.ganGod]),
        h('span', { class: 'luck-pair' }, [h('b', {}, detail.zhi), zhiGod])
      ])
      : null,
    sub ? h('small', {}, sub) : null
  ]);
}

function readForm() {
  const input = {
    name: form.elements.name.value.trim(),
    gender: form.elements.gender.value === 'female' ? 'female' : 'male',
    calendar: form.elements.calendar.value === 'lunar' ? 'lunar' : 'solar',
    year: Number(form.elements.year.value),
    month: Number(form.elements.month.value),
    day: Number(form.elements.day.value),
    hour: Number(form.elements.hour.value),
    minute: Number(form.elements.minute.value),
    leap: form.elements.leap.checked,
    unknownHour: form.elements.unknownHour.checked,
    placeId: form.elements.placeId.value || 'jingdezhen',
    sect: activeSect,
    yunSect: 1,
    longitude: null
  };
  if (![input.year, input.month, input.day, input.hour, input.minute].every(Number.isFinite)) throw new Error('年月日时分要填数字。');
  if (!input.unknownHour && input.placeId === 'custom') {
    const longitude = form.elements.longitude.valueAsNumber;
    if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) throw new Error('手填经度要在 -180 到 180 之间。');
    input.longitude = longitude;
  } else if (!input.unknownHour) {
    input.longitude = placeById(input.placeId).lng;
  }
  return input;
}

function fillForm(input) {
  form.elements.name.value = input.name || '';
  form.elements.gender.value = input.gender === 'female' ? 'female' : 'male';
  form.elements.calendar.value = input.calendar === 'lunar' ? 'lunar' : 'solar';
  form.elements.year.value = input.year;
  form.elements.month.value = input.month;
  form.elements.day.value = input.day;
  form.elements.hour.value = input.hour;
  form.elements.minute.value = input.minute;
  form.elements.leap.checked = Boolean(input.leap);
  form.elements.unknownHour.checked = Boolean(input.unknownHour);
  form.elements.placeId.value = input.placeId || 'jingdezhen';
  form.elements.longitude.value = input.longitude ?? '';
  activeSect = input.sect === 1 ? 1 : 2;
}

function syncForm() {
  const lunar = form.elements.calendar.value === 'lunar';
  const unknown = form.elements.unknownHour.checked;
  const custom = form.elements.placeId.value === 'custom';
  form.elements.leap.disabled = !lunar;
  if (!lunar) form.elements.leap.checked = false;
  app.querySelector('[data-leap]').hidden = !lunar;
  form.elements.hour.disabled = unknown;
  form.elements.minute.disabled = unknown;
  form.elements.placeId.disabled = unknown;
  form.elements.longitude.disabled = unknown || !custom;
  form.elements.longitude.required = !unknown && custom;
  app.querySelector('[data-longitude-row]').hidden = !custom;
}

function readSaved() {
  try {
    const value = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
    return normalizeSavedList(value);
  } catch {
    return [];
  }
}

function readLast() {
  try {
    return JSON.parse(localStorage.getItem(LAST_KEY) || 'null');
  } catch {
    return null;
  }
}

function field(label, control) {
  return h('label', { class: 'field' }, [label, control]);
}

function choiceField(label, name, options, className) {
  return h('fieldset', { class: className || '' }, [
    h('legend', {}, label),
    h('div', { class: 'choices' }, options.map(([value, text]) => h('label', {}, [
      h('input', { type: 'radio', name, value }),
      text
    ])))
  ]);
}

function check(name, text, attrs = {}) {
  return h('label', attrs, [h('input', { type: 'checkbox', name }), text]);
}

function fact(label, value) {
  return h('div', {}, [h('span', {}, label), value]);
}

function meta(label, value) {
  return h('div', {}, [h('span', {}, label), value]);
}

function elementClass(name) {
  return { 木: 'wood', 火: 'fire', 土: 'earth', 金: 'metal', 水: 'water' }[name] || '';
}

function h(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([key, value]) => {
    if (value == null) return;
    if (key === 'class') node.className = value;
    else if (key === 'onclick') node.addEventListener('click', value);
    else if (key === 'hidden') node.hidden = true;
    else node.setAttribute(key, String(value));
  });
  [].concat(children).forEach((child) => {
    if (child == null || child === false) return;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  });
  return node;
}
