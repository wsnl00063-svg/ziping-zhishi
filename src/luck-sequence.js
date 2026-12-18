import { HE, tenGod } from './branches.js';
import { GROUP, GOOD, BAD } from './luck-stems.js';

export const STABLE = '平稳';
export const OPEN = '条件不足';
export const SILENT = '规则未覆盖';
export const MIXED = '吉凶并见';
export const unresolved = tone => tone === OPEN || tone === SILENT;

// 岁运先后加入，不虚设为相邻柱位。只有制护同一对象才替代运干的作用。
// 运支、根气及月冲独立保留。岁运相合时不能再按两干各自自由作用取喜忌。
export function orderedEffect(r, state, parent, profile) {
  if (!parent) return null;
  const { gan, god } = state.incoming;
  const prior = parent.ganZhi[0];
  const former = tenGod(r.strength.day, prior);
  const from = GROUP[former];
  const to = GROUP[god];
  const stems = r.evidence.stems;
  const joins = HE[gan] === prior;
  const id = r.subPattern.id;
  const has = roles => stems.some(s => roles.includes(GROUP[s.god]));
  const subject = '大运' + prior + former + '在先，流年' + gan + god + '在后，';
  const pending = reason => ({ tone: OPEN, pending: '岁运合', reason: subject + reason,
    chapters: ['论十干合而不合', '论行运'] });
  if (stems.some(s => [HE[prior], HE[gan]].includes(s.gan))) {
    return joins ? pending('岁运相合又牵涉原局，不能单取一对') : null;
  }
  if (joins && !state.after) return pending('运中配合未清，岁运相合不能直接撤去运干作用');
  if (from === to || has(from)) return joins ? pending('岁运相合而原局同类重见，去留待核') : null;
  if (r.combines.some(p => ['adjacent','spaced'].includes(p.type) &&
      stems.some(s => p.indices.includes(s.index) && s.god === r.usefulGod))) {
    return joins ? pending('原局所用之干已有合，岁运又合，不能先定去留') : null;
  }
  const hit = (tone, reason, chapter = '论用神成败救应') => ({
    tone, reason: subject + (joins ? '两干相合，' : '') + reason,
    chapters: [...new Set(['论行运', chapter, ...(joins ? ['论十干合而不合'] : [])])],
    replaces: 'stem'
  });
  const save = reason => hit(GOOD, reason);
  const harm = reason => hit(BAD, reason, '论相神紧要');
  const sequence = (tone, reason) => hit(tone, reason + '（按先后类推）', '论生克先后分吉凶');
  const officer = ['guan_cai', 'guan_plain', 'lujie_guan', 'lujie_guan_cai'].includes(id);
  if (officer && !has('印杀伤')) {
    if (from === '伤' && to === '印') return save(joins ? '合伤存官，原先伤官克官有解' : '后印制伤，护住所用正官');
    if (from === '杀' && joins) return save('合杀留官，解除这步运的官杀混杂');
    if (from === '印' && to === '伤') {
      if (joins) return hit(STABLE, '伤与印相牵，不再将此印护官与此伤克官分计');
      if (profile.印.deep && !has('财')) return save('运印有根，能制后来之伤，官仍得护');
    }
    if (r.pattern === '正官格' && !has('财')) {
      if (from === '伤' && to === '财') return sequence(GOOD, '后财解伤生官');
      if (from === '财' && to === '伤') return sequence(BAD, '先财生官，后伤克官');
    }
  }
  if (id === 'guan_shang' && from === '印' && to === '财' && !has('财劫')) {
    return harm(joins ? '合去制伤的运印，伤官重新克官' : '财损制伤的运印，伤官重新克官');
  }
  if (['cai_plain', 'cai_peiyin'].includes(id) && !has('官杀食伤')) {
    if (from === '杀' && joins) return save('合杀存财，运杀不再受财资助');
    if (from === '杀' && to === '食' && !has('印')) return save('食神制运杀而生财');
    if (from === '劫' && to === '食' && !has('印')) return save('食神化运劫而生财');
    if (from === '劫' && to === '官') return save('官制运劫，财得保护');
  }
  if (id === 'cai_sha' && from === '食' && to === '印' && !has('印官')) {
    return harm(joins ? '制杀生财的运食受合，杀失制' : '印夺运食，杀失制');
  }
  if (id === 'yin_plain' && !has('印财劫') && !profile.印.heavy && !joins) {
    if (from === '财' && to === '印') return sequence(GOOD, '财先印后，后印仍可生身');
    if (from === '印' && to === '财') return sequence(BAD, '印先财后，后财克印');
  }
  if (['yin_plain', 'yin_guan', 'yin_shishang'].includes(id) && !has('财劫') && profile.印.light) {
    if (from === '财' && joins) return save('合财存印，运财不再克印');
    if (from === '财' && to === '劫') return save('劫财制运财，保护原印');
  }
  // 财枭相合时先按实际合去的职分核对，不能在同一条判断里又让枭自由夺食。
  if (id === 'shi_plain' && !joins && !has('印财杀')) {
    if (former === '偏印' && to === '财') return sequence(GOOD, '后财制枭护食');
    if (from === '财' && god === '偏印') return sequence(BAD, '后枭夺食，生财受阻');
  }
  if (id === 'sha_plain' && !has('印食财官伤')) {
    if (from === '财' && to === '食' && r.strength.verdict === '偏强') return sequence(GOOD, '先财助杀，后食制杀');
    if (from === '食' && to === '财' && profile.杀.deep && !profile.食.heavy) return sequence(BAD, '先食制杀，后财泄食助杀');
  }
  if (['sha_shizhi', 'lujie_sha_shi'].includes(id) && from === '印' && to === '财' &&
      !has('印财') && joins) return save('合印存食，食神仍能制杀');
  return joins ? pending('岁运两干有合，未能确定合后哪一方仍起作用') : null;
}

