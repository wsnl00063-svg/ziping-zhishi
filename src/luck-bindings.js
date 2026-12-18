import { GROUP, GOOD, BAD, stemSignal } from './luck-stems.js';
import { STABLE } from './luck-sequence.js';

// 用神、相神和忌神是本格中的职分。先列出实际所赖和所忌，再核对合后还有谁在。
// 《论十干配合性情》只在该职分确定时论得失，合去闲干、两边皆有用等不套用。
export function bindingDuty(r, state, profile) {
  const { after, incoming, target } = state;
  if (!target || !after || r.reversals.length || r.phaseGod.warnings.length) return null;
  const id = r.subPattern.id;
  const use = GROUP[r.usefulGod];
  const original = target.index !== 4;
  const held = GROUP[target.god];
  const next = GROUP[incoming.god];
  const has = after.has;
  const day = r.strength.verdict;
  const sole = !has(held);
  const lu = ['建禄格', '月劫格'].includes(r.pattern);
  const clear = !has('官杀');
  const text = incoming.gan + incoming.god + '合住' + target.label + target.gan + target.god + '，';
  const result = (tone, reason, chapter) => ({
    tone, reason: text + reason, targets: [incoming.gan, target.gan],
    chapters: ['论十干配合性情', '论十干合而不合', chapter],
    replaces: original ? undefined : 'stem'
  });
  const lost = reason => result(BAD, reason, '论相神紧要');
  const saved = reason => result(GOOD, reason, '论用神成败救应');
  const kept = reason => result(STABLE, reason, '论十干合而不合');

  // 运干的喜忌必须由大运那一层证实。岁运合不撤销独立的月冲、支根。
  if (!original) {
    if (!sole) return null;
    if (state.priorHarmful) {
      if (held === '伤' && (use === '官' || id === 'cai_guan') && !has('杀')) return saved('运伤不再克官，官得保留');
      if (held === '杀' && use === '财' && !has('官印食伤')) return saved('运杀受合，解财党杀之患');
      if (held === '财' && use === '印' && id !== 'yin_use_cai' && !has('官劫')) return saved('运财受合，原印得存');
      if (held === '官' && !has('杀') && has('食伤') && ['lujie_shishang','yin_shishang'].includes(id)) {
        return saved('运官与原食伤相碍，合官后食伤仍可泄秀');
      }
      if (held === '印' && has('食') && !has('财') && ['sha_shizhi','lujie_sha_shi','cai_sha'].includes(id)) {
        return saved('合去夺食的运印，食神仍能制杀');
      }
      if (held === '财' && has('杀食') && !has('印') && ['shi_daisha','sha_shizhi'].includes(id)) {
        return saved('运财受合，解除泄食助杀的牵制');
      }
      if (held === '劫' && use === '财' && !has('比官食伤')) return saved('合去运劫，原财少了争夺');
    }
    if (!state.priorSupported) return null;
    if (held === '印' && has('伤') && use === '官' && !has('财')) return lost('唯一制伤的运印失用，原伤又能克官');
    if (held === '财' && has('伤') && has('官') && !has('印')) return lost('运中通关的财失用，伤官与正官再相碍');
    if (held === '食' && has('杀') && !has('印伤') && use !== '印') return lost('运中唯一制杀的食神失用');
    if (held === '官' && ['yin_plain','lujie_guan','ren_uncontrolled'].includes(id) && !has('杀')) {
      return lost('运中才补入的官星受合，所成配合失去凭借');
    }
    if (held === '财' && ['shi_plain','shang_plain','lujie_shishang'].includes(id) && clear && !has('印')) {
      return lost('所生之财只有运干一位，逢合失用');
    }
    if (held === '劫' && id === 'yin_cai' && has('财') && !has('官')) return lost('印遇财赖运劫救应，合劫后财又能克印');
    return null;
  }

  // 合一留一只认可同职而且确能继续作用的另一干，不能把藏干当第二个透干。
  if (!sole) {
    const another = after.of(held).find(s => profile.byStem[s.gan].deep && !profile.byStem[s.gan].disturbed);
    if (!another) return null;
    const left = '另有' + another.label + another.gan + another.god + '有根，';
    if (held === '印' && use === '印' && next === '财' && !has('财杀食伤') && day !== '偏强') {
      return kept(left + '不以一合断印尽失');
    }
    if (held === '财' && ['shi_shengcai','lujie_cai_shishang'].includes(id) && !has('劫杀印')) {
      return kept(left + '仍能承接食伤');
    }
    return null;
  }

  if (held === '劫' && next === '杀' && ['shang_shengcai','cai_hurt','cai_shangguan'].includes(id) &&
      (has('财') || use === '财') && (has('伤') || use === '伤') && !has('杀官印')) {
    return saved('伤官生财，劫合来杀，财得保留');
  }
  if (held === '劫' && next === '杀' && use === '官' && !has('杀伤食') && !lu) {
    return saved('来杀受合，官得留清');
  }
  if (held === '伤' && next === '印' && has('官') && !has('财杀') &&
      ['shang_guan','yin_guan_shishang','cai_hurt'].includes(id)) {
    return saved('合伤存官，未另见七杀相混');
  }
  if (held === '杀' && has('财') && !has('官食印') && use === '伤') {
    return saved('原财转生杀，合杀后伤官仍可生财');
  }
  if (held === '杀' && use === '印' && !has('财官食伤') && !profile.印.heavy &&
      day !== '偏强' && r.phaseGod.candidates.some(c => c.index === target.index && c.role === '生印之相')) {
    return lost('月印赖杀相生，唯一生印之杀受合');
  }
  if (held === '食' && use === '食' && !lu && !has('印官杀') && has('财')) {
    return lost('食神生财，所用食神受合，所透之财失其生助');
  }
  if (held === '伤' && ['shang_shengcai','cai_shangguan'].includes(id) && has('财') &&
      !has('食印杀官') && has('劫比') && day === '偏强') {
    return lost('原靠伤官化劫生财，合后财失所生');
  }
  if (held === '印' && ['cai_hurt','cai_sha','cai_guan'].includes(id) && !has('劫') &&
      day === '偏弱' && !profile.财.light && (has('官杀') || has('伤'))) {
    return lost('财有根而身轻，所佩的独印受合');
  }
  if (held === '财' && use === '财' && !has('杀') && !profile.财.heavy &&
      ['cai_guan','cai_shisheng','cai_shangguan','cai_peiyin','cai_hurt'].includes(id) &&
      !has('劫') && !(next === '印' && day === '偏弱')) {
    return lost('月令所取只透这一位财，合后明财失用');
  }
  if (held === '印' && use === '印' && !has('劫官财') && !profile.印.heavy &&
      ['yin_plain','yin_sha','yin_cai'].includes(id) && day !== '偏强') {
    return lost('所用的印只透这一位，被合后原印难以生身');
  }
  if (next === '杀' && held === '伤' && use === '官' && !has('杀')) return saved('来杀牵住原伤，官得留清');
  if (next === '伤' && held === '印' && use === '官' && !has('杀伤财')) {
    return kept('来伤被合，不能再把同一印另计为护官之助');
  }
  // 同一喜神在不同格中承担的任务不同。只在余干仍能指明相生、制伏对象时才论失用。
  if (held === '印' && use === '印' && has('财') && !has('劫官') && id === 'yin_cai' &&
      !profile.印.heavy && day !== '偏强') return lost('财已克印，唯一明印又逢合，未见护印');
  if (held === '印' && use === '印' && has('杀') && !has('财官食伤') &&
      day !== '偏强' && !profile.印.heavy) return lost('杀赖印化，合去所透之印，杀失转化');
  if (held === '伤' && next === '印' && id === 'shang_shengcai' && has('财') &&
      !has('食官杀印') && day === '偏强') return lost('伤官原能生财，独伤受合，财失所生');
  if (held === '财' && next === '印' && id === 'sha_guan' && !has('食伤印') && has('官') &&
      profile.杀.deep && day !== '偏强') return saved('原财生杀，合财后不再资杀，官杀去留另查');
  if (held === '食' && next === '官' && ['shi_plain','shi_shengcai'].includes(id) &&
      !has('杀伤印') && !profile.食.heavy) return lost('所取的食神与来官作合，唯一明食失用');
  if (held === '杀' && use === '杀' && has('食') && !has('官财印伤') &&
      profile.食.heavy && profile.杀.light) return lost('食重杀轻，原宜助杀，独杀又被合住');
  // 先核来干若独立作用是否确实为忌，再核与它相合的干有没有其他不可失的任务。
  // 四忌神必须有具体受害对象，不能由「不再为害」泛推所有五合有利。
  const would = stemSignal(r, incoming.god, profile);
  const needed = target.god === r.usefulGod || r.phaseGod.candidates.some(c => c.index === target.index);
  if (!needed && would?.tone === BAD && !has(next) && !state.priorUncertain) {
    if (next === '杀' && !has('食') && (has('官') || use === '官')) {
      return saved('来杀本会混官，因合而官仍清');
    }
    if (next === '杀' && !has('官食') && (has('财') || use === '财') && held === '劫') {
      return saved('原财本能生杀，来杀与劫有合，财得保留');
    }
    if (next === '伤' && has('官') && !has('杀') && held === '印') {
      return saved('独官本忌伤，来伤受合，官得保留');
    }
    if (incoming.god === '偏印' && (use === '食' || has('食')) && !has('印杀')) {
      return saved('来枭本会夺食，受合而食得存');
    }
    if (next === '劫' && use === '财' && !has('比劫') && profile.财.light) {
      return saved('财轻忌劫，来劫受合，财得存');
    }
  }
  // 正文指明财官印食所用的一位被合，方可取失用。另有相同作用、去病存用
  // 或合后反能救另一神者，均须另核。
  if (!lu && target.god === r.usefulGod && !state.priorUncertain && !r.conflict) {
    if (held === '财' && !has('杀官印') && has('食伤') && !profile.财.heavy) {
      return lost('食伤所生的唯一明财受合，财失其用');
    }
    if (held === '食' && !has('伤印官') && has('杀财') && !profile.食.heavy) {
      return lost('独食受合，' + (has('杀') ? '制杀' : '生财') + '所赖之神失用');
    }
    if (held === '印' && !has('食伤劫') && !profile.印.heavy && day !== '偏强' && has('官杀财')) {
      return lost('月令取印，原有生护所赖的独印受合');
    }
  }
  return null;
}
