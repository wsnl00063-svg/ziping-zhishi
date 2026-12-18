import { HE, bindingOf, tenGod } from './branches.js';
import { GROUP, GOOD, BAD } from './luck-stems.js';
import { MIXED, OPEN, STABLE, unresolved } from './luck-sequence.js';

// 每一项都带着出处、作用对象与生效层。未能合判时也保留局部证据。
export function combine(tones) {
  const signs = new Set(tones.filter(t => [GOOD, BAD, MIXED].includes(t)));
  return signs.size > 1 ? MIXED : [...signs][0] || (tones.includes(STABLE) ? STABLE : OPEN);
}

export function recordEffects(facts) {
  return facts.filter(item => !unresolved(item.tone)).map(item => ({
    source: item.source || 'branch', tone: item.tone, reason: item.reason,
    chapters: item.chapters, targets: item.targets || []
  }));
}

export function unavailable(r, stem) {
  return bindingOf(stem, r.evidence.stems, r.combines).status !== 'free';
}

function roles(stems) {
  return {
    stems,
    has: kinds => stems.some(s => kinds.includes(GROUP[s.god])),
    of: kinds => stems.filter(s => kinds.includes(GROUP[s.god]))
  };
}

// 明干各占一位。日主与己身之合不当作他干合去。地支不能凭本气获得天干席位。
// 原局、运、年分别建快照。运干已合住的原干，不再作为流年中的自由制护者。
export function stemTransition(r, layer, parent, scenario = '') {
  const visible = r.evidence.stems;
  const day = r.strength.day;
  const step = (l, index) => ({
    label: index === 4 ? '大运干' : '流年干', index, gan: l.ganZhi[0], god: tenGod(day, l.ganZhi[0])
  });
  const incoming = step(layer, parent || layer.label === '流年' ? 5 : 4);
  const prior = parent && step(parent, 4);
  const free = visible.filter(s => !unavailable(r, s) && !parent?.held?.includes(s.index));
  const priorAvailable = prior && !parent.held?.length && !visible.some(s => HE[prior.gan] === s.gan);
  const priorFree = priorAvailable && !['会局', '冲合', '库冲', '运变', '分支未合'].includes(parent.judgment?.pending);
  const before = roles(priorFree ? [...free, prior] : free);
  const all = prior ? [...visible, prior] : visible;
  const contacts = scenario === 'free' ? [] : all.filter(s => s.gan === HE[incoming.gan]);
  const target = contacts.length === 1 ? contacts[0] : null;
  const rivals = contacts.length ? all.filter(s => s.gan === incoming.gan) : [];
  const contested = contacts.length > 0 && (!target || !before.stems.includes(target) || rivals.length > 0);
  const after = scenario === 'bound' ? before : contested ? null :
    roles(target ? before.stems.filter(s => s !== target) : [...before.stems, incoming]);
  const priorStem = !parent?.judgment?.pending && parent?.judgment?.effects.find(e => e.source === 'stem');
  return { before, after, incoming, prior, priorFree, priorUncertain: priorAvailable && !priorFree,
    target, contacts, contested, rivals, priorStem,
    priorSupported: priorStem?.tone === GOOD, priorHarmful: priorStem?.tone === BAD };
}

// 只辨位置和关系，不在这里推断哪一干得用。原局重见与岁运重见分开记录。
export function bindingType(state) {
  const { contacts, prior, incoming, before, target, after } = state;
  if (!contacts.length) return null;
  if (!target) return contacts.some(s => s.index === 4) ? '原运同字' : '原局多位';
  if (after) return target.index === 4 ? '岁运单合' : '原干单合';
  if (target.index === 4) return state.priorUncertain ? '运干待核' : '运干另合';
  if (incoming.gan === prior?.gan) return '岁运同字';
  return before.stems.includes(target) ? '同字争合' : '原干另合';
}

