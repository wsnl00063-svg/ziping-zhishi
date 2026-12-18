import { GROUP, GOOD, BAD, compareRoots } from './luck-stems.js';
import { rootKind } from './structure.js';
import { unavailable } from './luck-state.js';

// 格局所问的轻重各异。比较对象限于已经成立的配合，不把笼统的身强弱作开关。
// 身根浅只用于比较本人所承受的财、官、食、杀，不据此改写原局强弱。
export function balanceOf(r, profile) {
  const self = profile.byStem[r.strength.day];
  const strong = r.strength.verdict === '偏强';
  const weak = r.strength.verdict === '偏弱';
  const free = r.evidence.stems.filter(s => !unavailable(r, s));
  const has = roles => free.some(s => roles.includes(GROUP[s.god]));
  const versus = (a, b) => compareRoots(profile[a], profile[b]);
  const heavier = role => compareRoots(profile[role], self) === '左重';
  const lighter = role => compareRoots(self, profile[role]) === '左重';
  const substantial = role => profile[role].deep && (profile[role].heavy || profile[role].inSeason);
  const assistant = has('印') && profile.印.deep;
  const bears = roles => !strong && (weak || (!r.strength.factors.support && self.maxDeep === 0) ||
      (self.maxCount === 0 && r.strength.factors.heavyDrain) ||
      (!assistant && !has('比劫') && self.maxDeep === 0 && r.strength.factors.heavyDrain)) &&
    [...roles].some(role => heavier(role) && substantial(role));
  const canCarry = roles => !weak && (strong || self.deep && !r.strength.factors.heavyDrain &&
    (self.inSeason || self.deepCount >= 2 || r.strength.factors.support)) && [...roles].every(lighter);
  const help = new Map();
  const allow = (roles, reason) => { for (const role of roles) help.set(role, reason); };
  const id = r.subPattern.id;
  if (id === 'cai_shisheng' && has('印') && bears('财食')) allow('印比', '财兼食印，身轻而取印比');
  if (id === 'sha_plain' && bears('杀') && !has('食伤财')) allow('印', '杀重而身根轻，得印转生');
  if (['guan_cai','guan_caiyin','cai_guan'].includes(id) && !has('伤杀食') && bears('财官')) {
    allow(id === 'guan_cai' ? '印比' : '印比劫', '财官得地，日主承受较重，取助身');
  }
  if (id === 'guan_yin' && bears('官')) allow('印比劫', '官重而身轻，得印比帮身');
  if (id === 'guan_caiyin' && !has('伤杀食') && canCarry('官')) allow('财', '身能任官，官根较轻，财生官');
  if (id === 'cai_peiyin' && bears('财')) allow('印', '财重身轻，原佩之印得助');
  if (id === 'shang_shengcai') {
    if (bears('财')) allow('印比劫', '财旺身轻，得助身以任财');
    if (canCarry('财') && !profile.财.heavy) allow('财伤', '财根较身轻，得助伤官生财');
  }
  if (['shi_shengcai','cai_shisheng'].includes(id) && !has('官杀')) {
    if (profile.财.deep && profile.食.deep && bears('财食')) {
      allow(id === 'cai_shisheng' && has('印') ? '印比劫' : '比劫', '财食皆有重根，日主较轻，取助身');
    }
    if (!has('印') && canCarry('财食') && !profile.财.heavy && !profile.食.heavy) {
      allow('财食', '身重而财食较轻，可再助财食');
    }
  }
  if (id === 'sha_guan' && bears('杀官')) {
    allow(has('食伤财') ? '比劫' : '比劫印', '官杀重于身，取助身而不伤制伏之神');
  }
  if (id === 'sha_shizhi' && versus('杀','食') === '相当' && self.light && !has('印财')) {
    allow('比劫', '食杀有根而相当，日主根轻，得同类相助');
  }
  if (id === 'shi_daisha' && bears('食杀') && !has('财')) allow('印比劫', '食杀泄克而身根轻，可取助身');
  if (id === 'cai_sha' && !has('官印') && (has('食') || r.phaseGod.candidates.some(c =>
    c.rescueTarget != null && !c.boundBy.length))) allow('食伤比劫', '财带杀，已有合制，喜助制伏或帮身');
  if (id === 'ren_guan' && profile.官.deep) allow('比劫印', '制刃之官根深，可取印比');
  if (id === 'ren_sha' && profile.杀.heavy) allow('印比劫', '杀重制刃，取印比相助');
  if (id === 'ren_sha' && (profile.杀.light || lighter('杀')) && !has('食伤') && !profile.杀.heavy) {
    allow('杀财', '刃根重而制刃的杀较轻，宜助杀');
  }
  if (['sha_shizhi','lujie_sha_shi','lujie_sha_cai','shi_daisha'].includes(id) && !has('财印官')) {
    if (versus('杀','食') === '左重') allow('食', '杀重食轻，取助食神');
    if (id !== 'shi_daisha' && versus('杀','食') === '右重') allow('杀', '食重杀轻，取助七杀');
  }
  if (id === 'shang_caiyin' && has('财') && has('印')) {
    if (versus('财','印') === '左重') allow('印', '财重印轻，取助印');
    if (versus('财','印') === '右重') allow('财', '印重财轻，取助财');
  }
  if (id === 'lujie_cai_shishang' && !has('官杀印') && has('食') !== has('伤')) {
    const out = has('食') ? '食' : '伤';
    if (substantial(out) && substantial('财')) allow('印', '禄劫财食都有重根，印能助身');
    if (canCarry('财' + out) && !profile.财.heavy && !profile[out].heavy) allow('财', '财食较身轻，可助财');
  }
  return { help, has, bears, canCarry, substantial, versus };
}

