import { relationMap } from './relations.js';

const glossary = [
  ['天干、地支', '每柱有两个字。比如甲子，甲是天干，子是地支。下表把天干排在上面，地支排在下面。'],
  ['日主、月令', '日主是出生日的天干，是对照其他字的起点。月令是出生月的地支，是取格的起点。'],
  ['原局、岁运', '出生时排出的四柱叫原局。大运通常每十年换一步，流年指所选的那一年。看流年时要把原局和当时的大运一起看。'],
  ['用神、相神', '从月令入手，找出判断格局的关键，称为用神。帮助用神发挥作用、使格局成立的字叫相神。'],
  ['藏干、透干', '地支里含有的天干叫藏干。例如未中藏己、丁、乙，若月干又见丁，就说未中的丁透出了。这里不把日主自身算作透干。'],
  ['相冲', '两个地支相对，如子与午。还要看冲到哪一处，有没有其他字能解冲。'],
  ['五合、六合', '五合说的是天干配对，六合说的是地支配对。看到配对，还要查中间有没有阻隔、是否有多个字争合。'],
  ['合后去留', '例如大运的乙和年干庚相合，要核对庚还能不能发挥原来的作用。若庚已被牵住，就用余下的字重新核对格局。'],
  ['三合、三会', '三合如申子辰，三会如寅卯辰。这里等三个不同的地支都出现，才标出组合。'],
  ['相刑、三刑', '这里列子卯相刑，以及寅巳申、丑未戌三支齐全的三刑。三刑不能当作三合成局。'],
  ['同支、重见', '同支表示地支相同、天干不同。重见表示一整柱的两个字都相同。']
];

export function markedPair(h, value, index) {
  if (value.length !== 2 || value === '童限') return value;
  return ['gan', 'zhi'].map((part, i) => h('i', { 'data-position': index + '-' + part }, value[i]));
}

export function relationPanel(h, chart, layers) {
  const { positions, sections } = relationMap(chart.pillars, layers);
  let pinned = null;
  function show(button) {
    const targets = button?.dataset.targets.split(' ') || [];
    const root = panel.closest('[data-result]');
    if (!root) return;
    for (const el of root.querySelectorAll('[data-position]')) {
      if (targets.includes(el.dataset.position)) el.dataset.hit = button.dataset.tint;
      else delete el.dataset.hit;
    }
  }
  function pin(button) {
    pinned?.setAttribute('aria-pressed', 'false');
    pinned = button === pinned ? null : button;
    pinned?.setAttribute('aria-pressed', 'true');
    show(pinned);
  }
  function control({ kind, text, targets }) {
    const tint = ({ 五合: '合', 六合: '合', 三合: '合', 三会: '合', 相冲: '冲', 相刑: '刑', 三刑: '刑' })[kind] || '藏';
    const btn = h('button', {
      type: 'button', class: 'quiet relation-link', 'aria-pressed': 'false',
      'data-targets': targets.join(' '), 'data-tint': tint, onclick: () => pin(btn)
    }, [h('b', {}, kind), h('span', {}, text)]);
    btn.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(btn); });
    btn.addEventListener('pointerleave', () => show(pinned));
    btn.addEventListener('focus', () => show(btn));
    btn.addEventListener('blur', () => show(pinned));
    return btn;
  }
  const panel = h('details', { class: 'reference relations', 'data-section': 'relations' }, [
    h('summary', {}, '查看干支关系'),
    chart.unknownHour && h('p', { class: 'note' }, '时辰不详，以下不计出生时柱。'),
    h('p', { class: 'note' }, '点一条关系，查看对应的字。再点一次取消。这里只列字面关系，不能据此单独判断吉凶。'),
    h('details', { class: 'relation-help', 'data-section': 'glossary' }, [
      h('summary', {}, '干支术语白话速查'),
      h('dl', { class: 'reading-rows' }, glossary.map(([word, meaning]) =>
        h('div', {}, [h('dt', {}, word), h('dd', {}, meaning)])))
    ]),
    h('div', { class: 'relation-strip' }, positions.map(p => h('div', {}, [
      h('small', {}, p.label), ...markedPair(h, p.gan + p.zhi, p.index)
    ]))),
    ...sections.map(({ label, items }) => h('div', { class: 'relation' }, [
      h('strong', {}, label),
      h('div', { class: 'relation-links' }, items.length ? items.map(control) : '未见新增关系')
    ]))
  ]);
  panel.addEventListener('toggle', () => { if (!panel.open) pin(null); });
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') pin(null); });
  return panel;
}
