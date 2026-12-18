import { judgeRemaining } from './zhenquan.js';
import { GROUP, GOOD, BAD, rootProfile, stemSignal } from './luck-stems.js';
import { bindingType } from './luck-state.js';
import { HE, roots } from './branches.js';

// 只在同一组五合内分配位置。原局相隔受阻的两干不能重新凑成紧贴，
// 运年也没有假想的年月时位置。每个位置最多参与一次，所有可行留法都要核对。
const name = s => s.label + s.gan;
const positionKey = list => list.map(s => s.index).sort().join(',');
const excluded = (stems, pair) => stems.filter(s => !pair.includes(s.index));
function placements(r, state) {
  const { contacts, rivals, incoming, before, target, after } = state;
  if (target && after) return [{ pairs: [[incoming, target]], left: after.stems }];
  const family = [...contacts, ...rivals, incoming];
  const rest = before.stems.filter(s => !family.some(t => t.index === s.index));
  const possible = (a, b) => a.index >= 4 || b.index >= 4 || r.combines.some(c =>
    ['adjacent','spaced'].includes(c.type) && c.indices.includes(a.index) && c.indices.includes(b.index));
  const choices = new Map();
  function match(available, pairs) {
    let more = false;
    for (const a of available.filter(s => s.gan === incoming.gan)) {
      for (const b of available.filter(s => s.gan === HE[incoming.gan])) {
        if (!possible(a, b)) continue;
        more = true;
        match(excluded(available, [a.index, b.index]), [...pairs, [a, b]]);
      }
    }
    if (!more) {
      const left = [...rest, ...available];
      // 两种配法即使留下同一组干，也可能对运干有不同的牵制，故保留配对。
      const key = pairs.map(pair => positionKey(pair)).sort().join('|');
      choices.set(key, { pairs, left });
    }
  }
  match(family, []);
  return [...choices.values()];
}

