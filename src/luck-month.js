import { CLASH, HE, PAIR, element, hideOf, tenGod } from './branches.js';
import { GROUP, GOOD, BAD } from './luck-stems.js';
import { heldElsewhere, stemTransition } from './luck-state.js';

// 四库同气只作候选，保留与同字透清的区别。不能把运中见字倒写到原局。
const store = { 辰: '壬', 戌: '丙', 丑: '庚', 未: '甲' };

export function monthOptions(pillars, r, parent, layer) {
  const day = pillars[2].gan;
  const month = pillars[1].zhi;
  const hidden = hideOf(month);
  const exposed = r.evidence.stems;
  const active = new Set(hidden.filter(g => exposed.some(s => s.gan === g)));
  const periods = [parent, layer].filter(Boolean).map(l => l.ganZhi[0]);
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
  return gods.length ? { gods, chapter, source } : null;
}

// 《论行运成格变格》《论杂气如何取用》先查新增的透干、会支是否补全原例。
// 一干首次透出或三合首次补齐才触发，不把原有的成格复制给以后每一年。
export function monthlyChange(pillars, r, layer, parent) {
  const day = pillars[2].gan;
  const month = pillars[1].zhi;
  if (!store[month] || r.conflict || layer.ganZhi[1] === CLASH[month] ||
      parent?.ganZhi[1] === CLASH[month] || r.evidence.stems.some(s => heldElsewhere(r, s))) return null;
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
