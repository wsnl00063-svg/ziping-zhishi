import { LunarUtil } from 'lunar-javascript';

export const CLASH = { 子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅', 卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳' };
export const HE = { 甲: '己', 己: '甲', 乙: '庚', 庚: '乙', 丙: '辛', 辛: '丙', 丁: '壬', 壬: '丁', 戊: '癸', 癸: '戊' };
export const PAIR = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' };
// 同一张表供原局、岁运核对、干支关系与复制文本使用。
const GROUPS = [
  ...['申子辰三合水局', '亥卯未三合木局', '寅午戌三合火局', '巳酉丑三合金局']
    .map((name) => ({ kind: '三合', branches: name.slice(0, 3), name })),
  ...['寅卯辰东方木局', '巳午未南方火局', '申酉戌西方金局', '亥子丑北方水局']
    .map((name) => ({ kind: '三会', branches: name.slice(0, 3), name: name + '（三会）' })),
  ...['寅巳申', '丑未戌'].map((branches) => ({ kind: '三刑', branches, name: branches + '三刑' }))
];
const NATAL = ['年柱', '月柱', '日柱', '时柱'];
const PERIODS = ['大运', '流年', '流月', '流日', '流时'];

export const tenGod = (day, gan) => LunarUtil.SHI_SHEN[day + gan];
export const hideOf = (zhi) => LunarUtil.ZHI_HIDE_GAN[zhi] || [];
export const element = (gan) => LunarUtil.WU_XING_GAN[gan];

// Same-element hidden stems are evidence to inspect, never a strength score.
export const roots = (gan, zhi) => hideOf(zhi).filter((stem) => element(stem) === element(gan));

function positions(items, key) {
  return items.map((item) => item.label.replace('柱', key === 'gan' ? '干' : '支') + item[key]).join('、');
}

function completeGroups(branches) {
  const seen = new Set(branches);
  return GROUPS.filter((group) => [...group.branches].every((b) => seen.has(b)));
}

export function monthMeet(branches) {
  const match = completeGroups(branches).find((group) =>
    group.kind === '三合' && group.branches.includes(branches[1]));
  return match && match.branches + match.kind;
}

function completed(previous, zhi) {
  const before = previous.map((item) => item.zhi);
  if (before.includes(zhi)) return [];
  return completeGroups([...before, zhi]).filter((group) => group.branches.includes(zhi));
}

export function natalEvidence(pillars) {
  const day = pillars[2].gan;
  const month = pillars[1].zhi;
  const stems = pillars.flatMap(({ gan }, i) => i === 2 ? [] : [{
    gan, index: i, god: tenGod(day, gan), label: NATAL[i][0] + '干'
  }]);
  const same = pillars.flatMap(({ zhi }, i) => {
    const hidden = roots(day, zhi);
    return hidden.length ? [NATAL[i][0] + '支' + zhi + '藏' + hidden.join('、')] : [];
  });
  const visible = hideOf(month).filter((gan) => stems.some((s) => s.gan === gan));
  const reveals = visible.length ? visible.map((gan) =>
    gan + '透于' + stems.filter((s) => s.gan === gan).map((s) => s.label).join('、')
  ).join('，') : month + '中藏干均未同字透出';
  return {
    stems,
    groups: completeGroups(pillars.map((p) => p.zhi)),
    same,
    reveals,
    rootText: same.length ? same.join('，') : '原局' + (pillars.length === 4 ? '四' : '已知三') + '支均不藏' + element(day),
    stemText: stems.map((s) => s.label + s.gan + s.god).join('，')
  };
}

function branchLinks(previous, gan, zhi) {
  const same = previous.filter((p) => p.zhi === zhi);
  const identical = same.filter((p) => p.gan === gan);
  const repeats = same.filter((p) => p.gan !== gan);
  const clash = previous.filter((p) => p.zhi === CLASH[zhi]);
  const pair = previous.filter((p) => p.zhi === PAIR[zhi]);
  const groups = completed(previous, zhi);
  const lines = [];
  if (identical.length) lines.push('与' + identical.map((p) => p.label).join('、') + '干支相同');
  if (repeats.length) lines.push('与' + positions(repeats, 'zhi') + '同支异干');
  if (clash.length) lines.push(zhi + '与' + positions(clash, 'zhi') + '相冲');
  if (pair.length) lines.push(zhi + '与' + positions(pair, 'zhi') + '六合');
  for (const group of groups) lines.push(group.name);
  const facts = [...lines];
  if (clash.length && (pair.length || groups.some((g) => g.kind !== '三刑'))) {
    lines.push('冲合并见，能否解冲仍要另看');
  }
  return { lines, facts, groups, clash, pair };
}

