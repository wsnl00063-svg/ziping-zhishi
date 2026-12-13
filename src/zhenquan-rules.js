import { CLASH, HE, element, hideOf, roots, tenGod } from './relations.js';

const POS_STEM = ['年干', '月干', '日干', '时干'];
const POS_BRANCH = ['年支', '月支', '日支', '时支'];
const KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const SAN_HUI = [
  { name: '寅卯辰东方木局', branches: '寅卯辰', element: '木' },
  { name: '巳午未南方火局', branches: '巳午未', element: '火' },
  { name: '申酉戌西方金局', branches: '申酉戌', element: '金' },
  { name: '亥子丑北方水局', branches: '亥子丑', element: '水' }
];
const SAN_HE_DETAIL = [
  { name: '申子辰三合水局', branches: '申子辰', element: '水' },
  { name: '亥卯未三合木局', branches: '亥卯未', element: '木' },
  { name: '寅午戌三合火局', branches: '寅午戌', element: '火' },
  { name: '巳酉丑三合金局', branches: '巳酉丑', element: '金' }
];
const PAIR = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' };
const WEALTH = ['正财', '偏财'];
const RESOURCE = ['正印', '偏印'];

function groupOfGod(god) {
  if (god === '正官') return '官';
  if (god === '七杀') return '杀';
  if (WEALTH.includes(god)) return '财';
  if (RESOURCE.includes(god)) return '印';
  if (god === '食神') return '食';
  if (god === '伤官') return '伤';
  return '比劫';
}

// 一、《论十干合而不合》：区分本身之合、紧贴、隔位受间、年时遥隔与多干争合
export function analyzeStemCombines(pillars) {
  const items = [];
  const counts = new Map();
  pillars.forEach((p, idx) => {
    const partner = HE[p.gan];
    const matches = [];
    pillars.forEach((other, j) => {
      if (j !== idx && other.gan === partner) matches.push(j);
    });
    if (matches.length > 1) counts.set(idx, matches);
  });

  for (let i = 0; i < pillars.length; i++) {
    for (let j = i + 1; j < pillars.length; j++) {
      const a = pillars[i].gan;
      const b = pillars[j].gan;
      if (HE[a] !== b) continue;
      const pairLabel = `${POS_STEM[i]}${a}与${POS_STEM[j]}${b}相合`;
      const isSelf = i === 2 || j === 2;
      const dist = j - i;
      const between = [];
      for (let k = i + 1; k < j; k++) {
        const mid = pillars[k].gan;
        if (KE[element(mid)] === element(a) || KE[element(mid)] === element(b)) {
          between.push(`${POS_STEM[k]}${mid}`);
        }
      }
      if (isSelf) {
        items.push({
          type: 'self',
          pair: `${a}${b}`,
          text: `${pairLabel}：属本身之合（《论十干合而不合》不作合去论）`
        });
      } else if (dist === 1) {
        items.push({
          type: 'adjacent',
          pair: `${a}${b}`,
          text: `${pairLabel}：两干紧贴，合势较直接，合绊或合化仍须另核`
        });
      } else if (between.length) {
        items.push({
          type: 'blocked',
          pair: `${a}${b}`,
          text: `${pairLabel}：中隔${between.join('、')}克制，按《论十干合而不合》属“隔于有所间，合而不敢合”`
        });
      } else if (dist >= 3) {
        items.push({
          type: 'far',
          pair: `${a}${b}`,
          text: `${pairLabel}：年时遥隔，按《论十干合而不合》属“隔位太远，合而不能合（半合）”`
        });
      } else {
        items.push({
          type: 'spaced',
          pair: `${a}${b}`,
          text: `${pairLabel}：中间隔位（未见克干阻隔），合力轻于紧贴`
        });
      }
    }
  }

  counts.forEach((matches, idx) => {
    const gan = pillars[idx].gan;
    const partner = HE[gan];
    const others = matches.map((m) => `${POS_STEM[m]}${partner}`).join('、');
    items.push({
      type: 'multiple',
      pair: `${gan}${partner}`,
      text: `${POS_STEM[idx]}${gan}见${others}两处相合，须辨“合一留一”或“争合妒合”`
    });
  });

  return items;
}