// 格局成败与相神要同时核查。只比较同一项实际生克的成立与解除，
// 不给成格、未纯、有破等状态排序，亦不以取用变更本身推断吉凶。
function conditions(r, branches) {
  const { stems } = r.evidence;
  const id = r.subPattern?.id;
  const kind = GROUP[r.usefulGod];
  const of = roles => stems.filter(s => roles.includes(GROUP[s.god]));
  const has = roles => of(roles).length > 0;
  const rooted = roles => of(roles).some(s => branches.some(b => roots(s.gan, b).length));
  const strong = r.strength.verdict === '偏强';
  const weak = r.strength.verdict === '偏弱';
  const wealth = has('财'), officer = has('官'), kill = has('杀'), seal = has('印');
  const food = has('食'), hurt = has('伤'), output = food || hurt;
  const owl = stems.some(s => s.god === '偏印');
  const lu = ['建禄格','月劫格'].includes(r.pattern);
  const links = new Map();
  const link = (text, tone, roles, chapter) => {
    const actors = of(roles);
    if (actors.length) links.set(text, { text, tone, actors, chapter });
  };
  const aid = (text, roles, chapter = '论相神紧要') => link(text, GOOD, roles, chapter);
  const harm = (text, roles, chapter = '论用神成败救应') => link(text, BAD, roles, chapter);
  if (!id || !r.usefulGod || r.phaseGod.warnings.length) return links;
  if (r.pattern === '阳刃格') {
    if (officer !== kill && !output) aid(officer ? '官制刃' : '杀制刃', '官杀', '论阳刃');
    if (!officer && !kill && wealth) harm('刃见财而无制', '财', '论阳刃');
    return links;
  }
  if (kind === '官' || kind === '杀') {
    if (kind === '官' && kill && !food && !hurt) harm('七杀混官', '杀', '论正官取运');
    if (kind === '杀' && officer && !hurt) harm('正官混杀', '官', '论偏官取运');
  }
  if (kind === '官' && !kill) {
    if (hurt && !wealth && !seal) harm('伤官克官', '伤');
    if (hurt && !wealth && seal) aid('印制伤护官', '印');
    if (!output && !seal && wealth) aid('财生官', '财', '论正官取运');
    if (!output && seal && !wealth) aid('印护官', '印', '论正官取运');
    if (hurt && seal && wealth && r.reversals.some(x => x.type === 'cheng_to_bai')) {
      harm('财损制伤之印', '财', '论用神因成得败因败得成');
    }
    if (officer && !output && !r.conflict) aid('所用正官明透', '官', '论正官取运');
  }
  if (kind === '财' || r.usefulGod === '财星') {
    if (officer && kill && !output && !seal) harm('财格官杀相混', '官', '论财取运');
    if (officer && food && !kill && !seal && !hurt) harm('财生官而食神碍官', '食', '论四吉神能破格');
    if (kill && !officer) {
      if (food && !seal) aid('食神制杀生财', '食');
      if (!output && !seal) harm('财生无制之杀', '杀', '论财');
    }
    if (!kill && officer && !output && !weak) aid('财旺生官', '官', '论财');
    if (officer && hurt && !kill && !seal && !wealth) harm('伤官克官', '伤');
    if (wealth && food && !officer && !kill && !seal && !weak) aid('明财承食神之生', '财', '论财');
    if (officer && hurt && seal && !kill && rooted('印')) aid('印制伤护官', '印');
    if (!officer && !kill && !seal && output && has('比劫') && !weak) {
      aid('食伤化劫生财', '食伤', lu ? '论建禄月劫' : '论用神成败救应');
    }
    if (food && strong && !officer && !kill && !seal) aid('食神生财', '食', '论财');
    if (seal && weak && rooted('印') && !officer && !output && !kill) aid('佩印生身', '印', '论财取运');
  }
  if (kind === '印' && id !== 'yin_use_cai') {
    if (wealth && !officer && !has('劫') && rooted('财') && !strong) harm('明财克印', '财');
    if (wealth && !officer && has('劫') && !strong) aid('劫财护印', '劫', '论用神成败救应');
    if (wealth && kill && !officer) harm('财又转生七杀', '财杀', '论用神因成得败因败得成');
    if (officer && !kill && !output) aid('官印相生', '官', '论印绶');
    if (kill && !officer && !wealth && (weak || !r.strength.factors.sealBase.length)) aid('杀生印', '杀', '论印绶');
    if (kill && output && !officer && !wealth && !hurt && rooted('食')) {
      aid('食制杀而杀生印', '食杀', '论印绶');
    }
    if (strong && output && !wealth && !officer && !kill && r.strength.factors.sealRoots.length) {
      aid('食伤泄秀', '食伤', '论印绶');
    }
    if (seal && !strong && !output && !has('劫') && (wealth || kill || officer) && rooted('印')) {
      aid('明印承接生身', '印', '论印绶');
    }
  }
  if (kind === '食' && !lu && id !== 'shi_summer') {
    if (owl && !wealth && !kill && !strong) harm('枭印夺食', '印');
    if (wealth && owl && !kill) aid('财制枭护食', '财');
    if (wealth && !seal && !officer && !kill) aid('食神生财', '财食', '论食神');
    if (food && !seal && !officer && !weak && !hurt && !kill) aid('所用食神明透', '食', '论十干配合性情');
    if (kill && !wealth && !seal && !officer) aid('食神制杀', '食', '论食神');
    if (wealth && kill && !seal && !officer) harm('食神生财转而党杀', '财杀', '论用神因成得败因败得成');
    if (wealth && officer && !seal && !kill && !hurt) harm('食神生财遇官', '官', '论食神取运');
  }
  if (kind === '伤' && !lu) {
    if (officer && !seal && !wealth && !kill && r.strength.self !== '金') harm('伤官见官', '官', '论伤官');
    if (seal && !wealth && !kill && rooted('印') && !strong) aid('佩印制伤', '印', '论伤官');
    if (seal && officer && !wealth && !kill && rooted('印')) aid('印制伤护官', '印');
    if (wealth && !seal && !officer && !kill && !weak) aid('伤官生财', '财', '论伤官');
    if (wealth && strong && hurt && !food && !seal && !officer && !kill && has('比劫')) {
      aid('伤官化劫生财', '伤', '论四凶神能成格');
    }
    if (wealth && kill && !seal && !officer) harm('伤官生财转而党杀', '财杀', '论用神因成得败因败得成');
  }
  if (kind === '杀' && !officer) {
    if (food && !seal && !wealth) aid('食神制杀', '食', '论偏官取运');
    if (food && seal && !wealth && id !== 'sha_food_seal') harm('印夺食护杀', '印', '论偏官取运');
    if (seal && !output && !wealth && !lu && rooted('印')) aid('印化杀生身', '印', '论偏官');
    if (wealth && !output && !seal && !lu && rooted('杀') && !strong) harm('财助无制之杀', '财', '论偏官');
    if (kill && !output && !seal && weak && rooted('杀')) harm('无制明杀攻身', '杀', '论十干配合性情');
  }
  return links;
}

