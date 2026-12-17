import { CLASH, HE, PAIR, element, hideOf, isFormation, roots, tenGod } from './branches.js';
import { luJieChoice } from './pattern-context.js';
import { monthConflict, rootKind } from './structure.js';
import { detectSubPattern } from './subpattern.js';
import { analyzePhaseGod } from './zhenquan-rules.js';
import { GROUP, GOOD, BAD, stemSignal } from './luck-stems.js';

export const MIXED = '吉凶并见';
export const OPEN = '暂不定向';

export function combine(tones) {
  const signs = new Set(tones.filter(t => t && t !== OPEN));
  return signs.size > 1 ? MIXED : [...signs][0] || OPEN;
}

const strongRoot = (gan, zhi) => ['本气', '长生'].includes(rootKind(gan, zhi));
const conclusion = (tone, reason, ...chapters) => ({ tone, reason, chapters });
const undecided = (pending, reason, chapter) => ({
  ...conclusion(OPEN, reason, chapter), pending
});

// 《论行运》《论十干合而不合》按被合的那一干分喜忌。用官逢合、合一留一、
// 合去伤官与合伤相神不能共用同一个结论。岁运没有原局干位，不假设紧贴或合化。
function meeting(r, gan, god, parent) {
  const stems = r.evidence.stems;
  const target = HE[gan];
  const joins = stems.filter(s => s.gan === target);
  if (!joins.length) return null;
  const id = r.subPattern.id;
  const subject = gan + '为' + god + '，与' + joins.map(s => s.label + s.gan + s.god).join('、') + '有合';
  const unresolved = () => undecided('干合', subject + '，合后去留不清', '论十干合而不合');
  if (joins.length !== 1 || parent?.ganZhi[0] === target || parent?.ganZhi[0] === gan) return unresolved();
  const other = joins[0];
  const role = GROUP[other.god];
  if (heldElsewhere(r, other) || stems.some(s => s.gan === gan)) return unresolved();
  const sign = (tone, why, chapter) => conclusion(tone, subject + '，' + why, chapter);
  if (role === '官' && ['guan_caiyin','guan_cai','guan_yin','guan_plain','guan_shang_yin',
    'lujie_guan_yin','lujie_guan_cai','lujie_guan','yin_guan','yin_guan_shishang','ren_guan'].includes(id)) {
    return sign(BAD, '正官相合，牵制所用之官', '论行运');
  }
  if (r.pattern === '正官格' && GROUP[god] === '印' && role === '财' && !stems.some(s => GROUP[s.god] === '印')) {
    return sign(BAD, '原可护官的印受财合，按官逢印运而本命有合论', '论行运');
  }
  if (role === '杀' && ['guan_daisha','lujie_guansha','cai_sha','sha_guan','yin_guansha','ren_guansha'].includes(id)) {
    return sign(GOOD, id === 'cai_sha' ? '有合杀存财的条件' : '有合杀留官的条件', '论用神成败救应');
  }
  if (role === '官' && ['ren_guansha','sha_guan','yin_guansha','lujie_guansha'].includes(id)) {
    return sign(GOOD, '官杀同透，可合官留杀', '论十干合而不合');
  }
  if (role === '伤' && ['guan_shang','guan_shang_yin','lujie_guan','lujie_guan_cai','lujie_guan_yin'].includes(id)) {
    return sign(GOOD, '有合伤存官的救应', '论相神紧要');
  }
  if (role === '财' && ['yin_cai','yin_sha','yin_sha_shishang'].includes(id)) return sign(GOOD, '合财可存印', '论用神成败救应');
  if (role === '印' && id === 'sha_cai_quyin' && GROUP[god] === '财') {
    return sign(GOOD, '合印可存食制杀', '论相神紧要');
  }
  const helpers = r.phaseGod.candidates.filter(c => !c.boundBy.length);
  if (helpers.length === 1 && helpers[0].index === other.index && helpers[0].rescueTarget == null &&
      ['guan_shang_yin','sha_shizhi','cai_shisheng','shang_peiyin','lujie_sha_shi','shi_yin_cai','sha_yinhua',
        'shang_shaying','cai_peiyin','shi_shaying','lujie_cai_shishang','yin_use_cai'].includes(id)) {
    return sign(BAD, '牵制原局赖以成局的' + helpers[0].role, '论相神紧要');
  }
  if (role === '财' && ['cai_plain','lujie_cai','lujie_cai_shishang'].includes(id) &&
      !stems.some(s => s.index !== other.index && GROUP[s.god] === '财')) {
    return sign(BAD, '原局只透一位所用之财，此干牵制财星', '论用神成败救应');
  }
  if (role === '印' && ['shi_xiao','shi_yin_cai'].includes(id) && other.god === '偏印') {
    return sign(GOOD, '牵制夺食的偏印，食神得护', '论用神成败救应');
  }
  if (role === '财' && id === 'shang_shengcai') return sign(BAD, '伤官所生之财逢合，生财的配合受牵制', '论用神成败救应');
  if (role === '官' && id === 'cai_guan') return sign(BAD, '财旺生官，所生之官受合', '论用神成败救应');
  if (role === '杀' && id === 'ren_sha') return sign(BAD, '牵住制刃之杀', '论阳刃');
  if (role === '食' && ['sha_shizhi','lujie_sha_shi'].includes(id)) {
    return sign(BAD, '制杀的食神受合，制伏条件减弱', '论相神紧要');
  }
  if (role === '劫' && god === '正官' && ['cai_plain','cai_peiyin'].includes(id) && !stems.some(s => s.god === '食神')) {
    return sign(GOOD, '有制劫护财的配合', '论用神成败救应');
  }
  return unresolved();
}

