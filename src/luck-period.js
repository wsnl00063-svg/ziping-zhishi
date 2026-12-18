import { CLASH, HE, PAIR, completeGroups, element, hideOf, tenGod } from './branches.js';
import { monthOptions, monthlyChange, keepsMonth, combinedDuty, jointUse } from './luck-month.js';
import { bindingDuty, bindingEvidence, soleDuty } from './luck-bindings.js';
import { balanceOf, balanceSignal, balanceEffects, supportByRoot } from './luck-balance.js';
import { commonJudgment, compareStrengths, describeTrials } from './luck-alternatives.js';
import { explainConditions } from './luck-conditions.js';
import { luJieChoice } from './pattern-context.js';
import { judgeRemaining } from './zhenquan.js';
import { reviewBinding } from './luck-rejudge.js';
import { monthConflict, natalConflict, rootKind, tombImpact } from './structure.js';
import { detectSubPattern } from './subpattern.js';
import { analyzePhaseGod } from './zhenquan-rules.js';
import { GROUP, GOOD, BAD, rootProfile, relativeSignal, stemSignal } from './luck-stems.js';
import { OPEN, SILENT, STABLE, unresolved, orderedEffect, protectedEffect } from './luck-sequence.js';
import { combine, unavailable, recordEffects, stemTransition, bindingChange, changedRelation,
  roleAfterBinding } from './luck-state.js';

const strongRoot = (gan, zhi) => ['本气', '长生'].includes(rootKind(gan, zhi));
const conclusion = (tone, reason, ...chapters) => ({ tone, reason, chapters });
const undecided = (pending, reason, chapter) => ({
  ...conclusion(pending === '无条款' ? SILENT : OPEN, reason, chapter), pending
});