function snapshot(r, branches) {
  const facts = conditions(r, branches);
  const roles = r.phaseGod.candidates.filter(c => !c.boundBy.length);
  const data = {
    visible: r.evidence.stems.map(s => name(s) + s.god), pattern: r.pattern, use: r.usefulGod,
    branch: r.subPattern?.label || '', status: r.status, strength: r.strength.verdict,
    helpers: roles.map(s => name(s) + s.role),
    breaks: [...r.breaks], saves: [...r.saves], reversals: r.reversals.map(x => x.type),
    links: [...facts.keys()]
  };
  return { r, facts, data };
}

const sign = x => x === GOOD ? BAD : GOOD;
const sameUse = (a, b) => a.usefulGod && a.pattern === b.pattern && a.usefulGod === b.usefulGod;
function difference(before, after) {
  const minus = (a, b) => a.filter(x => !b.includes(x));
  return {
    lost: minus(before.links, after.links), gained: minus(after.links, before.links),
    removedBreaks: minus(before.breaks, after.breaks), addedBreaks: minus(after.breaks, before.breaks),
    lostSaves: minus(before.saves, after.saves), newSaves: minus(after.saves, before.saves),
    lostHelpers: minus(before.helpers, after.helpers), newHelpers: minus(after.helpers, before.helpers)
  };
}

// 只认有具体承担者的变化。相神换人、一个名称换写、同职仍在，不算原有救应全失。
function compare(before, after, change) {
  const from = before.r, to = after.r;
  // 换格时，先后两格须分别有成立和受破的证据。只改变格名、透清或藏透都不够。
  const shifted = !sameUse(from, to);
  const gained = from.status === '有破' && to.status === '成格';
  const broken = from.status === '成格' && to.status === '有破';
  if (shifted && (!from.usefulGod || !to.usefulGod || !gained && !broken ||
      !change.lost.length || !change.gained.length || from.conflict || to.conflict)) return [];
  const missing = (a, b) => a.r.evidence.stems.filter(s => !b.r.evidence.stems.some(t => t.index === s.index));
  const gone = missing(before, after), added = missing(after, before);
  const hits = [];
  const consider = (fact, actors, other, lost) => {
    const touched = fact.actors.filter(s => actors.some(t => t.index === s.index));
    if (!touched.length) return;
    const remains = other.r.evidence.stems.some(s => touched.some(t => GROUP[t.god] === GROUP[s.god]));
    if (remains) return;
    const tone = lost ? sign(fact.tone) : fact.tone;
    const what = lost ? (tone === GOOD ? '解除' : '失去') : '新增';
    hits.push({ tone, link: fact.text, reason: what + '“' + fact.text + '”的作用', chapter: fact.chapter });
  };
  for (const k of change.lost) consider(before.facts.get(k), gone, after, true);
  for (const k of change.gained) consider(after.facts.get(k), added, before, false);
  // 如相神去后伤官仍在，制伤一项虽由有变无，原伤并非新透。
  // 把同一制护关系的两端合看，不能将两项相反的作用都解释为救应。
  const effects = [
    ...change.lost.map(k => sign(before.facts.get(k).tone)),
    ...change.gained.map(k => after.facts.get(k).tone)
  ];
  if (new Set(effects).size > 1) return [];
  if (shifted && effects[0] !== (gained ? GOOD : BAD)) return [];
  return hits;
}

