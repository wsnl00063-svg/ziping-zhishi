import { CLASH, HE, binderOf, isFormation, knownPillars, tenGod } from './branches.js';

// 分支取自月令格局。只列无须再比较两神轻重就能分明的运干，未列的字不自动反取。
// 每行依次为喜、忌、对应的作用。单字按下方分类，食、伤及官、杀分别处理。
const STEM_RULES = {
  guan_cai: ['印', '食伤', '印能护官', '食伤干扰财生官'],
  guan_yin: ['食伤', '', '印能制食伤，反可取其泄秀'],
  guan_shang_yin: ['印', '', '印可制伤护官'],
  cai_guan: ['印', '杀', '印能帮身以任财官', '七杀混官'],
  cai_shisheng: ['', '官印', '', '官印妨碍食神生财'],
  cai_peiyin: ['官', '', '官可通财印之气'],
  cai_shangguan: ['财', '杀', '伤官生财', '财转生杀'],
  yin_guan_shishang: ['印官', '伤食', '官印相生，印可护官', '食伤再来损官'],
  yin_sha: ['食伤比劫', '财官', '食伤可制杀，比劫可帮身', '财能坏印助杀，官来则官杀混杂'],
  yin_sha_shishang: ['印比劫食伤', '官财', '原局以印化杀兼取食伤', '官来混杀，财来坏印'],
  yin_cai: ['劫官印', '财', '劫可制财，官印可护印', '财再来克印'],
  yin_guansha: ['食伤比劫印', '官杀财', '可制官杀或扶身', '官杀已经同透，再受助则更杂'],
  shi_shengcai: ['', '官杀', '', '财转生官杀，食神生财受牵制'],
  shi_shaying: ['印官杀', '财', '官杀生印，印可化杀', '财克印而生杀'],
  shi_yin_cai: ['财食伤', '印官杀', '食伤生财，财可制枭护食', '印夺食，官杀又能生印'],
  sha_shizhi: ['', '官印', '', '官来混杀，印来夺食'],
  sha_yinhua: ['伤印比劫', '财', '伤能制杀，印比可扶身', '财坏印而助杀'],
  shang_peiyin: ['官杀印', '财', '官杀生印，印能制伤', '财破护身之印'],
  shang_shaying: ['印食伤', '官财', '印能化杀，食伤可制杀', '官来混杀，财来损印'],
  shang_daisha: ['印', '', '印可制伤化杀'],
  shang_guan: ['财印', '', '财可转伤生官，印可制伤护官'],
  ren_guan: ['财', '食伤', '财可生官制刃', '食伤削弱制刃的官星'],
  ren_guansha: ['', '财官', '', '官杀并出，再助官杀有碍取清'],
  lujie_guan_yin: ['财', '杀', '印已护官，财可生官', '七杀混官'],
  lujie_guan_cai: ['印财', '伤食杀', '印护官，财生官', '食伤损官，七杀混官'],
  lujie_cai_shishang: ['', '官', '', '禄劫用食伤生财，见官有碍'],
  lujie_cai_sha: ['食伤', '', '按合杀存财的分支，食伤能生财'],
  lujie_shishang: ['财', '官', '食伤生财', '食伤与官相克'],
  lujie_guansha: ['食伤比', '财官印', '食伤制伏或比肩帮身', '官杀并透，助官或制食伤均有碍']
};
const GROUP = {
  正印: '印', 偏印: '印', 正财: '财', 偏财: '财', 正官: '官', 七杀: '杀',
  比肩: '比', 劫财: '劫', 食神: '食', 伤官: '伤'
};

const GOOD = '偏吉';
const BAD = '偏凶';
const MIXED = '吉凶并见';
const OPEN = '暂不定向';
export const FORTUNE_NOTE = '吉凶按《子平真诠》的格局喜忌推演。流年从立春算起，按取运法类推。现实推测是本站的对照假设，不能可靠预知具体事件。';