// 对既有干或日主在运支得根的判断，优先用取运篇要求的具体双方。
// 冲支、合住的干、重官混杀等只论新透的条件不能通过支根触发。
export function balanceEffects(r, state, zhi, profile, balance) {
  if (!state.after || r.reversals.length || r.phaseGod.warnings.length) return [];
  const { help } = balance;
  const day = r.strength.day;
  const actors = state.after.stems.filter(s => s.index < 4);
  if (help.has('比')) actors.push({ gan: day, label: '日主', god: '比肩', index: 2 });
  const effects = [];
  for (const s of actors) {
    const role = GROUP[s.god];
    const kind = rootKind(s.gan, zhi);
    if (!kind || !help.has(role) || (role === '比' || role === '劫') && s.index !== 2) continue;
    const base = profile.byStem[s.gan];
    if (kind !== '本气' && kind !== '长生' && base.maxCount) continue;
    if (state.target && GROUP[state.target.god] === role) continue;
    effects.push({
      tone: GOOD, targets: [s.gan], source: 'branch',
      reason: zhi + '为' + s.label + s.gan + '添' + kind.replace(/根$/, '') + '根，' + help.get(role),
      chapters: ['论十干得时不旺失时不弱', '论支中喜忌逢运透清', r.subPattern.chapter]
    });
  }
  return effects;
}