// Only the natal chart and earlier selections can be evidence for this layer.
function periodLayer(previous, current, index) {
  const day = previous[2].gan;
  const { gan, zhi, starLuck } = current;
  const god = tenGod(day, gan);
  const label = PERIODS[index];
  const sources = previous.filter((p) => hideOf(p.zhi).includes(gan));
  const seen = previous.filter((p, i) => i !== 2 && p.gan === gan);
  const matches = previous.filter((p) => p.gan === HE[gan]);
  const notes = [];
  const headlines = [];
  if (sources.includes(previous[1])) {
    const role = hideOf(previous[1].zhi)[0] === gan ? '本气' : '所藏';
    headlines.push('月令' + previous[1].zhi + role + gan + '（' + god + '）' + (seen.length ? '再透' : '透出'));
  } else {
    headlines.push(gan + god + (seen.length ? '再现' : '透出'));
  }
  if (sources.length) notes.push(positions(sources, 'zhi') + (sources.length > 1 ? '均藏' : '藏') + gan);
  if (seen.length) notes.push(positions(seen, 'gan') + '已见于天干');

  const hidden = hideOf(zhi);
  const same = roots(day, zhi);
  const newRoot = same.length > 0 && !previous.some((p) => roots(day, p.zhi).length);
  if (newRoot) {
    headlines.push(zhi + '中有' + same.join('、') + '，日主' + day + '在此得根');
  } else if (same.length) {
    notes.push(zhi + '中' + same.join('、') + '与日主同属' + element(day));
  }
  if (starLuck === '长生') notes.push(zhi + '是' + day + '的长生位');
  const resource = hidden.filter((stem) => ['偏印', '正印'].includes(tenGod(day, stem)));
  if (newRoot && resource.length) notes.push(zhi + '中还藏' + resource.map((stem) => stem + tenGod(day, stem)).join('、') + '，可生日主');
  const disclosed = previous.filter((p, i) => i !== 2 && p.gan !== day && hidden.includes(p.gan));
  if (disclosed.length) notes.push(zhi + '也藏有已透的' + positions(disclosed, 'gan'));

  // A wealth stem and a killing stem can both be visible across periods.
  const wealth = ['正财', '偏财'];
  const related = previous.filter((p, i) => {
    if (i === 2) return false;
    const other = tenGod(day, p.gan);
    return (wealth.includes(god) && other === '七杀') || (god === '七杀' && wealth.includes(other));
  });
  if (related.length) {
    const other = positions(related, 'gan');
    headlines.push(wealth.includes(god) ? '财可生' + other + '七杀' : other + '财星可生' + gan + '七杀');
  }
  const monthlyGod = tenGod(day, hideOf(previous[1].zhi)[0]);
  if (god === '七杀' && (related.length || wealth.includes(monthlyGod))) {
    const overcome = previous.filter((p, i) => i !== 2 && ['食神', '伤官'].includes(tenGod(day, p.gan)));
    if (overcome.length) {
      notes.push(positions(overcome, 'gan') + '可克' + gan + '，也可生财。财又能生杀，不能只按制杀论');
    } else {
      notes.push('见财与七杀，仍要查有无合杀或制杀的条件');
    }
  }
  if (matches.length) {
    headlines.push(gan + '与' + positions(matches, 'gan') + '有合');
    notes.push(matches.length > 1 ? '一干遇多干，不能直接断合化' : '只记五合关系，合化条件另论');
  }
  const { lines: links, facts, groups, clash, pair } = branchLinks(previous, gan, zhi);
  // 折叠区先列影响原局的变化，再列其他关系。这里只安排核对顺序，不按条数断强弱。
  const changes = [];
  if (newRoot) changes.push(zhi + '中藏' + same.join('、') + '，此前的地支都不藏' + element(day));
  const monthly = groups.filter((g) => g.kind !== '三刑' && g.branches.includes(previous[1].zhi));
  for (const g of monthly) {
    const earlier = [...g.branches].filter((b) => b !== zhi);
    const source = earlier.every((b) => previous.some((p) => NATAL.includes(p.label) && p.zhi === b))
      ? '原局已有' : '此前已有';
    changes.push(source + earlier.join('、') + '，' + label + '加上' + zhi + '，凑齐' + g.kind);
  }
  if (clash.length && pair.length) {
    changes.push(zhi + '冲' + clash[0].zhi + '，也与' + pair[0].zhi + '合，不能据此认定冲已解除');
  } else if (clash.includes(previous[1])) {
    changes.push(zhi + '冲月支' + previous[1].zhi);
  }
  const focus = changes.join('。');
  if (matches.length) facts.unshift(gan + '与' + positions(matches, 'gan') + '相合');
  if (sources.length) facts.unshift(positions(sources, 'zhi') + (sources.length > 1 ? '均藏' : '藏') + gan);
  if (headlines.length === 1 && links.length) headlines.push(links.shift());
  if (headlines.length === 1) headlines.push(zhi + '中本气为' + hidden[0] + tenGod(day, hidden[0]));
  return { label, ganZhi: gan + zhi, headline: headlines.join('，'), focus, links, notes, facts, groups };
}

export function analyzePeriods(pillars, selected) {
  const previous = pillars.map((p, i) => ({ ...p, label: NATAL[i] }));
  return selected.map((period, i) => {
    if (!period) return { label: PERIODS[i], ganZhi: '童限', headline: '尚未起运，流年直接与原局对照', links: [], notes: [], facts: [], groups: [] };
    const layer = periodLayer(previous, period, i);
    previous.push({ ...period, label: layer.label });
    return layer;
  });
}