// 《论行运》《论十干合而不合》按被合的那一干分喜忌。用官逢合、合一留一、
// 合去伤官与合伤相神不能共用同一个结论。岁运没有原局干位，不假设紧贴或合化。
function meeting(r, gan, god, parent, state) {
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
  if (unavailable(r, other) || stems.some(s => s.gan === gan)) return unclear();
  // 月令之外另有一位正偏财或正偏印时，不把合去一位说成全去。
  // 正偏同类能否接替原职，由合后的明干与根气另核。
  const left = state?.after?.of(role) || [];
  const savingSeal = role === '财' && ['yin_cai','yin_sha','yin_sha_shishang'].includes(id);
  const losingOnly = role === '财' && ['shang_shengcai','shi_shengcai','shi_yin_cai','lujie_cai_shishang',
    'yin_use_cai','cai_plain','lujie_cai'].includes(id) ||
    role === '印' && ['guan_shang_yin','sha_yinhua','shang_peiyin','cai_peiyin','shi_shaying',
      'shang_shaying','yin_guan_shishang'].includes(id) && GROUP[god] !== '伤';
  if (left.length && (savingSeal || losingOnly)) {
    const reason = savingSeal ? '只合住这一位财，尚有明财，不能径取合财存印' :
      '另见' + left.map(s => s.label + s.gan + s.god).join('、') + '，不能只凭这一合断原有作用尽失';
    return { ...undecided('干合', subject + '，' + reason, '论十干合而不合'), paired: true };
  }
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
    if ((['lujie_shishang', 'lujie_cai_shishang'].includes(id) ||
        id === 'yin_shishang' && r.strength.verdict === '偏强') &&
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

// 运支只给已经明透、确有制护作用的干提供根。绝不把某支本气视作另透一干。
// 分开核对添重根、无重根时另获浅根，以及唯一重根受冲。
function rootEffects(pillars, r, zhi, parent, profile) {
  const before = pillars.map(p => p.zhi);
  if (parent) before.push(parent.ganZhi[1]);
  const clash = before.includes(CLASH[zhi]);
  const id = r.subPattern.id;
  const effects = [];
  const rooted = (g, ...args) => effects.push({ ...conclusion(...args), targets: [g] });
  const helpers = r.phaseGod.candidates.filter(c => !c.boundBy.length && c.rescueTarget == null &&
    !unavailable(r, c));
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
        !unavailable(r, officers[0])) {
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
    const first = rootKind(c.gan, zhi) && !before.some(b => rootKind(c.gan, b));
    const shallow = rootKind(c.gan, zhi) && !before.includes(zhi) && !profile.byStem[c.gan].maxDeep &&
      c.index !== 2 && !r.phaseGod.warnings.length && !r.reversals.length;
    if (!clash && (strongRoot(c.gan, zhi) || first || shallow)) {
      if (id === 'yin_shishang' && (r.strength.verdict !== '偏强' || !profile.印.deep)) continue;
      if (id === 'cai_sha' && (has('印') || has('官'))) continue;
      if (r.strength.verdict === '偏弱' && '官财食伤'.includes(GROUP[c.god])) continue;
      if (GROUP[c.god] === '财' && has('劫') && !has('食') && !has('官')) continue;
      if (GROUP[c.god] === '印' && has('财') && !has('官')) continue;
      rooted(c.gan, GOOD, zhi + '为' + name + '添' + rootKind(c.gan, zhi).replace(/根$/, '') + '根，助其发挥作用',
        '论喜忌干支有别', '论支中喜忌逢运透清');
    } else if (clash && before.filter(b => rootKind(c.gan, b)).length === 1 &&
        strongRoot(c.gan, CLASH[zhi]) && !rootKind(c.gan, zhi) &&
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
        candidates.some(c => c.index === s.index) || unavailable(r, s)) continue;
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
  const firstDayRoot = !before.some(b => rootKind(day, b)) && rootKind(day, zhi);
  const support = ['guan_cai','guan_caiyin','cai_guan','cai_shisheng','cai_peiyin',
    'shi_daisha','sha_guan','shang_shengcai','sha_yinhua','yin_sha','yin_sha_shishang','yin_guansha'].includes(id) ||
    id === 'shi_shengcai' && profile.财.deep && profile.食.deep ||
    id === 'guan_yin' && profile.官.deep || id === 'shang_daisha' && profile.杀.deep ||
    id === 'cai_sha' && !has('印') && (has('食') || helpers.some(c => c.god === '食神'));
  if (weak && support && (strongRoot(day, zhi) || firstDayRoot)) {
    rooted(day, GOOD, '身轻，' + zhi + (firstDayRoot ? '使日主首次得' + firstDayRoot.replace(/根$/, '') + '根' : '为日主添重根') +
      '，能助身', r.subPattern.chapter, '论十干得时不旺失时不弱');
  }
  return effects;
}

// 原局中的忌神得根、相神第一次通根，须有原来的生克对象仍在。
// 只核对实际明干及喜忌，不让另一位同类干代替它受合或取得根气。
function rootedChange(r, state, zhi, profile) {
  if (!state.after || r.phaseGod.warnings.length || r.reversals.length) return [];
  const id = r.subPattern.id;
  const has = state.after.has;
  const hits = [];
  for (const s of state.after.stems) {
    if (s === state.incoming || s.index === 4) continue;
    const role = GROUP[s.god];
    const old = profile.byStem[s.gan];
    const root = rootKind(s.gan, zhi);
    if (!root || old.disturbed || old.count && !strongRoot(s.gan, zhi)) continue;
    const add = (tone, text, chapter = '论用神成败救应') => hits.push({
      ...conclusion(tone, zhi + '为' + s.label + s.gan + s.god + '添' + root.replace(/根$/, '') + '根，' + text,
        chapter, '论支中喜忌逢运透清'), targets: [s.gan]
    });
    if (role === '杀' && ['cai_sha','sha_cai'].includes(id) && !has('食伤印官') && has('财')) {
      add(BAD, '原有财资杀而无制化，杀又得根');
    }
    if (role === '伤' && ['guan_shang','lujie_guan','cai_hurt'].includes(id) &&
        has('官') && !has('印杀财')) add(BAD, '原伤克官，未见财印解救');
    if (s.god === '偏印' && id === 'shi_xiao' && !has('财杀') && has('食')) add(BAD, '原枭夺食，未见财护');
    if (role === '财' && has('杀') && ['cai_sha','sha_cai','sha_plain'].includes(id) &&
        !has('印官食伤劫')) add(BAD, '财得根而资杀，未见制化');
    if (role === '财' && !old.count && ['shi_shengcai','shang_shengcai'].includes(id) &&
        !has('劫杀官印') && r.strength.verdict === '偏强') add(GOOD, '身强而所生之财由无根转为有根', r.subPattern.chapter);
    if (role === '印' && !old.count && ['cai_peiyin','guan_yin','shang_peiyin'].includes(id) &&
        !has('财') && r.strength.verdict === '偏弱') add(GOOD, '原来帮身之印开始有根', '论相神紧要');
    if (role === '食' && ['sha_shizhi','lujie_sha_shi','cai_sha'].includes(id) &&
        old.light && profile.杀.deep && !has('官印')) add(GOOD, '杀重食轻，助制杀的食神', r.subPattern.chapter);
    if (role === '杀' && ['sha_shizhi','lujie_sha_shi'].includes(id) && old.light && profile.食.heavy &&
        !has('官印财')) add(GOOD, '食重杀轻，助所制之杀', r.subPattern.chapter);
  }
  return hits;
}

// 「旺乡」查根，不把支本气提成运干。必须先有承担这一作用的明干或已定的月令用神。
// 干支同类时只论助原有之神，绝不移用重官、官杀再透、天干相合等条款。
const ROOT_LANDS = {
  guan_yin: ['财', ''], guan_shang_yin: ['官印', '财'], guan_cai: ['印', ''],
  cai_guan: ['印', ''], cai_peiyin: ['官', ''], cai_shangguan: ['财', '杀'],
  yin_guan_shishang: ['官印', '食伤'], yin_shishang: ['食伤', ''],
  yin_sha: ['食伤', '财'], yin_sha_shishang: ['印食伤', '财'],
  yin_cai: ['劫官印', '财'], yin_guansha: ['食伤印', '财'],
  shi_shaying: ['印', '财'], shi_yin_cai: ['财食伤', '印'],
  sha_yinhua: ['印伤', '财'], shang_peiyin: ['印官杀', '财'],
  shang_shaying: ['印食伤', '财'], shang_guan: ['财印', '食伤'],
  ren_guan: ['财', ''], ren_guansha: ['食伤', '财'],
  lujie_guan_cai: ['财官印', ''], lujie_guan_yin: ['财', ''],
  lujie_shishang: ['财', ''], lujie_guansha: ['食伤', '财印']
};

function landEffect(r, state, zhi, profile) {
  const id = r.subPattern.id;
  const rule = ROOT_LANDS[id];
  if (!rule || !state.after || r.reversals.length || r.phaseGod.warnings.length) return null;
  const has = state.after.has;
  const positions = state.after.stems.filter(s => s !== state.incoming);
  const use = GROUP[r.usefulGod];
  const hidden = hideOf(r.strength.month).find(g => tenGod(r.strength.day, g) === r.usefulGod);
  if (hidden && !state.before.has(use) && !r.evidence.stems.some(s => s.god === r.usefulGod)) {
    positions.push({ label: '月令所取', gan: hidden, god: r.usefulGod });
  }
  const hits = [];
  for (const s of positions) {
    const role = GROUP[s.god];
    if (!strongRoot(s.gan, zhi) || profile.byStem[s.gan].disturbed) continue;
    if (!rule.some(list => list.includes(role))) continue;
    if (id === 'guan_shang_yin' && role === '财' && state.after.of('印').length > 1) continue;
    if (id === 'guan_yin' && (r.strength.verdict === '偏弱' || profile.官.heavy)) continue;
    if (id === 'yin_shishang' && (r.strength.verdict !== '偏强' || !profile.印.deep)) continue;
    if (id === 'shang_guan' && (r.strength.self !== '金' || !has('财印'))) continue;
    if (role === '财' && has('劫') && !has('官食伤')) continue;
    if (role === '印' && has('财') && !has('官') && id !== 'yin_cai') continue;
    const tone = rule[0].includes(role) ? GOOD : BAD;
    const reason = zhi + '为' + s.label + s.gan + s.god + '添' + rootKind(s.gan, zhi) +
      '根，' + r.subPattern.label + (tone === GOOD ? '喜' : '忌') + role + '旺';
    hits.push({ ...conclusion(tone, reason, r.subPattern.chapter, '论支中喜忌逢运透清'), targets: [s.gan] });
  }
  return hits.length && hits.every(e => e.tone === hits[0].tone) ? hits[0] : null;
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
  if (match.some(s => unavailable(r, s))) return null;
  const has = roles => r.evidence.stems.some(s => roles.includes(GROUP[s.god]) && !unavailable(r, s));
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
function interaction(r, gan, god, state, profile) {
  const stems = r.evidence.stems;
  const current = GROUP[god];
  const prior = state.prior?.gan;
  const fromLuck = state.priorFree;
  const has = state.before.has;
  const any = has;
  const kind = GROUP[r.usefulGod];
  const lu = ['建禄格','月劫格'].includes(r.pattern);
  const id = r.subPattern.id;
  const hit = (tone, why, chapter = '论用神成败救应') => conclusion(tone,
    (fromLuck ? '大运' + prior + '为' + tenGod(r.strength.day, prior) + '，' : '') +
    gan + '为' + god + '，' + why, chapter);
  if (has(current)) return null;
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
  if (c.rescueTarget != null || unavailable(r, c)) return null;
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
// 《论刑冲会合解法》丙生子月的子卯刑。只处理原例中涉及月官的一对，
// 包括新增刑、解刑及六合一方被三合牵走。原有刑无变化时不重复报。
function penalty(pillars, r, parent, zhi) {
  if (pillars[1].zhi !== '子') return null;
  const before = pillars.map(p => p.zhi);
  if (parent) before.push(parent.ganZhi[1]);
  const all = [...before, zhi];
  if (pillars[2].gan === '甲' && GROUP[r.usefulGod] === '印' && zhi === '戌' &&
      before.filter(b => b === '卯').length === 2 && before.filter(b => b === '子').length === 1 &&
      !before.some(b => '戌辰酉午丑'.includes(b)) && !completeGroups(all).some(g => g.kind === '三合')) {
    return conclusion(BAD, '甲日子月，戌与两卯之一合，余卯刑子，月令之印受刑', '论刑冲会合解法');
  }
  if (pillars[2].gan !== '丙' || r.pattern !== '正官格') return null;
  if (!all.includes('卯') || all.includes('午') ||
      [...'子卯丑戌酉'].some(b => all.filter(x => x === b).length > 1)) return null;
  function release(list) {
    const groups = completeGroups(list).filter(g => g.kind === '三合');
    const links = groups.filter(g => /[子卯]/.test(g.branches)).map(g => g.name);
    for (const b of '子卯') {
      const partner = PAIR[b];
      if (list.includes(partner) && !groups.some(g => g.branches.includes(partner))) links.push(b + partner + '六合');
    }
    if (list.includes('酉') && !list.includes('辰') && !groups.some(g => g.branches.includes('酉'))) links.push('卯酉冲');
    return links;
  }
  const prior = release(before);
  const next = release(all);
  if (prior.length > 1 || next.length > 1) return null;
  const sign = (tone, text) => conclusion(tone, text, '论刑冲会合解法', '论正官取运');
  if (zhi === '卯') return next.length ? sign(STABLE, '卯刑月令子，另有' + next[0] + '解刑，月官有护')
    : sign(BAD, '丙日用子月之官，卯刑子，未见解刑');
  if (!prior.length && next.length) return sign(GOOD, next[0] + '解子卯刑，月官得护');
  if (prior.length && !next.length && prior[0].endsWith('六合')) {
    return sign(BAD, prior[0] + '的一支另入三合，子卯复刑，月官受损');
  }
  return null;
}

function relief(pillars, parent, zhi) {
  const month = pillars[1].zhi;
  if ('辰戌丑未'.includes(month)) return null;
  const before = pillars.map(p => p.zhi);
  if (parent) before.push(parent.ganZhi[1]);
  if (!before.includes(CLASH[month])) return null;
  const previous = monthConflict(before, 4, pillars[2].gan);
  const after = monthConflict([...before, zhi], 4, pillars[2].gan);
  // 《论刑冲会合解法》二卯一子逢戌，一合而一刑。与《论行运》两申
  // 遇一寅参看，只类推到恰有二对一、唯一六合牵走重复一支的情形。
  const other = CLASH[month];
  const count = b => before.filter(x => x === b).length;
  const repeated = [month, other].find(b => count(b) === 2 && count(CLASH[b]) === 1);
  if (repeated && zhi === PAIR[repeated] && !count(zhi) && !count(CLASH[zhi]) &&
      !previous.clues.length && !completeGroups([...before, zhi]).some(g =>
        g.kind === '三合' && [month, other, zhi].some(b => g.branches.includes(b)))) {
    if (repeated === month) return undecided('冲合', zhi + '与两' + month +
      '都有合，未能确定余下受冲的是否为月令', '论刑冲会合解法');
    return conclusion(BAD, zhi + '合住两' + repeated + '之一，余下' + month + other +
      '一对相冲（依一合一刑类推）', '论刑冲会合解法', '论行运');
  }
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

const PRIMARY_PATHS = {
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

// 已有专条的配合优先。新增另一项互用或带忌仅在尚无结论时补查。
const ADDITIONAL_PATHS = {
  guan_cai: ['guan_shang'], cai_plain: ['cai_hurt'],
  cai_peiyin: ['cai_guan','cai_shisheng','cai_sha'], cai_shisheng: ['cai_sha','cai_guan'],
  shang_shengcai: ['shang_caiyin'], shang_peiyin: ['shang_caiyin','shang_shaying']
};

// 大运只补正在生效的配合，不改月令，不使用新干虚构年月时位置。
// 只在有具体取运分支的变化时复核。原有争合、相神受伤或会局改格时停用。
function duringLuck(pillars, r, parent, gan, god, profile) {
  if (!parent || r.contextBranch || r.phaseGod.warnings.length ||
      parent.groups.some(g => g.kind === '三合' && g.branches.includes(pillars[1].zhi))) return null;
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
  if (!PRIMARY_PATHS[r.subPattern.id]?.includes(sub.id)) return null;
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

// 运干已经实有作用，再核「运中加入、年干随后」的取运条款。限于原局的
// 互用、带忌或救应有明确承接，不能仅因加入了一个字便把原格换掉。
function activeRule(pillars, r, state, parent, profile) {
  if (!state.priorFree || !parent || r.contextBranch || r.reversals.length || r.phaseGod.warnings.length ||
      state.contacts.length || parent.groups.some(g => g.kind === '三合' && g.branches.includes(pillars[1].zhi))) return null;
  const { prior, incoming } = state;
  const stems = state.before.stems;
  if (stems.length !== r.evidence.stems.length + 1 || GROUP[prior.god] === GROUP[incoming.god]) return null;
  const view = { ...r, evidence: { ...r.evidence, stems } };
  const sub = detectSubPattern(view);
  if (!sub) return null;
  const original = r.subPattern.id;
  const simple = PRIMARY_PATHS[original]?.includes(sub.id) && !['guan_daisha','sha_guan'].includes(sub.id) &&
    original !== 'yin_sha' && original !== 'shang_daisha';
  if (sub.id !== original && !simple && !ADDITIONAL_PATHS[original]?.includes(sub.id)) return null;
  if (parent.judgment.pending && !['轻重','无条款'].includes(parent.judgment.pending)) return null;
  if (parent.judgment.pending && !profile.byStem[prior.gan].deep) return null;
  view.subPattern = sub;
  view.phaseGod = analyzePhaseGod(view, [...pillars.map(p => p.zhi), parent.ganZhi[1]]);
  const rule = stemSignal(view, incoming.god, profile) || relativeSignal(view, incoming.god, profile);
  if (!rule || view.phaseGod.warnings.length) return null;
  if (sub.id === original && GROUP[prior.god] === '比') return null;
  return conclusion(rule.tone, '大运' + prior.gan + prior.god + '已透，按“' + sub.label +
    '”合看' + incoming.gan + incoming.god + '，' + rule.reason.replaceAll('原局','运中'), '论行运', rule.chapter);
}

// 《论行运》明确分开同五行的干、支。透干帮身只是局部作用，须身轻且未遭合绊才取助。
function directSupport(pillars, r, gan, zhi) {
  const day = pillars[2].gan;
  const month = pillars[1].zhi;
  const winterFire = day === '丙' && month === '子' && pillars[0].zhi === '亥' && '丙丁'.includes(gan);
  const ding = day === '丁' && month === '亥' && gan === '丙' &&
    r.evidence.stems.some(s => s.index === 0 && s.gan === '壬');
  if (!winterFire && !ding) return null;
  const text = (winterFire ? '丙日子月亥年' : '丁日亥月年透壬官') + '，' + gan + '透可帮身';
  if (winterFire && '巳午'.includes(zhi)) return undecided('冲合', text + '，但' + zhi +
    '冲' + CLASH[zhi] + '，须把干支分开核对', '论行运');
  if (r.strength.verdict !== '偏弱' || r.phaseGod.warnings.length ||
      r.evidence.stems.some(s => s.god === '七杀')) return undecided('轻重', text + '，仍须核身轻与制护', '论行运');
  return conclusion(GOOD, text + '，身轻得助', '论行运');
}

// 大运合住原干后，按留下的明干再辨相神。若来年涉及同一合，先核争合，
// 不提前删除任何参与者。月令本身、原局的成败及年月时位置始终不改写。
function remainingView(pillars, r, parent, state) {
  if (!parent?.held?.length || state.contested ||
      parent.judgment.pending && !parent.judgment.paired) return r;
  // 原命重新取格时只撤明干，不能将运支当作原局的会支。
  // 岁运支对轻重、冲合、成格变格的作用仍在各自层次另查。
  return judgeRemaining(pillars, state.before.stems, [], r.assumption);
}

function branchProofs(pillars, r, zhi, parent, state, profile, replaceStem) {
  if (!r.subPattern || !r.usefulGod) return [];
  const effects = rootEffects(pillars, r, zhi, parent, profile);
  if (pillars.some(p => p.zhi === CLASH[zhi]) || parent?.ganZhi[1] === CLASH[zhi]) return effects;
  for (const next of [landEffect(r, state, zhi, profile), ...rootedChange(r, state, zhi, profile),
    ...balanceEffects(r, state, zhi, profile, balanceOf(r, profile)),
    ...supportByRoot(r, state, zhi, profile, replaceStem ? null : parent)]) {
    if (next && !effects.some(e => e.tone === next.tone && e.targets.includes(next.targets[0]))) effects.push(next);
  }
  return effects;
}

function judgePeriod(pillars, r, layer, profile, parent, scenario = '') {
  const [gan, zhi] = layer.ganZhi;
  const god = tenGod(pillars[2].gan, gan);
  const prefix = gan + '为' + god;
  const month = pillars[1].zhi;
  const state = stemTransition(r, layer, parent, scenario);
  const monthly = monthlyChange(pillars, r, layer, parent);
  const balance = balanceOf(r, profile);
  const match = stemSignal(r, god, profile) || relativeSignal(r, god, profile) ||
    balanceSignal(r, state, profile, balance);
  const simulatePair = ['bound','free'].includes(scenario);
  const joins = simulatePair ? null : meeting(r, gan, god, parent, state);
  const order = simulatePair || parent?.held?.length && !state.contested ? null : orderedEffect(r, state, parent, profile);
  if (order?.replaces && parent.groups.some(g => g.kind === '三合' && g.branches.includes(month))) {
    return undecided('运变', '大运已会动月令，本年虽见' + prefix + '，仍需先辨成格变格', '论行运成格变格');
  }
  const revised = !simulatePair && !joins && (!order || order.pending) && state.priorFree &&
    duringLuck(pillars, r, parent, gan, god, profile);
  const contact = joins || revised || order;
  const binding = contact?.pending && (roleAfterBinding(r, state, profile) || bindingChange(r, state, profile) ||
    bindingDuty(r, state, profile) || soleDuty(r, state, profile));
  const lostFood = r.subPattern.id === 'shi_xiao' &&
    r.evidence.stems.some(s => s.god === '食神' && unavailable(r, s)) &&
    !state.before.has('食') && (god === '偏印' || GROUP[god] === '财');
  const stem = scenario === 'bound' ? null : binding || contact || (lostFood && undecided('干合',
    '原透食神已与他干有合，不能径取' + prefix + (god === '偏印' ? '再夺食' : '制枭护食'), '论十干合而不合')) ||
    (monthly?.source === 'stem' && monthly) || directSupport(pillars, r, gan, zhi) || protectedEffect(r, month, gan, god, profile) ||
    (match && conclusion(match.tone, prefix + '，' + match.reason, match.chapter)) ||
    interaction(r, gan, god, state, profile) || phaseEffect(r, gan, god, profile) ||
    changedRelation(r, state, profile) || activeRule(pillars, r, state, parent, profile);
  const facts = [];
  const branches = [];
  if (parent?.held?.length && !state.contested && stem) stem.reason = stem.reason.replaceAll('原局', '现有明干中');
  if (stem) facts.push({ ...stem, source: 'stem', targets: stem.targets ||
    (state.target && state.after ? [gan, state.target.gan] : [gan]) });
  const forms = layer.groups.filter(g => g.kind === '三合');
  const directions = layer.groups.filter(g => g.kind === '三会');
  const hasPenalty = layer.groups.some(g => g.kind === '三刑');
  // 关系表中的方向组合单列。《论刑冲会合解法》称作「三会」的例子是申子辰。
  // 不能只因走齐寅卯辰等三支就推论月令改取，也不能据此取消独立的干、冲、根。
  const notes = directions.map(g => g.name + '只列作地支关系，不据此改格或定向。');
  const monthForms = forms.filter(g => g.branches.includes(month));
  const pending = (code, reason, chapter) => {
    const item = undecided(code, reason, chapter);
    item.evidence = notes;
    item.effects = recordEffects([...facts, ...branches]);
    if (stem) {
      item.reason = stem.reason + '。' + reason;
      item.chapters = [...new Set([...stem.chapters, chapter])];
    }
    return item;
  };
  const change = hasPenalty ? null :
    relief(pillars, parent, zhi) || penalty(pillars, r, parent, zhi);
  if (change?.pending) return pending(change.pending, change.reason, change.chapters[0]);
  if (change) branches.push({ ...change, source: 'month', replaces: 'month' });
  if (!monthForms.length && forms.length === 1 && !change && !r.conflict) {
    const effect = formation(r, forms[0], pillars, profile);
    if (effect) branches.push(effect);
  }
  if (monthForms.length && !change) {
    const formed = monthly || (forms.length === 1 && !r.conflict && formation(r, monthForms[0], pillars, profile));
    if (!formed && stem && !stem.pending && keepsMonth(pillars, r, layer, parent, state)) {
      notes.push(monthForms[0].name + '与月令所用的' + r.usefulGod + '同气，原干已透，仍就明干核对。');
      facts[0].chapters = [...new Set([...stem.chapters, '论用神变化'])];
    } else if (!formed || stem?.pending) {
      return pending('会局', '月令参与' + monthForms.map(g => g.name).join('、') +
        '，取用变化与原配合仍需分辨', '论行运成格变格');
    }
    if (formed) branches.push(formed);
  }
  if (CLASH[month] === zhi) {
    const clash = zhi + '冲月令' + month;
    const type = layer.change.conflictType;
    const tomb = tombImpact(month, r.usefulGod, r.evidence.stems);
    if (scenario === 'clash' || scenario === 'relieved') {
      branches.push(conclusion(scenario === 'clash' ? BAD : STABLE,
        clash + (scenario === 'clash' ? '，假定此冲成立' : '，假定另有牵制使此冲不破'), '论刑冲会合解法'));
    } else if (tomb?.type === 'earth' && !forms.length && !hasPenalty) {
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
      } else if (free && count(month) === 1 && count(zhi) === 2 && !hasPenalty && !'辰戌丑未'.includes(month)) {
        branches.push(conclusion(STABLE, clash + '，两' + zhi + '对一' + month +
          '，按二对一类推，不把重复支另计为一重冲', '论行运', '论刑冲会合解法'));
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
  } else if (!hasPenalty && !forms.length && !change) {
    const proofs = (view, roots) => branchProofs(pillars, view, zhi, parent, state, roots, stem?.replaces === 'stem');
    let effects;
    if (!simulatePair && state.target && state.after) {
      // 先撤掉这对明干，再查本层地支给谁添根。尚未确定合的得失时，
      // 只保留合前合后对同一对象、同一方向都成立的独立支证。
      const left = state.after.stems;
      // 与未相合的支根规则保持一致，运支计入根气范围，不改写原来的月令与身强弱。
      const view = judgeRemaining(pillars, left, [], r.assumption);
      const removed = [0,1,3].filter(i => !left.some(s => s.index === i));
      const remaining = rootProfile(pillars, parent?.ganZhi[1], left.find(s => s.index === 4)?.gan, removed);
      effects = proofs(view, remaining);
      if (stem?.pending) {
        const initial = proofs(r, profile);
        effects = effects.filter(e => initial.some(t => e.tone === t.tone && e.targets[0] === t.targets[0]));
      }
    } else {
      effects = proofs(r, profile);
    }
    // 即便同向，也要保留独立根气，否则后来合去运干时会一并丢失。
    for (const effect of effects) {
      if (branches.some(f => f.reason === effect.reason)) continue;
      // 官已露而遭合、混、重、伤，植根不能当作另有制护。
      if (stem?.tone === BAD && effect.tone === GOOD && effect.targets?.some(g =>
        tenGod(pillars[2].gan, g) === '正官')) continue;
      // 来官或来杀正是本层之忌，生官之财新添浅根不能作为独立救应。
      if (stem?.tone === BAD && '官杀'.includes(GROUP[god]) && effect.tone === GOOD &&
          effect.targets?.some(g => GROUP[tenGod(pillars[2].gan, g)] === '财' && !strongRoot(g, zhi))) continue;
      // 干合去留未明时，不以同一对干所得之根定向。
      if ((joins || order || scenario === 'bound') &&
          (effect.targets?.some(g => [gan, HE[gan], parent?.ganZhi[0]].includes(g)) || !effect.targets)) continue;
      if (effect.targets?.some(g => parent?.held?.some(index => pillars[index].gan === g))) continue;
      branches.push(effect);
    }
  }
  facts.push(...branches);
  if (!facts.length) {
    const incomplete = needsComparison(r, GROUP[god]);
    return undecided(incomplete ? '轻重' : '无条款', prefix + '。按“' + r.subPattern.label +
      '”取运，' + (incomplete ? '还缺能分辨轻重或制护的条件' : '本站还没有能判明这组干支方向的规则'), r.subPattern.chapter);
  }
  // 如果争合牵涉所用之官或关键相神，别处得根或解冲不能独自证明这条配合仍然成立。
  const uncertain = stem?.paired || lostFood && !contact ||
    stem?.pending === '岁运合' && (state.priorSupported || state.priorHarmful) ||
    joins?.pending && stem?.pending && r.evidence.stems.some(s => s.gan === HE[gan] &&
    (s.god === r.usefulGod || s.god === '正官' || r.phaseGod.candidates.some(c => c.index === s.index)));
  const tone = uncertain || (stem?.pending && !branches.some(b => [GOOD, BAD].includes(b.tone)))
    ? OPEN : combine(facts.map(f => f.tone));
  // 运支未决，既不能径用运干补格，也不能把运干当作不存在。
  // 试算其配合若成立，复核本年的方向。只有反证在此用于阻止单断。
  if (state.priorUncertain && !contact && [GOOD, BAD, STABLE].includes(tone)) {
    const alternative = duringLuck(pillars, r, parent, gan, god, profile);
    if (alternative && !alternative.pending && ![tone, STABLE].includes(alternative.tone)) {
      return {
        ...undecided('运中待核', '大运冲合仍待辨，是否计入运干会改变流年判断', '论行运'),
        evidence: ['只按原有配合，' + facts.map(f => f.reason).join('。') + '。', '若' + alternative.reason + '。'],
        chapters: [...new Set([...facts.flatMap(f => f.chapters), ...alternative.chapters])], effects: []
      };
    }
  }
  return {
    tone, reason: facts.map(f => f.reason).join('。'),
    evidence: notes,
    chapters: [...new Set(facts.flatMap(f => f.chapters))],
    effects: recordEffects(facts),
    // 单合已定但有同职者在，分开记录「哪一位受合」与「这一步运的得失」。
    // 再遇同一对干时 stemTransition 仍会先查争合。
    paired: stem?.paired,
    held: !simulatePair && state.target && state.after && (!stem?.pending || stem.paired) ? [state.target.index] : [],
    replaces: facts.flatMap(f => f.replaces || []),
    pending: tone === OPEN ? stem?.pending : undefined
  };
}

// 遇到有合但没有专条能论得失的情形，试查「合住」与「仍可作用」。
// 合住时按剩余明干重建配合，只认可不需要该合的独立证据。合的本身不计方向。
function checkedPeriod(pillars, r, layer, profile, parent) {
  const run = view => judgePeriod(pillars, view, layer, profile, parent);
  const main = run(r);
  const month = pillars[1].zhi;
  // 首次来冲，冲本身只有「损及月令」和「受牵制而未损」两端。
  // 若牵涉原冲重启、库冲、刑或会动月令，便不只有这两种解释。
  if (main.pending === '冲合' && CLASH[month] === layer.ganZhi[1] && !'辰戌丑未'.includes(month) &&
      !pillars.some(p => p.zhi === CLASH[month]) && !layer.groups.length && !r.conflict &&
      parent?.ganZhi[1] !== CLASH[month] && !parent?.judgment.pending &&
      main.effects?.some(e => e.source === 'stem' && e.tone === BAD)) {
    const paths = ['clash','relieved'].map(scenario => ({
      label: scenario === 'clash' ? '若冲有效' : '若冲受牵制',
      result: judgePeriod(pillars, r, layer, profile, parent, scenario)
    }));
    return commonJudgment(paths, '月冲轻重未明，独立的干上作用仍在', '论刑冲会合解法') || main;
  }
  if (main.pending !== '干合') return compareStrengths(r, main, run);
  if (layer.label !== '流年' || r.reversals.length || r.phaseGod.warnings.length ||
      parent?.held?.length || parent?.judgment.pending || layer.groups.length) return main;
  const state = stemTransition(r, layer, parent);
  // 两位同字都可能受合时，不指定其中一位。分别假定只牵住各一位，
  // 以及去留未能落实。若无独立于这几位的相同证据，仍按争合待核。
  const { contacts, rivals, before } = state;
  if (!contacts.length || rivals.length || r.contextBranch ||
      contacts.some(t => t.index === 4 || !before.stems.includes(t) || t.god === r.usefulGod ||
        r.phaseGod.candidates.some(c => c.index === t.index))) return main;
  const paths = [];
  for (const target of contacts) {
    // 这条路只取独立于干合的支证。即使子格同名，也须重查月令取用和相神。
    const view = judgeRemaining(pillars, r.evidence.stems.filter(s => s.index !== target.index), [], r.assumption);
    if (view.pattern !== r.pattern || view.usefulGod !== r.usefulGod || view.subPattern?.id !== r.subPattern.id ||
        view.phaseGod.warnings.length || view.reversals.length) return main;
    const residual = rootProfile(pillars, parent?.ganZhi[1], state.priorFree ? state.prior.gan : null, [target.index]);
    const bound = judgePeriod(pillars, view, layer, residual, parent, 'bound');
    if (unresolved(bound.tone)) return main;
    paths.push({ label: contacts.length === 1 ? '若两干受合' : '若只合住' + target.label + target.gan, result: bound });
  }
  const free = judgePeriod(pillars, r, layer, profile, parent, 'free');
  paths.push({ label: '若仍能各自作用', result: free });
  const name = state.incoming.gan + '与' + contacts.map(t => t.label + t.gan).join('、');
  const agreement = commonJudgment(paths, name + '去留未明，分开核对', '论十干合而不合');
  if (!agreement) return main;
  if (contacts.length > 1) {
    const independent = paths[0].result.effects.filter(e => e.source !== 'stem' &&
      paths.every(p => p.result.effects?.some(x => x.source === e.source && x.reason === e.reason && x.tone === e.tone)));
    if (combine(independent.map(e => e.tone)) !== agreement.tone) return main;
    agreement.effects = independent;
  }
  return agreement;
}

function byOptions(pillars, r, layer, profile, parent) {
  const monthly = monthlyChange(pillars, r, layer, parent);
  if (monthly) return monthly;
  const options = monthOptions(pillars, r, parent, layer);
  const unchosen = () => undecided('无分支', r.pattern + '尚未确定取用，现有条件不能单定本层喜忌', '论行运');
  const joint = jointUse(pillars, r, layer, options, parent) || combinedDuty(pillars, r, layer, options, parent, profile);
  if (!options) return joint || unchosen();
  const { gods, chapter, relation } = options;
  const results = [];
  let soleView;
  for (const god of gods) {
    const view = { ...r, pattern: god + '格', usefulGod: god, contextBranch: null };
    if (['比肩','劫财'].includes(god)) {
      const choice = luJieChoice(r.evidence.stems, r.combines);
      if (!choice?.selected.length) {
        results.push(unchosen());
        continue;
      }
      view.pattern = '月劫格';
      view.usefulGod = choice.selected[0].god;
      view.contextBranch = choice.branch;
    }
    view.conflict = natalConflict(pillars.map(p => p.zhi), view.usefulGod, r.evidence.stems);
    view.subPattern = detectSubPattern(view);
    if (!view.subPattern) {
      results.push(unchosen());
      continue;
    }
    view.phaseGod = analyzePhaseGod(view, pillars.map(p => p.zhi));
    if (gods.length === 1) soleView = view;
    const item = checkedPeriod(pillars, view, layer, profile, parent);
    results.push(item);
  }
  const names = gods.join('、');
  const tone = results[0].tone;
  if (unresolved(tone) || results.some(item => item.tone !== tone)) {
    if (joint && results.every(x => x.tone === joint.tone || unresolved(x.tone) &&
        !(x.effects || []).some(e => e.tone !== STABLE && e.tone !== joint.tone))) {
      joint.chapters = [...new Set([...joint.chapters, chapter])];
      return joint;
    }
    const row = results.length === 1
      ? undecided(results[0].pending, '暂按' + names + '核对，' + results[0].reason, chapter)
      : undecided('分支未合', '分开核对，' + results.map((x, i) =>
        '取' + gods[i] + '则' + x.tone).join('，') + '。原局主次未定', chapter);
    row.chapters = [...new Set([chapter, ...results.flatMap(x => x.chapters)])];
    row.effects = results.length === 1 ? results[0].effects : [];
    if (results.length === 1 && results[0].paired) {
      row.paired = true;
      row.held = results[0].held;
    }
    if (relation) row.reason = '先核' + relation + '，' + row.reason;
    if (soleView) row.assumption = { name: names, view: soleView };
    row.trials = results.length === 1 ? results[0].trials :
      describeTrials('取用', results.map((result, i) => ({ label: '若取' + gods[i], result })));
    row.evidence = results.length === 1 ? results[0].evidence : results.flatMap((x, i) =>
      ['取' + gods[i] + '时，' + x.reason + '。', ...(x.evidence || [])]);
    return row;
  }
  const lead = gods.length > 1 ? (relation ? '先核' + relation + '，' : '') + '按' + names + '分别推演均' + tone :
    '按' + options.source + names + '推演';
  return {
    tone, conditional: true, reason: lead + '。' + [...new Set(results.map(x => x.reason))].join('。'),
    replaces: results[0].replaces.filter(source => results.every(item => item.replaces.includes(source))),
    effects: results.flatMap(item => item.effects),
    evidence: [...new Set(results.flatMap(item => item.evidence || []))],
    held: results[0].held.filter(index => results.every(item => item.held.includes(index))),
    chapters: [...new Set([chapter, ...results.flatMap(x => x.chapters)])]
  };
}

export function periodVerdict(pillars, r, layer, profile, parent = null) {
  if (!layer || layer.ganZhi === '童限') return null;
  const state = stemTransition(r, layer, parent);
  const current = remainingView(pillars, r, parent, state);
  const judge = current.usefulGod && current.subPattern ? checkedPeriod : byOptions;
  let result = judge(pillars, current, layer, profile, parent);
  const pendingPair = ['干合','岁运合'].includes(result.pending);
  const oldFood = current.evidence.stems.some(s => s.god === '食神' && unavailable(current, s)) &&
    !state.before.has('食') && (state.incoming.god === '偏印' || GROUP[state.incoming.god] === '财');
  const review = reviewBinding(pillars, current, layer, parent, state, oldFood);
  if (review) {
    const { signal } = review;
    const chapters = ['论十干合而不合', '论用神成败救应', '论行运成格变格'];
    const previousStem = result.effects?.find(e => e.source === 'stem');
    const branchOnly = !result.pending && !previousStem && result.effects?.length && !result.conditional;
    if ((pendingPair || branchOnly) && signal) {
      const joined = state.contested ? '各留法与来干仍能作用时一致，' : review.paths[0].pairs.join('、') + '，';
      const reason = joined + signal.reason;
      const stem = { source: 'stem', tone: signal.tone, reason, chapters: [...chapters, signal.chapter],
        targets: [state.incoming.gan, ...state.contacts.map(s => s.gan)] };
      const others = (result.effects || []).filter(e => e.source !== 'stem');
      const effects = [stem, ...others];
      result = {
        ...result, tone: combine(effects.map(e => e.tone)), pending: undefined,
        reason: effects.map(e => e.reason).join('。'), effects,
        chapters: [...result.chapters, signal.chapter],
        held: state.after && state.target ? [state.target.index] : [],
        replaces: [...(result.replaces || []), ...(review.restored || state.target?.index === 4 && !state.contested ? ['stem'] : [])]
      };
    } else if (signal && previousStem && [GOOD,BAD].includes(previousStem.tone) && signal.tone !== previousStem.tone) {
      const protector = GROUP[state.target?.god] === '印' && state.incoming.god === '伤官' &&
        previousStem.tone === GOOD;
      if (protector) {
        review.outcome = '原印合伤已经发挥制护';
        review.evidence.push('该印本层用于合伤，不另计一次护官，也不因它已经合伤而反断失护。');
      } else if (!result.pending) {
        // 局部专条与剩余格局相反时不能抢取其中一条，也不是两个独立的吉凶事实。
        result = { ...result, tone: OPEN, pending: state.target?.index === 4 ? '岁运合' : '干合',
          reason: '原取法与合后制护结论不同，条件不足',
          effects: result.effects.filter(e => e.source !== 'stem'),
          replaces: (result.replaces || []).filter(x => x !== 'stem'), held: [] };
        review.outcome = '专条与合后配合有分歧';
        review.evidence.push('单核此合，' + previousStem.reason + '。重查余干则' + signal.reason + '。');
      }
    }
    result.review = review;
    result.chapters = [...new Set([...result.chapters, ...chapters])];
    if (pendingPair && !signal) review.evidence.push('保留未定，' + review.outcome + '。');
  }
  if (current !== r) {
    const names = r.evidence.stems.filter(s => parent.held.includes(s.index)).map(s => s.label + s.gan + s.god);
    result.evidence = [...(result.evidence || []), '大运已牵住' + names.join('、') +
      '，按余下明干复核“' + (current.subPattern?.label || current.pattern) + '”。'];
  }
  // 分支试算结束后只说明一次实际干位，避免把假设中的去留写成既成事实。
  if (['干合','岁运合'].includes(result.pending) ||
      !result.pending && (result.held?.length || result.replaces?.includes('stem'))) {
    const info = !review?.restored && bindingEvidence(current, state, result.pending);
    if (info) {
      result.binding = info;
      result.evidence = [...(result.evidence || []), info.detail];
    }
  }
  if (layer.label === '流年' && result.pending) {
    const conditions = explainConditions(result.assumption?.view || current, state, layer, profile, result);
    if (conditions) result.conditions = conditions;
  }
  delete result.trials;
  delete result.assumption;
  const effects = result.effects || (result.pending ? [] : recordEffects([{ source: 'stem', ...result }]));
  const basisPattern = current.subPattern && {
    label: current.subPattern.label, chapter: current.subPattern.chapter
  };
  return { ...result, basisPattern, effects, reason: result.reason + '。' };
}
