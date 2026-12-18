import { CLASH, HE, PAIR, completeGroups, element, hideOf, isFormation, knownPillars, roots, tenGod } from './branches.js';
import { periodChange, rootKind } from './structure.js';

export { CLASH, HE, PAIR, element, hideOf, roots, tenGod };

const NATAL = ['年柱', '月柱', '日柱', '时柱'];
const PERIODS = ['大运', '流年', '流月', '流日', '流时'];

function positions(items, key) {
  return items.map((item) => item.label.replace('柱', key === 'gan' ? '干' : '支') + item[key]).join('、');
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

export function natalEvidence(input, visible = null) {
  const pillars = knownPillars(input);
  const day = pillars[2].gan;
  const month = pillars[1].zhi;
  const stems = visible ?? pillars.flatMap(({ gan }, i) => i === 2 ? [] : [{
    gan, index: i, god: tenGod(day, gan), label: NATAL[i][0] + '干'
  }]);
  const same = pillars.flatMap(({ zhi }, i) => {
    const hidden = roots(day, zhi);
    return hidden.length ? [NATAL[i][0] + '支' + zhi + '藏' + hidden.join('、')] : [];
  });
  const shallow = pillars.flatMap(({ zhi }, i) => rootKind(day, zhi) === '阴长生浅根'
    ? [NATAL[i][0] + '支' + zhi + '为阴长生浅根'] : []);
  const revealed = hideOf(month).filter((gan) => stems.some((s) => s.gan === gan));
  const reveals = revealed.length ? revealed.map((gan) =>
    gan + '透于' + stems.filter((s) => s.gan === gan).map((s) => s.label).join('、')
  ).join('，') : month + '中藏干均未同字透出';
  return {
    stems,
    groups: completeGroups(pillars.map((p) => p.zhi)),
    same,
    reveals,
    rootText: same.length || shallow.length ? [...same, ...shallow].join('，') :
      '原局' + (pillars.length === 4 ? '四' : '已知三') + '支均不藏' + element(day),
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
  if (clash.length && (pair.length || groups.some(isFormation))) {
    lines.push('冲合并见，能否解冲仍要另看');
  }
  return { lines, facts, groups };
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
  const { lines: links, facts, groups } = branchLinks(previous, gan, zhi);
  const change = periodChange(previous, current, label, groups);
  const newRoot = change.firstRoot;
  if (newRoot) {
    headlines.push(same.length ? zhi + '中有' + same.join('、') + '，日主' + day + '在此得根'
      : '日主' + day + '逢' + zhi + '，按阴长生取浅根');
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
  if (matches.length) facts.unshift(gan + '与' + positions(matches, 'gan') + '相合');
  if (sources.length) facts.unshift(positions(sources, 'zhi') + (sources.length > 1 ? '均藏' : '藏') + gan);
  if (headlines.length === 1 && links.length) headlines.push(links.shift());
  if (headlines.length === 1) headlines.push(zhi + '中本气为' + hidden[0] + tenGod(day, hidden[0]));
  return { label, ganZhi: gan + zhi, headline: headlines.join('，'), focus: change.focus, change, links, notes, facts, groups };
}

export function analyzePeriods(pillars, selected) {
  const previous = knownPillars(pillars).map((p, i) => ({ ...p, label: NATAL[i] }));
  return selected.map((period, i) => {
    if (!period) return { label: PERIODS[i], ganZhi: '童限', headline: '尚未起运，流年直接与原局对照', links: [], notes: [], facts: [], groups: [] };
    const layer = periodLayer(previous, period, i);
    previous.push({ ...period, label: layer.label });
    return layer;
  });
}

// 字位由柱序和干支确定。缺时、童限留空位，不能把后面的流年挪到大运上。
export function relationMap(input, layers) {
  const positions = knownPillars(input).map(({ gan, zhi }, index) =>
    ({ gan, zhi, index, label: NATAL[index] }));
  const natal = { label: '原局', items: [] };
  const sections = [natal];
  const stem = p => p.label.replace('柱', '干') + p.gan;
  const branch = p => p.label.replace('柱', '支') + p.zhi;
  const g = p => p.index + '-gan';
  const z = p => p.index + '-zhi';
  function pairs(items, a, previous) {
    for (const b of previous) {
      if (HE[a.gan] === b.gan) {
        items.push({ kind: '五合', text: stem(a) + '与' + stem(b), targets: [g(a), g(b)] });
      }
      const kind = CLASH[a.zhi] === b.zhi ? '相冲' : PAIR[a.zhi] === b.zhi ? '六合' :
        ['子卯', '卯子'].includes(a.zhi + b.zhi) ? '相刑' : '';
      if (kind) items.push({ kind, text: branch(a) + '与' + branch(b), targets: [z(a), z(b)] });
      if (a.zhi === b.zhi) {
        const same = a.gan === b.gan;
        items.push({ kind: same ? '重见' : '同支',
          text: same ? a.label + '与' + b.label + '同为' + a.gan + a.zhi : branch(a) + '与' + branch(b) + '异干',
          targets: same ? [g(a), z(a), g(b), z(b)] : [z(a), z(b)] });
      }
    }
  }
  function reveals(items, a, sources) {
    if (a.index === 2) return;
    for (const b of sources) {
      if (hideOf(b.zhi).includes(a.gan)) {
        items.push({ kind: '透干', text: branch(b) + '中所藏的' + a.gan + '见于' +
          a.label.replace('柱', '干'), targets: [z(b), g(a)] });
      }
    }
  }
  function addGroups(items, groups) {
    for (const group of groups) {
      const members = positions.filter(p => group.branches.includes(p.zhi));
      items.push({ kind: group.kind, text: group.name + ' · ' + members.map(branch).join('、'),
        targets: members.map(z) });
    }
  }
  addGroups(natal.items, completeGroups(positions.map(p => p.zhi)));
  positions.forEach((a, i) => pairs(natal.items, a, positions.slice(0, i)));
  for (const a of positions) reveals(natal.items, a, positions);
  layers.forEach(({ label, ganZhi, groups }, i) => {
    if (ganZhi === '童限') return;
    const a = { index: i + 4, label, gan: ganZhi[0], zhi: ganZhi[1] };
    const items = [];
    pairs(items, a, positions);
    reveals(items, a, positions);
    positions.push(a);
    // 只取该层首次补齐的组合，后面的流月、流日、流时不倒填。
    addGroups(items, groups);
    sections.push({ label: label + ' · ' + ganZhi, items });
  });
  return { positions, sections };
}
