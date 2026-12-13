// 只比较可核对的条件，不累计五行分数。见 docs/zhenquan.md。
import { CLASH, PAIR, completeGroups, element, hideOf, roots, tenGod } from './branches.js';

const BIRTH = { 甲: '亥', 丙: '寅', 戊: '寅', 庚: '巳', 壬: '申' };
const STORE = { 木: '未', 火: '戌', 金: '丑', 水: '辰' };
const SOURCE = { 木: '水', 火: '木', 土: '火', 金: '土', 水: '金' };
const LABEL = ['年', '月', '日', '时'];
const peer = (god) => ['比肩', '劫财'].includes(god);
const seal = (god) => ['正印', '偏印'].includes(god);
const wealth = (god) => ['正财', '偏财'].includes(god);
const officer = (god) => ['正官', '七杀'].includes(god);
const output = (god) => ['食神', '伤官'].includes(god);

export function rootKind(day, branch) {
  const [first] = hideOf(branch);
  if (!roots(day, branch).length) return '';
  if (element(first) === element(day)) return '本气';
  if (BIRTH[day] === branch) return '长生';
  if (STORE[element(day)] === branch) return '墓库';
  if ('辰未戌丑'.includes(branch)) return '余气';
  return '藏根';
}

// 月支受到冲击时，同时检查冲的两端。另一个三合占用了六合的伙伴，就不能套用简单的解冲例。
export function monthConflict(branches, natalSize = branches.length) {
  const month = branches[1];
  const opposite = CLASH[month];
  if (!branches.includes(opposite)) return null;
  const groups = completeGroups(branches).filter(g => g.kind === '三合');
  const pairs = [month, opposite].filter(b => branches.includes(PAIR[b]));
  const involved = groups.filter(g => g.branches.includes(month) || g.branches.includes(opposite));
  const clues = [...pairs.map(b => b + PAIR[b] + '六合'), ...involved.map(g => g.name)];
  const clash = month + opposite + '相冲';
  const repeated = [month, opposite, ...pairs.map(b => PAIR[b])].some(b =>
    branches.filter(other => other === b).length > 1);
  if (repeated) return { type: 'mixed', clues, text: clash + '，涉及的地支有重复，不能按一对一处理。' };
  for (const b of pairs) {
    const other = PAIR[b];
    const competing = groups.find(g => g.branches.includes(other) && !g.branches.includes(b));
    if (competing) return {
      type: 'competing', clues, group: competing.name,
      text: other + '既与' + b + '合，又参与' + competing.name + '，' + clash + '仍要保留。'
    };
  }
  // 保留《论刑冲会合解法》卯日冲酉月、子时刑卯的相对位置。
  if (natalSize === 4 && month === '酉' && branches[2] === '卯' && branches[3] === '子' && !clues.length) return {
    type: 'mixed', clues, text: '日支卯冲月支酉，时支子又与卯相刑。两种关系牵涉同一个卯，暂不单凭卯酉冲判破格。'
  };
  if (clues.length) return {
    type: 'relief', clues,
    text: clash + '，另有' + clues.join('、') + '，有缓解的条件，暂不单凭这次冲判破格。'
  };
  return { type: 'direct', clues, text: clash + '，未见六合或完整三合牵住其中一方。' };
}