function natalVerdict(r) {
  const seq = r.sequence;
  const evidence = [];
  const references = new Set(['论用神成败救应']);
  const describe = (tone, reason) => ({ tone, reason, evidence, chapters: [...references] });
  if (seq) {
    evidence.push(seq.source + ' · ' + seq.positions + (seq.direction ? '，先后这一项' + seq.direction : ''));
    references.add('论生克先后分吉凶');
  }
  if (r.conflict) {
    references.add('论刑冲会合解法');
    evidence.push(r.conflict.text);
  }
  if (r.reversals.length) {
    references.add('论用神因成得败因败得成');
    evidence.push(...r.reversals.map(item => item.text));
  }
  if (r.phaseGod.warnings.length) {
    evidence.push(...r.phaseGod.warnings);
    references.add('论相神紧要');
  }
  const hurt = r.reversals.some(x => x.type === 'cheng_to_bai');
  const saved = r.reversals.some(x => x.type === 'bai_to_cheng');
  const opposed = r.conflict || r.phaseGod.warnings.length || hurt;
  if (seq?.direction) {
    const pair = seq.explanation;
    const competing = seq.direction === GOOD ? opposed : saved;
    const more = r.evidence.stems.some(s => s.god === '七杀') && r.pattern === '正官格';
    if (!r.usefulGod) return describe(OPEN, pair + '，单看干位' + seq.direction + '。月令取用未定，不能推及全局。');
    if (competing || more) return describe(MIXED, pair + '。另有' +
      (more ? '官杀混杂' : r.conflict ? '月令冲合' : saved ? '救应' : '相神或原局受损') + '，两面都要计入。');
    return describe(seq.direction, pair + '。' + (seq.direction === GOOD
      ? '计入先后，原有的牵制有解。' : '计入先后，原有配合受到破坏。'));
  }
  if (!r.usefulGod) return describe(OPEN, r.reasons[0] || '取用尚不明确。');
  if (seq && !seq.direction) return describe(OPEN, seq.explanation + '。');
  const exposed = r.evidence.stems;
  const has = kind => exposed.some(s => GROUP[s.god] === kind);
  const branch = r.subPattern?.id;
  const officerHeld = r.usefulGod === '正官' && r.combines.some(pair =>
    ['adjacent', 'spaced'].includes(pair.type) &&
    exposed.some(s => s.god === '正官' && pair.indices.includes(s.index)));
  if (officerHeld) {
    references.add('论十干合而不合');
    return describe(OPEN, '所用正官另逢他干相合，能否继续起作用尚不明确。');
  }
  if (r.status === '成格' && !opposed && !saved) {
    return describe(GOOD, r.saves.length ? r.saves.join('，') + '。' : r.reasons.at(-1));
  }
  if (r.status === '有破' && !saved && !r.phaseGod.warnings.length && (!r.conflict || r.conflict.type === 'direct')) {
    return describe(BAD, r.conflict?.text || (r.breaks.length ? r.breaks.join('，') : r.reasons.at(-1)) + '。');
  }
  if (!opposed && !saved && !r.specialPattern) {
    if (r.saves.length && !r.breaks.length && r.status === '未纯') {
      return describe(GOOD, r.saves.join('，') + '。取配合之利，用神未透，仍未成全。');
    }
    if (r.breaks.length && !r.saves.length && r.status === '未纯') {
      return describe(BAD, r.breaks.join('，') + '。原局有受损条件，未见明确救应。');
    }
    if (branch === 'lujie_cai_shishang' && !has('印')) return describe(GOOD, '禄劫透财，另有食伤化劫生财，取其有助。');
    if (branch === 'cai_guan' && !has('食') && !has('印') && r.strength.verdict === '偏强' &&
        r.phaseGod.candidates.some(c => c.rooted && c.god === '正官')) {
      return describe(GOOD, '财能生官，官有根，日主也有承接的条件。');
    }
    if (branch === 'cai_sha' && !has('印') && !has('食') && !has('伤') &&
        !r.phaseGod.candidates.some(c => c.rescueTarget != null)) {
      return describe(BAD, '财透七杀，未见食伤制杀或合杀存财的配合。');
    }
    if (branch === 'sha_plain' && !has('伤')) {
      return describe(OPEN, '七杀还缺能明确制伏或转化它的配合。');
    }
  }
  if (hurt || saved || r.status === '未纯' || opposed) {
    return describe(OPEN, '原局的配合和限制尚不能分出主次。' + r.reasons.slice(0, 2).join('，'));
  }
  return describe(OPEN, r.primaryNote || r.path || r.reasons[0]);
}

