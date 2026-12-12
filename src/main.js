import { beijingNow, buildChart, defaultSelection, solarMonthDates } from './chart.js';
import { PLACES, placeById } from './places.js';
import { plainBirth, plainPeriod } from './plain.js';
import { analyzePeriods } from './relations.js';

const GLOSSARY = [
  ['《子平真诠》', '一本讲怎样读八字的书。先看出生月份，再看其他几个字怎样配合。'],
  ['原局', '只看出生那一刻排出来的八个字，还没把后来经历的年份加进去。'],
  ['日主', '出生日那一组的第一个字。书里用它代表你，其他字都拿来和它比较。'],
  ['月令', '出生月那一组的第二个字，表示当时的季节。'],
  ['用神', '这本书里，先找出一个值得重点分析的关系，再围绕它看其他字。这里的“用”指分析的重点。'],
  ['格局', '把几个字之间的关系合起来看，给常见的组合起个名字。'],
  ['透出', '原本藏在下面的字，在上面也能直接看到了。竖着看完整排盘就能对照。'],
  ['有根', '在下面一排的字里，还能找到和代表你的字同一类的成分。好比做事有个支点，能帮上多少还要另看。'],
  ['成格、破格、救应', '打个比方，办一件事需要的条件凑齐了，叫成格。关键条件被打断，叫破格。另有办法补上，叫救应。这里说的是组合，不给人生打分。'],
  ['待核', '现在还不能下结论。可能是线索不够，也可能是程序还没有把这种情况算全。'],
  ['大运、流年、流月', '分别看十年、一年和一个月。就像先看长期安排，再看年度计划和当月日程。'],
  ['合、冲、刑', '可以先理解为互相牵连、方向相反、彼此牵制。单看一个词，推不出具体会发生什么。']
];

const GODS = [
  ['比肩', '和自己相似的人，或自己能独立完成的部分'],
  ['劫财', '几个人一起做事时，怎样分工、分成果'],
  ['食神', '熟练的本领和做出的东西'],
  ['伤官', '自己的主意，特别是想改变旧做法的时候。“伤”不代表有人受伤'],
  ['正财', '投入时间和劳动后，能明确算出的回报'],
  ['偏财', '可以争取的机会或回报，看到它不能断定会赚钱'],
  ['正官', '明确的职责和大家都要遵守的规则'],
  ['七杀', '有压力、要求高的任务。“杀”这个字本身不表示有危险'],
  ['正印', '现成的经验、资料和支持'],
  ['偏印', '从别处学到的经验，或换个角度得到的启发']
];

const SAVED_KEY = 'zipan.charts.v1';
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
let selection;

app.append(
  header(),
  formView(),
  errorNode(),
  savedView(),
  resultNode(),
  footer()
);

const form = app.querySelector('form');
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

form.addEventListener('submit', (event) => {
  event.preventDefault();
  submitForm();
});
form.addEventListener('change', syncForm);
app.querySelector('[data-save]').addEventListener('click', saveCurrent);
app.querySelector('[data-clear]').addEventListener('click', () => {
  saved = [];
  localStorage.removeItem(SAVED_KEY);
  renderSaved();
});

function header() {
  return h('header', { class: 'masthead' }, [
    h('div', {}, [
      h('div', { class: 'mark' }, '盘'),
      h('h1', {}, '自用排盘'),
      h('p', { class: 'lede' }, '用生活里的例子读懂八字，先看十年，再看一年和一个月。')
    ])
  ]);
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
    h('div', { class: 'grid' }, [
      h('p', { class: 'note span-3' }, '请填北京时间。选出生地后，程序会按当地太阳的位置调整时间。已经换算过的时间，请选“不校正”。')
    ]),
    h('div', { class: 'actions' }, [
      h('button', { type: 'submit' }, '排盘'),
      h('button', { type: 'button', class: 'quiet', 'data-save': 'true' }, '记在这台浏览器')
    ])
  ]);
}

function savedView() {
  const node = h('section', { class: 'saved' }, [
    h('h2', {}, '记在本地的盘'),
    h('div', { class: 'saved-list', 'data-saved': 'true' }),
    h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'quiet', 'data-clear': 'true' }, '清空')])
  ]);
  return node;
}