// 比较同一格局在加入一干前后的配合。只取有成败、救应明文的关系。
// 一条关系尚有另一位干维持时，不以合走一位宣称全失。
function relationships(r, positions) {
  const { has, of } = positions;
  const links = new Map();
  const use = GROUP[r.usefulGod];
  const id = r.subPattern.id;
  const lu = ['建禄格', '月劫格'].includes(r.pattern);
  const link = (key, tone, participants, text, chapter = '论用神成败救应') => {
    links.set(key, { tone, text, chapter, actors: of(participants) });
  };
  if (r.pattern === '阳刃格') {
    if (has('官杀') && !has('食伤') && !(has('官') && has('杀'))) {
      link('制刃', GOOD, '官杀', '官杀制刃', '论阳刃');
    }
  } else if (use === '官') {
    if (has('杀')) link('混官', BAD, '杀', '七杀混官');
    if (has('伤')) {
      if (has('印') && !has('财')) link('制伤', GOOD, '印', '印制伤护官');
      if (!has('印财')) link('伤官', BAD, '伤', '伤官克官');
    } else if (!has('杀食')) {
      if (has('财')) link('生官', GOOD, '财', '财生官', '论相神紧要');
      if (has('印')) link('护官', GOOD, '印', '印护官', '论用神');
    }
  } else if (use === '财' || r.usefulGod === '财星') {
    if (has('杀') && !has('官印伤')) {
      if (has('食')) link('制杀', GOOD, '食', '食神制杀生财', '论相神紧要');
      else link('党杀', BAD, '杀', '财生无制之杀');
    }
    if (!has('官杀印')) {
      if (has('劫') && !has('食伤')) link('夺财', BAD, '劫', '财轻受劫');
      if (has('食') || (has('伤') && (lu || has('劫比')))) link('生财', GOOD, '食伤', '食伤化劫生财');
    }
    if (has('官') && !has('杀食伤')) link('财官', GOOD, '官', '财生官，官护财', '论财');
    if (lu && has('财') && has('食伤') && !has('官杀印')) link('禄财', GOOD, '财', '禄劫以食伤生财', '论建禄月劫');
  } else if (use === '印' && id !== 'yin_use_cai') {
    if (has('财') && !has('官')) {
      if (has('劫')) link('护印', GOOD, '劫', '劫财护印');
      else link('坏印', BAD, '财', '财克印');
    }
    if (has('官') && !has('杀伤食')) link('生印', GOOD, '官', '官印相生');
    if (has('杀') && has('官')) link('混杂', BAD, '官杀', '官杀混杂', '论印绶');
  } else if (use === '食' && !lu) {
    if (has('财') && !has('杀官')) link('食财', GOOD, '财', '食神生财');
    if (has('杀') && has('财')) link('食杀', BAD, '财杀', '食神带杀又见财');
    if (positions.stems.some(s => s.god === '偏印') && !has('财杀')) link('夺食', BAD, '印', '枭印夺食');
  } else if (use === '杀') {
    if (has('官')) link('混杂', BAD, '官', '官杀混杂', '论偏官');
    if (has('食') && !has('印财官')) link('食制', GOOD, '食', '食神制杀');
    if (has('食') && has('印') && !has('财')) link('护杀', BAD, '印', '印夺食护杀');
    if (has('财') && !has('印食伤官')) link('资杀', BAD, '财', '财资无制之杀');
  } else if (use === '伤' && !lu) {
    if (has('财') && !has('官杀印')) link('伤财', GOOD, '财', '伤官生财');
    if (has('印') && !has('财官杀')) link('佩印', GOOD, '印', '印制伤');
    if (has('财') && has('杀') && !has('印官')) link('财杀', BAD, '杀', '财转生杀');
  }
  return links;
}

// 专条优先。若合住的是唯一维持或破坏该配合的一干，再按相神、救应核查。
// 不用相合本身断喜忌，不推合化，也不把无关关系的消失自动反判为吉。
export function bindingChange(r, state, profile) {
  const { before, after, target, incoming } = state;
  if (!target || !after || r.phaseGod.warnings.length || r.reversals.length ||
      target.index === 4 && !state.priorSupported && !state.priorHarmful) return null;
  const old = relationships(r, before);
  const next = relationships(r, after);
  const changes = [];
  for (const [key, link] of old) {
    if (next.has(key) || !link.actors.includes(target) || link.actors.length !== 1) continue;
    if (key === '护官' && after.has('财') && !after.has('伤食')) continue;
    if (key === '护官' && r.evidence.stems.some(s => s.god === '正官' && unavailable(r, s))) continue;
    if (key === '夺财' && (!profile.财.light || r.strength.verdict !== '偏强')) continue;
    if (key === '坏印' && (profile.印.heavy || r.strength.verdict === '偏强')) continue;
    if (key === '食杀' || key === '混杂' && !after.has('官杀')) continue;
    if (link.tone === GOOD && !r.phaseGod.candidates.some(c => c.index === target.index && !c.boundBy.length) &&
        target.god !== r.usefulGod && target.index !== 4) continue;
    if (link.tone === GOOD && target.index === 4 && !state.priorSupported) continue;
    if (link.tone === BAD && target.index === 4 && !state.priorHarmful) continue;
    if (['食制','制杀','制伤','护印'].includes(key) && !after.has('杀伤财') && key !== '食制') continue;
    changes.push(link);
  }
  if (changes.length !== 1) return null;
  const link = changes[0];
  const saved = link.tone === BAD;
  const text = incoming.gan + incoming.god + '合住' + target.label + target.gan + target.god;
  return {
    tone: saved ? GOOD : BAD,
    reason: text + '，' + (saved ? '原有的' + link.text + '受制' : link.text + '失去所赖之干'),
    targets: [incoming.gan, target.gan], replaces: target.index === 4 ? 'stem' : undefined,
    chapters: [...new Set(['论十干合而不合', link.chapter, saved ? '论用神成败救应' : '论相神紧要'])]
  };
}

