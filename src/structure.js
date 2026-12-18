// 只比较可核对的条件，不累计五行分数。见 docs/zhenquan.md。
import { CLASH, PAIR, completeGroups, element, hideOf, isFormation, knownPillars, roots, tenGod } from './branches.js';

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
  // 《论十干得时不旺失时不弱》点明的两例。作浅根，不改藏干或据此透清。
  if (day === '乙' && branch === '午' || day === '丁' && branch === '酉') return '阴长生浅根';
  const [first] = hideOf(branch);
  if (!roots(day, branch).length) return '';
  if (element(first) === element(day)) return '本气';
  if (BIRTH[day] === branch) return '长生';
  if (STORE[element(day)] === branch) return '墓库';
  if ('辰未戌丑'.includes(branch)) return '余气';
  return '藏根';
}

// 月支受到冲击时，同时检查冲的两端。另一个三合占用了六合的伙伴，就不能套用简单的解冲例。
export function monthConflict(branches, natalSize = branches.length, day = '') {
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
  // 《论行运》只列甲用酉官、本命巳酉、运来卯。不可将任意半合升级为成局，
  // 也不能借运来的巳去消除本命原有的卯酉冲。
  if (day === '甲' && month === '酉' && branches.slice(0, natalSize).includes('巳') &&
      branches.slice(natalSize).includes('卯')) {
    return { type: 'weakened', clues: ['本命巳酉相会'],
      text: '卯冲月令酉，甲用酉官时，本命巳酉相会，卯冲无力。' };
  }
  return { type: 'direct', clues, text: clash + '，未见六合或完整三合牵住其中一方。' };
}

// 将干支事实和对所取用神的作用分开。原局、运、年及兼透候选共用这一步。
export function tombImpact(month, usefulGod, stems) {
  if (!'辰戌丑未'.includes(month)) return null;
  const exposed = stems.find(s => s.god === usefulGod);
  if (exposed && element(exposed.gan) === '土' && ['正官', '正财', '偏财'].includes(usefulGod)) {
    return { type: 'earth', text: '所取土' + usefulGod + '已透，四库冲动不据此判破' };
  }
  if (month === '辰' && exposed?.gan === '壬' &&
      ['正官', '正财', '偏财', '正印', '偏印'].includes(usefulGod)) {
    return { type: 'water', text: '所取壬' + usefulGod + '透出，辰中水根受累' };
  }
  return { type: 'tomb', text: '四库冲动，须另辨所用之干是否受损' };
}

export function natalConflict(branches, usefulGod, stems) {
  const clash = monthConflict(branches);
  if (!['direct', 'competing'].includes(clash?.type)) return clash;
  const impact = tombImpact(branches[1], usefulGod, stems);
  if (!impact) return clash;
  return { ...clash, type: impact.type, text: branches[1] + CLASH[branches[1]] + '相冲，' + impact.text + '。' };
}