function errorNode() {
  return h('p', { class: 'error', 'data-error': 'true', hidden: 'true' });
}

function resultNode() {
  return h('section', { class: 'result', 'data-result': 'true' });
}

function footer() {
  return h('footer', {}, [
    '四柱由 lunar-javascript 排出。解读参照《子平真诠》部分篇章，属程序推演，不据此预测具体事件。真太阳时按出生地经度和当时的均时差校正。起运按三日折一岁。数据只存在这台浏览器里。',
    h('form', { method: 'post', action: '/logout', class: 'logout' }, [
      h('button', { type: 'submit', class: 'quiet' }, '退出登录')
    ])
  ]);
}

function submitForm() {
  const error = app.querySelector('[data-error]');
  try {
    const input = readForm();
    lastChart = buildChart(input);
    lastChart.place = input.placeId === 'custom' ? `经度 ${input.longitude}°` : placeById(input.placeId).name;
    selection = defaultSelection(lastChart);
    localStorage.setItem(LAST_KEY, JSON.stringify(input));
    error.hidden = true;
    renderResult();
  } catch (err) {
    error.hidden = false;
    error.textContent = err.message || '排盘失败';
  }
}

function saveCurrent() {
  if (!lastChart) submitForm();
  if (!lastChart) return;
  const input = readForm();
  saved = [{ id: String(Date.now()), savedAt: Date.now(), input }, ...saved].slice(0, 24);
  localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
  renderSaved();
}

function renderSaved() {
  const list = app.querySelector('[data-saved]');
  list.replaceChildren();
  if (!saved.length) {
    list.append('还没有记下的盘。');
    return;
  }
  saved.forEach((item) => {
    const label = `${item.input.name || '未命名'} · ${item.input.year}-${item.input.month}-${item.input.day}`;
    list.append(h('button', { type: 'button', onclick: () => openSaved(item) }, label));
  });
}

function openSaved(item) {
  fillForm(item.input);
  syncForm();
  submitForm();
}