// 比较前后两组生克关系。这里不把既有配合再算作本年的新增作用。
export function changedRelation(r, state, profile) {
  const { after, before, incoming, contacts, priorFree, prior } = state;
  if (!after || contacts.length || r.phaseGod.warnings.length || r.reversals.length) return null;
  const kind = GROUP[incoming.god];
  if (before.has(kind)) return null;
  const old = relationships(r, before);
  const changes = [];
  for (const [key, link] of relationships(r, after)) {
    if (old.has(key) || !link.actors.includes(incoming)) continue;
    if (key === '夺财' && (!profile.财.light || r.strength.verdict !== '偏强')) continue;
    if (key === '坏印' && !profile.印.light) continue;
    if (key === '佩印' && (!profile.印.deep || r.strength.verdict === '偏强')) continue;
    if (key === '伤财' && r.strength.verdict !== '偏强') continue;
    if (key === '食杀' || key === '混杂' && r.pattern === '七杀格' && before.has('伤食')) continue;
    if (key === '制刃' && before.has('官杀')) continue;
    if (key === '食制' && r.strength.verdict !== '偏强') continue;
    if (key === '生财' && !before.has('劫比') && !['建禄格','月劫格'].includes(r.pattern)) continue;
    if (key === '资杀' && !profile.杀.deep) continue;
    if (key === '护官' && before.has('财') && r.strength.verdict !== '偏弱') continue;
    changes.push(link);
  }
  if (changes.length !== 1) return null;
  const [change] = changes;
  const lead = priorFree ? '合看大运' + prior.gan + prior.god + '，' : '';
  return { tone: change.tone, reason: lead + incoming.gan + incoming.god + '加入，新增' + change.text + '的条件',
    targets: [incoming.gan], chapters: [...new Set([change.chapter, '论行运'])] };
}