export function assessStrength(input, visible = null, addedBranches = []) {
  const pillars = knownPillars(input);
  const day = pillars[2].gan;
  const self = element(day);
  const branches = pillars.map(p => p.zhi).concat(addedBranches);
  const main = branches.map(b => hideOf(b)[0]);
  const month = branches[1];
  const monthGod = tenGod(day, main[1]);
  const shown = visible ?? pillars.flatMap((p, i) => i === 2 ? [] : [{ gan: p.gan, label: LABEL[i] + '干' }]);
  const stems = shown.map(p => tenGod(day, p.gan));
  const places = branches.flatMap((branch, i) => {
    const kind = rootKind(day, branch);
    if (!kind) return [];
    return [{ branch, position: (LABEL[i] || (i === 5 ? '流年' : addedBranches.length === 2 ? '大运' : '岁运')) + '支',
      kind, deep: kind === '本气' || kind === '长生',
      clash: branches.includes(CLASH[branch]) }];
  });
  const deep = places.filter(p => p.deep && !p.clash);
  // 地支受冲时仍列出藏干，但不把受冲的根作为判强的唯一依据。
  const stable = branches.filter(b => !branches.includes(CLASH[b]));
  const sealRoots = stable.filter(b => hideOf(b).some(g => seal(tenGod(day, g))));
  const sealBase = stable.filter(b => seal(tenGod(day, hideOf(b)[0])));
  const support = sealBase.length > 0 || (stems.some(seal) && sealRoots.length > 0);
  const exposedSeal = shown.filter(p => seal(tenGod(day, p.gan)));
  const pressure = g => officer(g) || wealth(g) || output(g);
  const pressureBranches = stable.filter(b => pressure(tenGod(day, hideOf(b)[0])));
  const pressureCount = stems.filter(pressure).length;
  const heavyDrain = pressure(monthGod) && stable.includes(month) &&
    pressureBranches.length >= 2 && pressureCount >= 2;
  const dominantDrain = pressureBranches.length >= 3 && pressureCount >= 2;
  const noVisibleHelp = stems.every(pressure);
  const abundantHelp = stems.filter(peer).length >= 2 ||
    (sealBase.length >= 2 && (stems.some(seal) || stems.some(peer)));
  const steady = places.filter(p => !p.clash);
  const evidenceFlags = { sealBase, sealRoots, support, heavyDrain, pressureBranches, pressureCount, stableRoots: steady.length,
    deepRoots: deep.length, exposedSeal: exposedSeal.map(p => p.gan) };
  const allies = stems.some(peer);
  const drained = stems.some(output) || stems.some(wealth) || stems.some(officer);
  const inSeason = peer(monthGod);
  const hiddenSource = branches.filter(b => hideOf(b).slice(1).some(g => seal(tenGod(day, g))));
  const seasonText = month + '月以' + main[1] + element(main[1]) + '为主';
  const visibleSupport = shown.filter(p => peer(tenGod(day, p.gan))).map(p => p.label + p.gan);
  const rootText = places.length ? places.map(p =>
    p.position + p.branch + '（' + p.kind + (p.clash ? '、受冲' : '') + '）').join('、')
    : (pillars.length === 4 ? '四支' : '已知三支') + '都不藏' + self;
  const evidence = [seasonText, rootText];
  if (allies) evidence.push(visibleSupport.join('、') + '与日主同类');
  if (exposedSeal.length) evidence.push(exposedSeal.map(p => p.gan).join('、') + '为印' +
    (sealRoots.length ? '，在' + [...new Set(sealRoots)].join('、') + '有根' : '，没有未受冲的根'));
  else if (sealBase.length) evidence.push([...new Set(sealBase)].join('、') + '的本气能生' + self);
  else if (main.some(g => seal(tenGod(day, g)))) evidence.push('印星所在的地支受冲');
  else if (hiddenSource.length) evidence.push('生' + self + '的' + SOURCE[self] + '只藏在' + [...new Set(hiddenSource)].join('、') + '中');
  let verdict = '强弱未定';
  let reason;
  if (pillars.length < 4) {
    reason = '缺少时柱，先看已知三柱，暂不定强弱。';
  } else if (places.length && !steady.length) {
    reason = '能帮日主的根都逢冲，要结合其他支的关系再看。';
  } else if (!places.length && !support && drained && !seal(monthGod) && !exposedSeal.length &&
      !main.some(g => seal(tenGod(day, g)))) {
    verdict = '偏弱';
    reason = allies ? seasonText + '。' + visibleSupport.join('、') + '能帮身，但地支都不藏' + self + '。'
      : '地支没有' + self + '根，天干也没有印星或同类相助。';
  } else if (!places.length && !allies && exposedSeal.length <= 1 &&
      ((heavyDrain && !sealBase.length) || (dominantDrain && sealBase.length <= 1) ||
       (noVisibleHelp && sealBase.length <= 1 && pressureBranches.length >= 2))) {
    verdict = '偏弱';
    reason = '四支都不藏' + self + '，' + seasonText + '。' +
      (exposedSeal.length ? '虽有印星，但' : '') + '天干和地支都有多处克、泄或耗身。';
  } else if (steady.length === 1 && !deep.length && noVisibleHelp &&
      pressureBranches.length >= 2 && sealBase.length <= 1) {
    verdict = '偏弱';
    reason = '只有' + steady[0].position + steady[0].branch + '留有弱根，天干没有印星或同类帮身，地支又有多处消耗。';
  } else if (steady.length === 1 && !deep.length && !support && !inSeason && drained &&
      ((!allies && !exposedSeal.length) || heavyDrain)) {
    verdict = '偏弱';
    reason = '只有' + steady[0].position + steady[0].branch + '留有未受冲的弱根。' +
      (heavyDrain ? '月令不帮身，天干也有多处消耗。' : '天干没有印星或同类帮身。');
  } else if (steady.length >= 2 && (allies || exposedSeal.length) && sealBase.length >= 2 &&
      !stems.some(officer) && !heavyDrain) {
    verdict = '偏强';
    reason = '有' + steady.map(p => p.position + p.branch).join('、') + '作根，另有多处印星相生。';
  } else if (inSeason && !allies && (!support || (stems.includes('七杀') && stems.includes('正官'))) && stems.some(officer) &&
      main.some(g => officer(tenGod(day, g))) && !stems.some(output)) {
    reason = '虽然得令，克制日主的五行也有根，不能直接判强。';
  } else if (deep.length >= 2 && !heavyDrain && (inSeason || support || allies)) {
    verdict = '偏强';
    reason = deep.map(p => p.position + p.branch).join('、') + '都有稳固的根，' +
      (inSeason ? '月令也帮身。' : support ? '又有印星相生。' : '天干也有同类帮身。');
  } else if (deep.length === 1 && abundantHelp && !stems.some(officer)) {
    verdict = '偏强';
    reason = deep[0].position + deep[0].branch + '有稳固的根，' +
      (stems.filter(peer).length >= 2 ? '另有两处以上同类帮身。' : '还有多处印星相生。');
  } else if (steady.length === 1 && deep.length && noVisibleHelp && !support &&
      pressureBranches.length >= 3 && !inSeason) {
    verdict = '偏弱';
    reason = '虽有' + deep[0].position + deep[0].branch + '作根，但其余三支和天干都在克、泄或耗身。';
  } else if (deep.length === 1 && heavyDrain && !(allies && support)) {
    reason = '有' + deep[0].position + deep[0].branch + '作根，但月令和天干都在克、泄或耗身，两边轻重仍难确定。';
  } else if (deep.length === 1 && (allies || support) &&
      ((stable.includes(month) && (inSeason || seal(monthGod))) || (allies && support))) {
    verdict = '偏强';
    reason = (inSeason ? '当月本气与日主同类' : '虽非同类当令') + '，有' +
      deep.map(p => p.position + p.branch).join('、') + '作根，' + (support ? '又有印星相生。' : '天干也有同类相助。');
  } else if (deep.length >= 2 && !heavyDrain && !stems.some(officer) &&
      pressureBranches.length <= 1 && places.length === steady.length) {
    verdict = '偏强';
    reason = deep.map(p => p.position + p.branch).join('、') + '皆有重根，未见官杀透出，不能只因失令判弱。';
  } else if (deep.length && steady.length >= 2 && (allies || support) && !heavyDrain &&
      !stems.some(officer) && pressureCount <= 1 && pressureBranches.length <= 2) {
    verdict = '偏强';
    reason = '有' + deep[0].position + deep[0].branch + '作重根，另有未受冲的根和印比相助，未见官杀透出。';
  } else if (!deep.length && steady.length <= 1 && places.length === steady.length &&
      !support && !inSeason && !seal(monthGod) && pressureCount >= 2 && pressureBranches.length >= 2) {
    verdict = '偏弱';
    reason = (steady.length ? '只留一处浅根' : '四支无根') + '，没有得根的印星生身，干支又有多处克泄。';
  } else {
    reason = steady.length ? steady.map(p => p.position + p.branch + '有根').join('、') + '。' +
      (support ? '有印星相生，但根气和消耗的轻重还难比较。' : '还要看这些根能否抵得住克泄。')
      : '地支没有' + self + '根，还要看' + SOURCE[self] + '能给' + self + '多少支持。';
  }
  return { verdict, reason, places, factors: evidenceFlags, evidence: evidence.join('，') + '。', self, day, source: SOURCE[self], month, monthGod };
}

