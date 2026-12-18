import { CLASH, binderOf, bindingOf, element, hideOf, tenGod } from './branches.js';
import { rootKind } from './structure.js';

// 分支取自月令格局。只列无须再比较两神轻重就能分明的运干，未列的字不自动反取。
// 每行依次为喜、忌、对应的作用。单字按下方分类，食、伤及官、杀分别处理。
const STEM_RULES = {
  guan_cai: ['印', '食伤', '印能护官', '食伤干扰财生官'],
  guan_yin: ['食伤', '', '印能制食伤，反可取其泄秀'],
  guan_shang_yin: ['印官', '', '印可制伤护官，官也得助'],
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
  ren_guansha: ['食伤比劫', '财官', '食伤可制伏，比劫可助身', '官杀并出，再助官杀有碍取清'],
  lujie_guan_yin: ['财', '杀', '印已护官，财可生官', '七杀混官'],
  lujie_guan_cai: ['印财', '伤食杀', '印护官，财生官', '食伤损官，七杀混官'],
  lujie_cai_shishang: ['', '官', '', '禄劫用食伤生财，见官有碍'],
  lujie_cai_sha: ['食伤', '', '按合杀存财的分支，食伤能生财'],
  lujie_shishang: ['财', '官', '食伤生财', '食伤与官相克'],
  lujie_guansha: ['食伤比', '财官印', '食伤制伏或比肩帮身', '官杀并透，助官或制食伤均有碍']
};
export const GROUP = {
  正印: '印', 偏印: '印', 正财: '财', 偏财: '财', 正官: '官', 七杀: '杀',
  比肩: '比', 劫财: '劫', 食神: '食', 伤官: '伤'
};

export const GOOD = '偏吉';
export const BAD = '偏凶';

// 对照《论十干得时不旺失时不弱》。只在根气对比明确时才取轻重，冲根不作稳根。
// 正偏同类共享五行之根，但干的身份、是否透出仍按实际十神逐一分辨。
const STEMS = [...'甲乙丙丁戊己庚辛壬癸'];
export function rootProfile(pillars, priorBranch = null, priorStem = null, held = []) {
  const day = pillars[2].gan;
  const places = priorBranch ? [...pillars, { zhi: priorBranch }] : pillars;
  const stable = places.filter(p => !places.some(q => CLASH[p.zhi] === q.zhi));
  const visible = pillars.filter((_, i) => i !== 2 && !held.includes(i));
  const profile = { byStem: {} };
  const exposedStems = visible.map(p => p.gan);
  if (priorStem) exposedStems.push(priorStem);
  for (const gan of STEMS) {
    const kinds = stable.map(p => rootKind(gan, p.zhi)).filter(Boolean);
    const deep = kinds.filter(k => k === '本气' || k === '长生').length;
    const exposed = exposedStems.some(g => element(g) === element(gan));
    const disputed = places.filter(p => !stable.includes(p)).map(p => rootKind(gan, p.zhi)).filter(Boolean);
    const disturbed = disputed.length > 0;
    profile.byStem[gan] = {
      gan, disturbed, count: kinds.length, deepCount: deep,
      maxCount: kinds.length + disputed.length,
      maxDeep: deep + disputed.filter(k => k === '本气' || k === '长生').length,
      inSeason: stable.includes(pillars[1]) && rootKind(gan, pillars[1].zhi) === '本气',
      deep: deep > 0, heavy: deep >= 2 || deep === 1 && exposed && kinds.length >= 2,
      light: !disturbed && deep === 0 && kinds.length <= 1
    };
  }
  // 正偏并透时两干分别查长生。不能因年月时的遍历次序而更换同类的根气。
  for (const category of new Set(Object.values(GROUP))) {
    const same = g => GROUP[tenGod(day, g)] === category;
    const shown = exposedStems.filter(same);
    const month = hideOf(pillars[1].zhi).filter(same);
    const candidates = shown.length ? shown : month.length ? month : STEMS.filter(same);
    const roots = candidates.map(g => profile.byStem[g]);
    profile[category] = roots.length === 1 ? roots[0] : {
      deep: roots.every(r => r.deep), heavy: roots.every(r => r.heavy), light: roots.every(r => r.light),
      disturbed: roots.some(r => r.disturbed), count: Math.min(...roots.map(r => r.count)),
      maxCount: Math.max(...roots.map(r => r.maxCount)), maxDeep: Math.max(...roots.map(r => r.maxDeep)),
      inSeason: roots.every(r => r.inSeason),
      deepCount: Math.min(...roots.map(r => r.deepCount))
    };
  }
  return profile;
}