// 再核来干若能独立作用是否会损及一项实际存在的配合。合住闲干本身没有方向。
// 只有原有用相仍在、未损另一项救应、来忌明确而且确被一对一牵制时才取救应。
function intercept(before, free, after, state, change, profile) {
  const { target, incoming } = state;
  if (!target || !state.after || target.index === 4 || !sameUse(before.r, after.r) ||
      !sameUse(free.r, after.r) || change.lost.length || change.gained.length ||
      change.addedBreaks.length || change.lostHelpers.length ||
      target.god === before.r.usefulGod || before.r.strength.verdict === '偏弱' ||
      before.r.strength.verdict !== after.r.strength.verdict) return null;
  const threat = [...free.facts.values()].filter(x => x.tone === BAD && !before.facts.has(x.text) &&
    x.actors.some(s => s.index === incoming.index));
  if (threat.length !== 1 || [...free.facts.values()].some(x => x.tone === GOOD &&
      x.actors.some(s => s.index === incoming.index) && !after.facts.has(x.text))) return null;
  const kept = [...after.facts.values()].find(x => x.tone === GOOD && before.facts.has(x.text));
  if (!kept || stemSignal(before.r, incoming.god, profile)?.tone !== BAD) return null;
  return { tone: GOOD, reason: '若来干独立作用会有“' + threat[0].text + '”，受合后仍保留“' +
    kept.text + '”', chapter: threat[0].chapter };
}

// 将受合的那一位暂放回，查取运专条与合前真实的制护、合后留下的对象能否互证。
// 不能把「若来为忌」直接倒推成「合去就吉」。同类尚在、已有反转或功能相抵时不取。
function checkReturn(before, after, state, change, profile) {
  const { target, incoming } = state;
  const r = after.r;
  if (!state.after || !target || !sameUse(before.r, r) || !r.subPattern || !before.r.subPattern ||
      change.lost.length || change.gained.length || r.reversals.length || before.r.reversals.length ||
      state.after.has(GROUP[target.god]) || r.phaseGod.warnings.length) return null;
  const role = GROUP[target.god];
  const rule = stemSignal(r, target.god, profile);
  if (!rule || ![GOOD,BAD].includes(rule.tone)) return null;
  const helper = before.r.phaseGod.candidates.find(s => s.index === target.index &&
    s.rescueTarget == null && !s.boundBy.length);
  const { has } = state.after;
  const id = r.subPattern.id;
  const prove = (why, chapter = rule.chapter) => ({ tone: sign(rule.tone), reason: why, chapter });
  if (rule.tone === GOOD) {
    if (!helper || change.removedBreaks.length || change.newSaves.length ||
        r.phaseGod.candidates.some(c => c.role === helper.role)) return null;
    if (role === '印' && has('官') && !has('财杀印') && id === 'shang_guan' && r.status === '有破' &&
        incoming.god !== '伤官') return prove('合前赖印护官，合后伤官见官而未见制护', '论相神紧要');
    if (role === '杀' && has('食伤') && !has('官财') && id === 'yin_shishang' &&
        before.r.subPattern.id === 'yin_sha_shishang' && r.strength.verdict !== '偏弱') {
      return prove('印用杀兼食伤，杀被合后只余食伤，原有制杀生印的配合失去', '论印绶');
    }
    if (role === '印' && has('官') && !has('杀伤食劫比') && id === 'cai_guan' &&
        r.strength.verdict === '偏弱' && profile.官.deep) return prove('财生官而身轻，合印后原有助身之相失用', '论行运');
    if (role === '劫' && has('财') && !has('官杀比') && id === 'yin_cai' &&
        r.status === '有破' && r.strength.verdict !== '偏强') return prove('合劫后原财仍在，护印的救应已失', '论用神成败救应');
    return null;
  }
  if (helper || change.lostSaves.length || change.addedBreaks.length || r.status === '有破') return null;
  if (role === '财' && has('食') && !has('官伤印') &&
      ['sha_shizhi','shi_daisha','lujie_sha_shi'].includes(id) && profile.杀.deep && !profile.食.heavy) {
    return prove('原财泄食而助杀，合财后食神仍有制杀之用', '论偏官取运');
  }
  if (role === '印' && has('食伤') && !has('财官杀') && id === 'lujie_shishang' &&
      r.strength.verdict === '偏强' && !profile.食.heavy && !profile.伤.heavy) {
    return prove('禄劫用食伤，牵制泄秀的印受合，原食伤仍在', '论建禄月劫取运');
  }
  if (role === '食' && has('财') && !has('伤杀印') && id === 'guan_cai') {
    return prove('所取财官相生，合去食神后财官仍在，解除食神碍官', '论四吉神能破格');
  }
  return null;
}