// 只以透出的运干查取运条文。支藏不能直接当透干使用。
function stemSignal(r, god) {
  const { pattern, subPattern: sub, evidence: { stems } } = r;
  const id = sub?.id;
  const kind = GROUP[god];
  const has = group => stems.some(s => GROUP[s.god] === group);
  const sealCount = stems.filter(s => GROUP[s.god] === '印').length;
  const wealthCount = stems.filter(s => GROUP[s.god] === '财').length;
  const hit = (tone, reason, chapter = '论行运') => ({ tone, reason, chapter });
  const chapter = sub?.chapter;
  const weak = r.strength.verdict === '偏弱';
  const strong = r.strength.verdict === '偏强';
  if (pattern === '正官格') {
    if (god === '伤官' && !sealCount && !has('财') && !has('杀')) return hit(BAD, '伤官克官，原局没有透印制伤');
    if (god === '七杀' && has('官') && !has('杀')) return hit(BAD, '官已透出，再遇七杀则混杂', '论正官取运');
    if (id === 'guan_shang_yin' && kind === '财' && sealCount === 1) return hit(BAD, '财克护官的印，伤官少了制约', chapter);
    if (id === 'guan_yin' && kind === '财' && strong) return hit(GOOD, '印已护官，财能生官', chapter);
    if (id === 'guan_caiyin' && weak && '印比劫'.includes(kind)) return hit(GOOD, '身轻而得助，有利承接财官', chapter);
    if (id === 'guan_plain' && '财印'.includes(kind)) return hit(GOOD, kind === '财' ? '财能生官' : '印可护官', '论用神');
    if (id === 'guan_shang' && kind === '印' && !has('财')) return hit(GOOD, '印能制伤，新增护官条件', '论用神成败救应');
    if (id === 'guan_daisha' && kind === '杀') return hit(BAD, '原有官杀并见，七杀又透，取清更难', chapter);
    if (id === 'guan_daisha' && kind === '印' && r.phaseGod.candidates.some(c =>
        c.rescueTarget != null && c.god === '伤官')) return hit(BAD, '原用伤官合杀，印来制伤，牵制合杀之相', chapter);
  }
  if (['正财格', '偏财格'].includes(pattern)) {
    if (god === '七杀' && id === 'cai_plain' && !has('食')) return hit(BAD, '财转生杀，天干未见食神制杀');
    if (id === 'cai_guan' && has('食')) return null;
    if (id === 'cai_guan' && '比劫'.includes(kind) && weak) return hit(GOOD, '身轻遇比劫帮身，利于承接财官');
    if (id === 'cai_guan' && god === '伤官' && !sealCount) return hit(BAD, '伤官克财所生的官，又无印护官', chapter);
    if (id === 'cai_peiyin' && kind === '印' && weak) return hit(GOOD, '身弱得印生助', chapter);
    if (id === 'cai_plain' && '食官'.includes(kind)) return hit(GOOD, kind === '食' ? '食神可生财' : '官能制劫护财', '论用神');
    if (id === 'cai_sha' && has('印') && !has('食') && !has('伤') && !has('官') && '财印'.includes(kind)) {
      return kind === '印' ? hit(GOOD, '财带杀而透印，得印化杀生身', chapter)
        : hit(BAD, '财再来克印、助杀', chapter);
    }
    if (id === 'cai_sha' && !has('印') && !has('官')) {
      if (kind === '食') return hit(GOOD, '食神可制杀并生财', chapter);
      if (r.phaseGod.candidates.some(c => c.rescueTarget != null || c.god === '食神') &&
          '伤比劫'.includes(kind)) return hit(GOOD, '原有合杀或制杀配合，伤官制杀或比劫助身', chapter);
    }
    if (id === 'cai_shisheng' && weak && '比劫'.includes(kind)) return hit(GOOD, '身轻，得比劫相助', chapter);
    if (id === 'cai_shisheng' && sealCount && kind === '印') return null;
  }
  if (id === 'yin_plain' && god === '正官') return hit(GOOD, '官能生印，补上官印相生的条件', '论用神');
  if (id === 'yin_shishang' && '食伤杀官'.includes(kind) && !weak) {
    return kind === '官' ? hit(BAD, '印取食伤泄秀，正官与食伤相碍', chapter)
      : hit(GOOD, kind === '杀' ? '印格用食伤，见杀可取其制化' : '食伤可泄秀', chapter);
  }
  if (id === 'yin_guan' && '食伤财'.includes(kind) && sealCount >= 2 && r.strength.factors.sealBase.length) {
    return hit(GOOD, kind === '财' ? '官露印重，财可调节过重的印' : '官露印重，食伤可泄秀', chapter);
  }
  if (id === 'shi_daisha' && kind === '印') return hit(GOOD, '食神带杀，印能化杀生身', chapter);
  if (id === 'shi_daisha' && strong && '食伤'.includes(kind)) return hit(GOOD, '身旺，食伤可制杀', chapter);
  if (id === 'shi_plain' && (kind === '财' || god === '偏印')) return kind === '财'
    ? hit(GOOD, '食神有财承接', '论用神') : hit(BAD, '偏印夺食，原局未透财制枭', '论用神成败救应');
  if (id === 'shi_xiao' && kind === '财') return hit(GOOD, '财可制枭护食', '论用神成败救应');
  if (id === 'shi_xiao' && god === '偏印') return hit(BAD, '偏印再透，夺食的条件加重', '论用神成败救应');
  if (id === 'sha_plain' && '食财'.includes(kind)) return kind === '食'
    ? hit(GOOD, '新增食神制杀的条件', '论用神') : hit(BAD, '财来助杀，原局未见食神制杀', '论用神成败救应');
  if (id === 'sha_cai' && kind === '食') return hit(GOOD, '原局财助杀，食神补上制杀的条件', '论用神');
  if (id === 'sha_guan' && weak && '比劫'.includes(kind)) return hit(GOOD, '官杀并见，身轻得比劫帮身', chapter);
  if (id === 'sha_cai_quyin' && r.phaseGod.candidates.some(c => c.rescueTarget != null &&
      !c.boundBy.length && binderOf(c, stems, r.combines)?.index === c.rescueTarget)) {
    if ('食伤财杀'.includes(kind)) return hit(GOOD, '按财去印存食的配合，制杀之食得以保留', chapter);
    if ('劫印'.includes(kind)) return hit(BAD, '劫可夺财，印可夺食，均动摇去印存食的配合', chapter);
  }
  if (id === 'shang_caiyin') {
    if (wealthCount > sealCount && kind === '印') return hit(GOOD, '按透干看，财多带印，此干助印', chapter);
    if (sealCount > wealthCount && kind === '财') return hit(GOOD, '按透干看，印多带财，此干助财', chapter);
  }
  if (id === 'shang_plain' && '印财'.includes(kind)) return hit(GOOD, kind === '财' ? '财可化伤' : '印可制伤', '论用神');
  if (id === 'shang_shengcai') {
    const wealthRooted = r.phaseGod.candidates.some(c => c.rooted);
    if (weak && '印比劫'.includes(kind) && wealthRooted) return hit(GOOD, '身轻而财有根，印比可以帮身', chapter);
    if (strong && !wealthRooted && '财伤'.includes(kind)) return hit(GOOD, '身强而透财无根，可助伤官生财', chapter);
  }
  if (id === 'ren_uncontrolled' && '官杀'.includes(kind)) return hit(GOOD, '原局未见官杀，此干补上制刃的条件', '论用神');
  if (id === 'ren_guan' && kind === '官' && !r.phaseGod.candidates.some(c => c.rooted)) return hit(GOOD, '制刃的官星无根，此干助官', chapter);
  if (id === 'ren_sha' && kind === '杀' && !r.phaseGod.candidates.some(c => c.rooted)) return hit(GOOD, '制刃的七杀无根，此干助杀', chapter);
  if (['lujie_cai', 'lujie_cai_shishang'].includes(id) && '食伤'.includes(kind) &&
      (id === 'lujie_cai' || (strong && !r.phaseGod.candidates.some(c => c.rooted)))) {
    return hit(GOOD, '食伤可化劫生财');
  }
  if (id === 'lujie_sha' && kind === '食' && !has('印')) return hit(GOOD, '禄劫透杀，新见食神制伏', '论用神成败救应');
  if (id === 'lujie_guan' && '财印'.includes(kind)) return hit(GOOD, kind === '财' ? '财能生官' : '印可护官', '论用神成败救应');
  if (id === 'lujie_guan' && god === '伤官') return hit(BAD, '用官而遇伤，原局未见印护');
  const rule = STEM_RULES[id];
  if (!rule) return null;
  if (rule[0].includes(kind)) return hit(GOOD, rule[2], chapter);
  if (rule[1].includes(kind)) return hit(BAD, rule[3], chapter);
  return null;
}