// 二、《论用神纯杂》：分析多干并透 / 杂气兼透时两干是“两相得”还是“两不相谋”
export function analyzePurity(exposedItems) {
  if (!exposedItems || exposedItems.length < 2) return [];
  const notes = [];
  for (let i = 0; i < exposedItems.length; i++) {
    for (let j = i + 1; j < exposedItems.length; j++) {
      const a = exposedItems[i];
      const b = exposedItems[j];
      const pair = [groupOfGod(a.god), groupOfGod(b.god)].sort().join('+');
      const label = `${a.gan}${a.god}与${b.gan}${b.god}`;
      if (['官+财', '财+食', '官+印', '印+杀', '杀+食', '伤+财', '伤+印'].includes(pair)) {
        notes.push(`兼透${label}：按《论用神纯杂》属“互用而两相得”之象，仍须核轻重与位置`);
      } else if (['伤+官', '印+财', '官+杀'].includes(pair)) {
        notes.push(`兼透${label}：按《论用神纯杂》属“两不相谋”之象，须查隔位或救应`);
      } else if (pair === '印+食' && (a.god === '偏印' || b.god === '偏印')) {
        notes.push(`兼透${label}：枭食相见，按《论用神纯杂》须防夺食，另查财星护食或气候调候`);
      }
    }
  }
  return notes;
}

// 三、《论生克先后分吉凶》：按年(0) → 月(1) → 时(3) 真实顺序核对生克先后
export function analyzeSequence(pattern, usefulGod, stems) {
  const notes = [];
  const firstIdx = (gods) => {
    const found = stems.filter((s) => gods.includes(s.god));
    return found.length ? Math.min(...found.map((s) => s.index)) : -1;
  };
  const lastIdx = (gods) => {
    const found = stems.filter((s) => gods.includes(s.god));
    return found.length ? Math.max(...found.map((s) => s.index)) : -1;
  };
  const kind = usefulGod || pattern.replace('格', '');

  if (kind === '正官') {
    const hurtMin = firstIdx(['伤官']);
    const hurtMax = lastIdx(['伤官']);
    const wealthMin = firstIdx(WEALTH);
    const wealthMax = lastIdx(WEALTH);
    if (hurtMin >= 0 && wealthMin >= 0) {
      if (hurtMax < wealthMin) {
        notes.push('《论生克先后分吉凶》：正官格财伤并透，伤官在先、财星在后，后财可解伤生官');
      } else if (wealthMax < hurtMin) {
        notes.push('《论生克先后分吉凶》：正官格财伤并透，财星在先、伤官在后，官虽遇财生而终受后伤之破');
      }
    }
  } else if (RESOURCE.includes(kind)) {
    const wealthMin = firstIdx(WEALTH);
    const wealthMax = lastIdx(WEALTH);
    const resMin = firstIdx(RESOURCE);
    const resMax = lastIdx(RESOURCE);
    if (wealthMin >= 0 && resMin >= 0) {
      if (wealthMax < resMin) {
        notes.push('《论生克先后分吉凶》：印格财印并透，财先印后，后印犹可护身，胜于印先财后');
      } else if (resMax < wealthMin) {
        notes.push('《论生克先后分吉凶》：印格财印并透，印先财后（财在时干），后财破印须防晚境受损');
      }
    }
  } else if (kind === '食神') {
    const owlMin = firstIdx(['偏印']);
    const owlMax = lastIdx(['偏印']);
    const wealthMin = firstIdx(WEALTH);
    const wealthMax = lastIdx(WEALTH);
    if (owlMin >= 0 && wealthMin >= 0) {
      if (owlMax < wealthMin) {
        notes.push('《论生克先后分吉凶》：食神格财枭并透，枭先财后，后财可制枭护食');
      } else if (wealthMax < owlMin) {
        notes.push('《论生克先后分吉凶》：食神格财枭并透，财先枭后（枭在时干），后枭夺食较忌');
      }
    }
  } else if (kind === '七杀') {
    const wealthMin = firstIdx(WEALTH);
    const wealthMax = lastIdx(WEALTH);
    const foodMin = firstIdx(['食神']);
    const foodMax = lastIdx(['食神']);
    if (wealthMin >= 0 && foodMin >= 0) {
      if (wealthMax < foodMin) {
        notes.push('《论生克先后分吉凶》：七杀格财食并透，财先食后，先财助杀而后食制杀，先后有情');
      } else if (foodMax < wealthMin) {
        notes.push('《论生克先后分吉凶》：七杀格财食并透，食先财后，后财泄食党杀须加审辨');
      }
    }
  }
  return notes;
}