export function assessStrength(pillars) {
  const day = pillars[2].gan;
  const self = element(day);
  const branches = pillars.map(p => p.zhi);
  const main = branches.map(b => hideOf(b)[0]);
  const month = branches[1];
  const monthGod = tenGod(day, main[1]);
  const stems = pillars.filter((_, i) => i !== 2).map(p => tenGod(day, p.gan));
  const places = branches.flatMap((branch, i) => {
    const kind = rootKind(day, branch);
    if (!kind) return [];
    return [{ branch, position: LABEL[i] + '支', kind, deep: kind === '本气' || kind === '长生',
      clash: branches.includes(CLASH[branch]) }];
  });
  const deep = places.filter(p => p.deep && !p.clash);
  const support = stems.some(seal) || main.some(g => seal(tenGod(day, g)));
  const allies = stems.some(peer);
  const drained = stems.some(output) || stems.some(wealth) || stems.some(officer);
  const inSeason = peer(monthGod);
  const hiddenSource = branches.filter(b => hideOf(b).slice(1).some(g => seal(tenGod(day, g))));
  const seasonText = month + '月以' + main[1] + element(main[1]) + '为主';
  const visibleSupport = pillars.flatMap((p, i) => i !== 2 && peer(tenGod(day, p.gan)) ? [LABEL[i] + '干' + p.gan] : []);
  const rootText = places.length ? places.map(p =>
    p.position + p.branch + '（' + p.kind + (p.clash ? '、受冲' : '') + '）').join('、')
    : (pillars.length === 4 ? '四支' : '已知三支') + '都不藏' + self;
  const evidence = [seasonText, rootText];
  if (allies) evidence.push(visibleSupport.join('、') + '与日主同类');
  if (support) evidence.push('天干或地支本气有' + SOURCE[self] + '生' + self);
  else if (hiddenSource.length) evidence.push('生' + self + '的' + SOURCE[self] + '只藏在' + [...new Set(hiddenSource)].join('、') + '中');
  let verdict = '强弱未定';
  let reason;
  if (pillars.length < 4) {
    reason = '缺少时柱，先看已知三柱，暂不定强弱。';
  } else if (!places.length && !support && drained && !seal(monthGod)) {
    verdict = '偏弱';
    reason = allies ? seasonText + '。' + visibleSupport.join('、') + '能帮身，但地支都不藏' + self + '。'
      : '地支没有' + self + '根，天干也没有印星或同类相助。';
  } else if (places.length && places.every(p => p.clash)) {
    reason = '能帮日主的根都逢冲，要结合其他支的关系再看。';
  } else if (places.length && !deep.length && !support && !allies && !inSeason && drained) {
    verdict = '偏弱';
    reason = '虽有根，但缺少稳固的本气根或阳干长生根，天干也缺少帮扶。';
  } else if (inSeason && !allies && (!support || (stems.includes('七杀') && stems.includes('正官'))) && stems.some(officer) &&
      main.some(g => officer(tenGod(day, g))) && !stems.some(output)) {
    reason = '虽然得令，克制日主的五行也有根，不能直接判强。';
  } else if (deep.length && (allies || support) && (deep.length > 1 || inSeason || seal(monthGod) || (allies && support))) {
    verdict = '偏强';
    reason = (inSeason ? '当月本气与日主同类' : '虽非同类当令') + '，有' +
      deep.map(p => p.position + p.branch).join('、') + '作根，' + (support ? '又有印星相生。' : '天干也有同类相助。');
  } else {
    reason = places.length ? rootText + '可以帮身，单凭这一点还不能定强弱。'
      : '地支没有' + self + '根，还要看' + SOURCE[self] + '能给' + self + '多少支持。';
  }
  return { verdict, reason, places, evidence: evidence.join('，') + '。', self, day, source: SOURCE[self], monthGod };
}