function combine(tones) {
  const signs = new Set(tones.filter(t => t && t !== OPEN));
  return signs.size > 1 ? MIXED : [...signs][0] || OPEN;
}

function periodVerdict(pillars, r, layer, previous) {
  if (!layer || layer.ganZhi === '童限') return null;
  const [gan, zhi] = layer.ganZhi;
  const god = tenGod(pillars[2].gan, gan);
  const prefix = gan + '为' + god;
  const month = pillars[1].zhi;
  const facts = [];
  const add = (tone, reason, chapter) => facts.push({ tone, reason, chapter });
  if (!r.usefulGod || !r.subPattern) {
    add(OPEN, prefix + '，原局尚未选定取运分支', '论行运');
  } else {
    const match = stemSignal(r, god);
    const joins = r.evidence.stems.filter(s => s.gan === HE[gan]);
    const bindsOfficer = joins.some(s => s.god === '正官') &&
      ['guan_caiyin', 'guan_cai', 'guan_yin', 'guan_plain', 'lujie_guan_yin', 'lujie_guan_cai',
        'lujie_guan', 'yin_guan', 'yin_guan_shishang'].includes(r.subPattern.id);
    const affected = joins.some(s => r.phaseGod.candidates.some(c => c.index === s.index));
    if (bindsOfficer && joins.length === 1) {
      add(BAD, prefix + '，与' + joins[0].label + joins[0].gan + '正官相合，牵制所用之官', '论行运');
    } else if (joins.length && (match || affected || bindsOfficer)) {
      add(OPEN, prefix + '，又与' + joins.map(s => s.label + s.gan).join('、') + '有合，单看此干不足定向', '论十干合而不合');
    } else if (match) {
      add(match.tone, prefix + '，' + match.reason, match.chapter);
    } else {
      add(OPEN, prefix + '。按“' + r.subPattern.label + '”取运，单凭此干难分喜忌', r.subPattern.chapter);
    }

    const formed = layer.groups.filter(g => isFormation(g) && g.branches.includes(month));
    if (formed.length) add(OPEN, '月令参与' + formed.map(g => g.name).join('、') + '，原取用可能变化', '论行运成格变格');
    if (CLASH[month] === zhi) {
      const direct = layer.change.conflictType === 'direct' && !formed.length;
      add(direct ? BAD : OPEN, zhi + '冲月令' + month + (direct ? '，未见解冲条件' : '，冲合或重复并见，影响未明'), '论刑冲会合解法');
    } else if (layer.change.firstRoot && r.strength.verdict === '偏弱' &&
        ['cai_guan', 'shi_daisha', 'guan_caiyin'].includes(r.subPattern.id) &&
        !previous.some(p => p.zhi === CLASH[zhi])) {
      add(GOOD, zhi + '给偏弱的日主添了第一处根，能助身', '论行运');
    }
  }
  const tones = facts.map(f => f.tone);
  const unresolved = layer.groups.some(g => isFormation(g) && g.branches.includes(month)) ||
    (CLASH[month] === zhi && layer.change.conflictType !== 'direct');
  return {
    tone: unresolved ? OPEN : combine(tones),
    reason: facts.map(f => f.reason).join('。') + '。',
    chapters: [...new Set(facts.map(f => f.chapter))]
  };
}