// 先合后又见同字。若不论留哪一位，余下明干都恰等于来干能作用时的组合，
// 则仅对新增的那一职查取运专条。不得指认合主，也不撤销先前既有的救应。
function retainedDuty(pillars, parent, state, before, free, choices, read) {
  const { incoming, contacts, rivals } = state;
  if (!state.contested || contacts.length !== 1 || rivals.length !== 1 || choices.length !== 2 ||
      !sameUse(before.r, free.r) || !before.r.subPattern || before.r.conflict || free.r.conflict ||
      state.before.has(GROUP[incoming.god]) || state.before.has(GROUP[contacts[0].god]) ||
      parent?.judgment.pending || state.priorSupported) return null;
  const key = s => s.map(t => t.gan).sort().join('');
  const same = choices.every(({ left }) => {
    const next = read(left);
    return key(left) === key(free.r.evidence.stems) &&
      next.r.subPattern?.id === free.r.subPattern?.id && next.r.status === free.r.status &&
      next.r.strength.verdict === free.r.strength.verdict && !next.r.phaseGod.warnings.length &&
      !next.r.reversals.length && !next.r.sequence?.direction;
  });
  if (!same) return null;
  const gone = [0,1,3].filter(i => !state.before.stems.some(s => s.index === i));
  const profile = rootProfile(pillars, parent?.ganZhi[1], state.priorFree ? state.prior.gan : null, gone);
  const rule = stemSignal(before.r, incoming.god, profile);
  if (!rule || ![before.r.subPattern.chapter,'论行运','论用神成败救应','论相神紧要'].includes(rule.chapter)) return null;
  if (rule.tone === GOOD && (free.r.status === '有破' || free.data.breaks.some(b => !before.data.breaks.includes(b))) ||
      rule.tone === BAD && (free.r.status === '成格' || free.data.saves.some(s => !before.data.saves.includes(s)))) return null;
  return { tone: rule.tone, chapter: rule.chapter, reason: '仍见一位' + incoming.gan + incoming.god +
    '，按“' + before.r.subPattern.label + '”复核，' + rule.reason };
}