// 仅取正文有明确制护或无害依据的情形。没有命中喜忌不能默认平稳。
export function protectedEffect(r, month, gan, god, profile) {
  const id = r.subPattern.id;
  const kind = GROUP[god];
  const stems = r.evidence.stems;
  const count = roles => stems.filter(s => roles.includes(GROUP[s.god])).length;
  if (r.phaseGod.warnings.length || r.reversals.length ||
      r.combines.some(c => ['adjacent', 'spaced'].includes(c.type))) return null;
  const flat = (reason, chapter = r.subPattern.chapter) => ({
    tone: STABLE, reason: gan + '为' + god + '，' + reason, chapters: [chapter]
  });
  if (r.strength.day === '丁' && month === '辰' && r.pattern === '正官格' &&
      gan === '戊' && stems.some(s => s.gan === '壬') && stems.some(s => s.gan === '甲')) {
    return flat('原有甲印制伤，变格而不忌', '论行运成格变格');
  }
  if (id === 'guan_shang_yin' && count('印') >= 2 && kind === '财') return flat('印绶叠出，财来仍有印制伤');
  if (id === 'lujie_guan_yin' && '食伤'.includes(kind)) return flat('禄劫用官已有印护，食伤受制');
  if (id === 'lujie_cai_shishang' && kind === '杀' && !count('印')) return flat('禄劫用财已有食伤，逢杀无伤');
  if (id === 'cai_shisheng' && kind === '杀' && !count('印官')) return flat('财用食生，食神可制杀，逢杀不忌');
  if (id === 'cai_guan' && kind === '伤' && !count('食') &&
      stems.some(s => s.god === '正官' && stems.some(t => t.index > s.index && GROUP[t.god] === '印'))) {
    return flat('财生官后又透印，伤官有制');
  }
  if (id === 'shang_peiyin' && '食伤'.includes(kind) && profile.印.deep) return flat('伤官佩印，印有根，食伤无碍');
  if (id === 'ren_sha' && profile.杀.heavy && '食伤'.includes(kind)) return flat('刃用杀而杀重，食伤不忌');
  if (id === 'yin_guan_shishang' && kind === '杀' && count('印')) return flat('印用官兼带食伤，逢杀不忌');
  return null;
}
