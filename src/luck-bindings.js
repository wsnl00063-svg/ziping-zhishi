import { GROUP, GOOD, BAD, stemSignal } from './luck-stems.js';
import { STABLE } from './luck-sequence.js';
import { bindingType } from './luck-state.js';

const describe = s => s.label + s.gan + s.god;
const list = stems => stems.map(describe).join('、');

// 展开页和导出共用。可指出同职或争合的参与者，不由相合本身判合化、得失。
export function bindingEvidence(r, state, unresolved) {
  const kind = bindingType(state);
  if (!kind) return null;
  const { incoming, contacts, rivals, target, after } = state;
  if (!after) {
    const pair = list([...rivals, incoming]) + '与' + list(contacts);
    const reason = {
      运干待核: '运中配合仍待核，不能先撤去运干的作用',
      原局多位: '原局有多位可合，不能指定来干合去哪一位',
      原运同字: '原局和运干同字，不能挑一位合去而把另一位定为留用',
      原干另合: '原干已有合，不能同时拿它再合来干',
      运干另合: '运干另涉原局，不能只取岁运相合',
      岁运同字: '岁运同字，不把同一个原干连续合去两次',
      同字争合: '另有同字争合，不能指定来干已经取清'
    }[kind];
    return { kind, summary: reason + '。', detail: pair + '有合。' + reason + '。' };
  }
  const role = GROUP[target.god];
  const left = after.of(role);
  const same = left.length ? '另见' + list(left) + '，须分别看其作用' :
    '其余未受合的明干中未再见' + (role === '财' ? '财星' : role === '印' ? '印星' : target.god);
  const duty = r.phaseGod.candidates.find(c => c.index === target.index && c.rescueTarget == null);
  const original = duty ? describe(target) + '原列为' + duty.role : target.god === r.usefulGod ? describe(target) + '为所取用神' : '';
  const note = target.index === 4
    ? (state.priorStem || !unresolved ? '只复核运干的作用，运支另查' : '运干没有已判明的独立作用，不能反推得失')
    : original;
  const summary = left.length ? '合到' + describe(target) + '，' + list(left) + '仍在，须另辨其作用。' :
    target.index === 4 ? '岁运单独相合，尚不能确定运干原有的作用如何改变。' :
      '合到' + describe(target) + '，但还不能确定失去这一干对格局的影响。';
  const detail = [describe(target) + '与' + describe(incoming) + '单独相合', note, same]
    .filter(Boolean).join('，') + '。';
  return { kind, summary: unresolved ? summary : null, detail };
}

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