function renderResult() {
  const chart = lastChart;
  const root = app.querySelector('[data-result]');
  const dayun = chart.dayun[selection.dayun];
  const year = dayun.years[selection.year];
  const month = year.months[selection.month];
  const dates = solarMonthDates(year.year);
  const layers = analyzePeriods(chart.unknownHour ? chart.pillars.slice(0, 3) : chart.pillars,
    [dayun.detail, year.detail, month.detail]);
  const expanded = new Set(Array.from(root.querySelectorAll('details[open]'), (node) => node.dataset.section));
  root.replaceChildren(
    h('div', { class: 'birth-line' }, chart.pillars.map((pillar, i) => h('div', {}, [
      h('span', {}, ['出生年', '出生月', '出生日', '出生时辰'][i]),
      h('b', {}, i === 3 && chart.unknownHour ? '不详' : pillar.ganZhi)
    ]))),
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
        fact('起运（北京）', yunText(chart)),
        fact('时间校正', correctionText(chart))
      ]),
      h('div', { class: 'pillars' }, chart.pillars.map(pillarCard)),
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
      ]),
    ]),
    readingBlock(chart),
    periodsBlock(layers, dayun, year, dates, selection.month),
    h('details', { class: 'reference glossary', 'data-section': 'glossary' }, [
      h('summary', {}, '这些词是什么意思？'),
      h('dl', {}, GLOSSARY.flatMap(([word, text]) => [h('dt', {}, word), h('dd', {}, text)])),
      h('h3', {}, '十神也可以这样理解'),
      h('p', { class: 'note' }, '十神是其他字和代表你的字之间的十种关系。下面用生活里的例子帮助记忆。'),
      h('dl', {}, GODS.flatMap(([word, text]) => [h('dt', {}, word), h('dd', {}, text + '。')]))
    ]),
    h('div', { class: 'period-nav' }, [
      h('h2', {}, '换个时间看'),
      h('button', { type: 'button', class: 'quiet', onclick: () => {
        selection = defaultSelection(chart);
        renderResult();
      } }, '恢复默认')
    ]),
    luckBlock('选一个阶段', chart.dayun.map((item, index) => luckButton(
      item.startYear + '–' + item.endYear,
      item.detail ? item.ganZhi + ' · ' + item.startAge + '岁起' : '第一个十年之前',
      index === selection.dayun,
      () => { selection = { dayun: index, year: 0, month: 0 }; renderResult(); }
    ))),
    luckBlock('选一年', dayun.years.map((item, index) => luckButton(
      item.year + '年',
      item.ganZhi + ' · ' + item.age + '岁',
      index === selection.year,
      () => { selection.year = index; selection.month = 0; renderResult(); }
    ))),
    luckBlock('选一个月', year.months.map((item, index) => luckButton(
      dates[index].date + '起',
      item.name + ' · ' + item.ganZhi,
      index === selection.month,
      () => { selection.month = index; renderResult(); }
    ))),
    h('p', { class: 'note' }, '每年从立春开始。月份按节气划分，所以末尾的 1 月属于下一个公历年。'),
    h('button', { type: 'button', class: 'quiet jump', onclick: () => {
      root.querySelector('.periods').scrollIntoView({ block: 'start' });
    } }, '回到白话解读 ↑'),
    h('details', { class: 'reference', 'data-section': 'cards' }, [
      h('summary', {}, '查看所选岁运的藏干、星运与纳音'),
      h('div', { class: 'flow-cards' }, [
        flowCard('大运', dayun.detail, dayun.ganZhi),
        flowCard('流年', year.detail, year.ganZhi),
        flowCard('流月', month.detail, `${month.name} ${month.ganZhi}`)
      ])
    ]),
    h('details', { class: 'reference', 'data-section': 'terms' }, [
      h('summary', {}, '专业解释的出处和计算方法'),
      h('p', { class: 'note' }, '参照《论行运》《论支中喜忌逢运透清》《论刑冲会合解法》。流年接着大运看，流月接着流年看。遇合、冲、刑只列关系，是否合化或解冲另论。'),
      h('p', { class: 'note' }, '月令指月支。这里的用神是取格的着眼点。透出指地支所藏的同一个字出现在天干上。根气按地支是否藏有同五行的天干列示，不能据此单独判断强弱。'),
      h('p', { class: 'note' }, '五行个数把天干和藏干各计一次。星运是日主在该地支的十二长生，自坐是本柱天干在本柱地支的十二长生。'),
    ])
  );
  root.querySelectorAll('details').forEach((node) => { node.open = expanded.has(node.dataset.section); });
  // 流月列表在手机上需要横向滚动。只移动列表，不改变页面纵向位置。
  root.querySelectorAll('.luck').forEach((list) => {
    const active = list.querySelector('[aria-pressed="true"]');
    if (active) list.scrollLeft = active.getBoundingClientRect().left - list.getBoundingClientRect().left
      - (list.clientWidth - active.offsetWidth) / 2;
  });
  renderSaved();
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