const ROOT_RULES = {
  guan_shang_yin: '印财', cai_guan: '印', cai_sha: '印财', cai_shisheng: '食财',
  yin_guan: '财食伤', yin_shishang: '财食伤', yin_guan_shishang: '印食伤', yin_guansha: '印食伤',
  yin_cai: '财官印', yin_sha_shishang: '印食伤财', yin_sha: '财食伤',
  shi_daisha: '食伤财', shi_shaying: '印财', shi_shengcai: '财食', shi_yin_cai: '财印食',
  sha_shizhi: '印食杀', sha_yinhua: '印财', sha_cai_quyin: '食伤财印',
  shang_peiyin: '财印', shang_shengcai: '财伤', shang_caiyin: '财印', shang_guan: '财印',
  shang_daisha: '印伤食财', shang_shaying: '印食伤财', ren_guan: '印食伤财',
  ren_sha: '印杀', ren_guansha: '财', lujie_shishang: '财印', lujie_guan_cai: '印财',
  lujie_guan_yin: '财', lujie_guansha: '食伤财印', lujie_cai_shishang: '财印', lujie_sha_shi: '杀食'
};

function heldElsewhere(r, stem) {
  return r.combines.some(p => ['adjacent', 'spaced'].includes(p.type) && p.indices.includes(stem.index));
}

