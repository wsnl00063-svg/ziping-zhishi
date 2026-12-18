import { CLASH, HE, PAIR, element, hideOf, tenGod } from './branches.js';
import { GROUP, GOOD, BAD, compareRoots } from './luck-stems.js';
import { rootKind } from './structure.js';
import { unavailable, stemTransition } from './luck-state.js';

// 四库同气只作候选，保留与同字透清的区别。不能把运中见字倒写到原局。
const store = { 辰: '壬', 戌: '丙', 丑: '庚', 未: '甲' };

export function monthOptions(pillars, r, parent, layer) {
  const day = pillars[2].gan;
  const month = pillars[1].zhi;
  const hidden = hideOf(month);
  const exposed = r.evidence.stems;
  const active = new Set(hidden.filter(g => exposed.some(s => s.gan === g)));
  const periods = [parent?.held?.length ? null : parent, layer].filter(Boolean).map(l => l.ganZhi[0]);
  let chapter = '论用神纯杂';
  let source = '月令所见的';
  if (r.pattern === '杂气月') {
    for (const g of periods) if (hidden.includes(g)) active.add(g);
    chapter = '论支中喜忌逢运透清';
    source = '运中透清的';
    const other = store[month];
    if (!active.size && periods.includes(other) && '财官印'.includes(GROUP[tenGod(day, other)]) &&
        !periods.includes(HE[other]) && !exposed.some(s => s.gan === HE[other])) {
      active.add(other);
      chapter = '论杂气如何取用';
      source = month + '库同气的' + other + '（非同字透清）所见的';
    }
  } else if (r.pattern === '月令会支') {
    const group = r.evidence.groups.find(g => g.kind === '三合' && g.branches.includes(month));
    if (!group) return null;
    const main = hideOf(group.branches[1])[0];
    const shown = exposed.filter(s => element(s.gan) === element(main));
    const revealed = periods.filter(g => element(g) === element(main));
    if (shown.length) shown.forEach(s => active.add(s.gan));
    else if (revealed.length) revealed.forEach(g => active.add(g));
    else if (['财','印'].includes(GROUP[tenGod(day, main)])) active.add(main);
    else return null;
    chapter = '论用神变化';
    source = '会支所见的';
  } else if (r.pattern === '杂气兼透') chapter = '论杂气如何取用';
  else if (r.pattern === '多干并透') {
    for (const g of active) if (['比肩','劫财'].includes(tenGod(day, g))) active.delete(g);
  } else return null;
  const gods = [...new Set([...active].map(g => tenGod(day, g)))];
  if (!gods.length) return null;
  // 纯杂说明的是彼此能否相用，不直接对应某一年的方向。
  let relation = '';
  if (gods.length === 2) {
    const pair = gods.map(g => GROUP[g]).sort().join('');
    relation = ({
      官财: '财生官', 印官: '官生印', 财食: '食神生财', 杀食: '食神制杀',
      伤财: '伤官生财', 伤官: '官伤相克', 印财: '财印相碍', 官杀: '官杀去留'
    })[pair] || '';
  }
  return { gods, chapter, source, relation };
}