// 现代生活中的观察指标是可被反例推翻的假设，不作古文引语，也不反向调整命盘。
const THEMES = {
  官: ['职责与考评', '更可能获得正式分工、通过考评或落实任命', '更可能遇到职责调整、评审退回或任命推迟'],
  财: ['收入与结算', '约定的报酬或款项更可能按期到账', '更可能出现回款延期或实际报酬低于约定'],
  印: ['学习与支持', '申请的培训、资格或协助更可能落实', '学习安排或已申请的支持更可能中断、延期'],
  食: ['成果交付', '准备中的作品或项目更可能如期交付', '交付前更可能反复返工或延后验收'],
  杀: ['任务压力', '限期任务更可能按期完成并通过验收', '限期任务更可能临时加码或未能按期完成']
};

function observation(r, tone) {
  const kind = GROUP[r.usefulGod];
  const topic = THEMES[kind] || (kind === '伤' || r.usefulGod === '食伤' ? THEMES.食 :
    r.usefulGod === '财星' ? THEMES.财 : THEMES.官);
  const [name, good, bad] = topic;
  if (!r.usefulGod) return '取用还未确定，无法从这组条件推出具体事件。';
  if (tone === OPEN) return '对' + name + '缺少可区分顺逆的依据，不作单向预测。';
  if (tone === MIXED) return name + '方面可能有反复，同一件事可能先有进展，又遇到延期或调整。';
  return name + '方面，' + (tone === GOOD ? good : bad) + '。';
}