// 运支只给已经明透、确有制护作用的干提供根。绝不把某支本气视作另透一干。
// 仅用正面重根和失去唯一稳根这两种可复核的变化，不把所有根一律当喜。
function rootEffects(pillars, r, zhi, parent, profile) {
  const before = pillars.map(p => p.zhi);
  if (parent) before.push(parent.ganZhi[1]);
  const clash = before.includes(CLASH[zhi]);
  const id = r.subPattern.id;
  const effects = [];
  const rooted = (g, ...args) => effects.push({ ...conclusion(...args), targets: [g] });
  const helpers = r.phaseGod.candidates.filter(c => !c.boundBy.length && c.rescueTarget == null &&
    !heldElsewhere(r, c));
  const roles = {
    guan_cai: '财', guan_yin: '印', guan_shang_yin: '印', cai_guan: '官', cai_peiyin: '印',
    yin_guan: '官', yin_guan_shishang: '官', shi_shaying: '印', shi_yin_cai: '财',
    sha_yinhua: '印', shang_peiyin: '印', shang_shaying: '印',
    lujie_guan_yin: '印', lujie_guan_cai: '财', lujie_cai_shishang: '食伤',
    shi_summer: '印', yin_use_cai: '财'
  };
  const candidates = helpers.filter(c => roles[id]?.includes(GROUP[c.god]));
  const has = kind => r.evidence.stems.some(s => GROUP[s.god] === kind);
  if (['guan_plain','guan_yin','guan_cai','guan_caiyin','guan_shang_yin','lujie_guan',
    'lujie_guan_cai','lujie_guan_yin','ren_guan'].includes(id) && !has('杀')) {
    const officers = r.evidence.stems.filter(s => s.god === '正官');
    if (officers.length === 1 && !r.phaseGod.warnings.length &&
        !heldElsewhere(r, officers[0])) {
      candidates.push({ ...officers[0], role: '所用正官' });
    }
  }
  if (['sha_shizhi','lujie_sha_shi'].includes(id) && !profile.食.heavy && profile.杀.deep) {
    candidates.push(...helpers.filter(c => c.god === '食神'));
  }
  if (['cai_shisheng','shi_shengcai'].includes(id) && r.strength.verdict === '偏强' &&
      !profile.财.heavy && !profile.食.heavy) candidates.push(...helpers);
  for (const c of candidates) {
    const name = c.label + c.gan + '（' + c.role + '）';
    const first = hideOf(zhi).includes(c.gan) && !before.some(b => roots(c.gan, b).length);
    if (!clash && (strongRoot(c.gan, zhi) || first)) {
      if (r.strength.verdict === '偏弱' && '官财食伤'.includes(GROUP[c.god])) continue;
      if (GROUP[c.god] === '财' && has('劫') && !has('食') && !has('官')) continue;
      if (GROUP[c.god] === '印' && has('财') && !has('官')) continue;
      rooted(c.gan, GOOD, zhi + '为' + name + '添' + rootKind(c.gan, zhi) + '根，助其发挥作用',
        '论喜忌干支有别', '论支中喜忌逢运透清');
    } else if (clash && before.filter(b => roots(c.gan, b).length).length === 1 &&
        strongRoot(c.gan, CLASH[zhi]) && !roots(c.gan, zhi).length &&
        !before.includes(PAIR[zhi]) && !before.includes(PAIR[CLASH[zhi]])) {
      rooted(c.gan, BAD, zhi + '冲' + CLASH[zhi] + '，' + name + '的唯一重根受冲',
        '论相神紧要','论行运');
    }
  }
  if (clash) return effects;
  // 已透之字在本支得旺地，可落实原有的喜忌。须区分取运篇中的「旺乡」
  // 和只对新透干成立的混杂、重露、合去；后几种不能移到地支。
  const rootedRoles = ROOT_RULES[id] || '';
  for (const s of r.evidence.stems) {
    const role = GROUP[s.god];
    if (!rootedRoles.includes(role) || !hideOf(zhi).includes(s.gan) || !strongRoot(s.gan, zhi) ||
        candidates.some(c => c.index === s.index) || heldElsewhere(r, s)) continue;
    const rule = stemSignal(r, s.god, profile);
    if (!rule || rule.chapter !== r.subPattern.chapter) continue;
    rooted(s.gan, rule.tone, zhi + '为已透的' + s.label + s.gan + s.god + '添重根。' + rule.reason,
      rule.chapter, '论支中喜忌逢运透清');
  }
  const weak = r.strength.verdict === '偏弱';
  const day = pillars[2].gan;
  if (strongRoot(day, zhi) && !weak && ['cai_guan','sha_yinhua','yin_sha','yin_sha_shishang',
    'yin_guansha','ren_guansha','lujie_guansha','lujie_cai_sha'].includes(id)) {
    if (id !== 'cai_guan' || !has('食')) rooted(day, GOOD,
      zhi + '为日主' + day + '添重根，合' + r.subPattern.label + '取身旺之地', r.subPattern.chapter, '论十干得时不旺失时不弱');
  }
  if (weak && strongRoot(pillars[2].gan, zhi) && ['guan_cai','guan_caiyin','cai_guan','cai_shisheng',
    'shi_daisha','sha_guan','shang_shengcai','sha_yinhua','yin_sha','yin_sha_shishang'].includes(id)) {
    rooted(day, GOOD, '身轻，' + zhi + '为日主添重根，能助身', '论行运','论十干得时不旺失时不弱');
  }
  // 流年支落实大运干的作用。要求大运干本身有明确喜忌且此前无此重根。
  if (parent) {
    const g = parent.ganZhi[0];
    if (hideOf(zhi).includes(g) && strongRoot(g, zhi) && !before.some(b => strongRoot(g, b)) &&
        (rootedRoles.includes(GROUP[tenGod(pillars[2].gan, g)]) || GROUP[tenGod(pillars[2].gan, g)] === '印') &&
        !r.evidence.stems.some(s => s.gan === HE[g])) {
      const rule = stemSignal(r, tenGod(pillars[2].gan, g), profile);
      if (rule) rooted(g, rule.tone, '大运干' + g + '到' + zhi + '才得重根，' + rule.reason,
        rule.chapter,'论支中喜忌逢运透清');
    }
  }
  return effects;
}

