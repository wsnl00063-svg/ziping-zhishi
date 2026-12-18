import { CLASH, HE, PAIR, element, hideOf, isFormation, roots, tenGod } from './branches.js';
import { luJieChoice } from './pattern-context.js';
import { monthConflict, natalConflict, rootKind, tombImpact } from './structure.js';
import { detectSubPattern } from './subpattern.js';
import { analyzePhaseGod } from './zhenquan-rules.js';
import { GROUP, GOOD, BAD, stemSignal } from './luck-stems.js';
import { MIXED, OPEN, SILENT, STABLE, unresolved, orderedEffect, protectedEffect } from './luck-sequence.js';

export function combine(tones) {
  const signs = new Set(tones.filter(t => [GOOD, BAD, MIXED].includes(t)));
  return signs.size > 1 ? MIXED : [...signs][0] || (tones.includes(STABLE) ? STABLE : OPEN);
}

const strongRoot = (gan, zhi) => ['本气', '长生'].includes(rootKind(gan, zhi));
const conclusion = (tone, reason, ...chapters) => ({ tone, reason, chapters });
const undecided = (pending, reason, chapter) => ({
  ...conclusion(pending === '无条款' ? SILENT : OPEN, reason, chapter), pending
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
  const unclear = () => undecided('干合', subject + '，合后去留不清', '论十干合而不合');
  if (joins.length !== 1 || parent?.ganZhi[0] === target || parent?.ganZhi[0] === gan) return unclear();
  const other = joins[0];
  const role = GROUP[other.god];
  if (heldElsewhere(r, other) || stems.some(s => s.gan === gan)) return unclear();
  const sign = (tone, why, chapter) => conclusion(tone, subject + '，' + why, chapter);
  if (role === '官' && ['guan_caiyin','guan_cai','guan_yin','guan_plain','guan_shang_yin','guan_shang',
    'lujie_guan_yin','lujie_guan_cai','lujie_guan','yin_guan','yin_guan_shishang','ren_guan'].includes(id)) {
    return sign(BAD, '正官相合，牵制所用之官', '论行运');
  }
  if (r.strength.day === '甲' && r.strength.month === '辰' && '戊癸'.includes(gan) &&
      ['正印','偏财'].includes(r.usefulGod)) {
    return sign(BAD, '甲用辰月，戊癸相合，财印两失', '论杂气如何取用');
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
    return sign(GOOD, god === '七杀' ? '伤官与来杀相合，取合杀留官' : '有合伤存官的救应', '论相神紧要');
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
  // 合绊按实际任务取证。要求此职只有一个承当者，不能把合住闲干当成救应。
  const only = roles => stems.filter(s => roles.includes(GROUP[s.god])).length === 1;
  const has = roles => stems.some(s => roles.includes(GROUP[s.god]));
  const hurt = why => sign(BAD, why, '论相神紧要');
  const save = why => sign(GOOD, why, '论用神成败救应');
  if (role === '官' && id === 'shang_guan' && r.strength.self === '金' && has('财印') && !has('伤')) {
    return hurt('所取正官受合，伤官用官的配合受阻');
  }
  if (role === '杀' && id === 'shang_daisha' && has('财')) return save('伤官生财又透杀，合杀存财');
  if (role === '印' && only('印')) {
    if (['guan_shang_yin', 'yin_guan_shishang'].includes(id) && !'伤食'.includes(GROUP[god])) {
      return hurt('牵制唯一能制食伤护官的印');
    }
    if (['yin_cai', 'yin_plain', 'yin_guan', 'yin_sha', 'yin_shishang'].includes(id) &&
        GROUP[god] === '财' && !has('劫') && r.strength.verdict !== '偏强') {
      return sign(BAD, '财与所用之印作合，印受牵制，未见劫财护印', '论杂气如何取用');
    }
    if (['guan_yin', 'lujie_guan_yin'].includes(id) && GROUP[god] === '财' &&
        r.strength.verdict === '偏弱') return hurt('身轻赖印，唯一护官生身的印被财合住');
    if (['sha_shizhi', 'lujie_sha_shi'].includes(id) && GROUP[god] === '财' && has('食')) {
      return save('合印存食，使食神仍能制杀');
    }
  }
  if (role === '财' && only('财')) {
    if (['shi_shengcai', 'shi_yin_cai', 'lujie_cai_shishang', 'yin_use_cai'].includes(id)) {
      return hurt('原局所用之财只有一位，逢合受牵制');
    }
    if (id === 'shang_caiyin' && !has('官杀') && stems.filter(s => GROUP[s.god] === '印').length > 1) {
      return hurt('印多所需的财受合，财不能制印');
    }
    if (['shang_peiyin', 'shi_shaying', 'sha_yinhua'].includes(id) && has('印') && !has('劫')) {
      return save('牵住克印的财，原有之印得护');
    }
  }
  if ('食伤'.includes(role) && only('食伤')) {
    if (['lujie_shishang', 'lujie_cai_shishang', 'yin_shishang'].includes(id) &&
        '印官'.includes(GROUP[god]) && !has('官杀')) {
      return hurt('唯一能泄秀或化劫的食伤受合');
    }
    if (role === '食' && id === 'cai_sha' && !has('印官')) return hurt('制杀生财的食神被合，七杀少了制伏');
    if (role === '食' && id === 'shi_daisha' && god === '正官') return hurt('所透食神被官合住，制杀受阻');
  }
  if (role === '杀' && id === 'yin_sha' && !has('官财') && r.strength.verdict === '偏弱') {
    return hurt('原用杀生印，杀受合使生印之力减弱');
  }
  if (role === '劫' && has('财') && id === 'yin_cai' && !has('官')) return hurt('原来护印的劫财受合');
  if (role === '劫' && god === '七杀' && id === 'ren_uncontrolled') {
    return sign(BAD, '刃透合杀，所来之杀难制刃', '论阳刃');
  }
  if (role === '劫' && god === '七杀' && ['guan_plain', 'guan_cai', 'guan_yin', 'guan_caiyin'].includes(id)) {
    return save('劫财合来杀，官得留清');
  }
  if (role === '劫' && god === '七杀' && ['cai_plain','cai_shisheng','cai_peiyin'].includes(id)) {
    return save('劫财合来杀，财得保留');
  }
  if (role === '印' && god === '伤官' && ['guan_yin','lujie_guan_yin'].includes(id)) {
    return sign(id === 'guan_yin' ? GOOD : STABLE, '原印合住来伤，伤官受制，所用正官得护', '论行运');
  }
  if (role === '印' && god === '伤官' && id === 'shang_guan' && has('官') && !has('杀')) {
    return sign(STABLE, '来伤受印牵制，未另伤官星', '论相神紧要');
  }
  if (role === '伤' && god === '七杀' && ['yin_shishang','lujie_shishang'].includes(id) && !has('官财')) {
    return sign(STABLE, '原伤官合住来杀，杀得牵制，不能再兼取伤官泄秀', '论十干合而不合');
  }
  if (role === '杀' && god === '伤官' && id === 'lujie_sha' && !has('财印食')) {
    return sign(GOOD, '禄劫透杀，伤官合杀，补上制伏的条件', '论建禄月劫');
  }
  return unclear();
}

const ROOT_RULES = {
  guan_shang_yin: '印财官', guan_cai: '印', guan_caiyin: '印财', guan_yin: '财印',
  cai_guan: '印', cai_sha: '印财食伤', cai_shisheng: '食财', cai_shangguan: '财', cai_hurt: '财',
  yin_guan: '财食伤', yin_shishang: '财食伤', yin_guan_shishang: '印食伤', yin_guansha: '印食伤',
  yin_cai: '财官印', yin_sha_shishang: '印食伤财', yin_sha: '财食伤',
  shi_daisha: '食伤财印', shi_shaying: '印财食伤', shi_shengcai: '财食', shi_yin_cai: '财印食伤',
  sha_shizhi: '印食杀', sha_yinhua: '印财', sha_cai_quyin: '食伤财印',
  shang_peiyin: '财印', shang_shengcai: '财伤', shang_caiyin: '财印', shang_guan: '财印',
  shang_daisha: '印伤食财', shang_shaying: '印食伤财', ren_guan: '印食伤财',
  ren_sha: '印杀', ren_guansha: '财食伤', lujie_shishang: '财印', lujie_guan_cai: '印财',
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
    shi_summer: '印', yin_use_cai: '财', guan_caiyin: '财印', yin_shishang: '食伤',
    sha_quguan: '伤', cai_sha: '食', yin_cai: '劫', shang_guan: '印'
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
    const first = roots(c.gan, zhi).length && !before.some(b => roots(c.gan, b).length);
    if (!clash && (strongRoot(c.gan, zhi) || first)) {
      if (id === 'yin_shishang' && (r.strength.verdict !== '偏强' || !profile.印.deep)) continue;
      if (id === 'cai_sha' && (has('印') || has('官'))) continue;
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
  if (strongRoot(day, zhi) && !weak && ['guan_cai','cai_guan','sha_yinhua','yin_sha','yin_sha_shishang',
    'yin_guansha','ren_guansha','lujie_cai_sha'].includes(id)) {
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
    if (strongRoot(g, zhi) && !before.some(b => strongRoot(g, b)) &&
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
  if (match.some(s => heldElsewhere(r, s))) return null;
  const has = roles => r.evidence.stems.some(s => roles.includes(GROUP[s.god]) && !heldElsewhere(r, s));
  const month = pillars[1].zhi;
  if (month === '辰' && group.branches === '申子辰' && day === '丁' && has('官') && !has('杀伤')) {
    return sign(GOOD, '辰月壬官已透，水局补足官根');
  }
  if (month === '亥' && group.branches === '亥卯未' && day === '壬' && r.pattern === '建禄格' &&
      r.usefulGod === '正官' && has('官') && !has('杀')) {
    return has('印') ? sign(STABLE, '禄转为伤，已有庚辛印制伤护官，变格而不忌')
      : sign(BAD, '建禄用官转见伤官，未见庚辛印制伤');
  }
  if (r.mixedMonth && group.branches.includes(month) && role === '印' && GROUP[r.usefulGod] === '印' &&
      !has('财') && !profile.印.heavy) return sign(GOOD, '印绶既透又会，透干会支相成');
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
  // 《论相神紧要》会支可以补原缺的配合，须三字俱全，且不能同时资杀或损官。
  if (['建禄格','月劫格'].includes(r.pattern) && group.branches.includes(month) &&
      !has('官杀印') && ['食','伤'].includes(GROUP[tenGod(day, center)])) {
    if (has('财')) return conclusion(GOOD, '补齐' + group.name + '，会食伤化劫，原透之财得生',
      '论相神紧要','论建禄月劫');
    if (has('食伤') && r.strength.verdict === '偏强') return conclusion(GOOD,
      '补齐' + group.name + '，原透食伤得会支泄秀', '论相神紧要');
  }
  if (role === '财' && ['shi_shengcai','shang_shengcai','lujie_cai_shishang','cai_shisheng','cai_shangguan'].includes(id) &&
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
  if (role === '财' && ['cai_guan','guan_cai','lujie_guan_cai'].includes(id) &&
      !has('伤杀') && r.strength.verdict === '偏强') return sign(GOOD, '身有承接，所透财再会支，财能生官');
  if (role === '财' && ['cai_sha','sha_cai','sha_plain','yin_cai'].includes(id) &&
      !has('劫食伤官') && !r.phaseGod.candidates.some(c => c.rescueTarget != null)) {
    if (id === 'yin_cai') return sign(BAD, '财已透又会局，克印而未见护印之劫');
    if (!has('印')) return sign(BAD, '财已透又会局，生杀而未见制化');
  }
  if (role === '食' && ['sha_shizhi','lujie_sha_shi'].includes(id) && profile.杀.deep &&
      !profile.食.heavy && !has('财印')) return sign(GOOD, '杀有重根，食已透又会局，能助制伏');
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
  if (kind === '印' && has('财') && !has('劫') && !has('官') && !has('杀') &&
      current === '官' && !any('食伤') && id !== 'yin_use_cai') {
    return hit(GOOD, '财印之间有官承接，财生官而官生印', '论印绶取运');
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
  const previous = monthConflict(before, 4, pillars[2].gan);
  const after = monthConflict([...before, zhi], 4, pillars[2].gan);
  if (previous.type === 'direct' && after.type === 'relief' && after.clues.length === 1) {
    return conclusion(GOOD, zhi + '到，' + after.clues[0] + '牵住原冲的一端，出现护月令的条件', '论刑冲会合解法');
  }
  if (previous.type === 'relief' && after.type === 'competing') {
    return conclusion(BAD, zhi + '补齐' + after.group + '，原先解冲的一支另入三合，月令再受冲', '论刑冲会合解法');
  }
  return null;
}

// 这些取运条款先问轻重、去留或制化。分不出主次与没有具体条款分列。
const COMPARISONS = {
  guan_caiyin: '财印比劫官', guan_cai: '财官比劫', guan_yin: '财印比劫', guan_daisha: '财印食伤比劫',
  cai_guan: '比劫伤', cai_peiyin: '财印', cai_shisheng: '财食比劫印', cai_hurt: '财印官杀',
  cai_plain: '比劫印伤', cai_sha: '财印食伤比劫', yin_guan: '财食伤', yin_shishang: '财食伤官杀',
  yin_plain: '财食伤杀', shi_daisha: '财食伤', shi_shengcai: '财食比劫', sha_guan: '食比劫印',
  sha_plain: '印食', sha_shizhi: '财食杀比劫', sha_cai: '财印食比劫杀', sha_cai_quyin: '财印食杀',
  shang_shengcai: '财印比劫伤', shang_caiyin: '财印', shang_daisha: '财食伤比劫', shang_guan: '食伤比劫',
  ren_guan: '印比劫官', ren_sha: '财杀印食伤比劫', lujie_cai_shishang: '财印比劫',
  lujie_shishang: '印', lujie_sha_shi: '杀食', lujie_sha_cai: '杀食'
};

function needsComparison(r, role) {
  return r.strength.verdict === '强弱未定' && '印比劫'.includes(role) ||
    COMPARISONS[r.subPattern.id]?.includes(role);
}

// 大运只补正在生效的配合，不改月令，不使用新干虚构年月时位置。
// 只在有具体取运分支的变化时复核。原有争合、相神受伤或会局改格时停用。
function duringLuck(pillars, r, parent, gan, god, profile) {
  if (!parent || r.contextBranch || r.phaseGod.warnings.length ||
      parent.groups.some(g => isFormation(g) && g.branches.includes(pillars[1].zhi))) return null;
  const prior = parent.ganZhi[0];
  const former = tenGod(pillars[2].gan, prior);
  const stems = r.evidence.stems;
  if (GROUP[former] === GROUP[god] || stems.some(s => GROUP[s.god] === GROUP[former] || s.gan === HE[prior]) ||
      r.combines.some(p => ['adjacent','spaced'].includes(p.type))) return null;
  const temp = { gan: prior, god: former, label: '大运干', index: 4 };
  const view = { ...r, evidence: { ...r.evidence, stems: [...stems, temp] } };
  const sub = detectSubPattern(view);
  if (!sub || sub.id === r.subPattern.id) return null;
  // 允许大运补全原来的单一路径。不能借此跳到互相竞争的官杀、财印分支。
  const paths = {
    guan_plain: ['guan_cai','guan_yin','guan_shang','guan_daisha'],
    guan_cai: ['guan_caiyin','guan_daisha'], guan_yin: ['guan_caiyin','guan_shang_yin'],
    guan_shang: ['guan_shang_yin'], cai_plain: ['cai_guan','cai_shisheng','cai_sha','cai_peiyin'],
    yin_plain: ['yin_guan','yin_sha','yin_cai','yin_shishang'], yin_guan: ['yin_guan_shishang'],
    yin_sha: ['yin_sha_shishang'], yin_shishang: ['yin_sha_shishang','yin_guan_shishang'],
    shi_plain: ['shi_shengcai','shi_daisha','shi_xiao'], shi_xiao: ['shi_yin_cai'],
    shi_daisha: ['shi_shaying'], sha_plain: ['sha_shizhi','sha_yinhua','sha_cai','sha_guan'],
    shang_plain: ['shang_shengcai','shang_peiyin','shang_daisha'], shang_daisha: ['shang_shaying'],
    ren_uncontrolled: ['ren_guan','ren_sha'], lujie_guan: ['lujie_guan_cai','lujie_guan_yin'],
    lujie_cai: ['lujie_cai_shishang'], lujie_sha: ['lujie_sha_shi']
  };
  if (!paths[r.subPattern.id]?.includes(sub.id)) return null;
  view.subPattern = sub;
  view.phaseGod = analyzePhaseGod(view, [...pillars.map(p => p.zhi), parent.ganZhi[1]]);
  const lead = '大运' + prior + former + '补入后，按“' + sub.label + '”复核，';
  if (HE[gan] === prior) {
    // 没有证据证明运干是助力，就不能仅因合住它而倒推受损。
    const earlier = stemSignal(r, former, profile);
    if (!earlier) return null;
    const met = meeting(view, gan, god, null);
    if (!met || met.pending || met.tone === earlier.tone) return null;
    return { ...met, reason: lead + met.reason.replace('原局', '运中'),
      chapters: [...new Set(['论行运', ...met.chapters])], replaces: 'stem' };
  }
  const rule = stemSignal(view, god, profile);
  if (!rule || rule.chapter !== sub.chapter) return null;
  return conclusion(rule.tone, lead + gan + god + '，' + rule.reason, '论行运', rule.chapter);
}

function judgePeriod(pillars, r, layer, profile, parent) {
  const [gan, zhi] = layer.ganZhi;
  const god = tenGod(pillars[2].gan, gan);
  const prefix = gan + '为' + god;
  const month = pillars[1].zhi;
  const match = stemSignal(r, god, profile);
  const joins = meeting(r, gan, god, parent);
  const order = orderedEffect(r, gan, god, parent, profile);
  if (order?.replaces && parent.groups.some(g => isFormation(g) && g.branches.includes(month))) {
    return undecided('运变', '大运已会动月令，本年虽见' + prefix + '，仍需先辨成格变格', '论行运成格变格');
  }
  const revised = !joins && (!order || order.pending) && duringLuck(pillars, r, parent, gan, god, profile);
  const stem = joins || revised || order || protectedEffect(r, month, gan, god, profile) ||
    (match && conclusion(match.tone, prefix + '，' + match.reason, match.chapter)) ||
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
  if (change) branches.push({ ...change, source: 'month', replaces: 'month' });
  if (!monthForms.length && forms.length === 1 && !change && !r.conflict) {
    const effect = formation(r, forms[0], pillars, profile);
    if (effect) branches.push(effect);
  }
  if (monthForms.length && !change) {
    const formed = forms.length === 1 && !r.conflict && formation(r, monthForms[0], pillars, profile);
    if (!formed || stem?.pending) {
      return pending('会局', '月令参与' + monthForms.map(g => g.name).join('、') +
        '，取用变化与原配合仍需分辨', '论行运成格变格');
    }
    branches.push(formed);
  }
  if (CLASH[month] === zhi) {
    const clash = zhi + '冲月令' + month;
    const type = layer.change.conflictType;
    const tomb = tombImpact(month, r.usefulGod, r.evidence.stems);
    if (tomb?.type === 'earth' && !layer.groups.length) {
      // 土财官已透，即使又见库支，也不能将冲动当作冲克。
      branches.push(conclusion(STABLE, clash + '，' + tomb.text, '论墓库刑冲之说'));
    } else if (type === 'weakened' && r.pattern === '正官格') {
      branches.push(conclusion(STABLE, clash + '，甲用酉官，本命巳酉相会，卯冲无力', '论行运'));
    } else if (type === 'mixed') {
      const all = pillars.map(p => p.zhi).concat(parent ? [parent.ganZhi[1], zhi] : [zhi]);
      const count = b => all.filter(x => x === b).length;
      const free = !all.includes(PAIR[month]) && !all.includes(PAIR[zhi]) && !forms.length &&
        ![...r.evidence.groups, ...(parent?.groups || [])].some(g => g.kind === '三合' &&
          (g.branches.includes(month) || g.branches.includes(zhi)));
      if (free && count(month) === 2 && count(zhi) === 2 && !'辰戌丑未'.includes(month)) {
        branches.push(conclusion(BAD, clash + '，两支对两支，运中补齐第二重冲', '论行运'));
      } else if (free && count(month) === 2 && count(zhi) === 1 && !'辰戌丑未'.includes(month)) {
        branches.push(conclusion(STABLE, clash + '，两重月支遇一冲，单看此冲不足判破', '论行运'));
      } else return pending('冲合', clash + '，涉及的地支有重复或另见刑，不能只按一冲论', '论刑冲会合解法');
    } else if (type === 'relief') {
      const all = pillars.map(p => p.zhi).concat(parent ? [parent.ganZhi[1], zhi] : [zhi]);
      const { clues } = monthConflict(all, 4, pillars[2].gan);
      const bothPaired = clues.length === 2 && clues.every(c => c.endsWith('六合'));
      if ((!bothPaired && clues.length !== 1) || layer.groups.some(g => g.kind === '三刑') || tomb) {
        return pending('冲合', clash + '，另有会合，解冲程度未明', '论刑冲会合解法');
      }
      branches.push(conclusion(STABLE, clash + '，另有' + clues.join('、') + '牵制，不单取冲破', '论刑冲会合解法'));
    } else if (tomb) {
      if (tomb.type === 'tomb' || layer.groups.some(g => g.kind === '三刑')) {
        return pending('库冲', clash + '，' + tomb.text + '，仍须辨别其他牵制', '论墓库刑冲之说');
      }
      branches.push(conclusion(tomb.type === 'earth' ? STABLE : BAD,
        clash + '，' + tomb.text, '论墓库刑冲之说'));
    } else {
      branches.push(conclusion(BAD, clash + (type === 'competing' ? '，六合一方另被会局牵制' : '，未见解冲条件'), '论刑冲会合解法'));
    }
    branches.at(-1).source = 'month';
  } else if (!layer.groups.length && !change) {
    const effects = rootEffects(pillars, r, zhi, parent, profile);
    // 即便同向，也要保留独立根气，否则后来合去运干时会一并丢失。
    for (const effect of effects) {
      if (branches.some(f => f.reason === effect.reason)) continue;
      // 官已露而遭合、混、重、伤，植根不能当作另有制护。
      if (stem?.tone === BAD && effect.tone === GOOD && effect.targets?.some(g =>
        tenGod(pillars[2].gan, g) === '正官')) continue;
      // 干合去留未明时，不以同一对干所得之根定向。
      if ((joins || order) && (effect.targets?.some(g => [gan, HE[gan], parent?.ganZhi[0]].includes(g)) || !effect.targets)) continue;
      branches.push(effect);
    }
  }
  if (stem) facts.push({ ...stem, source: 'stem' });
  facts.push(...branches);
  if (!facts.length) {
    const incomplete = needsComparison(r, GROUP[god]);
    return undecided(incomplete ? '轻重' : '无条款', prefix + '。按“' + r.subPattern.label +
      '”取运，' + (incomplete ? '还缺能分辨轻重或制护的条件' : '已核正文未见足以单定这组干支方向的条款'), r.subPattern.chapter);
  }
  // 如果争合牵涉所用之官或关键相神，别处得根或解冲不能独自证明这条配合仍然成立。
  const uncertain = joins?.tone === OPEN && r.evidence.stems.some(s => s.gan === HE[gan] &&
    (s.god === r.usefulGod || s.god === '正官' || r.phaseGod.candidates.some(c => c.index === s.index)));
  const tone = uncertain || (stem?.pending && !branches.some(b => [GOOD, BAD].includes(b.tone)))
    ? OPEN : combine(facts.map(f => f.tone));
  return {
    tone, reason: facts.map(f => f.reason).join('。'),
    chapters: [...new Set(facts.flatMap(f => f.chapters))],
    effects: facts.filter(f => !unresolved(f.tone)).map(f => ({ source: f.source || 'branch', tone: f.tone })),
    replaces: facts.flatMap(f => f.replaces || []),
    pending: tone === OPEN ? stem?.pending : undefined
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
    const revealed = [parent, layer].filter(Boolean).map(l => l.ganZhi[0]).filter(g => element(g) === element(main));
    if (shown.length) shown.forEach(s => active.add(s.gan));
    else if (revealed.length) revealed.forEach(g => active.add(g));
    else if (['财','印'].includes(GROUP[tenGod(day, main)])) active.add(main);
    else return null;
    chapter = '论用神变化';
  } else if (r.pattern === '杂气兼透') chapter = '论杂气如何取用';
  else if (r.pattern === '多干并透') {
    for (const g of direct) if (['比肩','劫财'].includes(tenGod(day, g))) active.delete(g);
  } else return null;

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
  if (layer.groups.length || zhi === CLASH[pillars[1].zhi] || HE[gan] === parent?.ganZhi[0]) return null;
  const positions = stems.filter(s => !heldElsewhere(r, s));
  const has = key => positions.some(s => GROUP[s.god] === key);
  const any = keys => [...keys].some(has);
  const includes = key => scope?.gods.some(g => GROUP[g] === key);
  const hit = (tone, why, chapter = '论用神成败救应') => ({
    ...conclusion(tone, '只就本层配合看，' + gan + god + '出现，' + why, chapter),
    conditional: true
  });
  const targets = stems.filter(s => s.gan === HE[gan]);
  if (targets.length) {
    // 尚未决定主格时，合住一方也可以补上禄劫所缺的取清条件。
    if (targets.length !== 1 || stems.some(s => s.gan === gan) || parent?.ganZhi[0] === gan ||
        positions.length !== stems.length || !['建禄格','月劫格'].includes(r.pattern)) return null;
    const bound = GROUP[targets[0].god];
    if (bound === '杀' && has('财') && !has('官')) return hit(GOOD, '财杀并透，合杀存财', '论建禄月劫');
    if (bound === '杀' && has('官')) return hit(GOOD, '官杀并透，合杀留官', '论建禄月劫');
    if (bound === '官' && has('杀') && has('食')) return hit(GOOD, '合官留杀，原有食神可制杀', '论建禄月劫');
    return null;
  }
  if (has(role)) return null;
  if (['建禄格', '月劫格'].includes(r.pattern)) {
    if (has('财') && has('杀') && !any('官印伤食') && role === '食') {
      return hit(GOOD, '禄劫财杀并透，食神制杀兼生财', '论建禄月劫');
    }
    if (!any('官杀财食伤') && has('印')) {
      if (role === '官') return hit(GOOD, '禄劫新透官，已有印相护');
      if (role === '杀') return hit(BAD, '禄劫见杀印，无财官，未见制伏');
    }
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
    view.conflict = natalConflict(pillars.map(p => p.zhi), view.usefulGod, r.evidence.stems);
    view.subPattern = detectSubPattern(view);
    if (!view.subPattern) return unchosen();
    view.phaseGod = analyzePhaseGod(view, pillars.map(p => p.zhi));
    const item = judgePeriod(pillars, view, layer, profile, parent);
    results.push(item);
  }
  const names = gods.join('、');
  const tone = results[0].tone;
  if (unresolved(tone) || results.some(item => item.tone !== tone)) {
    if (joint && results.every(x => unresolved(x.tone) || x.tone === joint.tone)) {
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
    replaces: results[0].replaces.filter(source => results.every(item => item.replaces.includes(source))),
    effects: results.flatMap(item => item.effects),
    chapters: [...new Set([chapter, ...results.flatMap(x => x.chapters)])]
  };
}

export function periodVerdict(pillars, r, layer, profile, parent = null) {
  if (!layer || layer.ganZhi === '童限') return null;
  const judge = r.usefulGod && r.subPattern ? judgePeriod : byOptions;
  const result = judge(pillars, r, layer, profile, parent);
  return { ...result, reason: result.reason + '。' };
}