// 格局用神指从月令取出的主线，和判断日主需要哪种扶助分开。
export function usePath(reading, strength) {
  const { usefulGod: god, evidence, subPattern } = reading;
  const stems = evidence.stems;
  const has = name => stems.some(s => s.god === name);
  const count = name => stems.filter(s => s.god === name).length;
  const hasSeal = stems.some(s => seal(s.god));
  const hasWealth = stems.some(s => wealth(s.god));
  const hasPeer = stems.some(s => peer(s.god));
  const weak = strength.verdict === '偏弱';
  const support = '先看' + strength.source + '能否生' + strength.self + '，再看' + strength.self + '有没有根。';
  const separated = (aPred, bPred) => {
    const left = stems.filter(aPred);
    const right = stems.filter(bPred);
    if (!left.length || !right.length) return false;
    return left.every(a => right.every(b => Math.abs(a.index - b.index) >= 2));
  };

  if (reading.primaryNote) return reading.primaryNote;
  if (reading.conflict && reading.conflict.type !== 'earth' &&
      (!wealth(god) || reading.conflict.type === 'competing')) return reading.conflict.text;
  if (!god) {
    if (reading.pattern === '月令会支') return reading.usefulText + '。还要对照天干，暂不改格。';
    if (['多干并透', '杂气兼透'].includes(reading.pattern)) return reading.usefulText + '同时出现，主次还不能确定。';
    if (reading.pattern === '杂气月') return '月支藏了几种五行，现有条件还不能确定取哪一种。';
    return '月支与日主同类，其他天干未见财、官、七杀或食伤可取。';
  }

  // 一、建禄格 / 月劫格（《论建禄月劫》另取外透财官杀食，单列核对）
  if (reading.pattern === '建禄格' || reading.pattern === '月劫格') {
    const subId = subPattern?.id;
    if (subId === 'lujie_guan_yin') return '禄劫用官佩印，印能护官制伤；若身强官轻，还要看财星能否助官。';
    if (subId === 'lujie_guan_cai') return '禄劫用官逢财相生，先核财官根气及是否受伤官、七杀干扰。';
    if (subId === 'lujie_guan') {
      if (has('伤官')) return '禄劫用官而见伤官，先看有无印星制伤或他干合伤护官。';
      return '禄劫另取正官，先看财印配合与官星有无根气。';
    }
    if (subId === 'lujie_cai_shishang') return '禄劫用财兼透食伤，以食伤化劫生财，不宜再露正官犯伤。';
    if (subId === 'lujie_cai') return '禄劫另取财星，月令比劫旺，须核食伤化劫或官星制劫的条件。';
    if (subId === 'lujie_sha_shi') return '禄劫用杀透食神，以食制杀，须比较杀与食神轻重，防偏印夺食。';
    if (subId === 'lujie_sha') return '禄劫另取七杀，须核有无制伏，不单凭印星透出判断成格。';
    if (subId === 'lujie_shishang') return '禄劫另取食伤泄秀，须看能否生财，并防正官相犯或印重夺食。';
  }

  // 二、阳刃格（《论阳刃》）
  if (reading.pattern === '阳刃格') {
    if (!stems.some(s => officer(s.god))) return '天干未见正官或七杀，缺少制约阳刃的条件。';
    if (has('正官') && has('七杀')) return '阳刃官杀并出，先查能否去留取清，并核印星或制伏条件。';
    if (has('正官')) {
      if (has('伤官')) return '阳刃用官而见伤官克官，先看重印能否制伤护官。';
      return '阳刃用官，先核财印能否护官，以及官星根气是否受合伤。';
    }
    if (has('伤官')) return '阳刃用杀而带伤官，须比较杀与阳刃、伤官轻重，并查印星配合。';
    return '阳刃用杀，须比较杀与阳刃轻重，兼查财印配合与制化条件。';
  }

  // 三、财格（《论财》）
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
    if (has('食神') && hasSeal) {
      const far = stems.filter(s => s.god === '食神').every(food =>
        stems.filter(s => seal(s.god)).every(resource => Math.abs(food.index - resource.index) === 3));
      return far ? '食神和印分在年、时两端，中间隔着两干，不能直接判印克食神。'
        : '食神生财，印又能克食神，要看二者是否相碍。';
    }
    if (has('正官') && !has('伤官')) return '财能生官。' + (weak ? support : '还要看官星有没有受伤。');
    if (has('食神') && !has('正官')) return '食神可以生财。' + (weak ? support :
      strength.verdict === '偏强' && hasPeer ? '日主有根，又有同类帮身，符合财用食生的主要条件。' : '还要看日主能否承担这份消耗。');
    if (has('伤官') && hasPeer) return strength.verdict === '偏强'
      ? '日主有根，另有比劫，伤官只透一位。还要看财是否偏轻。'
      : '有一位伤官和比劫，还要确认财轻、比劫强这两个条件。';
    if (hasSeal) return '财与印同时出现，先看两者是否紧贴、财能否克印。';
    if (weak) return support;
    return '按月支取财，还要看日主能否承担。';
  }

  // 四、正官格（《论正官》）
  if (god === '正官') {
    if (has('七杀')) return '正官、七杀同时出现，先看七杀能否被合住或制住以留清官星。';
    if (has('伤官')) {
      return hasSeal
        ? '伤官克官，印能制伤，先看印有没有根，且忌财星紧贴破印。'
        : '伤官克官，天干未见印星，先看有没有其他天干合住伤官或财星在后通关。';
    }
    if (hasWealth && hasSeal) {
      return separated(s => wealth(s.god), s => seal(s.god))
        ? '正官兼见财印且财印相隔，两不相碍。' + (weak ? support : '还要核日主强弱与官星轻重。')
        : '正官兼见财印且位置紧贴，先看财是否克印相碍。';
    }
    if (hasWealth) return '正官用财相生，忌伤食破官。' + (weak ? support : '还要核官星是否受合或暗伤。');
    if (hasSeal) return '正官佩印护官，伤食不甚为忌；须核印星根气及身印轻重。';
    return weak ? '官星未见财印相配。' + support : '先看有没有财星生官，或印星护官。';
  }

  // 五、印绶格（《论印绶》）
  if (seal(god)) {
    if (has('正官') && has('七杀')) return '印格官杀竞透，虽印可化生，仍须辨去留取清，且忌财星破印。';
    if (has('七杀') && (has('食神') || has('伤官'))) return '印格用杀兼透食伤，印能化杀、食伤能制杀，忌财星破印党杀或正官混杂。';
    if (has('七杀')) return '印用七杀化杀生身，忌财星破印党杀；还要核印星根气与杀印轻重。';
    if (has('正官') && (has('食神') || has('伤官'))) return '印格用官兼透食伤，先看印星能否制伤护官，及官与食伤是否相隔。';
    if (has('正官')) {
      return hasWealth
        ? '印格用官又见财星，须辨印重用财生官抑或贪财坏印。'
        : '官印相生，先核印与日主强弱，以及财星是否坏印。';
    }
    if (hasWealth) return '财能克印，先看财星有无根气、比劫能否护印，或他干能否合财存印。';
    if (has('食神') || has('伤官')) return '印格见食伤，须核日主与印星是否均旺，方能论印用食伤泄秀；不宜再见正官。';
    return weak ? support : '先看印能否生身，再看有没有官杀生印或身印两旺配食伤。';
  }

  // 六、食神格（《论食神》）
  if (god === '食神') {
    if (has('偏印') && hasWealth) return '食神遇偏印夺食，另透财星制枭护食；须核财枭先后位置与根气，不宜再见官杀。';
    if (has('七杀') && hasSeal) return '食神兼见七杀与印星，近于弃食就杀配印；须核印星有根，忌财星坏印党杀。';
    if (has('七杀') && !hasWealth) return '食神带杀而无财，以食制杀；须比较食神与七杀轻重，兼防偏印夺食。';
    if (hasWealth && has('七杀')) return '食神生财兼见七杀，财可党杀，须核制杀与泄财轻重。';
    if (hasWealth) return '食神生财，忌偏印夺食、不宜见官杀。' + (weak ? support : '还要看日主能否承担财食泄耗。');
    if (has('偏印')) return '偏印透出夺食，天干未见财星制枭，也未成弃食就杀。';
    return weak ? support : '先看能否生财或配七杀制化，再看有没有偏印夺食。';
  }

  // 七、七杀格（《论偏官》）
  if (god === '七杀') {
    if (has('正官')) return '七杀兼透正官，属官杀混杂，先核合留取清及食神、印星配合。';
    if (has('食神') && hasSeal && hasWealth) return '食神制杀而又财印并见，须核能否用财去印存食，或财反党杀。';
    if (has('食神')) {
      return (hasWealth || hasSeal)
        ? '食神制杀，另见财或印干扰，先看财是否党杀、印是否克食。'
        : '食神制杀，重在杀与食神轻重相称，忌正官混杂、财党杀及偏印夺食。' + (weak ? support : '');
    }
    if (hasSeal) {
      return hasWealth
        ? '杀用印化而又透财，须防财星坏印资杀。'
        : '杀用印化，先核印星有无根气及日主能否受印化杀，忌财乡破印。';
    }
    if (hasWealth) return '财星资杀，天干未见食神制杀或印星化杀。' + (weak ? support : '');
    return weak ? support : '先看有没有食神制杀，或印星化杀。';
  }

  // 八、伤官格（《论伤官》）
  if (god === '伤官') {
    if (has('正官')) {
      return hasSeal
        ? '伤官见官而透印星，以印制伤护官；须核印星根气及财印配置。'
        : '伤官见官，天干未见印星制伤，须另核冬金调候或合伤条件。';
    }
    if (has('七杀') && hasSeal) return '伤官兼见七杀与印星，以印制伤化杀，最忌财星破印生杀及正官混杂。';
    if (hasWealth && hasSeal) {
      return separated(s => wealth(s.god), s => seal(s.god))
        ? '伤官兼透财印且位置相隔，须辨财多带印还是印多带财。'
        : '伤官兼透财印且紧贴，先看财是否克印相碍。';
    }
    if (hasSeal) return '伤官佩印，先核印星有无根气；忌财乡坏印，行官杀反可生印。';
    if (has('七杀') && !hasWealth) return '伤官带杀而无财，以伤驾杀；须比较伤官与七杀轻重，防财星党杀。';
    if (hasWealth && has('七杀')) return '伤官生财兼见七杀，财可生杀，先核合杀或伤官能否兼制。';
    if (hasWealth) return '伤官生财，忌正官相犯。' + (weak ? support : '还要看日主强弱与财星深浅。');
    return weak ? support : '先看佩印制伤、生财泄秀，抑或带杀无财。';
  }

  return weak ? support : '按月支取用，还要看原局配合与日主强弱。';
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
  const firstRoot = kind && !branches.some(b => rootKind(day, b));
  const clash = branches.includes(CLASH[zhi]);
  const pair = branches.includes(PAIR[zhi]);
  const formations = groups.filter(g => isFormation(g) && g.branches.includes(month));
  const changes = [];
  if (firstRoot) {
    const stem = roots(day, zhi).join('、');
    changes.push(stem ? zhi + '中藏' + stem + '，' + day + element(day) + '在这里有了根'
      : day + '逢' + zhi + '，阴长生只作浅根，未作同气藏干');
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
  const beforeConflict = monthConflict(branches, natalSize, day);
  const conflict = monthConflict(after, natalSize, day);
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