// 四、《论用神配气候得失》：独立核对四季气候与原局调候用字
export function analyzeClimate(pillars, pattern) {
  const dayGan = pillars[2].gan;
  const dayEl = element(dayGan);
  const monthZhi = pillars[1].zhi;

  const season = '寅卯辰'.includes(monthZhi) ? '春'
    : '巳午未'.includes(monthZhi) ? '夏'
    : '申酉戌'.includes(monthZhi) ? '秋'
    : '冬';

  const findElementPositions = (targetEl) => {
    const hits = [];
    pillars.forEach((p, idx) => {
      if (element(p.gan) === targetEl) hits.push(`${POS_STEM[idx]}${p.gan}`);
      if (element(hideOf(p.zhi)[0]) === targetEl) hits.push(`${POS_BRANCH[idx]}${p.zhi}`);
    });
    return hits;
  };

  let need = '';
  let principle = '';
  let targetEl = '';

  if (season === '冬') {
    targetEl = '火';
    need = '冬月寒冻，须兼看火（丙丁/巳午）暖局调候';
    if (dayEl === '木') {
      principle = '《论用神配气候得失》：冬木逢水，金寒水冻不能生木；身印旺而透火（食伤），既泄身亦调候';
    } else if (dayEl === '金') {
      principle = '《论用神配气候得失》：冬金水冷，伤官带杀见火最秀；若伤官用财而缺火，冻水难生木';
    } else {
      principle = '《论用神配气候得失》：冬令寒凝，以月令用神为主，并参火暖局之有无';
    }
  } else if (season === '夏') {
    targetEl = '水';
    need = '夏月炎燥，须兼看水（壬癸/亥子）润泽调候';
    if (dayEl === '木') {
      principle = '《论用神配气候得失》：夏木火盛，伤官佩印见水润局其秀百倍；食神略逢正印亦取水济火';
    } else if (dayEl === '金') {
      principle = '《论用神配气候得失》：夏金火炎，须水润金济火，再参原局月令用神';
    } else {
      principle = '《论用神配气候得失》：夏令火炎土燥，以月令用神为主，并参水润局之有无';
    }
  } else if (season === '春') {
    if (dayEl === '木') {
      targetEl = '火';
      need = '春木逢火则成“木火通明”（夏木不作此论）';
      principle = '《论用神配气候得失》：春木逢火，木火通明，不利见官；仍以月令用神为主参看';
    } else {
      principle = '《论用神配气候得失》：春令温和，气候不偏寒燥，专重月令用神与相神配合';
    }
  } else {
    if (dayEl === '金') {
      targetEl = '水';
      need = '秋金遇水则成“金水相涵”（冬金不作此论）';
      principle = '《论用神配气候得失》：秋金遇水，金水相涵，见官无碍（透丁官而壬癸不露干尤合调候）';
    } else {
      principle = '《论用神配气候得失》：秋令肃爽，气候不偏寒燥，专重月令用神与相神配合';
    }
  }

  const hits = targetEl ? findElementPositions(targetEl) : [];
  const foundText = !targetEl
    ? '气候中和，无急迫寒燥调候之需'
    : hits.length
      ? `原局见${targetEl}：${hits.join('、')}`
      : `原局明干及地支本气未见${targetEl}，气候偏${season === '冬' ? '寒' : season === '夏' ? '燥' : '未得调候字'}`;

  if (pattern === '伤官格' && dayEl === '金' && '亥子'.includes(monthZhi)) {
    principle = '《论用神配气候得失》：金水伤官见官反为秀气，非官不畏伤，实因冬金水寒、调候为急而权用';
  }

  return { season, need, principle, foundText, hasClimateGod: !targetEl || hits.length > 0 };
}

// 五、《论墓库刑冲之说》：纠偏“财官入库不冲不发”之俗说
export function analyzeTombClash(pillars, pattern, usefulGod) {
  const branches = pillars.map((p) => p.zhi);
  const monthZhi = pillars[1].zhi;
  const notes = [];
  const tombPairs = [['辰', '戌'], ['丑', '未']];

  tombPairs.forEach(([a, b]) => {
    if (!branches.includes(a) || !branches.includes(b)) return;
    const isMonthTomb = monthZhi === a || monthZhi === b;
    const isDayTomb = pillars[2].zhi === a || pillars[2].zhi === b;
    if (isMonthTomb) {
      const dayEl = element(pillars[2].gan);
      const isEarthUseful = (usefulGod && ['正财', '偏财'].includes(usefulGod) && KE[dayEl] === '土')
        || (usefulGod && ['正官', '七杀'].includes(usefulGod) && KE['土'] === dayEl)
        || (usefulGod && ['食神', '伤官'].includes(usefulGod) && SHENG[dayEl] === '土')
        || (usefulGod && RESOURCE.includes(usefulGod) && SHENG['土'] === dayEl);
      if (isEarthUseful) {
        notes.push(`《论墓库刑冲之说》：月令${monthZhi}见${a}${b}相冲，四库本气属土，用神属土则土冲可灵，然终以干头透戊己为清`);
      } else {
        notes.push(`《论墓库刑冲之说》：月令${monthZhi}见${a}${b}相冲，四库本气属土，冲动库土反易累及库中他神，不可误套“逢冲开库必发”之俗说`);
      }
    } else if (isDayTomb) {
      notes.push(`《论墓库刑冲之说》：日支坐${pillars[2].zhi}见${a}${b}相冲，四墓为库根而非“身主入库”，逢冲须审喜忌不可妄求刑冲`);
    } else {
      notes.push(`《论墓库刑冲之说》：原局见${a}${b}四墓相冲，非月令杂气主用时不必妄论冲开财官库`);
    }
  });
  return notes;
}