// 月令参与会合，先辨所成五行与原取用的关系，绝不只凭三字齐全判吉。
function formation(r, group, pillars, profile) {
  if (group.kind !== '三合') return null;
  const day = pillars[2].gan;
  const center = hideOf(group.branches[1])[0];
  const match = r.evidence.stems.filter(s => element(s.gan) === element(center));
  const kinds = [...new Set(match.map(s => GROUP[s.god]))];
  const role = kinds.length === 1 ? kinds[0] : null;
  const id = r.subPattern.id;
  const sign = (tone, why) => conclusion(tone, '补齐' + group.name + '，' + why, '论行运成格变格', '论杂气如何取用');
  if (r.pattern === '正官格' && GROUP[tenGod(day, center)] === '伤' &&
      !r.evidence.stems.some(s => ['印','财'].includes(GROUP[s.god]))) {
    return conclusion(BAD, '补齐' + group.name + '，伤官由藏转动，所用正官受制', '论喜忌干支有别', '论支中喜忌逢运透清');
  }
  if (role === '印' && ['yin_guan','yin_plain','guan_shang_yin','shang_peiyin'].includes(id)) {
    return sign(GOOD, '印已透出，会支又助印');
  }
  if (role === '官' && ['guan_cai','cai_guan'].includes(id) && r.strength.verdict !== '偏弱') {
    return sign(GOOD, '官已透出，财生官的配合又得会支相助');
  }
  if (role === '官' && ['yin_guan','lujie_guan_yin','guan_yin'].includes(id) && r.strength.verdict !== '偏弱') {
    return sign(GOOD, '已透官、印，官星会支，有助官印相生');
  }
  if (role === '财' && ['shi_shengcai','shang_shengcai','lujie_cai_shishang'].includes(id) &&
      !r.evidence.stems.some(s => s.god === '七杀')) return sign(GOOD, '食伤生财，透财又得会支相助');
  if (role === '财' && ['yin_sha','yin_sha_shishang','shang_peiyin','sha_yinhua','shang_shaying'].includes(id) &&
      !r.evidence.stems.some(s => s.god === '劫财')) {
    return conclusion(BAD, '财已透出又补齐' + group.name + '，原局所用之印受制', r.subPattern.chapter, '论支中喜忌逢运透清');
  }
  if (role === '印' && ['sha_shizhi','lujie_sha_shi'].includes(id) && !r.evidence.stems.some(s => GROUP[s.god] === '财')) {
    return conclusion(BAD, '印已透出又补齐' + group.name + '，制杀的食神受制', '论四吉神能破格', '论支中喜忌逢运透清');
  }
  if (role === '伤' && r.usefulGod === '正官' &&
      !r.evidence.stems.some(s => GROUP[s.god] === '印')) return sign(BAD, '透伤又会伤，官星受制');
  if (GROUP[tenGod(day, center)] === '财' && ['shi_daisha','shang_daisha'].includes(id) &&
      !(profile.杀.light && (profile.食.heavy || profile.伤.heavy))) {
    return conclusion(BAD, '补齐' + group.name + '，原有食伤与七杀，会财反助杀', '论用神因成得败因败得成');
  }
  return null;
}