// 兼用不等于将两个取运篇混作一篇。只取同一配合确实新增的生、制、救、伤。
// 月令未定时不以藏干补明干，不靠本气强定主次。另一取法有反证时交回逐支复核。
export function combinedDuty(pillars, r, layer, scope, parent, profile) {
  if (!scope || scope.gods.length !== 2 || layer.groups.some(g => g.kind !== '三会') ||
      layer.ganZhi[1] === CLASH[pillars[1].zhi] || r.reversals.length) return null;
  const state = stemTransition(r, layer, parent);
  if (!state.after || state.priorUncertain) return null;
  const { before, after, target, incoming } = state;
  const roles = scope.gods.map(g => GROUP[g]);
  const both = keys => [...keys].every(k => roles.includes(k) && before.has(k));
  const has = before.has;
  const role = GROUP[incoming.god];
  const day = profile.byStem[r.strength.day];
  const strong = r.strength.verdict === '偏强';
  const weak = r.strength.verdict === '偏弱';
  const lead = scope.gods.join('与') + '兼看，';
  const hit = (tone, reason, chapter, actor = null) => ({
    tone, conditional: true, reason: lead + reason,
    chapters: [...new Set(['论用神纯杂', scope.chapter, chapter])],
    source: actor ? 'branch' : 'stem', targets: actor ? [actor.gan] : [incoming.gan, ...(target ? [target.gan] : [])],
    held: target ? [target.index] : []
  });
  if (target) {
    if (target.index === 4 || after.has(GROUP[target.god])) return null;
    const text = incoming.gan + '合住' + target.label + target.gan + target.god + '，';
    const lost = why => hit(BAD, text + why, '论十干配合性情');
    const save = why => hit(GOOD, text + why, '论用神成败救应');
    const held = GROUP[target.god];
    if (both('财官') && !has('伤杀食') && held === '官') return lost('财所生的官受合');
    if (both('官印') && !has('杀财') && held === '官') return lost('官印相生失去官星');
    if (both('伤财') && held === '财' && !has('杀官印')) return lost('伤官所生的财受合');
    if (both('官伤') && held === '伤' && !has('杀财印')) return save('合伤存官');
    if (both('食杀') && held === '食' && !has('财印官伤')) return lost('杀失食神制伏');
    if (both('财杀') && held === '杀' && !has('官印食伤')) return save('合杀存财');
    if (both('印财') && held === '财' && role === '比' && !has('官杀劫') && weak && !profile.印.heavy) {
      return save('身轻印不重，合财而存印');
    }
    return null;
  }
  const stem = incoming.gan + incoming.god;
  if (both('食财') && !has('杀官印伤')) {
    // 戊生申月庚壬并透。两篇对杀运取法有别，不能由相生直接推出遇杀是吉。
    if ('比劫'.includes(role) && weak && profile.财.deep && profile.食.deep) {
      return hit(GOOD, stem + '帮身，承接有根的财食', '论财取运');
    }
    if ('财食'.includes(role) && strong && ['财','食'].every(k => compareRoots(day, profile[k]) === '左重')) {
      return hit(GOOD, '身重财食轻，' + stem + '助财食相生', '论食神取运');
    }
    if (role === '印' && incoming.god === '偏印' && profile.财.light) {
      return hit(BAD, '财轻难以制枭，' + stem + '夺食', '论用神成败救应');
    }
  }
  if (both('财官') && !has('印食伤杀')) {
    if (role === '官') return hit(BAD, '正官已透，' + stem + '再来重官', '论正官取运');
    if (role === '印') return hit(GOOD, stem + '护官兼生身，财官原有相生', '论正官取运');
    if (role === '财' && strong && profile.官.light && !profile.财.heavy && !has('劫')) {
      return hit(GOOD, '官轻身旺，' + stem + '可助官', '论正官取运');
    }
  }
  if (both('食杀') && !has('财官印伤')) {
    const relation = compareRoots(profile.杀, profile.食);
    if (role === '食' && relation === '左重') return hit(GOOD, '杀重食轻，' + stem + '助食制杀', '论偏官取运');
    if (role === '财' && relation === '左重') return hit(BAD, '杀已重，' + stem + '反泄食助杀', '论食神取运');
    if (role === '官') return hit(BAD, stem + '与原杀相混', '论偏官取运');
  }
  if (both('伤官') && !has('杀财印') && role === '伤') {
    return hit(BAD, stem + '再伤官，未见财印解救', '论用神成败救应');
  }
  if (both('伤财') && !has('官杀印') && strong && profile.财.light && role === '财') {
    return hit(GOOD, '身强财浅，' + stem + '承接伤官所生', '论伤官取运');
  }
  if (both('印财') && !has('官劫杀食伤') && !strong && compareRoots(profile.财, profile.印) === '左重') {
    if (role === '劫') return hit(GOOD, stem + '制财以护轻印', '论用神成败救应');
    if (role === '财') return hit(BAD, '财根已较重，' + stem + '又克印', '论印绶');
  }
  if (both('印官') && !has('财杀伤食') && role === '印' && weak && !profile.印.heavy) {
    return hit(GOOD, '原官生印，身轻而得' + stem + '生助', '论行运');
  }
  if (both('官杀') && !has('食伤印财') && role === '财' && profile.杀.deep) {
    return hit(BAD, '官杀同透未清，' + stem + '资杀', '论用神成败救应');
  }
  if (both('财杀') && !has('官食伤印') && role === '食' && strong) {
    return hit(GOOD, stem + '制杀兼生财', '论用神成败救应');
  }
  if (both('财杀') && !has('官食伤印') && '财杀'.includes(role) && profile.杀.deep) {
    return hit(BAD, '原财已生杀，' + stem + '再助无制之杀', '论用神成败救应');
  }
  // 支根只能帮助确有此职的明干。不能直接把支的本气视为透出。
  const zhi = layer.ganZhi[1];
  if (pillars.some(p => p.zhi === CLASH[zhi]) || parent?.ganZhi[1] === CLASH[zhi]) return null;
  const rooted = k => before.of(k).find(s => ['本气','长生'].includes(rootKind(s.gan, zhi)));
  const officer = rooted('官');
  if (officer && (both('财官') || both('官印')) && !weak && !has('杀食伤') &&
      !'官杀食伤'.includes(role) && !profile.官.heavy) {
    return hit(GOOD, zhi + '为' + officer.gan + '正官植根，助原有相生', '论行运', officer);
  }
  return null;
}