function shortView(d) {
  const label = d.branch && d.branch !== d.pattern ? d.pattern + '（' + d.branch + '）' : d.pattern;
  return label + '，' + d.status + (d.use ? '，取' + d.use : '，取用待核');
}
function describeChange(c) {
  const lines = [];
  if (c.lost.length) lines.push('不再见' + c.lost.join('、'));
  if (c.gained.length) lines.push('新见' + c.gained.join('、'));
  if (!lines.length && c.lostSaves.length) lines.push('原有救应不再见' + c.lostSaves.join('、'));
  if (!lines.length && c.newSaves.length) lines.push('新见救应' + c.newSaves.join('、'));
  if (!lines.length && c.lostHelpers.length) lines.push('原相神候选不再见' + c.lostHelpers.join('、'));
  if (!lines.length && c.newHelpers.length) lines.push('相神候选新增' + c.newHelpers.join('、'));
  if (!lines.length && c.removedBreaks.length) lines.push('原有破格条件减少' + c.removedBreaks.join('、'));
  if (!lines.length && c.addedBreaks.length) lines.push('破格条件新增' + c.addedBreaks.join('、'));
  return lines.join('，');
}

// 同一批地支同时用于合前、合后。支上新增的冲、合、会局仍由 periodVerdict 单独归因。
// 前态不含来干，另查来干可自由作用的假设，不能把假想的损害当作已经发生。
export function reviewBinding(pillars, r, layer, parent, state, originalFood = false) {
  if (r.partial || (!state.contacts.length && !originalFood)) return null;
  const extra = [parent, layer].filter(Boolean).map(x => x.ganZhi[1]);
  const branches = [...pillars.map(p => p.zhi), ...extra];
  const cache = new Map();
  function read(stems) {
    const key = positionKey(stems);
    if (!cache.has(key)) cache.set(key, snapshot(judgeRemaining(pillars, stems, extra, r.assumption), branches));
    return cache.get(key);
  }
  const kind = bindingType(state) || '原食已合';
  const foodHeld = kind === '原食已合';
  const initial = state.priorUncertain && state.target === state.prior ?
    [...state.before.stems, state.prior] : state.before.stems;
  const before = read(foodHeld ? [...r.evidence.stems.filter(s => !parent?.held?.includes(s.index)),
    ...initial.filter(s => s.index === 4)] : initial);
  const free = read([...initial, state.incoming]);
  const choices = foodHeld ? [{ pairs: [], left: state.before.stems }] : placements(r, state);
  const paths = choices.map(({ pairs, left }) => {
    const after = read(left);
    const change = difference(before.data, after.data);
    const effects = compare(before, after, change);
    if (!effects.length && state.after && state.target && !foodHeld) {
      const removed = [0,1,3].filter(i => !left.some(s => s.index === i));
      const profile = rootProfile(pillars, parent?.ganZhi[1], left.find(s => s.index === 4)?.gan, removed);
      const proof = checkReturn(before, after, state, change, profile) ||
        intercept(before, free, after, state, change, profile);
      if (proof) effects.push(proof);
    }
    return { pairs: pairs.map(([a, b]) => name(a) + '合' + name(b)), left: positionKey(left),
      after: after.data, change, effects };
  });
  const prior = before.data;
  const evidence = [(foodHeld ? '原食受合前' : '合前（暂不计来干）') + '，' + shortView(prior) + '。'];
  if (state.contested) evidence.push('若来干仍能独立作用，' + shortView(free.data) + '。');
  const outcomes = new Set();
  for (const path of paths) {
    const change = describeChange(path.change);
    const moved = prior.strength !== path.after.strength ? '，日主由' + prior.strength + '转为' + path.after.strength : '';
    const keeps = path.after.visible.filter(t => [...state.contacts,...state.rivals,state.incoming].some(
      s => t === name(s) + s.god));
    const prefix = paths.length > 1 || state.contested ? '若' + path.pairs.join('、') +
      (keeps.length ? '，余下' + keeps.join('、') : '') + '，' : '';
    evidence.push(prefix + '合后' + shortView(path.after) + moved + (change ? '。' + change : '') + '。');
    outcomes.add(path.after.pattern + '/' + path.after.use + '/' + path.after.branch + '/' + path.after.status);
  }
  const report = { kind, before: prior, free: free.data, paths, evidence, signal: null };
  const wait = outcome => ({ ...report, outcome });
  if (foodHeld) return wait('原食先合，非本年新增');
  if (state.priorUncertain) return wait('运中变格或冲合待核');
  if (outcomes.size !== 1) return wait('不同去留改变格局或成败');
  if (paths.some(x => (x.after.use !== prior.use || x.after.pattern !== prior.pattern) &&
      !x.effects.length)) return wait('取用改变，须另辨新格');
  if (!prior.use || !prior.branch) return wait('主次未定');
  if (state.contested && (parent?.held?.length && state.priorSupported ||
      state.contacts.some(t => t.god === r.usefulGod || t.index === 4 && !parent?.held?.length) ||
      r.phaseGod.candidates.some(c => c.rescueTarget != null &&
        [...state.contacts, ...state.rivals].some(t => t.index === c.index)))) {
    return wait('争合牵涉用相或运干');
  }
  if (before.r.phaseGod.warnings.length ||
      parent?.judgment?.pending && !['无条款','轻重'].includes(parent.judgment.pending) ||
      layer.groups.some(g => g.kind !== '三会') || ['mixed','tomb'].includes(before.r.conflict?.type)) {
    return wait('另有制护或冲合待核');
  }
  const retained = retainedDuty(pillars, parent, state, before, free, choices, read);
  const first = paths[0].effects.find(e => paths.every(p => p.effects.some(x => x.tone === e.tone && x.reason === e.reason))) ||
    (paths.every(p => !p.effects.length && !p.change.lost.length && !p.change.gained.length) && retained);
  if (!first) {
    if (paths.some(p => p.effects.length)) return wait('各留法未得同一依据');
    if (paths.some(p => p.change.lost.length || p.change.gained.length)) return wait('制护变化尚有反证或替代');
    return wait('未见能单定方向的新增成败');
  }
  if (state.contested && first !== retained) {
    const possible = compare(before, free, difference(before.data, free.data));
    if (!possible.some(e => e.tone === first.tone && e.reason === first.reason)) return wait('争合未清时依据不一致');
  }
  if (r.phaseGod.warnings.length || r.reversals.length || before.r.conflict) {
    // 出生时另有冲合或反转，再以原支重算一遍，避免借当层新增的支根推导干合。
    const base = pillars.map(p => p.zhi);
    const core = snapshot(judgeRemaining(pillars, initial, [], r.assumption), base);
    for (const { left } of choices) {
      const next = snapshot(judgeRemaining(pillars, left, [], r.assumption), base);
      const corroborates = compare(core, next, difference(core.data, next.data));
      if (!corroborates.some(e => e.reason === first.reason && e.tone === first.tone)) {
        return wait('保留原支时不能复现相同作用');
      }
    }
  }
  if (state.target?.index === 4 && !state.contested) {
    const expected = state.priorStem;
    if (!expected || expected.tone !== sign(first.tone) || expected.targets.length !== 1 ||
        expected.targets[0] !== state.target.gan) return wait('运干没有可单独撤销的对应作用');
  }
  if (paths.some(p => p.after.reversals.includes(first.tone === GOOD ? 'cheng_to_bai' : 'bai_to_cheng'))) {
    return wait('合后另有成败反转');
  }
  // 运中独失的同一项制护若已恢复，不把先失、后得当成同时并存的两件事。
  // 这里只能撤原来那一项，不能因又见同字而解除运支的冲，也不指定谁争合成功。
  const former = parent?.judgment.review;
  const lost = former?.paths.length === 1 && former.paths[0].change.lost;
  if (kind === '运干另合' && state.priorHarmful && first.tone === GOOD && first.link &&
      parent.held?.length === 1 && former?.signal?.tone === BAD && former.signal.link === first.link &&
      state.priorStem.targets.includes(state.incoming.gan) && lost.length &&
      paths.every(p => lost.every(k => p.change.gained.includes(k))) &&
      !former.paths[0].change.gained.length) {
    report.restored = first.link;
    evidence.push('运中失去的“' + first.link + '”在各留法下均已恢复，不再重复计作受损。');
  }
  return { ...report, outcome: first.reason, signal: first };
}