// 《论用神成败救应》《论行运成格变格》所说的条件可由前运和新到的一干补齐。
// 只在当前一字确有新增作用时匹配。大运不能替换原局，也不把原局旧患重复报给每一年。
function interaction(r, gan, god, parent, profile) {
  const stems = r.evidence.stems;
  const current = GROUP[god];
  const prior = parent?.ganZhi[0];
  const earlier = prior && GROUP[tenGod(r.strength.day, prior)];
  const active = new Set(stems.filter(s => !heldElsewhere(r, s)).map(s => GROUP[s.god]));
  const fromLuck = prior && !active.has(earlier) && !stems.some(s => HE[s.gan] === prior) && HE[gan] !== prior;
  if (fromLuck) active.add(earlier);
  const has = role => active.has(role);
  const any = roles => [...roles].some(has);
  const kind = GROUP[r.usefulGod];
  const lu = ['建禄格','月劫格'].includes(r.pattern);
  const id = r.subPattern.id;
  const hit = (tone, why, chapter = '论用神成败救应') => conclusion(tone,
    (fromLuck ? '大运' + prior + '为' + tenGod(r.strength.day, prior) + '，' : '') +
    gan + '为' + god + '，' + why, chapter);
  if (active.has(current)) return null;
  if (r.pattern === '阳刃格') {
    if (any('官杀') && '财印'.includes(current) && !any('财印伤食')) return hit(GOOD, '制刃的官杀新得财印相随');
    if (has('官') && current === '伤' && !has('印')) return hit(BAD, '伤官损及制刃所用的官', '论阳刃取运');
    return null;
  }
  if (lu) {
    if (current === '官' && any('财印') && !any('食伤杀')) return hit(GOOD, '禄劫见官，已有财印相配');
    if (current === '财' && any('食伤') && !any('官杀印')) return hit(GOOD, '禄劫透财，食伤可化劫生财');
    if (current === '杀' && has('食') && !any('官财印')) return hit(GOOD, '禄劫透杀，有食神制伏');
    if (current === '官' && has('杀') && !any('伤食')) return hit(BAD, '官杀竞出，未见制伏取清', '论建禄月劫');
    return null;
  }
  if (kind === '官') {
    if (current === '印' && has('伤') && !has('财')) return hit(GOOD, '伤官原来克官，现有印制伤');
    if (current === '伤' && has('印') && !has('财') && !has('杀') && profile.印.deep) return hit(GOOD, '官遇伤而已有印制伤', '论行运');
    if (current === '财' && has('伤') && has('印')) return hit(BAD, '财损护官之印，伤官少了制约', '论相神紧要');
  }
  if (kind === '财') {
    if (has('劫') && !any('食伤杀官') && '食伤官'.includes(current)) {
      return hit(GOOD, current === '官' ? '官可制劫护财' : '食伤可以化劫生财');
    }
    if (has('杀') && current === '食' && !any('官印')) return hit(GOOD, '食神可制杀生财');
    if (has('官') && current === '伤' && !has('印')) return hit(BAD, '财生官，又逢伤官克官');
    if (current === '杀' && has('食') && !any('印伤官') && profile.食.deep) return hit(GOOD, '财逢杀而已有食神制杀', '论行运');
  }
  if (kind === '印' && has('财') && current === '劫' && id !== 'yin_use_cai' && !has('官')) {
    return hit(GOOD, '印已遇财，劫财可制财护印');
  }
  if (kind === '食') {
    if (has('杀') && current === '财' && !profile.食.heavy) return hit(BAD, '食神已带杀，财转助杀', '论四吉神能破格');
    if (has('财') && current === '杀' && !has('印')) return hit(BAD, '食神生财而又露杀，财转生杀');
    if (has('印') && current === '财' && !has('杀') && stems.some(s => s.god === '偏印')) return hit(GOOD, '财可制枭护食');
  }
  if (kind === '杀') {
    if (current === '印' && has('食') && !has('财') && !profile.食.heavy) return hit(BAD, '印来夺食，制杀受阻');
    if (current === '财' && !any('印食伤官')) return hit(BAD, '财增杀势，未见制化');
  }
  if (kind === '伤' && has('印') && current === '财' && !has('官') && !has('杀') && profile.印.light) {
    return hit(BAD, '所佩之印根轻，财来克印');
  }
  return null;
}

// 《论相神紧要》中的「赖此一字」只取已辨明且没有第二个替代者的相神。
// 取运篇有轻重分歧、待去留、带忌未解的分支不走这条通则。
function phaseEffect(r, gan, god, profile) {
  const id = r.subPattern.id;
  const helpers = r.phaseGod.candidates;
  if (helpers.length !== 1 || r.phaseGod.warnings.length || r.reversals.length) return null;
  const c = helpers[0];
  if (c.rescueTarget != null || heldElsewhere(r, c)) return null;
  const role = GROUP[c.god];
  const incoming = GROUP[god];
  const has = type => r.evidence.stems.some(s => GROUP[s.god] === type);
  const subject = gan + god + '与' + c.label + c.gan + c.god;
  const hurt = why => conclusion(BAD, subject + '相克，' + why, '论相神紧要');
  const support = why => conclusion(GOOD, subject + '同气，' + why, '论行运', '论相神紧要');
  if (role === '印' && ['cai_peiyin','guan_yin','guan_shang_yin','sha_yinhua','shang_peiyin',
    'shang_shaying','shi_summer','shi_shaying'].includes(id)) {
    if (incoming === '财' && !has('劫') && r.strength.verdict === '偏弱' &&
        !['guan_yin','shi_summer'].includes(id)) return hurt('身轻所赖之印受财克制');
    if (incoming === '印' && profile.印.light && !has('财') && r.strength.verdict !== '偏强') {
      return support('原印根轻，所赖之印得助');
    }
  }
  if (role === '财' && ['shi_yin_cai','shang_shengcai','yin_use_cai'].includes(id) &&
      incoming === '劫' && !has('官') && !has('食') && !has('伤') && profile.财.light) {
    return hurt('原财根轻，劫财牵制所用之财');
  }
  if (role === '食' && ['cai_shisheng','lujie_cai_shishang','lujie_sha_shi'].includes(id) &&
      god === '偏印' && !has('财') && !profile.食.heavy) return hurt('制杀或生财所用的食神受枭克制');
  if (role === '官' && ['yin_guan','ren_guan','cai_guan'].includes(id) &&
      incoming === '财' && profile.官.light && !has('杀') && r.strength.verdict === '偏强') {
    return conclusion(GOOD, gan + god + '生' + c.label + c.gan + '正官，身能承受而官根轻，财可助官', '论行运');
  }
  return null;
}