// 《论行运成格变格》《论杂气如何取用》先查新增的透干、会支是否补全原例。
// 一干首次透出或三合首次补齐才触发，不把原有的成格复制给以后每一年。
export function monthlyChange(pillars, r, layer, parent) {
  const day = pillars[2].gan;
  const month = pillars[1].zhi;
  if (!store[month] || r.conflict || layer.ganZhi[1] === CLASH[month] ||
      parent?.ganZhi[1] === CLASH[month] || r.evidence.stems.some(s => unavailable(r, s))) return null;
  const state = stemTransition(r, layer, parent);
  if (!state.after || state.contacts.length || parent && !state.priorFree) return null;
  const { before, after, incoming } = state;
  const forms = layer.groups.filter(g => g.kind === '三合');
  const old = [...r.evidence.groups, ...(parent?.groups || [])].filter(g => g.kind === '三合');
  const joins = name => forms.length === 1 && forms[0].kind === '三合' && forms[0].branches === name;
  const present = name => old.some(g => g.branches === name);
  const first = roles => roles.includes(GROUP[incoming.god]) && !before.has(GROUP[incoming.god]);
  const has = g => after.stems.some(s => s.gan === g);
  const sign = (tone, reason, chapter = '论杂气如何取用') => ({
    tone, reason, chapters: [chapter], conditional: true,
    source: forms.length ? 'branch' : 'stem', targets: [incoming.gan]
  });
  if (day === '乙' && month === '辰' && !forms.length && present('申子辰') &&
      first('印') && !after.has('财')) {
    return sign(GOOD, '乙日辰月，申子辰印局已全，' + incoming.gan + '印新透，补成原来未透的印格', '论行运成格变格');
  }
  if (day === '甲' && month === '辰' && joins('申子辰') && has('癸') && !after.has('财杀')) {
    return sign(GOOD, '甲日辰月，癸印透出又会申子辰，透干会支相成');
  }
  if (day === '甲' && month === '丑' && has('己') && !after.has('劫杀伤食') &&
      (joins('巳酉丑') || !forms.length && first('财官') && (has('辛') || present('巳酉丑')))) {
    return sign(GOOD, '甲日丑月，己财生官，' + (has('辛') ? '辛官已透' : '巳酉丑会官'));
  }
  if (day === '壬' && month === '未' && has('己') && !after.has('印财杀') &&
      (joins('亥卯未') || !forms.length && first('官') && present('亥卯未'))) {
    return sign(BAD, '壬日未月，己官与亥卯未伤官局相背，未见制伤之印');
  }
  if (forms.length || !hideOf(month).includes(incoming.gan) || !first('官财印杀食伤')) return null;
  const partner = before.stems.filter(s => hideOf(month).includes(s.gan) && !'比劫'.includes(GROUP[s.god]));
  if (partner.length !== 1) return null;
  const pair = [GROUP[partner[0].god], GROUP[incoming.god]];
  const both = keys => [...keys].every(k => pair.includes(k));
  const lead = partner[0].label + partner[0].gan + partner[0].god + '与新透的' + incoming.gan + incoming.god + '兼用，';
  const pure = (tone, why) => sign(tone, lead + why, '论用神纯杂');
  if (both('财官') && !after.has('杀伤食劫')) return pure(GOOD, '财官相生');
  if (both('官印') && !after.has('杀伤财食')) return sign(GOOD, lead + '官印相生');
  if (both('食财') && !after.has('官杀印')) return pure(GOOD, '食神生财');
  if (both('食杀') && !after.has('官财印伤') && r.strength.verdict !== '偏弱') return pure(GOOD, '食神制杀');
  if (both('官伤') && !after.has('财印杀')) return pure(BAD, '官伤相克，未见制护');
  return null;
}

