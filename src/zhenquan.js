import { completeGroups, knownPillars } from './branches.js';
import { contextualPattern, luJieChoice, storeKill } from './pattern-context.js';
import { assessStrength, monthConflict, natalConflict, primaryChoice, usePath } from './structure.js';
import { detectSubPattern, evaluateLuckMatch } from './subpattern.js';
import {
  analyzeGodShift,
  analyzeKinship,
  analyzeQuality,
  analyzeReversal,
  analyzeSpecialPattern,
  evaluateSpecialLuck
} from './zhenquan-advanced.js';
import { HE, element, hideOf, monthMeet, natalEvidence, roots, tenGod } from './relations.js';
import {
  analyzeClimate,
  analyzeLuckDetailed,
  analyzePhaseGod,
  analyzePurity,
  sequenceEvidence,
  analyzeStemCombines,
  analyzeTombClash
} from './zhenquan-rules.js';

export { analyzeLuckDetailed, detectSubPattern, evaluateLuckMatch, evaluateSpecialLuck };

const YANG_REN = { 甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子' };
// The yang stem of the stored element can be visible without a literal hidden-stem match.
// 《论财》 gives 甲透未库. Keep this reading distinct from exact exposure.
const STORE = { 辰: '壬', 戌: '丙', 丑: '庚', 未: '甲' };
const QI_ROLE = ['本气', '中气', '余气'];
const WEALTH = ['正财', '偏财'];
const RESOURCE = ['正印', '偏印'];

const PATTERN_META = {
  正官格: {
    chapters: ['论正官', '论用神成败救应', '论正官取运'],
    luckGuide: [
      '顺用之格，行运须结合原局配财、配印及日主强弱辨别。',
      '官逢财印者，须核运干支是否护官助相神，并留意伤官见官与官杀混杂。',
      '若原局身轻官重，则须看印比之运能否助身任官；身旺官轻则看财官之运。'
    ]
  },
  正财格: {
    chapters: ['论财', '论用神成败救应', '论财取运'],
    luckGuide: [
      '顺用之格，须先辨原局属财旺生官、财用食生、财用伤官，抑或财格佩印。',
      '财轻比重者须查食伤生财或官星制劫；财旺身轻者须查比劫、印绶助身。',
      '运见七杀须核财是否生杀、局中有无合杀或食神制杀之条件。'
    ]
  },
  偏财格: {
    chapters: ['论财', '论用神成败救应', '论财取运'],
    luckGuide: [
      '顺用之格，取运法度与正财同，先辨原局配官、配食伤或佩印。',
      '财旺身轻须看比劫、印运；财轻比重须看食伤或官星之运。',
      '行运遇七杀透出，须核财能生杀与局中制化条件。'
    ]
  },
  正印格: {
    chapters: ['论印绶', '论用神成败救应', '论印绶取运'],
    luckGuide: [
      '顺用之格，须先分原局为印格用官、印格用食伤、印轻逢煞，或印重身强。',
      '行运遇财星有根须核是否贪财坏印，以及局中劫财、合财能否护印。',
      '印格用官者看官印相生是否受伤官或财破；用食伤者须辨身印旺衰。'
    ]
  },
  偏印格: {
    chapters: ['论印绶', '论用神成败救应', '论印绶取运'],
    luckGuide: [
      '顺用之格，先辨原局官杀、食伤与财星配置，偏印兼须留意夺食之患。',
      '行运遇财星须核是否坏印，亦须结合身印轻重判断财星去病与坏印之别。',
      '遇官杀须看印能否化杀生身，遇食神须辨是否构成枭神夺食。'
    ]
  },
  食神格: {
    chapters: ['论食神', '论用神成败救应', '论食神取运'],
    luckGuide: [
      '顺用之格，须先辨原局为食神生财、食神制杀，或弃食就煞透印。',
      '食神生财者，行运须留意偏印（枭神）夺食，以及财星能否护食。',
      '食神制杀者，须核行运遇财是否党杀破制，遇印是否夺食护杀。'
    ]
  },
  伤官格: {
    chapters: ['论伤官', '论用神成败救应', '论伤官取运'],
    luckGuide: [
      '逆用之格，须先分原局属伤官生财、伤官佩印，抑或伤官驾杀。',
      '伤官佩印者，最重印星有根与不被财坏；伤官生财者，须辨身强身弱及官杀透出。',
      '伤官驾杀者，须核行运遇财是否转生七杀。'
    ]
  },
  七杀格: {
    chapters: ['论偏官', '论用神成败救应', '论偏官取运'],
    luckGuide: [
      '逆用之格，须先辨原局以食神制杀，抑或以印化杀（煞印相生）。',
      '食神制杀者，行运忌财党杀与枭夺食，重在制杀不过亦不及。',
      '杀用印化者，重在印星有根不受财破；见合杀之干时须辨合绊与留清。'
    ]
  },
  阳刃格: {
    chapters: ['论阳刃', '论用神成败救应', '论阳刃取运'],
    luckGuide: [
      '逆用之格，以官杀制刃为要，并须审视财印配合与伤官见官之患。',
      '阳刃用官者，行运须核财印能否护官，忌伤官破官或刃重无制。',
      '阳刃用杀者，须辨杀刃轻重平衡，不可单凭一字断成败。'
    ]
  },
  建禄格: {
    chapters: ['论建禄月劫', '论用神成败救应', '论建禄月劫取运'],
    luckGuide: [
      '月令建禄不能自为用神，须依外透所取之官、财、杀、食分别论运。',
      '建禄用官者，看财印护官、忌伤官混杀；用财者看食伤生财、忌比劫无制。',
      '若兼透多神，行运须先辨原局主取何神，再核岁运助抑。'
    ]
  },
  月劫格: {
    chapters: ['论建禄月劫', '论用神成败救应', '论建禄月劫取运'],
    luckGuide: [
      '月令劫财不能自为用神，须视外透官、财、杀、食所成之配合论运。',
      '用官遇伤须核伤是否被合或得印制；用财带杀须核杀是否被合或食制。',
      '须辨比劫轻重，再核行运生扶或制化之向。'
    ]
  },
  月令会支: {
    chapters: ['论用神变化', '论杂气如何取用', '论刑冲会合解法'],
    luckGuide: [
      '月令参与完整三合会支，须先并核天干透出与会局成化之轻重，再定取运方向。',
      '行运须特别留意冲破三合或透出会局五行之干支。'
    ]
  },
  杂气兼透: {
    chapters: ['论杂气如何取用', '论用神变化'],
    luckGuide: [
      '辰戌丑未兼透多干，须先辨诸干彼此生克与主次，不按固定十神次序定局。',
      '行运应逐层核对各透干在岁运中的透清、得根与合冲变化。'
    ]
  },
  杂气月: {
    chapters: ['论杂气如何取用', '论支中喜忌逢运透清'],
    luckGuide: [
      '杂气月原局未透出可用之干，须留意大运、流年透清月令所藏之气（《论支中喜忌逢运透清》）。',
      '同时须查岁运是否冲开库支或补齐三合会支。'
    ]
  },
  多干并透: {
    chapters: ['论用神变化', '论行运'],
    luckGuide: [
      '月令多干并透，须先比较位置紧贴、地支会合与相互生克，确定主格后再论取运。',
      '岁运中逢其中一干再透或被合制时，须重点核对格局倾向变化。'
    ]
  }
};

function rooted(gan, branches) {
  return branches.some((zhi) => roots(gan, zhi).length > 0);
}

function ofGods(stems, names) {
  return stems.filter((stem) => names.includes(stem.god));
}

function apart(left, right) {
  if (!left.length || !right.length) return false;
  let nearest = 99;
  left.forEach((a) => right.forEach((b) => { nearest = Math.min(nearest, Math.abs(a.index - b.index)); }));
  return nearest >= 2;
}

function addConflict(branches, notes, breaks, kind, stems) {
  const conflict = natalConflict(branches, kind, stems);
  if (!conflict) return;
  if (conflict.clues.length) notes.push('提纲遇冲另见' + conflict.clues.join('、'));
  notes.push(conflict.text);
  if (['direct', 'competing'].includes(conflict.type)) breaks.push('提纲被冲');
  if (conflict.type === 'water') breaks.push('辰中水根受累');
}

function combinedWith(stems, targets) {
  const targetGans = new Set(targets.filter(s => s.index < 4).map((s) => s.gan));
  return stems.filter((s) => s.index < 4 && !targetGans.has(s.gan) && targetGans.has(HE[s.gan]));
}

function heNote(gan, pillars) {
  if (!gan || !pillars.some((pillar) => pillar.gan === gan) || !pillars.some((pillar) => pillar.gan === HE[gan])) return '';
  return `${gan}与${HE[gan]}相合，合绊或合化均需另核`;
}

function settle({ notes, breaks, saves, missing, unseen, soft, monthZhi }) {
  let status;
  const reasons = [...notes];
  if (breaks.includes('提纲被冲')) {
    status = '有破';
    reasons.push(...saves, ...breaks);
  } else if (breaks.length && saves.length) {
    status = '未纯';
    reasons.push(...saves, ...breaks);
  } else if (breaks.length) {
    status = '有破';
    reasons.push(...breaks);
  } else if (saves.length) {
    status = '成格';
    reasons.push(...saves);
  } else {
    status = soft ? '未纯' : '未成';
    reasons.push(missing);
  }
  if (unseen) {
    reasons.push('辰戌丑未'.includes(monthZhi) ? '杂气用神要透干' : '用神未透干');
    if (status === '成格') status = '未纯';
  }
  return { status, reasons: reasons.filter(Boolean), saves, breaks,
    clashWithSupport: saves.length > 0 && breaks.length === 1 && breaks[0] === '提纲被冲' };
}

// 《论财》 separates 财用伤官, 财用食生, 生官 and 佩印.
// Visible stems alone cannot establish the comparative strength required by these examples.
function assessWealth(stems, branches, monthZhi) {
  const peers = ofGods(stems, ['比肩', '劫财']);
  const hurt = ofGods(stems, ['伤官']);
  const food = ofGods(stems, ['食神']);
  const kill = ofGods(stems, ['七杀']);
  const officer = ofGods(stems, ['正官']);
  const resource = ofGods(stems, RESOURCE);
  const reasons = [];
  if (hurt.length) {
    const limits = [];
    if (hurt.length > 1) limits.push('伤官' + (hurt.length === 2 ? '两' : '三') + '透');
    if (!peers.length) limits.push('天干未见比劫');
    else if (!branches.some((zhi) => roots(peers[0].gan, zhi).length)) {
      limits.push('仅凭透出的比劫，不能认定比劫强');
    }
    reasons.push(limits.length
      ? limits.join('，') + '。不宜直接套用《论财》中以一位伤官化劫的例子'
      : '虽见一位伤官和比劫，仍须核实财是否不甚旺、比劫是否强，才能论财用伤官');
  }
  if (food.length) {
    reasons.push(officer.length ? '食神与正官同透，不合《论财》中用食而不露官的例子' : '食神可生财，还须看日主能否承受泄耗');
  }
  if (kill.length) {
    const check = stems.filter((s) => s.gan === HE[kill[0].gan] || s.god === '食神');
    reasons.push(check.length ? '七杀透出，另见' + check.map((s) => s.gan + s.god).join('、') + '，合杀或制杀能否成立仍待核实'
      : '七杀透出，须查有无合杀、制杀的条件');
  }
  if (officer.length && !kill.length && !hurt.length) reasons.push('正官透出，财能生官，仍需核实财与日主的强弱');
  if (resource.length) reasons.push('印星透出，须看财印的位置与生克是否相碍');
  if (peers.length && !hurt.length && !food.length) reasons.push('比劫透出，是否构成夺财还要比较财与比劫的强弱');
  if (!reasons.length) reasons.push('天干所见不足以认定财格的具体用法');
  return { usage: '顺用', status: '待核', reasons };
}

function evaluate(kind, stems, branches, monthZhi, usefulSeen) {
  if (WEALTH.includes(kind)) return assessWealth(stems, branches, monthZhi);
  const usage = ['七杀', '伤官'].includes(kind) ? '逆用' : '顺用';
  const notes = [];
  const breaks = [];
  const saves = [];
  let missing = '未见相神';
  addConflict(branches, notes, breaks, kind, stems);

  const wealth = ofGods(stems, WEALTH);
  const resource = ofGods(stems, RESOURCE);
  const food = ofGods(stems, ['食神']);
  const hurt = ofGods(stems, ['伤官']);
  const officer = ofGods(stems, ['正官']);
  const kill = ofGods(stems, ['七杀']);
  const owl = ofGods(stems, ['偏印']);
  const robbery = ofGods(stems, ['劫财']);

  if (kind === '正官') {
    if (hurt.length) {
      breaks.push('伤官见官');
      const hurtCombine = combinedWith(stems, hurt);
      if (resource.length) {
        saves.push('官逢伤而透印，须核印能否制伤护官');
      } else if (hurtCombine.length) {
        saves.push(`伤官遇${hurtCombine.map((s) => s.gan + s.god).join('、')}相合，须核能否合伤存官`);
      }
    }
    if (kill.length) {
      breaks.push('官杀混杂');
      const killCombine = combinedWith(stems, kill);
      if (killCombine.length) {
        saves.push(`官杀混杂另见${killCombine.map((s) => s.gan + s.god).join('、')}合杀，须核能否合杀留官`);
      }
    }
    if (!hurt.length && !kill.length && (wealth.length || resource.length)) {
      if (wealth.length && resource.length && [...wealth, ...resource].some(s => s.index >= 4)) {
        return { usage, status: '待核', reasons: ['岁运与原局财印同见，不虚设紧贴或相隔的干位'], saves, breaks };
      } else if (wealth.length && resource.length && !apart(wealth, resource)) {
        saves.push('官逢财印');
        breaks.push('财印相碍');
      } else {
        saves.push(wealth.length && resource.length ? '官逢财印，财印相隔' : wealth.length ? '官逢财相生' : '官逢印相护');
      }
    } else if (!hurt.length && !kill.length) missing = '官星未见财印';
  } else if (kind === '正印' || kind === '偏印') {
    const wealthRooted = wealth.some((stem) => rooted(stem.gan, branches));
    const wealthCombine = wealth.length ? combinedWith(stems, wealth) : [];
    const hasKillOrOfficer = officer.length || kill.length;
    const officerText = kill.length && !officer.length ? '印轻逢煞' : '官印相生';
    if (wealth.length && wealthRooted && !robbery.length) {
      breaks.push('贪财坏印');
      if (wealthCombine.length) {
        saves.push(`另见${wealthCombine.map((s) => s.gan + s.god).join('、')}与财相合，须核能否合财存印`);
      }
    } else if (wealth.length && wealthRooted && robbery.length) {
      saves.push('印逢财而透劫财，须核劫财能否护印');
      breaks.push('财星透出有根');
    } else if (wealth.length && !wealthRooted && hasKillOrOfficer) {
      saves.push(officerText);
      breaks.push('财星透出而根轻');
    } else if (hasKillOrOfficer) saves.push(officerText);
    else if (wealth.length) breaks.push('财星透出');
    else if (food.length || hurt.length) {
      notes.push('印绶见食伤，须核日主与印星是否旺相，方能论印用食伤泄秀');
      return { usage, status: '待核', reasons: notes.concat(breaks) };
    } else missing = '印绶未见官杀';
  } else if (kind === '食神') {
    if (owl.length && wealth.length) {
      saves.push('财星制枭护食');
      breaks.push('枭神夺食');
    } else if (kill.length && !wealth.length && !owl.length) {
      saves.push('食神制杀（食神带杀而无财）');
    } else if (kill.length && wealth.length) {
      saves.push('食神生财');
      breaks.push('兼见七杀，财可党杀');
    } else if (wealth.length) saves.push('食神生财');
    else if (owl.length && kill.length && resource.length) {
      saves.push('弃食就煞而透印');
      breaks.push('枭神夺食');
    } else if (owl.length) breaks.push('枭神夺食');
    else if (kill.length && resource.length) saves.push('弃食就煞而透印');
    else missing = '食神未见财，也未见食神制杀或弃食就煞';
  } else if (kind === '伤官') {
    const resourceRooted = resource.some((stem) => rooted(stem.gan, branches));
    const killCombine = kill.length ? combinedWith(stems, kill) : [];
    if (officer.length && !resource.length) breaks.push('伤官见官');
    else if (officer.length && resource.length) saves.push('伤官见官，以印制伤');
    else if (resourceRooted) saves.push('伤官佩印，印有根');
    else if (resource.length) {
      saves.push('伤官佩印');
      breaks.push('印无根');
    } else if (wealth.length && kill.length) {
      saves.push('伤官生财');
      if (killCombine.length) {
        notes.push(`透杀另见${killCombine.map((s) => s.gan + s.god).join('、')}合杀，须核能否合杀留财`);
      }
      breaks.push('兼见七杀，财可生杀');
    } else if (wealth.length) saves.push('伤官生财');
    else if (kill.length) saves.push('伤官带煞而无财');
    else missing = '伤官未见印或财';
  } else if (kind === '七杀') {
    const resourceRooted = resource.some((stem) => rooted(stem.gan, branches));
    const killCombine = kill.length ? combinedWith(stems, kill) : [];
    if (food.length && !wealth.length && !resource.length) saves.push('食神制杀');
    else if (food.length && resource.length && wealth.length) {
      saves.push('食神制杀');
      breaks.push('制杀又见财印资扶');
      notes.push('杀逢食制而财印并见，须核能否去印存食，抑或财反党杀');
    } else if (food.length) {
      saves.push('食神制杀');
      breaks.push('制杀又见财印资扶');
    } else if (resource.length && !wealth.length) {
      saves.push(resourceRooted ? '杀用印化，印有根' : '杀用印化');
      if (!resourceRooted) breaks.push('印星无根，须核化杀之力');
    } else if (resource.length && wealth.length) {
      saves.push('杀用印化');
      breaks.push('财星透出，须核是否坏印资杀');
    } else if (wealth.length) breaks.push('财星资杀');
    else missing = '七杀未见食神制伏或印绶化杀';
    if (killCombine.length) {
      notes.push(`另见${killCombine.map((s) => s.gan + s.god).join('、')}与杀相合，合杀留清须另核`);
    }
  }

  return { usage, ...settle({ notes, breaks, saves, missing, unseen: !usefulSeen, soft: false, monthZhi }) };
}

export function judgeChart(input) {
  return readPattern(input, null, []);
}

// 试算从原四柱重走取格流程，不在默认报告上替换一个结论。
export function judgeHypothesis(input, assumption) {
  const pillars = knownPillars(input);
  if (pillars.length !== 4) return null;
  return readPattern(pillars, null, [], assumption);
}

// 合后重判只更换正在起作用的明干。原来的四个地支、日主和干位始终不动。
// 运、年干分别用 4、5 标识，不能把它们移到已经受合的年、月、时位。
export function judgeRemaining(input, active, addedBranches = [], assumption = null) {
  const pillars = knownPillars(input);
  if (pillars.length !== 4) return null;
  const day = pillars[2].gan;
  const seen = new Set();
  const stems = active.map(s => {
    const { index, gan } = s;
    if (![0, 1, 3, 4, 5].includes(index) || seen.has(index) || index < 4 && pillars[index].gan !== gan) {
      throw new Error('复核干位与原局不符');
    }
    seen.add(index);
    return { index, gan, god: tenGod(day, gan), label: ['年干','月干','','时干','大运干','流年干'][index] };
  }).sort((a, b) => a.index - b.index);
  return readPattern(pillars, stems, addedBranches, assumption);
}

function readPattern(input, visible, addedBranches, assumption = null) {
  const pillars = knownPillars(input);
  const partial = pillars.length < 4;
  const combines = analyzeStemCombines(pillars, visible && new Set(visible.map(s => s.index)));
  const day = pillars[2].gan;
  const monthZhi = pillars[1].zhi;
  const evidence = natalEvidence(pillars, visible);
  const { stems } = evidence;
  const branches = pillars.map((pillar) => pillar.zhi).concat(addedBranches);
  if (addedBranches.length) evidence.groups = completeGroups(branches);
  const qi = hideOf(monthZhi).map((gan, index) => ({
    gan,
    role: QI_ROLE[index] || '余气',
    god: tenGod(day, gan)
  }));
  const monthText = qi.map((item) => `${item.role}${item.gan}${item.god}`).join('、');

  const direct = qi.filter((item) => stems.some((stem) => stem.gan === item.gan));
  const strength = assessStrength(pillars, stems, addedBranches);
  if (assumption?.strength && strength.verdict === '强弱未定') {
    strength.verdict = assumption.strength;
    strength.reason = '试算暂按日主' + assumption.strength + '。原判依据为' + strength.reason;
  }
  const conflict = monthConflict(branches);

  function finish(pattern, usage, usefulGod, usefulState, verdict, extra = {}) {
    const conflict = natalConflict(branches, usefulGod, stems);
    const meta = PATTERN_META[pattern] || { chapters: ['论用神', '论行运'], luckGuide: [] };
    const climate = visible ? null : analyzeClimate(pillars, pattern);
    const sequence = sequenceEvidence(pattern, stems.filter(s => s.index < 4), day, monthZhi);
    const sequenceNotes = sequence ? [sequence.note] : [];
    const tombNotes = visible ? [] : analyzeTombClash(pillars, pattern, usefulGod);
    const purityNotes = extra.purityNotes || [];

    const chapterSet = new Set([...meta.chapters, '论用神配气候得失', '论十干得时不旺失时不弱']);
    if (extra.primaryNote && usage !== '月令另取') chapterSet.add('论用神变化');
    if (conflict) chapterSet.add('论刑冲会合解法');
    if (purityNotes.length) chapterSet.add('论用神纯杂');
    if (combines.length) chapterSet.add('论十干合而不合');
    if (sequenceNotes.length) chapterSet.add('论生克先后分吉凶');
    if (tombNotes.length) chapterSet.add('论墓库刑冲之说');
    if (!partial && extra.outerEligible) chapterSet.add('论外格用舍');

    const reading = {
      strength, conflict, partial, secondary: extra.secondary || '', primaryNote: extra.primaryNote || '',
      school: '子平真诠',
      pattern,
      usage,
      usefulGod,
      usefulText: usefulGod ? usefulGod + '，' + usefulState : usefulState,
      monthText,
      evidence,
      status: verdict.status,
      reasons: verdict.reasons,
      saves: partial ? [] : verdict.saves || [],
      breaks: partial ? [] : verdict.breaks || [],
      chapters: Array.from(chapterSet),
      luckGuide: partial ? [] : meta.luckGuide,
      climate,
      combines,
      purityNotes,
      sequence,
      sequenceNotes,
      tombNotes,
      wealth: WEALTH.includes(usefulGod) || usefulGod === '财星',
      mixedMonth: Boolean(STORE[monthZhi])
    };
    if (assumption) reading.assumption = assumption;
    if (conflict && !reading.reasons.includes(conflict.text)) reading.reasons.push(conflict.text);
    if (!partial && conflict?.type === 'water' && !reading.breaks.includes('辰中水根受累')) {
      reading.breaks.push('辰中水根受累');
    }
    if (conflict && ['mixed', 'relief', 'tomb'].includes(conflict.type) && reading.status === '成格') reading.status = '待核';
    if (['正财格', '偏财格'].includes(pattern) && !conflict && strength.verdict === '偏强' &&
        stems.some(s => s.god === '食神') && stems.some(s => ['比肩', '劫财'].includes(s.god)) &&
        stems.every(s => ['食神', '比肩', '劫财', ...WEALTH].includes(s.god)) &&
        !combines.length && strength.places.every(p => !p.clash)) {
      reading.status = '成格';
      reading.reasons = reading.reasons.filter(line => !line.startsWith('食神可生财，'));
      reading.reasons.push('财用食生，日主有根，天干有比劫相助，未见官杀透出');
    }
    if (strength.verdict === '偏弱' && reading.status === '成格' && ['食神', '伤官'].includes(usefulGod)) {
      reading.status = '待核';
      reading.reasons.push('日主偏弱，还要看是否有足够的生扶来承担食伤的消耗');
    }
    if (pattern === '偏财格' && day === '壬' && monthZhi === '巳' && direct.length === 1 &&
        direct[0].gan === '丙' && stems.every(s => ['丙', '壬', '癸'].includes(s.gan))) {
      reading.primaryNote = '巳中丙火透出，戊土留在地支。先取偏财，不能把藏着的七杀当作已经透出。';
    }
    // 月令受冲与已有制化条件并存，不能只据其中之一下结论。
    if (conflict?.type === 'direct' && verdict.clashWithSupport &&
        ['阳刃格', '七杀格', '建禄格'].includes(pattern)) {
      reading.status = '待核';
      reading.reasons.push('月支受冲，但原局也有相应的配合。暂不单凭这次冲判断成败。');
    }
    // 缺时只报可见的透藏、位置与组合。不能用未见的字定成败、取运或外格。
    if (partial) {
      reading.status = '待核';
      reading.primaryNote = '只核已知三柱。' + evidence.stemText + '，分支和成败待时柱补全后再核。';
      reading.reasons = [evidence.reveals, conflict?.text].filter(Boolean);
      reading.usefulText = '仅据已知三柱，' + reading.usefulText;
    }
    reading.contextBranch = partial ? null : extra.branch || null;
    reading.subPattern = detectSubPattern(reading);
    reading.phaseGod = analyzePhaseGod(reading, branches);
    // 先后有解时，不能在格局栏仍将同一伤官列为唯一的破格理由。
    if (!partial && pattern === '正官格' && sequence?.direction === '偏吉' &&
        reading.breaks.length === 1 && reading.breaks[0] === '伤官见官' &&
        !conflict && !reading.phaseGod.warnings.length && !reading.saves.length) {
      reading.breaks = [];
      reading.saves.push(sequence.explanation);
      reading.reasons = reading.reasons.filter(note => note !== '伤官见官');
      reading.reasons.push(sequence.explanation);
      reading.status = stems.some(s => s.god === '正官') ? '成格' : '未纯';
    }
    if (reading.subPattern && !reading.chapters.includes(reading.subPattern.chapter)) {
      reading.chapters.push(reading.subPattern.chapter);
    }
    reading.reversals = analyzeReversal(pillars, reading);
    // 成败、取用、相神与反转均已重算。亲属、外格等原盘附页不随岁运重建。
    if (visible) return reading;
    reading.path = usePath(reading, strength);
    reading.quality = analyzeQuality(pillars, reading);
    reading.godShifts = analyzeGodShift(pillars, reading);
    reading.specialPattern = analyzeSpecialPattern(pillars, reading);
    reading.outerPatternNote = partial ? '' : reading.specialPattern
      ? '《论外格用舍》：保留月令取格，另列《论杂格》可核对的条件，不直接改格'
      : extra.outerEligible
        ? '《论外格用舍》：月令与日主同气且干头未透财官杀食，方可进一步核查外格'
        : '《论外格用舍》：提纲有用时不弃月令另寻外格，用神受破也不能据此改格';
    reading.kinship = analyzeKinship(pillars, reading);

    const addChapter = (name) => {
      if (name && !reading.chapters.includes(name)) reading.chapters.push(name);
    };
    if (reading.phaseGod.candidates.length) addChapter('论相神紧要');
    addChapter('论用神格局高低');
    if (reading.reversals.length) addChapter('论用神因成得败因败得成');
    if (reading.godShifts.jiBreaks.length) addChapter('论四吉神能破格');
    if (reading.godShifts.xiongMakes.length) addChapter('论四凶神能成格');
    if (reading.godShifts.yinYangNote) addChapter('论阴阳生死');
    if (reading.specialPattern) {
      addChapter('论外格用舍');
      addChapter(reading.specialPattern.chapter);
    }
    return reading;
  }

  const ben = qi[0];
  const meet = monthMeet(branches);
  const store = STORE[monthZhi];
  // 只能保留仍有透干或会支依据的原候选。合去独透后，恢复按余干自然取格。
  const pick = assumption?.god;
  const viaStem = pick && direct.find(q => q.god === pick);
  const viaGroup = pick && meet && meet === assumption.group && (assumption.groupStem
    ? stems.some(s => s.gan === assumption.groupStem && s.god === pick)
    : tenGod(day, hideOf(meet[1])[0]) === pick);
  const chosenTrial = viaStem || (viaGroup && { god: pick });
  if (chosenTrial && !['比肩', '劫财'].includes(pick)) {
    // 会支所见的明干未必与月支藏干同字。只凭会支时另记未透，不套杂气无会的缺项。
    const shown = stems.find(s => s.god === pick);
    const inner = evaluate(pick, stems, branches, monthZhi, true);
    if (!shown) {
      inner.reasons.push('仅据' + meet + '试取' + pick + '，未见' + pick + '透干。');
      if (inner.status === '成格') inner.status = '未纯';
    }
    const basis = viaStem ? viaStem.gan + '透干' : meet + (shown ? '且' + shown.gan + '透干' : '');
    return finish(pick + '格', inner.usage, pick, basis, inner, {
      primaryNote: '试算按' + basis + '取' + pick + '，其余干支仍参与制护。',
      purityNotes: analyzePurity(direct)
    });
  }
  const context = { strength, stems, branches, qi, direct, meet, store, conflict };
  const special = !chosenTrial && (contextualPattern(context) || storeKill(context));
  if (special) {
    const { item, branch, note, status } = special;
    const lu = item.god === '比肩';
    const god = lu ? '食神' : item.god;
    const exposed = stems.find(s => s.god === god);
    const usage = lu ? '月令另取' : god === '七杀' ? '逆用' : '顺用';
    return finish(lu ? '建禄格' : god + '格', usage, god,
      exposed ? exposed.gan + '透干' : item.gan + '未透',
      { status, reasons: [note] }, { branch, primaryNote: note });
  }
  if (meet && !chosenTrial) {
    const center = hideOf(meet[1])[0];
    const god = tenGod(day, center);
    const feature = { 比肩: '比劫', 劫财: '比劫', 食神: '食伤', 伤官: '食伤', 正财: '财', 偏财: '财', 正官: '官杀', 七杀: '官杀', 正印: '印', 偏印: '印' }[god];
    return finish('月令会支', '待核', '', meet + '，' + element(center) + '属' + feature, {
      status: '待核', reasons: ['原局三支齐见，月令参与' + meet + '，须与透干一起看，暂不判成化或改格']
    });
  }
  const indirect = store && stems.find((s) => s.gan === store);
  if (store && direct.length > 1 && !chosenTrial) {
    return finish('杂气兼透', '待核', '', direct.map((t) => t.gan + t.god).join('、'), {
      status: '待核', reasons: ['《论杂气如何取用》兼看所透之干，须辨彼此生克，不按固定次序取一种']
    }, { purityNotes: analyzePurity(direct) });
  }
  if (!chosenTrial && indirect && !direct.length && ['比肩', '劫财'].includes(indirect.god)) {
    return finish('杂气月', '待核', '', store + indirect.god + '见于' + indirect.label, {
      status: '待核', reasons: ['与库中五行同气的比劫透出，尚不足以确定取格方向']
    });
  }
  if (!chosenTrial && indirect && !direct.length) {
    evidence.reveals = monthZhi + '为' + element(store) + '库，' + indirect.label + '见' + store;
    const inner = evaluate(indirect.god, stems, branches, monthZhi, true);
    inner.reasons.unshift('按库中五行取' + store + '为候选，与藏干同字透出分开看');
    inner.status = '待核';
    return finish(indirect.god + '格', inner.usage, indirect.god, store + '见于' + indirect.label, inner);
  }
  if (!chosenTrial && store && !direct.length) {
    return finish('杂气月', '待核', '', '未见透干会支', {
      status: '待核', reasons: ['仅凭月支本气不足以确定取格方向']
    });
  }

  if (!chosenTrial && YANG_REN[day] === monthZhi) {
    const officer = ofGods(stems, ['正官']);
    const kill = ofGods(stems, ['七杀']);
    const wealth = ofGods(stems, WEALTH);
    const resource = ofGods(stems, RESOURCE);
    const hurt = ofGods(stems, ['伤官']);
    const breaks = [];
    const saves = [];
    const notes = ['月令阳刃，本身逆用'];
    let missing = '阳刃已见官杀，财印未露';
    const hasControl = officer.length || kill.length;
    const hasReveal = wealth.length || resource.length;
    addConflict(branches, notes, breaks, '', stems);
    if (!hasControl) breaks.push('阳刃不见官杀');
    else if (hurt.length) {
      saves.push(hasReveal ? '阳刃透官杀而露财印' : '阳刃已透官杀');
      breaks.push('阳刃又见伤官');
      if (resource.length) {
        notes.push('阳刃用官杀带伤官而见印星，须核重印能否制伤护官杀');
      }
    } else if (hasReveal) saves.push('阳刃透官杀而露财印');
    const verdict = settle({
      notes,
      breaks,
      saves,
      missing,
      unseen: false,
      soft: hasControl && !hasReveal && !hurt.length,
      monthZhi
    });
    const usefulGan = (officer[0] || kill[0])?.gan || '';
    const he = !visible && heNote(usefulGan, pillars);
    if (he) verdict.reasons.push(he);
    const usefulGod = officer.length ? '正官' : kill.length ? '七杀' : '官杀';
    return finish('阳刃格', '逆用', usefulGod, hasControl ? '透干' : '未见', verdict);
  }

  const active = chosenTrial || (store ? direct[0] : ben);
  if (active.god === '比肩' || active.god === '劫财') {
    const pattern = active.god === '比肩' && !store && (!chosenTrial || ben.god === '比肩') ? '建禄格' : '月劫格';
    const choice = luJieChoice(stems, combines);
    if (!choice) {
      return finish(pattern, '月令另取', '', '未取到财官杀食伤', {
        status: '未成',
        reasons: ['月令与日主同气，不能自为用神', '财官杀食伤都未透干']
      }, { outerEligible: true });
    }
    const { selected, branch, note } = choice;
    const gods = [...new Set(selected.map(s => s.god))];
    // 正偏同见时保留两处干位，不在同类中强定主次。
    const god = gods.length > 1 ? (WEALTH.includes(gods[0]) ? '财星' : '食伤') : (gods[0] || '');
    const shown = selected.length ? selected.map(s => s.label + s.gan).join('、') + '透干' : '主次待核';
    if (note) {
      return finish(pattern, '月令另取', god, shown,
        { status: '待核', reasons: [note] }, { branch, primaryNote: note });
    }
    // 食伤泄秀不套用食神格、伤官格的成败条件。春木秋金的强根特例已在上游核对。
    if (['食神', '伤官', '食伤'].includes(god)) {
      return finish(pattern, '月令另取', god, shown, {
        status: '未成',
        reasons: ['禄劫无财官杀，另查食伤泄秀，须核日主根气及季节配合']
      });
    }
    // 《论用神成败救应》禄劫透财看食伤化劫，透杀看制伏，不能借普通印化杀判成。
    if (WEALTH.includes(god) || god === '财星') {
      const output = ofGods(stems, ['食神', '伤官']);
      const reason = output.length ? '禄劫透财并见食伤，核对食伤化劫生财的条件'
        : '禄劫透财，未见食伤透出，须另核财的根气与制护';
      return finish(pattern, '月令另取', god, shown, { status: '待核', reasons: [reason] });
    }
    if (god === '七杀' && !ofGods(stems, ['食神']).length) {
      const hurt = ofGods(stems, ['伤官']).length > 0;
      const seal = ofGods(stems, RESOURCE).length > 0;
      const reason = hurt ? '禄劫用杀见伤官，合杀与制杀另核'
        : seal ? '禄劫透杀印，未见食伤制伏，不能只按印化杀论成'
          : '禄劫透七杀，制伏条件尚待核对';
      return finish(pattern, '月令另取', god, shown,
        { status: seal && !hurt ? '有破' : '待核', reasons: [reason] });
    }
    const inner = evaluate(god, stems, branches, monthZhi, true);
    inner.reasons.unshift(`${pattern}另取${god}`);
    for (const gan of new Set(selected.map(s => s.gan))) {
      const he = !visible && heNote(gan, pillars);
      if (he) inner.reasons.push(he);
    }
    return finish(pattern, '月令另取', god, shown, inner);
  }

  const tou = direct.filter((item) => !['比肩', '劫财'].includes(item.god));
  const choice = primaryChoice(day, monthZhi, qi, direct);
  if (choice) {
    const { chosen, secondary, note } = choice;
    const seen = direct.includes(chosen);
    const inner = evaluate(chosen.god, stems, branches, monthZhi, seen);
    return finish(chosen.god + '格', inner.usage, chosen.god, chosen.gan + (seen ? '透干' : '未透'), inner,
      { secondary, primaryNote: note, purityNotes: analyzePurity(direct) });
  }
  if (tou.length > 1) {
    return finish('多干并透', '待核', '', tou.map((t) => t.gan + t.god).join('、'), {
      status: '待核',
      reasons: ['月令有多种藏干透出，须比较位置、会支与相互生克，暂不指定主格']
    }, { purityNotes: analyzePurity(tou) });
  }
  const chosen = tou[0] || ben;
  const seen = tou.length > 0;
  const inner = evaluate(chosen.god, stems, branches, monthZhi, seen);
  if (WEALTH.includes(chosen.god)) {
    const primary = pillars.flatMap(({ zhi }, i) => element(hideOf(zhi)[0]) === element(chosen.gan)
      ? ['年月日时'[i] + '支' + zhi] : []);
    if (primary.length > 1) inner.reasons.unshift(primary.join('、') + '的本气均属' + element(chosen.gan) + '，财星在地支有多处根气');
  }
  const he = !visible && heNote(chosen.gan, pillars);
  if (he) inner.reasons.push(he);
  return finish(chosen.god + '格', inner.usage, chosen.god, chosen.gan + (seen ? '透干' : '未透'), inner);
}