// 六、《论相神紧要》：识别盘中相神线索并核查“相神是否被合伤”
export function analyzePhaseGod(pattern, usefulGod, stems, reasons) {
  const kind = usefulGod || pattern.replace('格', '');
  const joined = reasons.join('；');
  const candidates = [];

  if (kind === '正官') {
    if (joined.includes('官逢伤而透印')) candidates.push({ role: '护官救应之相', gods: RESOURCE });
    else {
      if (stems.some((s) => WEALTH.includes(s.god))) candidates.push({ role: '生官之相', gods: WEALTH });
      if (stems.some((s) => RESOURCE.includes(s.god))) candidates.push({ role: '护官之相', gods: RESOURCE });
    }
  } else if (WEALTH.includes(kind)) {
    if (stems.some((s) => s.god === '食神')) candidates.push({ role: '生财之相', gods: ['食神'] });
    if (stems.some((s) => s.god === '正官')) candidates.push({ role: '财旺生官之相', gods: ['正官'] });
    if (stems.some((s) => RESOURCE.includes(s.god))) candidates.push({ role: '财格佩印之相', gods: RESOURCE });
  } else if (RESOURCE.includes(kind)) {
    if (stems.some((s) => s.god === '正官' || s.god === '七杀')) candidates.push({ role: '生印之相', gods: ['正官', '七杀'] });
    if (stems.some((s) => s.god === '劫财') && stems.some((s) => WEALTH.includes(s.god))) candidates.push({ role: '护印救应之相', gods: ['劫财'] });
  } else if (kind === '食神') {
    if (stems.some((s) => WEALTH.includes(s.god))) candidates.push({ role: '食神生财/护食之相', gods: WEALTH });
    else if (stems.some((s) => s.god === '七杀')) candidates.push({ role: '食神制杀所对', gods: ['七杀'] });
  } else if (kind === '伤官') {
    if (stems.some((s) => RESOURCE.includes(s.god))) candidates.push({ role: '佩印制伤之相', gods: RESOURCE });
    else if (stems.some((s) => WEALTH.includes(s.god))) candidates.push({ role: '伤官生财之相', gods: WEALTH });
  } else if (kind === '七杀') {
    if (stems.some((s) => s.god === '食神')) candidates.push({ role: '制杀之相', gods: ['食神'] });
    else if (stems.some((s) => RESOURCE.includes(s.god))) candidates.push({ role: '化杀之相', gods: RESOURCE });
  } else if (pattern === '阳刃格') {
    if (stems.some((s) => s.god === '正官' || s.god === '七杀')) candidates.push({ role: '制刃之相', gods: ['正官', '七杀'] });
  }

  const found = [];
  const warnings = [];
  candidates.forEach(({ role, gods }) => {
    const phaseStems = stems.filter((s) => gods.includes(s.god));
    if (!phaseStems.length) return;
    found.push(`${role}：${phaseStems.map((s) => `${s.label}${s.gan}${s.god}`).join('、')}`);
    phaseStems.forEach((ps) => {
      const binders = stems.filter((other) => other.index !== ps.index && HE[ps.gan] === other.gan);
      if (binders.length) {
        warnings.push(`《论相神紧要》：${ps.label}${ps.gan}${ps.god}（${role}）遇${binders.map((b) => b.label + b.gan + b.god).join('、')}相合，须核是否“相神被合伤”`);
      }
    });
  });

  return {
    summary: found.length ? found.join('；') : '原局干头未见明确相神或尚待辨别',
    warnings
  };
}