// 格局用神指从月令取出的主线，和判断日主需要哪种扶助分开。
export function usePath(reading, strength) {
  const { usefulGod: god, evidence } = reading;
  const stems = evidence.stems;
  const has = name => stems.some(s => s.god === name);
  const count = name => stems.filter(s => s.god === name).length;
  const weak = strength.verdict === '偏弱';
  const support = '先看' + strength.source + '能否生' + strength.self + '，再看' + strength.self + '有没有根。';
  if (reading.primaryNote) return reading.primaryNote;
  if (reading.conflict && (!wealth(god) || reading.conflict.type === 'competing')) return reading.conflict.text;
  if (!god) {
    if (reading.pattern === '月令会支') return reading.usefulText + '。还要对照天干，暂不改格。';
    if (['多干并透', '杂气兼透'].includes(reading.pattern)) return reading.usefulText + '同时出现，主次还不能确定。';
    if (reading.pattern === '杂气月') return '月支藏了几种五行，现有条件还不能确定取哪一种。';
    return '月支与日主同类，其他天干没有明确的财、官、七杀或食神可取。';
  }
  if (reading.pattern === '阳刃格') {
    if (!stems.some(s => officer(s.god))) return '天干未见正官或七杀，缺少制约阳刃的条件。';
    return has('伤官') ? '官杀可以制刃，伤官却会克制官星，需要再看印星。' : '先看官杀能否制刃，再看财印怎样配合。';
  }
  if (wealth(god)) {
    if (has('七杀')) {
      const path = has('食神') ? '食神能制杀，也会生财，财又能生杀。' : '财能生杀，先查七杀有无制约。';
      return path + (weak ? support : '还要看日主能否承担。');
    }
    if (count('伤官') > 1) {
      const hurt = stems.filter(s => s.god === '伤官');
      const material = element(hurt[0].gan);
      const asset = Object.keys(SOURCE).find(k => SOURCE[k] === material);
      return hurt.map(s => s.label + s.gan).join('、') + '都属' + material + '，' + material + '又生' + asset + '。' +
        (weak ? '财星有来源，日主更需要' + strength.source + '和' + strength.self + '的支持。' : '伤官不止一处，不能直接照搬一位伤官化劫的例子。');
    }
    if (has('食神') && stems.some(s => seal(s.god))) {
      const separated = stems.filter(s => s.god === '食神').every(food =>
        stems.filter(s => seal(s.god)).every(resource => Math.abs(food.index - resource.index) === 3));
      return separated ? '食神和印分在年、时两端，中间隔着两干，不能直接判印克食神。'
        : '食神生财，印又能克食神，要看二者是否相碍。';
    }
    if (has('正官') && !has('伤官')) return '财能生官。' + (weak ? support : '还要看官星有没有受伤。');
    if (has('食神') && !has('正官')) return '食神可以生财。' + (weak ? support :
      strength.verdict === '偏强' && stems.some(s => peer(s.god)) ? '日主有根，又有同类帮身，符合财用食生的主要条件。' : '还要看日主能否承担这份消耗。');
    if (has('伤官') && stems.some(s => peer(s.god))) return strength.verdict === '偏强'
      ? '日主有根，另有比劫，伤官只透一位。还要看财是否偏轻。'
      : '有一位伤官和比劫，还要确认财轻、比劫强这两个条件。';
    if (stems.some(s => seal(s.god))) return '财与印同时出现，先看两者是否紧贴、财能否克印。';
    if (weak) return support;
  }
  if (god === '正官' && has('七杀')) return '正官、七杀同时出现，先看七杀能否被合住或制住。';
  if (god === '正官' && has('伤官')) return stems.some(s => seal(s.god))
    ? '伤官克官，印能制伤，先看印有没有根。' : '伤官克官，先看有没有其他天干合住伤官。';
  if (god === '七杀' && has('食神')) return '食神制杀，先看财是否生杀、印是否克食。';
  if (seal(god) && stems.some(s => wealth(s.god))) return '财能克印，先看比劫能否护印。';
  if (weak) return support;
  if (god === '正官') return '先看有没有财星生官，或印星护官。';
  if (god === '七杀') return '先看有没有食神制杀，或印星化杀。';
  if (output(god)) return '先看能否生财，再看有没有印星克制' + god + '。';
  if (seal(god)) return '先看印能否生身，再看有没有官杀生印。';
  return '按月支取财，还要看日主能否承担。';
}

// 《论用神变化》明确论及的并透组合。限定日干、月支与透干集合，不类推到其他同类格局。
const CHOICES = [
  ['辛寅', '甲丙', '甲', '正官', '寅中甲木和丙火都透出，先取甲木正财，丙火正官为辅。'],
  ['癸寅', '甲丙', '甲', '正财', '甲木伤官和丙火正财同透，仍以伤官为主，兼看生财。'],
  ['乙申', '壬戊', '庚', '正印', '申中壬水和戊土同透，戊土生庚金，先看正官，兼看正印。'],
  ['丙申', '壬戊', '庚', '食神制杀', '壬水七杀和戊土食神同透，戊能制壬并生庚，保留偏财格来看。']
];

export function primaryChoice(day, month, qi, direct) {
  const match = CHOICES.find(([key, exposed]) => key === day + month && direct.length === exposed.length &&
    direct.every(item => exposed.includes(item.gan)));
  if (!match) return null;
  const [, , main, secondary, note] = match;
  return { chosen: qi.find(item => item.gan === main), secondary, note };
}