export function annualForecast(input, r, layers, year) {
  const pillars = knownPillars(input);
  if (pillars.length < 4 || r.partial) return null;
  const natal = natalVerdict(r);
  const fortune = periodVerdict(pillars, r, layers[0], pillars);
  const previous = fortune ? pillars.concat({ zhi: layers[0].ganZhi[1] }) : pillars;
  const annual = periodVerdict(pillars, r, layers[1], previous);
  const tone = annual.tone === OPEN ? OPEN : combine([fortune?.tone, annual.tone]);
  const summary = !r.usefulGod ? natal.reason
    : !fortune ? '尚未起运，流年直接对照原局。'
    : annual.tone === OPEN && fortune.tone !== OPEN ? '这一年缺少单独判断的依据。'
    : tone === MIXED ? '助力与阻力同时出现。'
    : fortune.tone === OPEN && annual.tone !== OPEN ? '主要依据这年的变化。'
    : tone === OPEN ? '流年也没有足够依据。' : '大运与流年指向一致。';
  const rows = [
    { title: '原局 · ' + r.pattern, ...natal },
    ...(fortune ? [{ title: '大运 · ' + layers[0].ganZhi, ...fortune }] : []),
    { title: '流年 · ' + layers[1].ganZhi, ...annual }
  ];
  const outlook = tone === OPEN && fortune && fortune.tone !== OPEN
    ? '仅就这步大运看，' + observation(r, fortune.tone)
    : tone === OPEN && natal.tone !== OPEN ? '仅就原局长期倾向看，' + observation(r, natal.tone)
    : observation(r, tone);
  return {
    year, heading: year + '年 · ' + layers[1].ganZhi + ' · ' + tone,
    pillars: pillars.map(p => p.gan + p.zhi).join(' '),
    tone, basis: '原局' + natal.tone + (fortune ? '，大运' + fortune.tone : '') + '。' + summary, rows, prediction: outlook
  };
}

export function forecastText(report) {
  return [report.heading, report.basis, '现实推测（待验证）　' + report.prediction,
    ...report.rows.flatMap(row => [
      '〔' + row.tone + '〕' + row.title + '　' + row.reason,
      ...(row.evidence || []),
      '依据　' + row.chapters.map(name => '《' + name + '》').join('、')
    ]), FORTUNE_NOTE].join('\n');
}