// 专条无结论时，追加相对轻重明确的配合。原局已合、争合或已有反转不走这条补充路径。
export function balanceSignal(r, state, profile, balance) {
  if (r.reversals.length || r.phaseGod.warnings.length || state.contacts.length) return null;
  const role = GROUP[state.incoming.god];
  const { has, help, bears, substantial } = balance;
  const id = r.subPattern.id;
  const hit = (tone, reason, chapter = r.subPattern.chapter) => ({ tone, reason, chapter });
  if (help.has(role)) return hit(GOOD, help.get(role));
  const strong = r.strength.verdict === '偏强';
  const weak = r.strength.verdict === '偏弱';
  const self = profile.byStem[r.strength.day];
  const single = kinds => state.before.of(kinds).length === 1;
  const present = state.before.has;
  if (role === '财' && GROUP[r.usefulGod] === '财' && !present('财杀印') &&
      (!present('比劫') || present('食官伤')) && !weak && self.deep && !r.conflict &&
      profile.byStem[state.incoming.gan].deep && !r.evidence.stems.some(s => GROUP[s.god] === '财')) {
    return hit(GOOD, '所取财星有根，本层初透一位，财得清用', '论财');
  }
  if (['cai_hurt','cai_plain'].includes(id) && role === '印' && !present('印官杀食财') &&
      weak && profile.财.deep && profile.byStem[state.incoming.gan].deep) {
    return hit(GOOD, '财旺身轻，来印有根帮身，干头无明财相碍', '论财');
  }
  if (id === 'cai_sha' && !present('官食伤印') && present('杀') && role === '印' &&
      !present('财') && profile.杀.deep && self.maxDeep === 0 && !strong) {
    return hit(GOOD, '杀重身根轻，印可转杀生身，天干无明财坏印', '论偏官');
  }
  if (id === 'sha_guan' && !present('食伤') && !r.phaseGod.candidates.some(c => c.rescueTarget != null) &&
      present('官') && role === '财' && profile.杀.deep && !present('劫')) {
    return hit(BAD, '官杀并见未有合制，财来又资杀', '论用神成败救应');
  }
  if (id === 'yin_shishang' && role === '印' && strong && profile.印.heavy &&
      !present('杀财官') && single('食伤')) {
    const out = state.before.of('食伤')[0];
    if (!profile.byStem[out.gan].deep) return hit(BAD, '身印已重，泄秀之干根浅，再来印克制食伤', '论印绶');
  }
  if (id === 'lujie_shishang' && role === '印' && !present('财杀官') &&
      state.before.of('食伤').length && state.before.of('食伤').every(s => profile.byStem[s.gan].light)) {
    return hit(BAD, '禄劫所用食伤俱无重根，印来妨碍泄秀');
  }
  if (id === 'yin_guan' && '财食伤'.includes(role) && !weak && single('官') &&
      !present('杀') && profile.印.inSeason && state.before.of('印').some(s =>
        profile.byStem[s.gan].deep && profile.byStem[s.gan].count > 1)) {
    return hit(GOOD, '正官透出，月印另有根，' + (role === '财' ? '财可制印之过' : '食伤可以泄秀'));
  }
  if (id === 'yin_cai' && '食伤'.includes(role) && !has('劫官') && substantial('财') &&
      !profile.印.heavy && r.strength.verdict !== '偏强') {
    return hit(BAD, '财已有重根，未见劫财护印，食伤又泄印生财', '论印绶');
  }
  if (id === 'cai_peiyin' && role === '财' && bears('财') && !has('劫官') && !profile.印.heavy) {
    return hit(BAD, '原财重而身轻，财再透损佩印的配合', '论财');
  }
  if (id === 'shang_guan' && '食伤'.includes(role) && !has('杀') && r.strength.self === '金' &&
      !profile.印.heavy && !profile.财.heavy && has('官') && profile.官.light) {
    return hit(BAD, '所用之官根轻，财印未旺，食伤再来损官');
  }
  return null;
}