// 同一取用得地与另换用神分开。三会本身不作原文的三合，不靠三会取吉凶。
export function keepsMonth(pillars, r, layer, parent, state) {
  const month = pillars[1].zhi;
  const group = layer.groups[0];
  if (layer.groups.length !== 1 || group.kind !== '三合' || !group.branches.includes(month) ||
      !state.after || state.contacts.length || r.conflict || r.reversals.length || r.phaseGod.warnings.length ||
      !r.usefulGod || r.mixedMonth || parent?.ganZhi[1] === CLASH[month]) return false;
  const main = hideOf(month)[0];
  if (tenGod(pillars[2].gan, main) !== r.usefulGod ||
      element(main) !== element(hideOf(group.branches[1])[0])) return false;
  const same = state.before.stems.filter(s => element(s.gan) === element(main));
  if (!same.length || same.some(s => s.god !== r.usefulGod)) return false;
  const all = [...pillars.map(p => p.zhi), parent?.ganZhi[1], layer.ganZhi[1]];
  return ![...group.branches].some(z => all.includes(CLASH[z]) || all.includes(PAIR[z]));
}

// 无法单定主格时，仅看当层新补出的、正文明确点出的共同配合。
// 比如官伤同透，运来印能制伤。原局早已存在的财官相生不算本年新增。
export function jointUse(pillars, r, layer, scope, parent) {
  const [gan, zhi] = layer.ganZhi;
  const god = tenGod(pillars[2].gan, gan);
  const role = GROUP[god];
  const stems = r.evidence.stems;
  if (layer.groups.some(g => g.kind !== '三会') || zhi === CLASH[pillars[1].zhi] || HE[gan] === parent?.ganZhi[0]) return null;
  const state = stemTransition(r, layer, parent);
  const positions = state.before.stems;
  const has = key => positions.some(s => GROUP[s.god] === key);
  const any = keys => [...keys].some(has);
  const includes = key => scope?.gods.some(g => GROUP[g] === key);
  const hit = (tone, why, chapter = '论用神成败救应') => ({
    tone, reason: '只就本层配合看，' + gan + god + '出现，' + why, chapters: [chapter],
    conditional: true, held: state.target && state.after ? [state.target.index] : []
  });
  const targets = stems.filter(s => s.gan === HE[gan]);
  if (targets.length) {
    // 尚未决定主格时，合住一方也可以补上禄劫所缺的取清条件。
    if (targets.length !== 1 || stems.some(s => s.gan === gan) || parent?.ganZhi[0] === gan ||
        !state.after || stems.some(s => unavailable(r, s)) || !['建禄格','月劫格'].includes(r.pattern)) return null;
    const bound = GROUP[targets[0].god];
    if (bound === '杀' && has('财') && !has('官')) return hit(GOOD, '财杀并透，合杀存财', '论建禄月劫');
    if (bound === '杀' && has('官')) return hit(GOOD, '官杀并透，合杀留官', '论建禄月劫');
    if (bound === '官' && has('杀') && has('食')) return hit(GOOD, '合官留杀，原有食神可制杀', '论建禄月劫');
    return null;
  }
  if (['建禄格','月劫格'].includes(r.pattern) && !r.conflict &&
      !state.priorUncertain && !stems.some(s => unavailable(r, s))) {
    if (has('财') && has('杀') && !any('食伤官印') && '财杀'.includes(role)) {
      return hit(BAD, '财杀同透而未见合制，' + (role === '财' ? '财再生杀' : '七杀再透'), '论建禄月劫');
    }
    if (has('官') && has('杀') && !any('食伤') && role === '官') {
      return hit(BAD, '官杀并出仍未取清，正官再透', '论建禄月劫取运');
    }
    if (!any('财官杀印食伤') && '食伤'.includes(role) && r.strength.verdict === '偏强' &&
        (r.strength.self === '木' && '寅卯'.includes(pillars[1].zhi) ||
         r.strength.self === '金' && '申酉'.includes(pillars[1].zhi))) {
      return hit(GOOD, '禄劫身旺，无财官，春木或秋金得食伤泄秀', '论建禄月劫');
    }
    if (role === '财' && any('食伤') && !any('财官杀印') && state.priorFree) {
      return hit(GOOD, '运中食伤已透，来财得生，补足禄劫用财的配合', '论建禄月劫');
    }
    if (role === '印' && has('杀') && !any('官财食伤印')) {
      return hit(BAD, '禄劫见杀印，缺财官和制伏', '论用神成败救应');
    }
  }
  if (has(role)) return null;
  if (['建禄格', '月劫格'].includes(r.pattern)) {
    if (has('官') && has('杀') && !any('伤食') && !r.conflict) {
      if (role === '食' && !any('印财')) return hit(GOOD, '禄劫官杀并出，新见食神制杀留官', '论建禄月劫取运');
      if (role === '财' && !has('劫')) return hit(BAD, '禄劫官杀并出，财再生官杀而未见合制', '论建禄月劫取运');
    }
    if (!any('财官杀') && has('食') && role === '杀' && !any('印伤')) {
      return hit(GOOD, '禄劫新透七杀，原有食神制伏', '论建禄月劫');
    }
    if (has('杀') && !any('官食伤印') && role === '财') {
      return hit(BAD, '禄劫透杀而未制，来财又生杀', '论用神成败救应');
    }
    if (has('财') && has('杀') && !any('官印伤食') && role === '食') {
      return hit(GOOD, '禄劫财杀并透，食神制杀兼生财', '论建禄月劫');
    }
    if (!any('官杀财食伤') && has('印')) {
      if (role === '官') return hit(GOOD, '禄劫新透官，已有印相护');
      if (role === '杀') return hit(BAD, '禄劫见杀印，无财官，未见制伏');
    }
  }
  if (!scope) return null;
  if (includes('伤') && includes('财') && has('伤') && has('财') && !any('官印杀') &&
      role === '杀') return hit(BAD, '伤官生财又见七杀，所生之财转助杀', '论用神成败救应');
  if (includes('食') && includes('财') && has('食') && has('财') && !any('官印伤杀') && role === '印' &&
      god === '偏印' && !has('劫')) return hit(BAD, '财用食生，枭印来夺食', '论财取运');
  if (includes('伤') && includes('印') && has('伤') && has('印') && !any('官财杀劫') &&
      role === '财' && r.strength.verdict === '偏弱') return hit(BAD, '身轻赖印制伤，财来克印', '论伤官取运');
  if (includes('官') && includes('伤') && has('官') && has('伤') && !any('财杀') && role === '印') {
    return hit(GOOD, '原来官伤并透，新印可以制伤护官');
  }
  if (includes('财') && includes('印') && has('财') && has('印') && role === '官' && !any('食伤杀')) {
    return hit(GOOD, '财印之间有官承接，财生官而官生印', '论用神纯杂');
  }
  if (includes('财') && includes('官') && has('财') && has('官') && !any('印食伤杀')) {
    if (role === '伤' || role === '杀') return hit(BAD, '财官本相生，' + (role === '伤' ? '伤官来克官' : '七杀混官'), '论财取运');
    if (role === '印' && r.strength.verdict === '偏弱') return hit(GOOD, '财官相生，身轻得印扶助', '论行运');
  }
  if (includes('食') && includes('财') && has('食') && has('财') && role === '官') {
    return hit(BAD, '财食相生又遇官，食官相碍', '论财取运');
  }
  if (includes('食') && includes('杀') && has('食') && has('杀') && !has('财') && god === '偏印') {
    return hit(BAD, '食神制杀又见枭印，食神受制', '论行运');
  }
  if (includes('印') && includes('官') && has('印') && has('官') && !any('财食伤杀')) {
    if (role === '杀') return hit(BAD, '官印原相生，七杀又透，原官失清', '论印绶');
    if (role === '伤') return hit(GOOD, '官有印护，印能制来伤', '论行运');
  }
  if (includes('杀') && includes('印') && has('印') && has('杀') && !any('财官食伤')) {
    if (role === '财') return hit(BAD, '财来坏印助杀，破坏杀印相生', '论印绶取运');
    if (role === '官') return hit(BAD, '印已用杀，运来正官，官杀混杂', '论行运');
  }
  if (includes('官') && includes('伤') && has('官') && has('伤') && !any('财杀印') && role === '财') {
    return hit(GOOD, '官伤同透，后来之财可以解伤生官（按先后类推）', '论生克先后分吉凶');
  }
  if (r.pattern !== '杂气月' || scope.gods.length !== 1 || !includes(role)) return null;
  // 四库在岁运第一次透清时，检查本命中已有的承接之字。
  if (role === '官' && any('财印') && !any('杀伤食') && !r.conflict) return hit(GOOD, '月令透官，原有财印可以相辅', '论杂气如何取用');
  if (role === '官' && has('伤') && !any('财印')) return hit(BAD, '月令透官，但原有伤官克官，缺少财印解救');
  if (role === '财' && has('杀') && !any('印伤食')) return hit(BAD, '月令透财，财转助未受制的杀');
  if (role === '财' && has('官') && !any('伤食杀') && r.strength.verdict === '偏强') return hit(GOOD, '财透而生原有之官，身强可任', '论财');
  if (role === '印' && has('官') && !any('财杀')) return hit(GOOD, '月令透印，原有正官生印');
  if (role === '食' && has('财') && !any('杀印官')) return hit(GOOD, '月令食神透清，原财得生');
  if (role === '杀' && has('食') && !any('印官财') && r.strength.verdict === '偏强') return hit(GOOD, '月令透杀，身强有食神制伏');
  return null;
}