// 当前层只读原局及已经经过的上层。上层证据不会被后来选中的日期改写。
export function periodChange(previous, current, label, groups) {
  const day = previous[2].gan;
  const month = previous[1].zhi;
  const { gan, zhi } = current;
  const branches = previous.map(p => p.zhi);
  const after = [...branches, zhi];
  const fromMonth = hideOf(month).includes(gan);
  const wasVisible = previous.some((p, i) => i !== 2 && p.gan === gan);
  const kind = rootKind(day, zhi);
  const firstRoot = kind && !branches.some(b => roots(day, b).length);
  const clash = branches.includes(CLASH[zhi]);
  const pair = branches.includes(PAIR[zhi]);
  const formations = groups.filter(g => g.kind !== '三刑' && g.branches.includes(month));
  const changes = [];
  if (firstRoot) {
    const stem = roots(day, zhi).join('、');
    changes.push(zhi + '中藏' + stem + '，' + day + element(day) + '在这里有了根');
  }
  for (const group of formations) {
    const earlier = [...group.branches].filter(b => b !== zhi);
    const natal = earlier.every(b => previous.some(p => p.label.endsWith('柱') && p.zhi === b));
    const center = hideOf(group.branches[1])[0];
    const role = tenGod(day, center);
    const type = wealth(role) ? '财星' : peer(role) ? '同类' : seal(role) ? '印星' : officer(role) ? '官杀' : '食伤';
    changes.push((natal ? '原局已有' : '此前已有') + earlier.join('、') + '，' + label + '加上' + zhi +
      '，凑齐' + group.kind + '。' + element(center) + '是' + day + element(day) + '的' + type);
    const bound = earlier.find(b => branches.includes(PAIR[b]) && !group.branches.includes(PAIR[b]));
    if (bound) {
      const partner = previous.find(p => p.zhi === PAIR[bound]);
      changes.push(bound + '还与' + partner.label.replace('柱', '支') + partner.zhi + '合，不能只看' + group.kind);
    }
  }
  const natalSize = previous.filter(p => p.label.endsWith('柱')).length;
  const beforeConflict = monthConflict(branches, natalSize);
  const conflict = monthConflict(after, natalSize);
  if (conflict && conflict.text !== beforeConflict?.text) {
    const priorGroup = conflict.group && !groups.some(g => g.name === conflict.group);
    changes.push((priorGroup ? conflict.text.replace(conflict.group, '之前的三合') : conflict.text).slice(0, -1));
  } else if (clash && pair) {
    changes.push(zhi + '冲' + CLASH[zhi] + '，也与' + PAIR[zhi] + '合，不能直接当作解冲');
  } else if (clash && !branches.includes(zhi) && (firstRoot || roots(day, CLASH[zhi]).length)) {
    changes.push(zhi + '与' + CLASH[zhi] + '相冲，这处根也受冲');
  }
  const penalty = groups.find(g => g.kind === '三刑');
  if (penalty) changes.push('同时出现' + penalty.name);
  const god = tenGod(day, gan);
  const visible = previous.filter((_, i) => i !== 2).map(p => tenGod(day, p.gan));
  if (firstRoot && officer(god)) {
    changes.push(gan + element(gan) + '又克' + day + element(day) + '，仍不能判强');
  } else if (fromMonth && !wasVisible) {
    if (god === '伤官' && visible.includes('正官')) {
      changes.push(month + '中藏的' + gan + '透出，伤官与先前的正官同时出现，先看印能否制伤');
    } else if (god === '七杀' && visible.includes('正官')) {
      changes.push(month + '中藏的' + gan + '透出，正官与七杀并见，不能只按正官看');
    } else {
      changes.push(month + '中藏的' + gan + '在' + label + '出现，对日主是' + god);
    }
  }
  if (!changes.length && !wasVisible && seal(god) && roots(gan, zhi).length) {
    changes.push(gan + element(gan) + '在' + zhi + '有根，能生' + day + element(day));
  }
  return { focus: changes.join('。'), fromMonth, wasVisible, firstRoot: Boolean(firstRoot), kind,
    conflictType: conflict?.type || '' };
}

// 页面和复制文本共用这一段。流日、流时只进入下方干支对照。
export function readingRows(reading, layers) {
  const { day, self, verdict, reason } = reading.strength;
  const heading = verdict === '强弱未定' ? '强弱未定' : day + self + verdict;
  const rows = [
    { title: heading, body: reason },
    { title: reading.pattern, body: reading.path }
  ];
  for (const layer of layers.slice(0, 3)) {
    if (layer.focus) rows.push({ title: layer.label + ' · ' + layer.ganZhi, body: layer.focus + '。' });
  }
  return rows;
}