function readingBlock(chart) {
  const reading = chart.reading;
  const { evidence } = reading;
  const month = chart.pillars[1].zhi;
  const review = reading.status === '待核' || chart.unknownHour;
  const result = { 成格: '符合初步成格条件', 有破: '有破格因素', 未纯: '成败条件兼见', 未成: '成格条件不足' };
  const simple = plainBirth(reading);
  const title = ['初看' + reading.pattern, review ? '成败待核' : result[reading.status]];
  return h('section', { class: 'reading' }, [
    h('h2', {}, '白话解读'),
    h('p', { class: 'note' }, '下面用生活里的例子解释这张盘。例子只帮助理解，不能用来断定会发生什么。'),
    chart.unknownHour && h('p', { class: 'caution' }, '出生时辰不详。完整排盘以正午估算，下面的解读只看出生年、月、日。'),
    h('div', { class: 'interpretation' }, [
      h('h3', {}, simple.title),
      h('p', {}, simple.text)
    ]),
    h('details', { class: 'reference', 'data-section': 'natal' }, [
      h('summary', {}, '看专业解释 · 出生盘'),
      h('h3', {}, '原局 · ' + month + '月' + chart.dayMaster + chart.dayMasterElement),
      h('div', { class: 'facts' }, [
        fact('月令藏干', reading.monthText),
        fact('透干', evidence.reveals),
        fact('日主以外的天干', evidence.stemText),
        fact('日主根气', evidence.rootText)
      ]),
      h('div', { class: 'interpretation' }, [
        h('h3', {}, title.join(' · ')),
        ...reading.reasons.map((line) => h('p', {}, line + '。'))
      ]),
      h('p', {}, reading.usefulGod ? '暂取' + reading.usefulText + '（' + reading.usage + '）' : reading.usefulText),
      h('p', { class: 'note' }, '《论用神变化》从月令看藏干与透出。《论十干得时不旺失时不弱》还要看各支根气。这里先列出取格方向，未穷尽会合与救应。'),
      reading.mixedMonth && h('p', { class: 'note' }, '《论杂气如何取用》兼看透干与会支。《论财》汪学士例以未为木库而取天干甲木，程序据此将库中五行列为候选。'),
      reading.wealth && h('p', { class: 'note' }, '《论财》分开讨论用食神与用伤官。书中用伤官化劫的例子，财不甚旺、比劫强，只透一位伤官。程序不凭十神的个数判定旺衰。')
    ])
  ]);
}

function periodsBlock(layers, dayun, year, dates, monthIndex) {
  const start = dates[monthIndex];
  const end = dates[monthIndex + 1];
  const years = dayun.startYear === dayun.endYear ? dayun.startYear + '年' : dayun.startYear + '–' + dayun.endYear + '年';
  const monthDates = (monthIndex === 11 ? '次年' : '') + start.date + '至' + (monthIndex === 10 ? '次年' : '') + end.date;
  const times = [years, year.year + '年', monthDates];
  const labels = [dayun.detail ? '这十年' : '起步阶段', '这一年', '这个月'];
  return h('section', { class: 'periods', 'aria-live': 'polite' }, [
    h('h2', {}, '这段时间有什么变化？'),
    ...layers.map((layer, i) => {
      const simple = plainPeriod(layer);
      return h('article', { class: 'period' }, [
        h('h3', {}, [labels[i], h('small', {}, times[i])]),
        h('div', {}, [
          h('strong', {}, simple.title),
          h('p', {}, simple.text),
          h('details', { 'data-section': 'layer' + i }, [
            h('summary', {}, '看专业解释 · ' + layer.ganZhi),
            h('p', {}, layer.label + ' · ' + layer.ganZhi + '。' + layer.headline + '。'),
            layer.focus ? h('p', { class: 'focus' }, layer.focus) : null,
            layer.links.length > 0 && h('p', { class: 'links' }, layer.links.join('。') + '。'),
            layer.notes.length > 0 && h('p', { class: 'note' }, layer.notes.join('。') + '。'),
            i === 2 && h('p', { class: 'note' }, '北京时间 ' + start.exact + ' 至 ' + end.exact + '。')
          ])
        ])
      ]);
    })
  ]);
}

function yunText(chart) {
  const hour = chart.yun.startHour ? `${chart.yun.startHour}小时` : '';
  return `${chart.yun.forward ? '顺行' : '逆行'}，${chart.yun.startYear}年${chart.yun.startMonth}月${chart.yun.startDay}天${hour}，${chart.yun.startText}`;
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

function luckButton(title, sub, pressed, onclick) {
  return h('button', { type: 'button', 'aria-pressed': pressed ? 'true' : 'false', onclick }, [title, h('small', {}, sub)]);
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
    sect: 2,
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
    return Array.isArray(value) ? value : [];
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

function correctionText(chart) {
  if (chart.unknownHour) return '时辰不详，按北京时间正午估算';
  if (chart.longitudeMinutes == null) return '不校正，沿用北京时间';
  const signed = (minutes) => (minutes >= 0 ? '+' : '') + minutes.toFixed(2);
  return `${chart.place}，经度差 ${signed(chart.longitudeMinutes)} 分钟，均时差 ${signed(chart.equationMinutes)} 分钟`;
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