// 来干与原干只有一对，且没有其他明干争合。核对合住忌神、伤及独相及合后留用。
export function roleAfterBinding(r, state, profile) {
  const { target, incoming, after } = state;
  if (!target || !after || r.phaseGod.warnings.length || r.reversals.length) return null;
  const kind = GROUP[incoming.god];
  const other = GROUP[target.god];
  const id = r.subPattern.id;
  const has = after.has;
  const sign = (tone, why, chapter) => ({
    tone, reason: incoming.gan + incoming.god + '与' + target.label + target.gan + target.god +
      '相合，' + why, targets: [incoming.gan, target.gan], chapters: ['论十干合而不合', chapter],
    replaces: target.index === 4 ? 'stem' : undefined
  });
  // 合住大运忌神后必须仍有可用的对象。大运自身未能确定该干的作用时不反推。
  if (target.index === 4) {
    if (!state.priorHarmful || has(other)) return null;
    if (other === '杀' && !has('杀') && has('官') &&
        ['yin_guan','cai_guan','ren_guan','lujie_guan_yin','guan_yin'].includes(id)) {
      return sign(GOOD, '合住混官的运杀，原有正官留用', '论用神成败救应');
    }
    if (other === '官' && has('杀') && ['yin_sha','sha_shizhi','sha_yinhua','ren_sha'].includes(id)) {
      return sign(GOOD, '合住混杀的运官，原有七杀留用', '论偏官取运');
    }
    if (other === '财' && has('印') && !has('劫') &&
        ['shang_peiyin','yin_sha','sha_yinhua','shi_shaying','shang_shaying','guan_shang_yin'].includes(id)) {
      return sign(GOOD, '合住运中克印之财，原来的印仍能制护', '论用神成败救应');
    }
    if (other === '杀' && has('财') && !has('官印') && ['shi_shengcai','shang_shengcai','cai_hurt'].includes(id)) {
      return sign(GOOD, '合杀存财，原有食伤仍能生财', '论用神成败救应');
    }
    if (other === '印' && has('食') && !has('财杀') &&
        ['cai_shisheng','shi_plain','lujie_shishang'].includes(id) && target.god === '偏印') {
      return sign(GOOD, '合住运中夺食的偏印，原食得存', '论相神紧要');
    }
    return null;
  }
  const alone = !has(other);
  if (alone && other === '杀' && kind === '劫' && has('财') && !has('官印') &&
      ['shi_daisha','shang_daisha','lujie_cai_sha'].includes(id)) {
    return sign(GOOD, '财原资杀，合杀而存财', '论用神成败救应');
  }
  if (alone && other === '食' && kind === '印' && !has('杀官伤') &&
      ['shi_shengcai','cai_shisheng'].includes(id) && r.strength.verdict !== '偏弱' &&
      !profile.食.heavy && !profile.财.heavy) {
    return sign(BAD, '生财所用的唯一食神受合，原来食财相生受损', '论相神紧要');
  }
  if (alone && other === '财' && kind === '印' && !has('官杀食伤') &&
      id === 'cai_peiyin' && !profile.财.heavy && has('比劫')) {
    return sign(BAD, '比劫在旁，所用独财又受合，未见生护', '论用神成败救应');
  }
  if (alone && other === '伤' && kind === '杀' && has('财') && !has('官印食') &&
      ['cai_hurt','cai_shangguan','shang_shengcai'].includes(id)) {
    return sign(STABLE, '伤官牵住来杀，不能再兼作生财，不单以见杀为破', '论用神成败救应');
  }
  if (alone && other === '杀' && has('印') && !has('财食伤官') && id === 'yin_sha' &&
      profile.印.light && r.strength.verdict !== '偏强') {
    return sign(BAD, '原印根轻，独杀被合，印少了所赖的生助', '论相神紧要');
  }
  if (alone && other === '官' && has('财') && !has('杀印') && id === 'shang_guan' &&
      r.strength.self === '金' && profile.官.deep) {
    return sign(BAD, '所用之官有根且得财生，独官被合，失其配合', '论伤官取运');
  }
  if (other === '财' && kind === '印' && GROUP[r.usefulGod] === '印' &&
      !has('财') && !profile.印.heavy && id !== 'yin_use_cai') {
    return sign(GOOD, '财受牵制，月令之印得存', '论用神成败救应');
  }
  if (other === '印' && kind === '财' && !has('印财') &&
      ['shi_xiao','sha_shizhi','lujie_sha_shi'].includes(id) && has('食')) {
    return sign(GOOD, '合住夺食的印，食神仍在', '论相神紧要');
  }
  if (other === '伤' && kind === '印' && has('官') && !has('伤杀') &&
      ['yin_guan_shishang','cai_hurt','ren_guan'].includes(id)) {
    return sign(GOOD, '合住原伤，正官留用', '论相神紧要');
  }
  if (other === '食' && kind === '官' && id === 'cai_guan' && has('官') && !has('食杀伤')) {
    return sign(GOOD, '来官合住妨碍财生官的食神，原有正官仍在', '论财取运');
  }
  if (other === '印' && kind === '财' && has('印') && !has('财') &&
      ['guan_shang_yin', 'guan_yin'].includes(id) && after.of('印').some(s => profile.byStem[s.gan].deep)) {
    return sign(STABLE, '另有得根之印仍可护官，不凭这一合判印尽失', '论正官取运');
  }
  if (other === '印' && kind === '财' && !has('印劫') &&
      ['shi_shaying','shang_shaying','sha_yinhua','yin_sha_shishang'].includes(id)) {
    return sign(BAD, '唯一化杀之印受合，制护有损', '论相神紧要');
  }
  return null;
}

// 有方向的局部证据不能因整步运待核而丢失。只有同一对象的救应可以撤销它。
export function reconcile(fortune, annual) {
  const active = (fortune?.effects || []).filter(e => !annual.replaces?.includes(e.source));
  if (annual.pending) return { tone: annual.tone, pending: annual.pending };
  const blocked = fortune?.pending && active.filter(e => [GOOD, BAD].includes(e.tone) &&
    (annual.tone === STABLE || e.tone !== annual.tone));
  if (blocked?.length) return { tone: OPEN, pending: '运中待核', blocked };
  if (annual.tone === STABLE) return { tone: STABLE };
  return { tone: combine([annual.tone, ...active.map(e => e.tone)]) };
}