// 《论行运》所喜得助与《论支中喜忌逢运透清》逐干查根。
// 只让先已明透、未受合的干承接新根；不能由支中未透之字制造财官、重露或混杂。
export function supportByRoot(r, state, zhi, profile, parent) {
  const id = r.subPattern.id;
  const day = r.strength.day;
  const weak = r.strength.verdict === '偏弱';
  const strong = r.strength.verdict === '偏强';
  const hits = [];
  if (!state.after || r.reversals.length || r.phaseGod.warnings.length) return hits;
  const { has } = state.after;
  const root = (s, tone, reason, chapters) => {
    const kind = rootKind(s.gan, zhi);
    if (!kind) return;
    const p = profile.byStem[s.gan];
    if (p.disturbed || (!['本气', '长生'].includes(kind) && p.deep)) return;
    const label = s.index === 2 ? '日主' + day : s.label + s.gan + s.god;
    hits.push({ source: 'branch', targets: [s.gan], tone,
      reason: zhi + '为' + label + '添' + kind.replace(/根$/, '') + '根，' + reason,
      chapters: [...new Set([...chapters, '论行运', '论支中喜忌逢运透清'])] });
  };
  const self = { index: 2, gan: day };
  const takesStrength = ['yin_sha','yin_sha_shishang','yin_guansha','sha_yinhua','ren_guansha'].includes(id) ||
    id === 'ren_guan' && profile.官.deep || id === 'ren_sha' && profile.杀.heavy ||
    id === 'cai_sha' && !has('印官') && (has('食') || r.phaseGod.candidates.some(c => c.rescueTarget != null)) ||
    id === 'shang_daisha' && profile.杀.deep || id === 'guan_yin' && weak && profile.官.deep;
  if (takesStrength || (weak && ['cai_peiyin','cai_guan','shi_shengcai','sha_guan'].includes(id))) {
    root(self, GOOD, '依' + r.subPattern.label + '取助身', [r.subPattern.chapter]);
  }
  if (state.priorFree && parent && !parent.judgment.pending && state.after.stems.includes(state.prior)) {
    const e = parent.judgment.effects.find(t => t.source === 'stem' && t.targets.length === 1);
    const prior = state.prior;
    const role = GROUP[prior.god];
    // 重官、官杀相混等仅因透干才触发的事项不算支根上的新喜忌。
    if (e && '印财食伤'.includes(role) && !profile.byStem[prior.gan].heavy &&
        !(role === '印' && has('财') && !has('官')) && !(role === '财' && has('劫') && !has('食伤官')) &&
        !(role === '食' && has('印')) && !(role === '伤' && has('财印'))) {
      root(prior, e.tone, '运干原有作用得根。' + e.reason, e.chapters);
    }
  }
  for (const s of state.after.stems.filter(s => s.index < 4)) {
    const role = GROUP[s.god];
    const basis = profile.byStem[s.gan];
    const good = (why, chapter = r.subPattern.chapter) => root(s, GOOD, why, [chapter]);
    const bad = (why, chapter = r.subPattern.chapter) => root(s, BAD, why, [chapter]);
    if (role === '印' && !has('财') && !basis.heavy) {
      if (weak && ['yin_plain','yin_guan','cai_peiyin','guan_yin','cai_hurt','cai_sha'].includes(id) &&
          !has('食') && !(id === 'cai_hurt' && !has('官'))) good('身轻，原有生身之印得助');
      if (id === 'yin_sha' && !strong && profile.杀.deep) good('杀有重根，原印得助化杀生身', '论印绶');
      if (id === 'yin_shishang' && strong && profile.印.deep && !profile.食.deep &&
          !profile.伤.deep && !has('杀官')) bad('身印已有根，印再旺则妨泄秀', '论印绶');
    }
    if (role === '财' && !has('劫杀印') && !weak) {
      if (['cai_hurt','cai_shangguan'].includes(id) && has('伤') && !has('官')) good('财能承接伤官所生');
      if (['guan_cai','cai_guan','lujie_guan_cai'].includes(id) && has('官') && !has('伤食') &&
          strong && !profile.官.heavy) good('原有财官相生，身能任财官');
    }
    if (role === '财' && !has('劫杀官印') && !weak && !basis.heavy &&
        (strong || profile.byStem[day].deep) && !r.conflict) {
      if (id === 'cai_plain' && !has('比') && state.before.of('财').length === 1) {
        good('独财透出而得根，未见比劫争财', '论财');
      }
      if (id === 'shi_shengcai' && profile.食.deep && strong) good('身强食旺，所生之财又得根', '论食神');
      if (id === 'shang_shengcai' && strong && profile.财.light) good('身强财浅，所生之财得根', '论伤官取运');
    }
    if (role === '印' && id === 'cai_peiyin' && weak && !has('财官杀') && !basis.heavy) {
      good('身轻赖印，所佩之印得根生身');
    }
    if (role === '食' && has('比劫') && ['cai_shisheng','lujie_cai_shishang'].includes(id) &&
        !has('印官杀') && strong && !profile.食.deep && !profile.财.heavy) {
      good('原有比劫，食神得根可化劫生财', '论用神成败救应');
    }
    if (role === '杀' && !has('印食伤官') && id === 'cai_sha' && !state.target) {
      bad('财原资杀，未见制伏，杀又得助', '论用神成败救应');
    }
    if ('官杀'.includes(role) && ['sha_guan','guan_daisha','yin_guansha'].includes(id) &&
        !has('食伤印') && !state.target && !r.phaseGod.candidates.some(c => c.rescueTarget != null)) {
      if (role === '杀' && id === 'guan_daisha' || role === '官' && id === 'sha_guan') {
        bad('官杀原已相混，未取清的一方又得根', '论用神成败救应');
      }
    }
    if (role === '伤' && ['cai_hurt','cai_shangguan'].includes(id) && has('比劫') &&
        strong && !has('官杀印') && !profile.财.heavy && !basis.heavy) good('有比劫，伤官得助以化劫生财', '论财');
    if (role === '食' && id === 'shi_daisha' && !has('财印官') && strong &&
        profile.杀.deep && !profile.食.heavy) good('杀有根，身能承泄，食神得助制杀');
  }
  return hits;
}