// 《论偏官取运》问的是双方相较。只在存疑的根不改变比较结果时分轻重。
export function compareRoots(left, right) {
  // 有冲根、正偏两干根气不一时，分别取最低与最高可能值。
  // 弱方连存疑的根全算上仍较轻，才允许比较。冲根本身不充作稳根。
  const greater = (a, b) => a.deepCount > (b.maxDeep ?? b.deepCount) &&
    a.count >= (b.maxCount ?? b.count) && (!b.inSeason || a.inSeason || a.deepCount >= 2);
  if (greater(left, right)) return '左重';
  if (greater(right, left)) return '右重';
  if (left.disturbed || right.disturbed ||
      [left, right].some(x => x.maxDeep > x.deepCount || x.maxCount > x.count)) return '待核';
  if (left.deepCount && left.deepCount === right.deepCount) {
    if (left.count > right.count && left.inSeason && !right.inSeason) return '左重';
    if (right.count > left.count && right.inSeason && !left.inSeason) return '右重';
  }
  if (left.deepCount && left.deepCount === right.deepCount && left.count === right.count) return '相当';
  return '待核';
}

// 各取运篇中的「轻」「重」有时是相对于另一方。未定全局强弱时，
// 仍可单独比较承担泄克的日主与明确有根的财、官、杀、食。
export function relativeSignal(r, god, profile) {
  const id = r.subPattern.id;
  const role = GROUP[god];
  const day = profile.byStem[r.strength.day];
  const has = kinds => r.evidence.stems.some(s => kinds.includes(GROUP[s.god]));
  const compare = other => compareRoots(day, profile[other]);
  const pressure = other => compare(other) === '右重' && day.light;
  const able = other => compare(other) === '左重' && !r.strength.factors.heavyDrain;
  const weak = r.strength.verdict === '偏弱';
  const strong = r.strength.verdict === '偏强';
  const sign = (tone, reason) => ({ tone, reason, chapter: r.subPattern.chapter });
  const help = reason => sign(GOOD, reason);
  if (r.phaseGod.warnings.length || r.reversals.length) return null;
  const free = kinds => r.evidence.stems.filter(s => kinds.includes(GROUP[s.god]) &&
    bindingOf(s, r.evidence.stems, r.combines).status === 'free');
  // 财食轻重须相对于日主看。两者分居轻重两侧，或只有一个可比时不取。
  if (['cai_shisheng','shi_shengcai'].includes(id) && !has('官杀印') &&
      !profile.财.disturbed && !profile.食.disturbed && !day.disturbed) {
    if (strong && '财食'.includes(role) && !profile.财.heavy && !profile.食.heavy &&
        (able('财') || able('食')) && day.deepCount >= Math.max(profile.财.deepCount, profile.食.deepCount)) {
      return help('身强有重根，财食至少一方根轻，另一方未重，取助财食');
    }
    if (!strong && '比劫'.includes(role) && profile.财.deep && profile.食.deep &&
        (weak || day.light)) return help('财食均有重根，日主根轻，得比劫帮身');
  }
  if (id === 'sha_guan' && !has('伤') && role === '食' && profile.食.deep &&
      !profile.食.heavy && !has('印财') && compareRoots(profile.杀, profile.食) === '左重') {
    return help('杀根重于制杀的食神，得食相助');
  }
  if (id === 'sha_guan' && role === '印' && free('伤').length && !has('食财') &&
      r.phaseGod.candidates.some(c => c.god === '伤官' && c.rescueTarget != null)) {
    return sign(BAD, '伤官为取清所赖，印来损伤官');
  }
  if (id === 'cai_sha' && !has('官印') && free('食').length === 1 && role === '伤' && !profile.食.heavy) {
    return help('财已带杀而有食制，伤官助制伏');
  }
  if (id === 'yin_cai' && '食伤'.includes(role) && free('财').length && !has('劫') &&
      !strong && compareRoots(profile.财, profile.印) === '左重') {
    return { tone: BAD, reason: '财根重于印根，未见劫财救印，食伤又生财', chapter: '论印绶' };
  }
  if (id === 'cai_peiyin' && role === '印' && !strong && !has('伤杀') &&
      compareRoots(profile.财, profile.印) === '左重' && !profile.印.heavy && (weak || day.light)) {
    return help('财根重于所佩之印，身轻得印生助');
  }
  if (!strong && !day.disturbed) {
    if (id === 'guan_caiyin' && (pressure('官') || pressure('财')) && '印比劫'.includes(role)) {
      return help('财官较日主根重，身轻得助');
    }
    if (id === 'guan_yin' && pressure('官') && '印比劫'.includes(role)) return help('官重身轻，印比帮身');
    if (id === 'guan_cai' && '比印'.includes(role) && pressure('官') && !has('劫')) {
      return help('官根重而日主根浅，得助身以任财官');
    }
    if (id === 'cai_guan' && !has('食伤杀') && (pressure('官') || pressure('财')) && '比劫'.includes(role)) {
      return help('财官有重根，日主根浅，得同类承接');
    }
    if (id === 'cai_peiyin' && pressure('财') && role === '印') return help('财根重而身轻，原佩之印得助');
    if (id === 'cai_plain' && role === '印' && pressure('财') && !has('财')) {
      return { tone: GOOD, reason: '身轻财重，新印可帮身，未见明财相碍', chapter: '论财' };
    }
    if (['sha_cai','sha_plain'].includes(id) && role === '印' && !has('食伤财') &&
        pressure('杀') && profile.印.deep) return { tone: GOOD, reason: '杀根重而身根轻，来印有根可化杀生身', chapter: '论偏官' };
    if (id === 'shang_shengcai' && pressure('财') && '印比劫'.includes(role)) return help('所生之财较身重，印比助身');
    if (id === 'sha_guan' && (pressure('杀') || pressure('官')) && !has('食伤') && '印比劫'.includes(role)) {
      return help('官杀有根而身根轻，得助且不夺制杀之食');
    }
    if (['cai_shisheng','shi_shengcai'].includes(id) && pressure('财') && pressure('食') && '比劫'.includes(role)) {
      return help('财食均有重根而日主根轻，比劫助身');
    }
  }
  if (!weak && !day.disturbed) {
    if (id === 'shang_shengcai' && able('财') && profile.财.light && '财伤'.includes(role)) {
      return help('日主有重根而财根浅，得助伤官生财');
    }
    if (['cai_shisheng','shi_shengcai'].includes(id) && !has('印官杀') &&
        able('食') && able('财') && '财食'.includes(role)) {
      return help('身根重于财食，宜助财食相生');
    }
    if (id === 'guan_caiyin' && able('官') && role === '财' && !has('食伤杀')) {
      return help('官根较日主轻，得财生官');
    }
  }
  if (id === 'shang_caiyin' && has('印') && has('财')) {
    const balance = compareRoots(profile.财, profile.印);
    if (balance === '左重' && role === '印') return help('财根重于印根，所佩之印得助');
    if (balance === '右重' && role === '财') return help('印根重于财根，所用之财得助');
  }
  if (id === 'lujie_cai_shishang' && !has('印官杀')) {
    const output = has('食') ? '食' : '伤';
    if (has('食') && has('伤')) return null;
    if (able('财') && able(output) && role === '财') return help('财食根轻于身，来财有食伤承接');
    if (pressure('财') && pressure(output) && role === '印') return help('财食有根而身轻，印能帮身');
    if (profile.财.deep && profile[output].heavy && role === '印') return help('食伤有多根且财得重根，得印帮身');
    if (profile.财.light && profile[output].light && !day.disturbed && day.deep && '比印'.includes(role)) {
      return sign(BAD, '财与所透食伤皆轻，印比妨碍食伤生财');
    }
  }
  return null;
}