// 七、《论喜忌干支有别》与《论行运成格变格》：逐层将岁运拆为“运干 / 运支 / 成格变格线索”
export function analyzeLuckDetailed(pillars, reading, periodLayers, selectedDetails) {
  const dayGan = pillars[2].gan;
  const monthZhi = pillars[1].zhi;
  const monthHidden = hideOf(monthZhi);
  const natalBranches = pillars.map((p) => p.zhi);
  const natalStemGans = pillars.filter((_, i) => i !== 2).map((p) => p.gan);
  const accBranches = [...natalBranches];

  return periodLayers.map((layer, idx) => {
    const detail = selectedDetails[idx];
    if (!detail) {
      return {
        label: layer.label,
        ganZhi: layer.ganZhi,
        stemNote: '童限尚未起运，无大运天干',
        branchNote: '流年直接与原局干支对照',
        transformNotes: [],
        headline: layer.headline,
        focus: layer.focus || '',
        links: layer.links || [],
        notes: layer.notes || []
      };
    }

    const { gan, zhi } = detail;
    const god = tenGod(dayGan, gan);
    const stemParts = [`${gan}${god}（天干主动）`];
    if (monthHidden.includes(gan)) {
      stemParts.push(`自月令${monthZhi}透清`);
    }
    const heNatal = pillars.flatMap((p, i) => (HE[gan] === p.gan ? [`${POS_STEM[i]}${p.gan}`] : []));
    if (heNatal.length) stemParts.push(`与${heNatal.join('、')}五合`);

    const branchParts = [`${zhi}藏${hideOf(zhi).map((g) => g + tenGod(dayGan, g)).join('、')}`];
    const dayRoots = roots(dayGan, zhi);
    if (dayRoots.length) branchParts.push(`含日主同气${dayRoots.join('、')}（添根）`);
    if (CLASH[monthZhi] === zhi) branchParts.push(`冲月令提纲${monthZhi}`);
    if (PAIR[monthZhi] === zhi) branchParts.push(`与月令${monthZhi}六合`);

    // 查是否补齐三会方局（《论喜忌干支有别》：专旺之方，其力最大）
    const beforeSet = new Set(accBranches);
    const newSanHui = !beforeSet.has(zhi)
      ? SAN_HUI.filter((g) => g.branches.includes(zhi) && [...g.branches].every((b) => b === zhi || beforeSet.has(b)))
      : [];
    const newSanHe = !beforeSet.has(zhi)
      ? SAN_HE_DETAIL.filter((g) => g.branches.includes(zhi) && [...g.branches].every((b) => b === zhi || beforeSet.has(b)))
      : [];
    if (newSanHui.length) branchParts.push(`补齐${newSanHui.map((g) => g.name).join('、')}（方局之力最重）`);
    if (newSanHe.length) branchParts.push(`补齐${newSanHe.map((g) => g.name).join('、')}`);

    // 《论行运成格变格》线索
    const transformNotes = [];
    if (reading.status === '待核' && reading.pattern === '杂气月' && monthHidden.includes(gan)) {
      transformNotes.push(`成格线索：杂气${monthZhi}月原未透干，此层透出月令所藏${gan}${god}（《论行运成格变格》）`);
    } else if (reading.usefulGod && monthHidden.includes(gan) && god !== reading.usefulGod && !['比肩', '劫财'].includes(god) && !natalStemGans.includes(gan)) {
      transformNotes.push(`变格线索：原局取${reading.pattern}，此层透出月令另一藏干${gan}${god}，须核是否变格及原局有无制护`);
    }
    if (newSanHe.some((g) => g.branches.includes(monthZhi)) || newSanHui.some((g) => g.branches.includes(monthZhi))) {
      const formed = [...newSanHui, ...newSanHe].filter((g) => g.branches.includes(monthZhi)).map((g) => g.name).join('、');
      transformNotes.push(`成格/变格线索：此支会同月令${monthZhi}成${formed}，须核月令气势是否转化`);
    }
    if (CLASH[monthZhi] === zhi) {
      transformNotes.push(`提纲受冲：${zhi}冲月令${monthZhi}，须核原局与岁运有无会合解冲`);
    }

    accBranches.push(zhi);

    return {
      label: layer.label,
      ganZhi: layer.ganZhi,
      stemNote: stemParts.join('，'),
      branchNote: branchParts.join('，'),
      transformNotes,
      headline: layer.headline,
      focus: layer.focus || '',
      links: layer.links || [],
      notes: layer.notes || []
    };
  });
}