// 《论刑冲会合解法》只报告本层实际改变的冲合，不重复计算旧冲或已解之冲。
function relief(pillars, parent, zhi) {
  const month = pillars[1].zhi;
  if ('辰戌丑未'.includes(month)) return null;
  const before = pillars.map(p => p.zhi);
  if (parent) before.push(parent.ganZhi[1]);
  if (!before.includes(CLASH[month])) return null;
  const previous = monthConflict(before, 4);
  const after = monthConflict([...before, zhi], 4);
  if (previous.type === 'direct' && after.type === 'relief' && after.clues.length === 1) {
    return conclusion(GOOD, zhi + '到，' + after.clues[0] + '牵住原冲的一端，出现护月令的条件', '论刑冲会合解法');
  }
  if (previous.type === 'relief' && after.type === 'competing') {
    return conclusion(BAD, zhi + '补齐' + after.group + '，原先解冲的一支另入三合，月令再受冲', '论刑冲会合解法');
  }
  return null;
}

function judgePeriod(pillars, r, layer, profile, parent) {
  const [gan, zhi] = layer.ganZhi;
  const god = tenGod(pillars[2].gan, gan);
  const prefix = gan + '为' + god;
  const month = pillars[1].zhi;
  const match = stemSignal(r, god, profile);
  const joins = meeting(r, gan, god, parent);
  const stem = joins || (match && conclusion(match.tone, prefix + '，' + match.reason, match.chapter)) ||
    interaction(r, gan, god, parent, profile) || phaseEffect(r, gan, god, profile);
  const facts = [];
  const branches = [];
  const forms = layer.groups.filter(isFormation);
  const monthForms = forms.filter(g => g.branches.includes(month));
  const pending = (code, reason, chapter) => {
    const item = undecided(code, reason, chapter);
    if (stem) {
      item.reason = stem.reason + '。' + reason;
      item.chapters = [...new Set([...stem.chapters, chapter])];
    }
    return item;
  };
  const change = layer.groups.some(g => g.kind === '三刑') ? null : relief(pillars, parent, zhi);
  if (change) branches.push(change);
  if (!monthForms.length && forms.length === 1 && !change && !r.conflict) {
    const effect = formation(r, forms[0], pillars, profile);
    if (effect && stem?.tone !== effect.tone) branches.push(effect);
  }
  if (monthForms.length && !change) {
    const formed = forms.length === 1 && !r.conflict && formation(r, monthForms[0], pillars, profile);
    if (!formed || (stem && stem.tone !== formed.tone)) {
      return pending('会局', '月令参与' + monthForms.map(g => g.name).join('、') +
        '，取用变化与原配合仍需分辨', '论行运成格变格');
    }
    branches.push(formed);
  }
  if (CLASH[month] === zhi) {
    const clash = zhi + '冲月令' + month;
    const type = layer.change.conflictType;
    if (type === 'mixed') {
      const all = pillars.map(p => p.zhi).concat(parent ? [parent.ganZhi[1], zhi] : [zhi]);
      const count = b => all.filter(x => x === b).length;
      const free = !all.includes(PAIR[month]) && !all.includes(PAIR[zhi]) && !forms.length &&
        ![...r.evidence.groups, ...(parent?.groups || [])].some(g => g.kind === '三合' &&
          (g.branches.includes(month) || g.branches.includes(zhi)));
      if (free && count(month) === 2 && count(zhi) === 2 && !'辰戌丑未'.includes(month)) {
        branches.push(conclusion(BAD, clash + '，两支对两支，运中补齐第二重冲', '论行运'));
      } else if (free && count(month) === 2 && count(zhi) === 1 && stem && stem.tone !== OPEN) {
        branches.push(conclusion(OPEN, clash + '，两重月支遇一冲，单看此冲不足判破，保留干的作用', '论行运'));
      } else return pending('冲合', clash + '，涉及的地支有重复或另见刑，不能只按一冲论', '论刑冲会合解法');
    } else if (type === 'relief') {
      if (!stem || stem.tone !== GOOD) return pending('冲合', clash + '，另有会合，解冲程度未明', '论刑冲会合解法');
      branches.push(conclusion(OPEN, clash + '另见会合牵制，仅取运干的助力', '论刑冲会合解法'));
    } else if ('辰戌丑未'.includes(month)) {
      const earth = r.evidence.stems.find(s => s.god === r.usefulGod && element(s.gan) === '土');
      if (earth && ['正官','正财','偏财'].includes(earth.god)) {
        branches.push(conclusion(OPEN, clash + '，所取土' + earth.god + '已透，四库冲动不据此判破', '论墓库刑冲之说'));
      } else if (month === '辰' && r.evidence.stems.some(s => s.gan === '壬' && s.god === r.usefulGod)) {
        branches.push(conclusion(BAD, clash + '，辰中水根受累', '论墓库刑冲之说'));
      } else return pending('库冲', clash + '，四库冲动，作用尚不明确', '论墓库刑冲之说');
    } else {
      branches.push(conclusion(BAD, clash + (type === 'competing' ? '，六合一方另被会局牵制' : '，未见解冲条件'), '论刑冲会合解法'));
    }
  } else if (!layer.groups.length && !change) {
    const effects = rootEffects(pillars, r, zhi, parent, profile);
    // 同向已有明确运干条文时不重复列同一判断。异向要保留两面的依据。
    for (const effect of effects) {
      if (effect.tone === stem?.tone || branches.some(f => f.reason === effect.reason)) continue;
      // 干合去留未明时，不以同一对干所得之根定向。
      if (joins && (effect.targets?.some(g => [gan, HE[gan]].includes(g)) || !effect.targets)) continue;
      branches.push(effect);
    }
  }
  if (stem) facts.push(stem);
  facts.push(...branches);
  if (!facts.length) return undecided('无条款',
    prefix + '。按“' + r.subPattern.label + '”取运，现有干支条件不足以区分喜忌', r.subPattern.chapter);
  // 如果争合牵涉所用之官或关键相神，别处得根或解冲不能独自证明这条配合仍然成立。
  const uncertain = joins?.tone === OPEN && r.evidence.stems.some(s => s.gan === HE[gan] &&
    (s.god === r.usefulGod || s.god === '正官' || r.phaseGod.candidates.some(c => c.index === s.index)));
  const tone = uncertain && branches.some(b => b.tone === GOOD) ? OPEN : combine(facts.map(f => f.tone));
  return {
    tone, reason: facts.map(f => f.reason).join('。'),
    chapters: [...new Set(facts.flatMap(f => f.chapters))],
    pending: tone === OPEN ? joins?.pending || '库冲' : undefined
  };
}