// 只以透出的运干查取运条文。支藏不能直接当透干使用。
export function stemSignal(r, god, profile) {
  const { pattern, subPattern: sub, evidence: { stems } } = r;
  const id = sub?.id;
  const kind = GROUP[god];
  const has = group => stems.some(s => GROUP[s.god] === group);
  const sealCount = stems.filter(s => GROUP[s.god] === '印').length;
  const wealthCount = stems.filter(s => GROUP[s.god] === '财').length;
  const hit = (tone, reason, chapter = '论行运') => ({ tone, reason, chapter });
  const chapter = sub?.chapter;
  const sign = (direction, text) => hit(direction, text, chapter);
  const weak = r.strength.verdict === '偏弱';
  const strong = r.strength.verdict === '偏强';
  if (pattern === '正官格') {
    if (id === 'guan_cai' && weak && kind === '比' && !has('劫')) return sign(GOOD, '官格用财，身轻得比肩相助');
    if (id === 'guan_cai' && strong && profile.财.light && profile.官.light && kind === '财') {
      return sign(GOOD, '身旺财轻官弱，财可生官');
    }
    if (kind === '官' && has('官') && !has('杀') && id !== 'guan_shang_yin') {
      return sign(BAD, '原局正官已露，此干再透正官，有重官之忌');
    }
    if (kind === '杀' && !has('杀')) return sign(BAD, '月令取官，又遇七杀混官');
    if (id === 'guan_caiyin' && profile.官.light && !weak && kind === '财') return sign(GOOD, '财印同用而官根轻，财能助官');
    if (id === 'guan_yin' && weak && profile.官.heavy && '比劫'.includes(kind)) return sign(GOOD, '官重身轻，喜比劫助身');
    if (id === 'guan_yin' && kind === '财' && !weak && !profile.官.heavy) return sign(GOOD, '印已护官，尚可取财生官');
    if (id === 'guan_shang' && kind === '财' && !has('财')) return hit(GOOD, '伤官已有，后来的财能转伤生官，按先后类推', '论生克先后分吉凶');
    if (id === 'guan_daisha') {
      const rescue = r.phaseGod.candidates.find(c => c.rescueTarget != null && !c.boundBy.length);
      if (rescue && (rescue.god === '劫财' && '财食伤比劫印'.includes(kind) ||
          rescue.god === '伤官' && '财食伤'.includes(kind))) {
        return sign(GOOD, '原有' + rescue.god + '合杀留官，按取清后的配合可行');
      }
    }
    if (god === '伤官' && !sealCount && !has('财') && !has('杀')) return hit(BAD, '伤官克官，原局没有透印制伤');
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
    if (id === 'cai_hurt' && has('官') && !has('杀') && !has('印')) {
      if (kind === '印') return hit(GOOD, '财生官而见伤，印来制伤护官', '论用神成败救应');
      if (kind === '伤') return hit(BAD, '原有伤官损官，伤官再来又无印护', '论用神成败救应');
      if (kind === '杀') return hit(BAD, '财生官又遇杀，官杀相杂', chapter);
    }
    if (id === 'cai_sha' && has('食') && !has('官') && !has('印') && god === '偏印') {
      return hit(BAD, '财带杀靠食神制杀，枭印夺食', '论相神紧要');
    }
    if (id === 'cai_sha' && !has('印') && !has('官') && !has('食') && !has('伤') &&
        !r.phaseGod.candidates.some(c => c.rescueTarget != null)) {
      if (kind === '印' && weak && profile.杀.deep) return sign(GOOD, '身轻杀有根，印可化杀生身');
      if ('财杀'.includes(kind)) return hit(BAD, '财已助杀，财杀再来而未见合制', '论用神成败救应');
    }
    if (god === '七杀' && id === 'cai_plain' && !has('食')) return hit(BAD, '财转生杀，天干未见食神制杀');
    if (id === 'cai_guan' && has('食')) {
      return '印杀'.includes(kind) ? sign(GOOD, '财生官而带食，印可制食，杀来可受食制') : null;
    }
    if (id === 'cai_guan' && god === '食神' && !has('印')) return hit(BAD, '原有财生官，另露食神，官食相碍', '论四吉神能破格');
    if (id === 'cai_plain') {
      if ('比劫'.includes(kind) && profile.财.light && strong) return hit(BAD, '财轻身重，比劫再来争财', '论用神成败救应');
      if (kind === '伤' && !profile.财.heavy && stems.some(s =>
          '比劫'.includes(GROUP[s.god]) && bindingOf(s, stems, r.combines).status === 'free')) {
        return hit(GOOD, '比劫已透，伤官可化劫生财', '论四凶神能成格');
      }
    }
    if (id === 'cai_peiyin' && kind === '财' && weak && profile.财.heavy && !has('比') && !has('劫')) {
      return hit(BAD, '身弱赖印相助，财重再来克印', '论财');
    }
    if (['cai_hurt','cai_shangguan'].includes(id) && !has('官')) {
      if (has('印') && kind === '财') return null;
      if (kind === '财') return sign(GOOD, '财带伤官，财能承接伤官所生');
      if (kind === '杀') return sign(BAD, '财带伤官，遇杀有财转助杀的牵制');
    }
    if (id === 'cai_shisheng' && has('印')) {
      if (kind === '官') return sign(BAD, '财兼食印，官与食神相碍');
      if (weak && '比劫印'.includes(kind)) return sign(GOOD, '财兼食印，身轻取印比相助');
      if (profile.财.light && !weak && '财食'.includes(kind)) return sign(GOOD, '财兼食印而财轻，宜助财食');
      return null;
    }
    if (id === 'cai_shisheng' && strong && profile.食.light && !profile.财.heavy && '财食'.includes(kind)) {
      return sign(GOOD, '日主强，食根轻、财不重，取财食相生');
    }
    if (id === 'cai_guan' && '比劫'.includes(kind) && weak) return hit(GOOD, '身轻遇比劫帮身，利于承接财官');
    if (id === 'cai_guan' && god === '伤官' && !sealCount) return hit(BAD, '伤官克财所生的官，又无印护官', chapter);
    if (id === 'cai_peiyin' && kind === '印' && weak) return hit(GOOD, '身弱得印生助', chapter);
    if (id === 'cai_plain' && '食官'.includes(kind)) return hit(GOOD, kind === '食' ? '食神可生财' :
      has('劫') ? '官能制劫护财' : '财可生官，新见财官相生的配合', '论用神');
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
  }
  if (id === 'yin_plain' && kind === '杀' && profile.印.heavy && strong) return hit(BAD, '身印已重，又得杀生印', '论印绶');
  if (id === 'yin_plain' && kind === '杀' && profile.印.light) return hit(GOOD, '印根轻，七杀生印', '论四凶神能成格');
  if (id === 'yin_plain' && kind === '财' && profile.印.light) return hit(BAD, '印根轻，财来克印', '论用神成败救应');
  if (id === 'yin_plain' && strong && profile.印.heavy && '食伤'.includes(kind)) return hit(GOOD, '身印两旺，食伤可泄秀', '论印绶');
  if (id === 'yin_guan' && kind === '杀') return hit(BAD, '原局用官，七杀又来混官', '论印绶');
  if (id === 'yin_shishang' && kind === '财') {
    if (profile.印.light) return sign(BAD, '印轻再遇财，印受克');
    if (profile.印.deep && !weak) return sign(GOOD, '印有重根，食伤可生财');
  }
  if (id === 'yin_use_cai' && kind === '劫') return hit(BAD, '原用财制过重之印，劫财牵制所用的财', '论相神紧要');
  if (id === 'yin_plain' && god === '正官') return hit(GOOD, '官能生印，补上官印相生的条件', '论用神');
  if (id === 'yin_plain' && kind === '劫' && profile.印.light && !strong) {
    return hit(GOOD, '印根轻，劫财可护印帮身', '论用神');
  }
  if (id === 'yin_cai' && '食伤'.includes(kind) && profile.印.light && !has('劫')) {
    return hit(BAD, '印轻遇财，食伤又生财，印更受制', '论印绶取运');
  }
  if (id === 'yin_shishang' && kind === '官' && !has('财')) return sign(BAD, '印取食伤泄秀，正官与所用食伤相碍');
  if (id === 'yin_shishang' && kind === '杀' && !has('财')) return sign(GOOD, '食伤能制杀，杀又生印，泄身与生身有配合');
  if (id === 'yin_shishang' && kind === '印' && strong && profile.印.heavy &&
      !profile.食.deep && !profile.伤.deep) return hit(BAD, '身印已重，印再克泄秀的食伤', '论印绶');
  if (id === 'yin_shishang' && '食伤'.includes(kind) && !weak) return sign(GOOD, '食伤可泄秀');
  if (id === 'yin_sha' && kind === '印' && weak && !has('财') && profile.杀.deep && !profile.印.heavy) {
    return hit(GOOD, '杀有重根而身轻，印运助印化杀生身', '论印绶');
  }
  if (id === 'yin_guan' && '食伤财'.includes(kind) && (profile.印.heavy || sealCount >= 2 && r.strength.factors.sealBase.length)) {
    return hit(GOOD, kind === '财' ? '官露印重，财可调节过重的印' : '官露印重，食伤可泄秀', chapter);
  }
  if (id === 'shi_daisha' && kind === '财') {
    if (profile.食.heavy && profile.杀.light) return sign(GOOD, '食重杀轻，财可泄食助杀');
    if (profile.杀.deep || !profile.食.heavy) return sign(BAD, '食神制杀，财会转食助杀');
  }
  if (id === 'shi_shengcai') {
    if ('比劫'.includes(kind) && (profile.财.heavy || profile.食.heavy) && !strong) return sign(GOOD, '财食有重根，宜助身');
    if ('财食'.includes(kind) && profile.财.light && !profile.食.heavy && !weak) return sign(GOOD, '所生之财根轻，食神不重，可助财食');
  }
  if (id === 'shi_plain' && kind === '杀' && strong && !has('印')) return hit(GOOD, '身强、食神当令而无财，可成食神制杀的配合', '论食神');
  if (id === 'shi_daisha' && kind === '印') return hit(GOOD, '食神带杀，印能化杀生身', chapter);
  if (id === 'shi_daisha' && weak && '比劫'.includes(kind) && !has('财')) {
    return hit(GOOD, '食神带杀而身轻，比劫帮身以承泄克', '论用神');
  }
  if (id === 'shi_daisha' && strong && '食伤'.includes(kind)) return hit(GOOD, '身旺，食伤可制杀', chapter);
  if (id === 'shi_plain' && (kind === '财' || god === '偏印')) return kind === '财'
    ? hit(GOOD, '食神有财承接', '论用神') : hit(BAD, '偏印夺食，原局未透财制枭', '论用神成败救应');
  if (id === 'shi_xiao' && kind === '财') return hit(GOOD, '财可制枭护食', '论用神成败救应');
  if (id === 'shi_xiao' && god === '偏印') return hit(BAD, '偏印再透，夺食的条件加重', '论用神成败救应');
  if (id === 'sha_plain' && '食财'.includes(kind)) return kind === '食'
    ? hit(GOOD, '新增食神制杀的条件', '论用神') : hit(BAD, '财来助杀，原局未见食神制杀', '论用神成败救应');
  if (['sha_shizhi', 'lujie_sha_shi', 'lujie_sha_cai', 'shi_daisha'].includes(id)) {
    const balance = compareRoots(profile.杀, profile.食);
    if (kind === '食' && balance === '左重') return hit(GOOD, '杀根重于食根，宜助食制杀', id === 'shi_daisha' ? '论行运' : chapter);
    if (kind === '杀' && balance === '右重' && id !== 'shi_daisha') return sign(GOOD, '食根重于杀根，取助杀以平制伏');
  }
  if (id === 'sha_shizhi' && kind === '财' && !has('印')) return hit(BAD, '原用食神制杀，新来的财泄食生杀', '论偏官');
  if (id === 'sha_cai' && kind === '财' && !has('印') && !has('伤') && profile.杀.deep) return hit(BAD, '杀已有根，财又助杀，原局未见食伤制杀', '论用神成败救应');
  if (id === 'sha_cai' && kind === '食') return hit(GOOD, '原局财助杀，食神补上制杀的条件', '论用神');
  if (id === 'sha_guan' && weak && '比劫'.includes(kind)) return hit(GOOD, '官杀并见，身轻得比劫帮身', chapter);
  if (id === 'sha_guan' && !has('伤') && !has('食') &&
      !r.phaseGod.candidates.some(c => c.rescueTarget != null) && !has('印')) {
    if (kind === '财') return hit(BAD, '官杀同见而未取清，财又资杀', '论用神成败救应');
    if ('杀官'.includes(kind)) return hit(BAD, '官杀未清，官杀再透，未见合制', '论偏官');
  }
  if (['sha_guan', 'sha_quguan'].includes(id) && weak && kind === '印' && !has('食') && !has('伤') && !has('财')) {
    return sign(GOOD, '杀带正官，身轻且无食伤受夺，印可助身');
  }
  if (id === 'sha_shizhi' && weak && '比劫'.includes(kind) &&
      compareRoots(profile.食, profile.杀) === '相当' && !has('财') && !has('印')) {
    return sign(GOOD, '杀食均有根而身轻，比劫可帮身');
  }
  if (id === 'sha_cai_quyin' && r.phaseGod.candidates.some(c => c.rescueTarget != null &&
      !c.boundBy.length && binderOf(c, stems, r.combines)?.index === c.rescueTarget)) {
    if ('食伤财杀'.includes(kind)) return hit(GOOD, '按财去印存食的配合，制杀之食得以保留', chapter);
    if ('劫印'.includes(kind)) return hit(BAD, '劫可夺财，印可夺食，均动摇去印存食的配合', chapter);
  }
  if (id === 'shang_daisha') {
    if (kind === '财' && profile.伤.heavy && profile.杀.light) return sign(GOOD, '伤重杀轻，财泄伤而助杀');
    if (kind === '财' && profile.杀.deep) return sign(BAD, '七杀根重，财又助杀');
    if ('食伤比劫'.includes(kind) && profile.杀.deep) return sign(GOOD, '七杀根重，可制杀或助身');
    if (kind === '财' && profile.伤.light) return sign(BAD, '伤官带杀而伤根轻，财转生杀');
  }
  if (id === 'shang_guan' && '食伤'.includes(kind) && !has('印') && !has('财') && !has('杀')) return sign(BAD, '官伤同见，未见财印护官，食伤又来');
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
  if (id === 'ren_guan' && profile.官.deep && '印比劫'.includes(kind)) return sign(GOOD, '制刃之官根深，可取印比相助');
  if (id === 'ren_sha') {
    if (profile.杀.heavy && '印比劫'.includes(kind)) return sign(GOOD, '制刃之杀有多处根，印比助身');
    if (profile.杀.light && kind === '财') return hit(GOOD, '制刃之杀根浅，财能助杀', '论阳刃');
    if (profile.杀.light && kind === '食' && !has('印')) return hit(BAD, '制刃之杀根浅，又遇食神克制', '论行运');
    if (profile.杀.deep && !profile.杀.heavy && '杀财'.includes(kind) && !has('伤') && !has('食')) {
      return sign(GOOD, '杀有根而不甚旺，得助可制刃');
    }
  }
  if (id === 'lujie_shishang' && kind === '印' && !profile.食.heavy && !profile.伤.heavy &&
      stems.filter(s => '食伤'.includes(GROUP[s.god])).length === 1) return sign(BAD, '禄劫所用食伤单透，印来克制');
  if (id === 'lujie_cai_shishang') {
    if (profile.财.heavy && (profile.食.deep || profile.伤.deep) && kind === '印') return sign(GOOD, '财食有重根，印能助身');
    if (profile.财.light && profile.食.light && profile.伤.light) {
      if (kind === '财') return sign(GOOD, '财食根轻，喜财相助');
      if ('印比劫'.includes(kind)) return sign(BAD, '财食根轻，印制食伤、比劫争财');
    }
  }
  if (id === 'ren_uncontrolled' && '官杀'.includes(kind) && !has('伤') && !has('食')) {
    return hit(GOOD, '原局未见官杀，此干补上制刃的条件', '论用神');
  }
  if (id === 'ren_uncontrolled' && kind === '财' && !has('食') && !has('伤')) {
    return hit(BAD, '刃与财相争，缺少食伤转化', '论阳刃');
  }
  if (id === 'ren_uncontrolled' && has('财') && profile.财.deep && '食伤'.includes(kind) && !has('印')) {
    return hit(GOOD, '财有深根，食伤能转刃生财', '论阳刃');
  }
  if (id === 'ren_guan' && kind === '官' && !r.phaseGod.candidates.some(c => c.rooted)) return hit(GOOD, '制刃的官星无根，此干助官', chapter);
  if (id === 'ren_sha' && kind === '杀' && !r.phaseGod.candidates.some(c => c.rooted)) return hit(GOOD, '制刃的七杀无根，此干助杀', chapter);
  if (['lujie_cai', 'lujie_cai_shishang'].includes(id) && '食伤'.includes(kind) &&
      (id === 'lujie_cai' || (strong && !r.phaseGod.candidates.some(c => c.rooted)))) {
    return hit(GOOD, '食伤可化劫生财');
  }
  if (id === 'lujie_sha' && kind === '食' && !has('印')) return hit(GOOD, '禄劫透杀，新见食神制伏', '论用神成败救应');
  if (id === 'lujie_guan' && '财印'.includes(kind)) return hit(GOOD, kind === '财' ? '财能生官' : '印可护官', '论用神成败救应');
  if (id === 'lujie_guan' && god === '伤官') return hit(BAD, '用官而遇伤，原局未见印护');
  if (id === 'lujie_sha' && kind === '杀' && !has('伤')) return hit(BAD, '禄劫用杀未见制伏，杀又透出', '论建禄月劫');
  if (id === 'lujie_sha_shi' && kind === '印' && !profile.食.heavy && !has('财')) {
    return hit(BAD, '禄劫用杀赖食神制伏，印来克食', '论相神紧要');
  }
  if (id === 'lujie_cai' && kind === '官' && !has('印') && !has('杀')) {
    return hit(GOOD, '禄劫见官而有财生，新增制劫的配合', '论建禄月劫');
  }
  const rule = STEM_RULES[id];
  if (rule && rule[0].includes(kind)) return hit(GOOD, rule[2], chapter);
  if (rule && rule[1].includes(kind)) return hit(BAD, rule[3], chapter);

  // 取运篇没有直接规定时，检查本层是否补足正文的成败、救应或带忌条件。
  // 不把「不忌」「无碍」反推成吉，也不以十神名字单独定向。
  if (pattern === '正官格') {
    if (kind === '伤' && !sealCount && id === 'guan_shang') return hit(BAD, '原有伤官又透，未见印护', '论行运');
    if (kind === '印' && id === 'guan_yin' && weak) return sign(GOOD, '官格佩印，身轻得印相助');
  }
  if (['正财格','偏财格'].includes(pattern)) {
    if (kind === '杀' && !has('食') && !has('印') && !['cai_shisheng','cai_guan'].includes(id) &&
        !r.phaseGod.candidates.some(c => c.rescueTarget != null)) return hit(BAD, '财格无食神制杀，财转而生杀', '论行运');
    if (kind === '官' && has('伤') && !has('印') && !has('杀')) return sign(BAD, '财带伤官，所来正官受伤');
    if (kind === '官' && has('杀') && !has('食') && !r.phaseGod.candidates.some(c => c.rescueTarget != null)) {
      return hit(BAD, '财已带杀，再透官使官杀相杂', '论财');
    }
    if (kind === '印' && id === 'cai_plain' && weak && !has('财')) return hit(GOOD, '财格身轻，新见印绶帮身，未见明财紧贴', '论财');
    if ('比劫'.includes(kind) && !has('食') && !has('伤') && !has('官') && !has('杀') &&
        (has('比') || has('劫')) && profile.财.light) return hit(BAD, '财根轻，原有比劫又得助，未见食伤或官制护', '论用神成败救应');
    if (kind === '财' && id === 'cai_peiyin' && !has('官') && !has('劫') && profile.印.light) {
      return hit(BAD, '财格所佩之印根轻，再遇财克印', '论相神紧要');
    }
    if (kind === '伤' && id === 'cai_plain' && profile.财.heavy && !has('劫') && !has('比')) {
      return hit(BAD, '财旺无劫，再见伤官有碍生官', '论财');
    }
  }
  if (['正印格','偏印格'].includes(pattern)) {
    if (kind === '财' && id === 'yin_plain' && strong && profile.印.heavy && profile.财.light) return hit(GOOD, '身强印重，根轻之财可减其过', '论印绶');
    if (kind === '杀' && id === 'yin_cai' && !has('劫')) return hit(BAD, '印财相见，再透杀则财既损印又生杀', '论用神因成得败因败得成');
    // 《论印绶取运》用官带伤食一节没有把财列作一概所忌。
    // 只有另证「印轻逢财」才用成败条，强弱未明不能充作印轻。
    if (kind === '财' && id === 'yin_guan_shishang' && !has('劫') && profile.印.light) {
      return hit(BAD, '印轻逢财，护官制伤之印受损', '论用神成败救应');
    }
    if (kind === '财' && id === 'yin_guan' && profile.印.light && !has('劫')) return hit(BAD, '印轻而财克印，未见劫财护印', '论用神成败救应');
    if (kind === '印' && id === 'yin_guan' && weak) return hit(GOOD, '官印相生，身轻得印助身', '论行运');
    if ('食伤'.includes(kind) && weak && profile.印.light && ['yin_shishang','yin_plain'].includes(id)) {
      return hit(BAD, '印浅身轻，再遇食伤加重泄身', '论印绶');
    }
  }
  if (pattern === '食神格') {
    if (god === '偏印' && id === 'shi_shengcai' && profile.财.light) return hit(BAD, '食神生财，财根轻，遇枭夺食', '论用神成败救应');
    if (id === 'shi_plain' && weak && '比劫'.includes(kind)) return hit(GOOD, '食神泄身，日主偏弱而得同类相助', '论用神');
    if (id === 'shi_xiao' && kind === '杀' && !has('财') && profile.印.deep) return hit(GOOD, '食逢枭，遇杀可转取杀印相生', '论用神成败救应');
    if (id === 'shi_shaying' && '食伤'.includes(kind) && strong) return sign(GOOD, '食用杀印，身旺仍可取食伤泄秀');
  }
  if (pattern === '七杀格') {
    if (kind === '官' && !has('官')) return hit(BAD, '月令七杀又遇正官，官杀混杂，须有去留', '论偏官');
    if (id === 'sha_guan' && kind === '食' && profile.食.light) return sign(GOOD, '杀带正官，原局食轻，新食可助制杀');
    if (id === 'sha_guan' && kind === '印' && has('食') && !has('财')) return sign(BAD, '杀带官，印来克制原有食神，制杀之神受损');
    if (id === 'sha_quguan' && kind === '印') return sign(BAD, '去官所用的伤官受印克制，妨碍取清');
    if (kind === '印' && id === 'sha_plain' && weak && profile.杀.deep) return hit(GOOD, '杀重身轻，印可化杀生身', '论偏官');
    if (id === 'sha_cai' && kind === '杀' && !has('伤') && !has('印')) return hit(BAD, '财已助杀，杀再透而未见制化', '论用神成败救应');
  }
  if (pattern === '伤官格') {
    if (kind === '杀' && id === 'shang_shengcai' && !has('印') && !has('食')) return hit(BAD, '伤官生财，又透杀受财所生', '论用神成败救应');
    if (kind === '官' && id === 'shang_plain' && r.strength.self !== '金') return hit(BAD, '伤官见官，未见财印解救', '论用神成败救应');
  }
  if (pattern === '阳刃格' && id === 'ren_guan' && kind === '杀') return hit(BAD, '原以正官制刃，杀来并出，需要另取清', '论阳刃');
  if (['建禄格','月劫格'].includes(pattern)) {
    if (id === 'lujie_sha' && kind === '财' && !has('食') && !has('伤')) return hit(BAD, '禄劫透杀未见制伏，财又助杀', '论建禄月劫');
    if (id === 'lujie_sha' && kind === '印' && !has('伤')) return hit(BAD, '禄劫见杀印而无财官，未见食伤制伏', '论用神成败救应');
    if (id === 'lujie_cai' && '比劫'.includes(kind) && !profile.财.deep) return hit(BAD, '禄劫用财，财根未厚，又遇比劫而无食伤转化', '论建禄月劫');
    if (id === 'lujie_cai' && kind === '杀') return hit(BAD, '用财又见杀，缺少合制则财转助杀', '论建禄月劫');
    if (id === 'lujie_guan' && kind === '杀') return hit(BAD, '禄劫用官，七杀相乘而未见取清', '论建禄月劫');
  }
  return null;
}