// 专条没有结论时，由原来实际成立的职分查去留。
// 《论十干配合性情》的前提是「用」财官印食或确有杀攻身、枭夺食等病。
// 单凭同字、单凭有根或单凭某干本来喜忌，都不能推出合后的相反结论。
export function soleDuty(r, state, profile) {
  const { target, incoming, before, after, priorUncertain } = state;
  if (!target || !after || priorUncertain || r.reversals.length || r.phaseGod.warnings.length) return null;
  const held = GROUP[target.god];
  const comes = GROUP[incoming.god];
  const use = GROUP[r.usefulGod];
  const id = r.subPattern.id;
  const has = after.has;
  const weak = r.strength.verdict === '偏弱';
  const strong = r.strength.verdict === '偏强';
  const inLuck = target.index === 4;
  if (r.evidence.stems.some(s => !before.stems.some(t => t.index === s.index))) return null;
  const actor = r.phaseGod.candidates.some(c => c.index === target.index && c.rescueTarget == null);
  const sign = (tone, reason, chapter) => ({
    tone, reason: describe(incoming) + '合住' + describe(target) + '，' + reason,
    chapters: [...new Set(['论十干配合性情', '论十干合而不合', chapter])],
    targets: [incoming.gan, target.gan], replaces: inLuck ? 'stem' : undefined
  });
  const lose = (why, chapter = '论相神紧要') => sign(BAD, why, chapter);
  const save = (why, chapter = '论用神成败救应') => sign(GOOD, why, chapter);

  // 岁运独合时，必须能回指大运那一干的独立作用。支上的吉凶不充作运干的依据。
  if (inLuck) {
    const effect = state.priorStem;
    if (!effect || effect.targets.length !== 1 || effect.targets[0] !== target.gan) return null;
    const officer = has('官') || use === '官';
    const food = has('食') || use === '食';
    const seal = has('印') || use === '印';
    // 正印与偏印同属印，能否夺食需落实到偏印。运枭被合后正印仍在，
    // 不能说两印全去，也不能把正印再当作另一位偏印。
    if (target.god === '偏印' && state.priorHarmful && food && !has('杀财伤') &&
        ['shi_plain','shi_shengcai','cai_shisheng'].includes(id)) {
      return save('合去运中夺食的偏印，食神仍在，只解这一重夺食', '论十干配合性情');
    }
    if (has(held)) return null;
    if (state.priorHarmful) {
      if (held === '杀' && officer && !has('食伤')) return save('运杀原来混官，合杀后正官仍在');
      if (held === '杀' && !officer && seal && has('财') && id === 'yin_cai' && !has('食伤')) {
        return save('运杀原受财所生，合杀解这一层助杀之患，原局财印另论');
      }
      if (held === '官' && !officer && (has('杀') || use === '杀') &&
          ['shi_shaying','shang_shaying','yin_sha_shishang','cai_sha','sha_cai','sha_plain','sha_shizhi','sha_yinhua'].includes(id)) {
        return save('运官受合，解除与原杀相混的牵制', '论偏官取运');
      }
      if (held === '伤' && officer && !has('杀食印') && ['ren_guan','lujie_guan_cai','guan_cai'].includes(id)) {
        return save('运伤被合，所用正官免受这一重伤克');
      }
      if (held === '官' && has('食伤') && !has('杀印') &&
          ['shi_shengcai','cai_shisheng','lujie_cai_shishang','cai_hurt'].includes(id)) {
        return save('运官与食伤相碍，合官后食伤仍可生财', r.subPattern.chapter);
      }
      if (held === '杀' && use === '财' && !has('官食') && has('伤') && id === 'cai_hurt') {
        return save('财带伤官，合去运中七杀，解除财生杀的牵制');
      }
      if (held === '财' && has('杀') && !has('官印食伤') && ['cai_sha','sha_cai'].includes(id)) {
        return save('运财原来助杀，合住运财，解除新增的助杀之患');
      }
    }
    if (!state.priorSupported) return null;
    if (held === '印' && has('官') && !has('财杀') &&
        (has('伤') || use === '伤') && ['shang_guan','cai_hurt'].includes(id)) {
      return lose('运印原来制伤护官，合印后伤官与正官又相碍');
    }
    if (held === '印' && !has('劫官') && id === 'yin_cai' && has('财') && !profile.印.heavy) {
      return lose('原印遇财，运中才透的助印被合，失去这重生助', '论印绶取运');
    }
    if (held === '印' && weak && !has('劫比') && ['cai_guan','guan_cai','cai_peiyin','sha_yinhua'].includes(id)) {
      return lose('身轻原赖运印帮身，合后失去这一层生助', '论行运');
    }
    if (held === '官' && use === '印' && !has('杀食伤劫') && has('财')) {
      return lose('财印之间原有运官承接，合官后失去这一层生护', '论印绶取运');
    }
    if (held === '食' && use === '财' && has('比劫') && !has('伤印官杀')) {
      return lose('运中食神原能化劫生财，独食受合后失去这重救应');
    }
    if (held === '财' && id === 'yin_shishang' && strong && profile.印.deep && has('食伤') && !has('官杀')) {
      return lose('身印有根，原由食伤生运财，合去唯一明财，食伤失所生', '论印绶取运');
    }
    return null;
  }

  // 先看原干的任务，合后有同职、去病、另有救应时都不能直接套用「四喜神」。
  // 另有同类也能护住原来的对象时，不重复计作新救应。只有来干本有明确
  // 的克害，而且合后原来所赖的财、官、印、食均在，才核来忌受合。
  if (!actor && held !== use && !has(comes) && !weak && '比劫伤'.includes(held)) {
    const would = stemSignal(r, incoming.god, profile);
    if (would?.tone === BAD) {
      const intercept = why => ({
        ...save(why, would.chapter),
        chapters: [...new Set(['论十干配合性情', '论用神成败救应', would.chapter])]
      });
      if (comes === '杀' && held === '伤' && has('财') && !has('食官杀') && id === 'yin_cai') {
        return intercept('印已遇财，原伤合住来杀，财不再转生这一位杀，原财与印仍须分看');
      }
      if (comes === '官' && held === '比' && has('食伤') && !has('官杀印') &&
          ['lujie_shishang','lujie_cai_shishang','yin_shishang'].includes(id) && strong) {
        return intercept('原取食伤，来官本与食伤相碍，比肩合官后食伤仍能泄秀');
      }
      if (comes === '官' && held === '比' && has('杀') && !has('官食伤') &&
          ['sha_cai','sha_yinhua','cai_sha','lujie_sha'].includes(id)) {
        return intercept('来官本会混杀，合官后仍留原杀');
      }
      if (comes === '财' && has('印') && !has('财官') &&
          ['shang_peiyin','shi_shaying','sha_yinhua','shang_shaying','yin_sha_shishang'].includes(id)) {
        return intercept('来财本能损印，与比劫相合，原来制伤或化杀的印仍在');
      }
      if (comes === '财' && (has('杀') || use === '杀') && !has('官印财') &&
          ['sha_shizhi','lujie_sha_shi','shi_daisha','sha_plain','lujie_sha','cai_sha'].includes(id)) {
        return intercept('来财原会助杀，因合解除这一重助杀，原有制化另查');
      }
    }
  }
  if (has(held)) return null;
  if (target.god === r.usefulGod && !r.contextBranch) {
    if (held === '食' && ['shi_plain','shi_shengcai','shi_daisha'].includes(id) &&
        !has('官印伤') && !(has('杀') && has('财')) && (!weak || has('杀'))) {
      if (has('杀')) return lose('原用独食制杀，合后杀仍在而食神失用');
      return lose(has('财') ? '原有食神生财，唯一明食被合，财失其生' :
        '月令所取食神只透这一位，受合而不能专用', '论十干配合性情');
    }
    if (held === '财' && !has('杀') && !weak && !(has('印') && !has('官')) &&
        ['cai_guan','cai_shisheng','cai_shangguan','cai_hurt'].includes(id)) {
      if (has('官') && !has('伤食')) return lose('原有财旺生官，独财受合，官少了明财之生', '论用神成败救应');
      if (!has('官') && has('食伤')) return lose('食伤所生的明财只有一位，财受合而失用', '论十干配合性情');
    }
    if (held === '财' && id === 'cai_sha' && has('食') && has('杀') && !has('官印伤') && !weak) {
      return lose('原有食神制杀生财，受合的是财，食神虽仍制杀，所生明财失用', '论财');
    }
    if (held === '印' && !strong && !has('食伤劫') && !profile.印.heavy &&
        ['yin_plain','yin_guan','yin_sha','yin_cai'].includes(id) &&
        (weak || has('杀财') || has('官') && profile.官.deep)) {
      return lose('原取的印只有一位透出，受合失去生身之用', '论十干配合性情');
    }
  }
  if (actor && held === '官' && id === 'cai_hurt' && has('伤') && has('印') &&
      !has('杀食') && profile.印.deep && profile.官.deep) {
    return lose('原印能制伤以护官，财所生的独官仍被合住', '论用神成败救应');
  }
  if (actor && held === '印' && has('官') && has('伤') && !has('杀食') && id === 'cai_hurt') {
    return lose('财生官而见伤，唯一可制伤护官之印受合，原伤仍在');
  }
  if (actor && held === '食' && id === 'cai_guan' && has('官') && !has('伤印杀') && comes === '印') {
    return save('财生官而带食，印来合食，留原官而解食官之碍', '论财取运');
  }
  if (actor && held === '杀' && id === 'yin_sha_shishang' && has('食伤') && !has('官财') &&
      weak && profile.印.deep) return lose('身轻赖杀生印，合杀后食伤仍泄身，印少了明杀相生', '论印绶');
  if (actor && held === '食' && !has('伤印官杀') && id === 'cai_shisheng' && !weak) {
    return lose(has('比劫') ? '财用独食化劫，合食后比劫仍在' : '财用食生，唯一生财之食受合');
  }
  if (actor && '食伤'.includes(held) && !has('食伤官杀财') && strong && profile.印.deep &&
      id === 'yin_shishang') return lose('身强印有根，唯一能泄秀的食伤受合', '论印绶');
  if (actor && held === '印' && !has('官劫比') && weak && id === 'cai_peiyin' && profile.财.deep) {
    return lose('财有根而身轻，佩印生身的唯一明印失用', '论财取运');
  }
  if (held === '官' && use === '官' && id === 'guan_daisha' && has('杀') && !has('食伤印')) {
    return lose('原局官杀同见，合去所用正官而七杀独留，未见制化', '论正官取运');
  }
  if (held === '伤' && id === 'shang_shengcai' && has('财') && !has('食印官杀') &&
      strong && profile.财.light && comes === '印') return lose('身强财浅，伤官受合，原财失去生助', '论伤官取运');

  // 所忌也须有对象。来干本是另一关键配合所需时，不在此径取救应。
  if (actor) return null;
  if (held === '杀' && comes === '劫' && !has('官食伤印财') &&
      id === 'sha_plain' && weak && profile.杀.deep) {
    return save('身轻而杀有根，未见制化，劫合独杀，减去明杀攻身之患', '论十干配合性情');
  }
  if (target.god === r.usefulGod) return null;
  if (held === '伤' && has('官') && !has('财印杀食') && ['cai_hurt','ren_guan'].includes(id)) {
    return save('合去唯一克官的伤官，所用正官仍在');
  }
  if (held === '劫' && use === '财' && strong && profile.财.light && has('财') && !has('食伤官杀比') &&
      comes === '财') return save('原有财轻劫重之患，来财合劫，原财仍在', '论十干配合性情');
  if (held === '财' && has('印') && !has('劫杀') && id === 'guan_shang_yin' && has('伤')) {
    return save('财受合而制伤之印得保，原官仍受护', '论相神紧要');
  }
  return null;
}