// 暂时分看每一个取用方向，不回写原局、不从命例参考结论选择候选。
function monthOptions(pillars, r, parent, layer) {
  const day = pillars[2].gan;
  const month = pillars[1].zhi;
  const hidden = hideOf(month);
  const exposed = r.evidence.stems;
  const direct = hidden.filter(g => exposed.some(s => s.gan === g));
  const fromMonth = [parent, layer].filter(Boolean).map(l => l.ganZhi[0]).filter(g => hidden.includes(g));
  const active = new Set(direct);
  let chapter = '论用神纯杂';
  if (r.pattern === '杂气月') {
    for (const g of fromMonth) active.add(g);
    chapter = '论支中喜忌逢运透清';
  } else if (r.pattern === '月令会支') {
    const group = r.evidence.groups.find(g => g.kind === '三合' && g.branches.includes(month));
    if (!group) return null;
    const main = hideOf(group.branches[1])[0];
    const shown = exposed.filter(s => element(s.gan) === element(main));
    if (shown.length) shown.forEach(s => active.add(s.gan));
    else if (['财','印'].includes(GROUP[tenGod(day, main)])) active.add(main);
    else return null;
    chapter = '论用神变化';
  } else if (r.pattern === '杂气兼透') chapter = '论杂气如何取用';
  else if (r.pattern !== '多干并透') return null;

  const gods = [...new Set([...active].map(g => tenGod(day, g)))];
  if (!gods.length) return null;
  return { gods, chapter };
}

// 无法单定主格时，仅看当层新补出的、正文明确点出的共同配合。
// 比如官伤同透，运来印能制伤。原局早已存在的财官相生不算本年新增。
function jointUse(pillars, r, layer, scope, parent) {
  const [gan, zhi] = layer.ganZhi;
  const god = tenGod(pillars[2].gan, gan);
  const role = GROUP[god];
  const stems = r.evidence.stems;
  if (layer.groups.length || zhi === CLASH[pillars[1].zhi] ||
      stems.some(s => HE[gan] === s.gan) || HE[gan] === parent?.ganZhi[0]) return null;
  const positions = stems.filter(s => !heldElsewhere(r, s));
  const has = key => positions.some(s => GROUP[s.god] === key);
  const any = keys => [...keys].some(has);
  const includes = key => scope?.gods.some(g => GROUP[g] === key);
  if (has(role)) return null;
  const hit = (tone, why, chapter = '论用神成败救应') => ({
    ...conclusion(tone, '只就本层配合看，' + gan + god + '出现，' + why, chapter),
    conditional: true
  });
  if (['建禄格', '月劫格'].includes(r.pattern) && !any('官杀财食伤')) {
    if (role === '官' && has('印')) return hit(GOOD, '禄劫新透官，已有印相护');
    if (role === '杀' && has('印')) return hit(BAD, '禄劫见杀印，无财官，未见制伏');
  }
  if (!scope) return null;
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

function byOptions(pillars, r, layer, profile, parent) {
  const options = monthOptions(pillars, r, parent, layer);
  const unchosen = () => undecided('无分支', r.pattern + '尚未确定取用，现有条件不能单定本层喜忌', '论行运');
  const joint = jointUse(pillars, r, layer, options, parent);
  if (!options) return joint || unchosen();
  const { gods, chapter } = options;
  const results = [];
  for (const god of gods) {
    const view = { ...r, pattern: god + '格', usefulGod: god, contextBranch: null };
    if (['比肩','劫财'].includes(god)) {
      const choice = luJieChoice(r.evidence.stems, r.combines);
      if (!choice?.selected.length) return unchosen();
      view.pattern = '月劫格';
      view.usefulGod = choice.selected[0].god;
      view.contextBranch = choice.branch;
    }
    view.subPattern = detectSubPattern(view);
    if (!view.subPattern) return unchosen();
    view.phaseGod = analyzePhaseGod(view, pillars.map(p => p.zhi));
    const item = judgePeriod(pillars, view, layer, profile, parent);
    results.push(item);
  }
  const names = gods.join('、');
  const tone = results[0].tone;
  if (tone === OPEN || results.some(item => item.tone !== tone)) {
    if (joint && results.every(x => x.tone === OPEN || x.tone === joint.tone)) {
      joint.chapters.push(chapter);
      return joint;
    }
    const row = results.length === 1
      ? undecided(results[0].pending, '暂按' + names + '核对，' + results[0].reason, chapter)
      : undecided('分支未合', '分开核对，' + results.map((x, i) =>
        '取' + gods[i] + '则' + x.tone).join('，') + '。原局主次未定', chapter);
    row.chapters = [...new Set([chapter, ...results.flatMap(x => x.chapters)])];
    return row;
  }
  const lead = gods.length > 1 ? '按' + names + '分别推演均' + tone :
    '按' + (r.pattern === '杂气月' ? '运中透清的' : '会支所见的') + names + '推演';
  return {
    tone, conditional: true, reason: lead + '。' + [...new Set(results.map(x => x.reason))].join('。'),
    chapters: [...new Set([chapter, ...results.flatMap(x => x.chapters)])]
  };
}

export function periodVerdict(pillars, r, layer, profile, parent = null) {
  if (!layer || layer.ganZhi === '童限') return null;
  const judge = r.usefulGod && r.subPattern ? judgePeriod : byOptions;
  const result = judge(pillars, r, layer, profile, parent);
  return { ...result, reason: result.reason + '。' };
}
