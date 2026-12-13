// 《子平真诠》高阶辨析模块：
// 1. 《论用神因成得败、因败得成》三层连锁推演
// 2. 《论用神格局高低》有力/无力、有情/无情客观核对
// 3. 《论四吉神能破格》《论四凶神能成格》《论阴阳生死》辨伪
// 4. 《论杂格》《论杂格取运》一行得气、化气与从格线索
// 5. 《论宫分用神配六亲》《论妻子》宫位、用神与阳干长生查验
import { CLASH, HE, completeGroups, element, hideOf, roots, tenGod } from './branches.js';

const WEALTH = ['正财', '偏财'];
const RESOURCE = ['正印', '偏印'];
const PEER = ['比肩', '劫财'];
const OUTPUT = ['食神', '伤官'];
const OFFICER = ['正官', '七杀'];
const KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const SOURCE = { 木: '水', 火: '木', 土: '火', 金: '土', 水: '金' };
const killerOf = (el) => Object.keys(KE).find((k) => KE[k] === el);
const POS_STEM = ['年干', '月干', '日干', '时干'];
const POS_BRANCH = ['年支', '月支', '日支', '时支'];

// 阴干传统十二长生表中的“长生”支（《论阴阳生死》辨伪用）
const YIN_BIRTH_BRANCH = { 乙: '午', 丁: '酉', 己: '酉', 辛: '子', 癸: '卯' };

// 阳干顺行十二长生起点（《论妻子》“用阳不用阴”子息宫位查验用）
const YANG_OFFICER_OF_DAY = { 甲: '庚', 乙: '庚', 丙: '壬', 丁: '壬', 戊: '甲', 己: '甲', 庚: '丙', 辛: '丙', 壬: '戊', 癸: '戊' };
const YANG_BIRTH_IDX = { 甲: 11, 丙: 2, 戊: 2, 庚: 5, 壬: 8 }; // 亥(11), 寅(2), 寅(2), 巳(5), 申(8)
const BRANCH_ORDER = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const LIFE_STAGES = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];

// 五行专旺（一行得气/一方秀气）定义
const MONO_SPECS = {
  木: { name: '曲直格（木方秀气）', seasons: '寅卯辰', groups: ['亥卯未', '寅卯辰'] },
  火: { name: '炎上格（火方秀气）', seasons: '巳午未', groups: ['寅午戌', '巳午未'] },
  土: { name: '稼穑格（土气专旺）', seasons: '辰戌丑未', groups: [] },
  金: { name: '从革格（金方秀气）', seasons: '申酉戌', groups: ['巳酉丑', '申酉戌'] },
  水: { name: '润下格（水方秀气）', seasons: '亥子丑', groups: ['申子辰', '亥子丑'] }
};

// 天干五合化气定义（《论杂格》从化取格）
const HUA_SPECS = {
  甲己: { target: '土', name: '甲己化土格', seasons: '辰戌丑未巳午' },
  己甲: { target: '土', name: '甲己化土格', seasons: '辰戌丑未巳午' },
  乙庚: { target: '金', name: '乙庚化金格', seasons: '申酉戌丑' },
  庚乙: { target: '金', name: '乙庚化金格', seasons: '申酉戌丑' },
  丙辛: { target: '水', name: '丙辛化水格', seasons: '亥子丑申' },
  辛丙: { target: '水', name: '丙辛化水格', seasons: '亥子丑申' },
  丁壬: { target: '木', name: '丁壬化木格', seasons: '寅卯辰亥未' },
  壬丁: { target: '木', name: '丁壬化木格', seasons: '寅卯辰亥未' },
  戊癸: { target: '火', name: '戊癸化火格', seasons: '巳午未寅戌' },
  癸戊: { target: '火', name: '戊癸化火格', seasons: '巳午未寅戌' }
};

function hasRoot(gan, branches) {
  return branches.some((zhi) => roots(gan, zhi).length > 0);
}

function ofGods(stems, names) {
  return stems.filter((s) => names.includes(s.god));
}

function apart(left, right) {
  if (!left.length || !right.length) return false;
  let nearest = 99;
  left.forEach((a) => right.forEach((b) => { nearest = Math.min(nearest, Math.abs(a.index - b.index)); }));
  return nearest >= 2;
}

function yangStage(yangGan, zhi) {
  const start = YANG_BIRTH_IDX[yangGan];
  const idx = BRANCH_ORDER.indexOf(zhi);
  if (start == null || idx < 0) return '';
  return LIFE_STAGES[(idx - start + 12) % 12];
}

// 一、《论用神因成得败、因败得成》：识别三层连锁成败反转
export function analyzeReversal(pillars, reading) {
  if (pillars.length < 4) return [];
  const items = [];
  const dayGan = pillars[2].gan;
  const dayEl = element(dayGan);
  const branches = pillars.map((p) => p.zhi);
  const stems = reading.evidence?.stems || [];
  const groups = reading.evidence?.groups || [];
  const kind = reading.usefulGod || reading.pattern.replace('格', '');

  const wealthStems = ofGods(stems, WEALTH);
  const sealStems = ofGods(stems, RESOURCE);
  const officerStems = ofGods(stems, ['正官']);
  const killStems = ofGods(stems, ['七杀']);
  const foodStems = ofGods(stems, ['食神']);
  const hurtStems = ofGods(stems, ['伤官']);
  const owlStems = ofGods(stems, ['偏印']);

  // 检查地支是否形成财局（完整三合/三会或双支半合本气属财）
  const wealthEl = KE[dayEl];
  const hasWealthBranchGroup = groups.some((g) => element(hideOf(g.branches[1])[0]) === wealthEl)
    || (wealthEl === '木' && branches.includes('卯') && (branches.includes('未') || branches.includes('亥')))
    || (wealthEl === '火' && branches.includes('午') && (branches.includes('寅') || branches.includes('戌')))
    || (wealthEl === '金' && branches.includes('酉') && (branches.includes('巳') || branches.includes('丑')))
    || (wealthEl === '水' && branches.includes('子') && (branches.includes('申') || branches.includes('辰')));

  // 【因成得败 1】原著例：化伤为财本成，却兼见七杀而以财党杀（如辛生亥月透丁，卯未会财党杀）
  const monthMainGod = tenGod(dayGan, hideOf(pillars[1].zhi)[0]);
  const isOutputMonth = kind === '伤官' || kind === '食神'
    || (reading.pattern === '月令会支' && ['伤官', '食神'].includes(monthMainGod));
  if (isOutputMonth && killStems.length && (wealthStems.length || hasWealthBranchGroup)) {
    const outName = ['伤官', '食神'].includes(kind) ? kind : monthMainGod;
    items.push({
      type: 'cheng_to_bai',
      tag: '因成得败',
      text: `${outName}月见七杀，又见${wealthStems.length ? '透财' : '地支财局'}，本似化${outName}生财成格，却反以财星党杀（《论用神因成得败因败得成》）`
    });
  }

  // 【因成得败 2】原著例：印格带财本可损印，复逢七杀成“煞印忌财”（如癸生申月带财逢杀）
  if (RESOURCE.includes(kind) && killStems.length && wealthStems.length) {
    items.push({
      type: 'cheng_to_bai',
      tag: '因成得败',
      text: '印格既见财星、复透七杀，原印用七杀最忌财乡，财星坏印兼党杀，属“煞印忌财”之因成得败（《论用神因成得败因败得成》）'
    });
  }

  // 【因成得败 3】官逢伤透印本已成救应，却又见财星紧贴克印或他干合伤印星
  if (kind === '正官' && hurtStems.length && sealStems.length) {
    const sealBound = sealStems.some((s) => stems.some((o) => o.index !== s.index && HE[s.gan] === o.gan));
    const wealthAdjacent = wealthStems.length && !apart(wealthStems, sealStems);
    if (wealthAdjacent || sealBound) {
      items.push({
        type: 'cheng_to_bai',
        tag: '因成得败',
        text: `正官逢伤透印本可护官，偏又见${wealthAdjacent ? '财星紧贴克印' : '印星遇他干五合'}，护官相神受损，须防因成得败`
      });
    }
  }

  // 【因败得成 1】原著例：官印逢伤本败，年时两隔而中阻印星，伤不越印克官反泄秀（如辛生戊戌，年丙时壬）
  if ((kind === '正官' || RESOURCE.includes(kind)) && officerStems.length && hurtStems.length && sealStems.length) {
    const monthStem = stems.find((s) => s.index === 1);
    const endsMatch = (
      (pillars[0].gan && tenGod(dayGan, pillars[0].gan) === '正官' && tenGod(dayGan, pillars[3].gan) === '伤官')
      || (pillars[0].gan && tenGod(dayGan, pillars[0].gan) === '伤官' && tenGod(dayGan, pillars[3].gan) === '正官')
    );
    if (endsMatch && monthStem && RESOURCE.includes(monthStem.god)) {
      items.push({
        type: 'bai_to_cheng',
        tag: '因败得成',
        text: `官伤分居年、时两端，中隔月干${monthStem.gan}${monthStem.god}阻挡，伤官难越印克官而反可泄秀，合《论用神因成得败因败得成》之“因败得成”`
      });
    }
  }

  // 【因败得成 2】原著例：官杀混杂或煞刃逢食本败，而食神/伤官/劫财合去一星反得局清（如庚生酉月年丙月丁时壬合官留杀）
  if (officerStems.length && killStems.length) {
    const officerBinders = stems.filter((s) => officerStems.some((o) => o.index !== s.index && HE[o.gan] === s.gan));
    const killBinders = stems.filter((s) => killStems.some((k) => k.index !== s.index && HE[k.gan] === s.gan));
    if (officerBinders.length && !killBinders.length) {
      const b = officerBinders[0];
      items.push({
        type: 'bai_to_cheng',
        tag: '因败得成',
        text: `原局官杀并透本为混杂，另见${b.label}${b.gan}${b.god}与正官相合（合官留杀），官杀不杂反得局清，合“因败得成”之例`
      });
    } else if (killBinders.length && !officerBinders.length) {
      const b = killBinders[0];
      items.push({
        type: 'bai_to_cheng',
        tag: '因败得成',
        text: `原局官杀并透本为混杂，另见${b.label}${b.gan}${b.god}与七杀相合（合杀留官），去杂留清，合“因败得成”之例`
      });
    }
  }

  // 【因败得成 3】七杀食神制杀遇偏印夺食本败，又透财星（且财在枭后或有根）去印存食
  if (kind === '七杀' && foodStems.length && owlStems.length && wealthStems.length) {
    const owlIdx = Math.min(...owlStems.map((s) => s.index));
    const wealthAfter = wealthStems.some((s) => s.index > owlIdx);
    items.push({
      type: 'bai_to_cheng',
      tag: '因败得成',
      text: `杀格食制遇偏印夺食本败，另透财星${wealthAfter ? '居于偏印之后，可查去印存食' : '并见，须核能否去印存食而不反党杀'}`
    });
  }

  return items;
}

// 二、《论用神格局高低》：按“有力/无力”与“有情/无情”客观拆解盘面证据（不打分、不妄断贵贱）
export function analyzeQuality(pillars, reading) {
  const branches = pillars.map((p) => p.zhi);
  const stems = reading.evidence?.stems || [];
  const usefulGod = reading.usefulGod;
  const powerEvidence = [];
  const affectionEvidence = [];

  // 1. 有力与无力：核查用神透出/根气、月令是否受冲、以及所有相神天干是否有地支根气
  let powerScore = 0; // 仅用于内部划分“有力 / 力偏轻 / 待核”，不对外显示分数
  if (!usefulGod) {
    powerEvidence.push('月令用神主次尚未单一确定，力量须随主格定后再核');
  } else {
    const usefulStems = stems.filter((s) => s.god === usefulGod);
    if (usefulStems.length) {
      const rootedUseful = usefulStems.filter((s) => hasRoot(s.gan, branches));
      if (rootedUseful.length) {
        powerScore += 1;
        powerEvidence.push(`用神${usefulStems.map((s) => s.label + s.gan).join('、')}透干且地支有根`);
      } else {
        powerScore -= 1;
        powerEvidence.push(`用神${usefulStems.map((s) => s.label + s.gan).join('、')}透出但四支根气偏浅`);
      }
    } else if (reading.pattern === '阳刃格') {
      powerEvidence.push('月令阳刃本气当令，关键在制刃官杀有无根气');
    } else {
      powerEvidence.push(`用神${usefulGod}居于月令未透干，力潜于支`);
    }

    if (reading.conflict) {
      if (['direct', 'competing'].includes(reading.conflict.type)) {
        powerScore -= 2;
        powerEvidence.push(`月令提纲逢冲（${reading.conflict.text.replace(/。$/, '')}），用神根基受损`);
      } else {
        powerEvidence.push('提纲虽遇冲而另有合/刑牵制，根基轻重待核');
      }
    }

    // 核查相神根气（依据 reading.subPattern 或 phaseGod 候选）
    const phaseGods = detectPhaseGodNames(reading);
    if (phaseGods.length) {
      const phaseStems = stems.filter((s) => phaseGods.includes(s.god));
      if (phaseStems.length) {
        const rootedPhase = phaseStems.filter((s) => hasRoot(s.gan, branches));
        const unrootedPhase = phaseStems.filter((s) => !hasRoot(s.gan, branches));
        if (rootedPhase.length) {
          powerScore += 1;
          powerEvidence.push(`相神${rootedPhase.map((s) => `${s.label}${s.gan}${s.god}`).join('、')}在地支有根（有力）`);
        }
        if (unrootedPhase.length) {
          powerScore -= 1;
          powerEvidence.push(`相神${unrootedPhase.map((s) => `${s.label}${s.gan}${s.god}`).join('、')}地支无根虚浮（力轻）`);
        }
      }
    }
  }

  // 2. 有情与无情：核查配合顺逆、相神是否被合伤、紧贴交战、隔位救应与调候
  let affectionPos = 0;
  let affectionNeg = 0;
  const reasonsJoined = (reading.reasons || []).join('；');

  if (reading.status === '成格') {
    affectionPos += 1;
    affectionEvidence.push('原局用神与相神配置顺遂，成格条件基本齐备');
  }
  if ((reading.purityNotes || []).some((n) => n.includes('两相得'))) {
    affectionPos += 1;
    affectionEvidence.push('兼透诸干互用而“两相得”');
  }
  if ((reading.purityNotes || []).some((n) => n.includes('两不相谋'))) {
    affectionNeg += 1;
    affectionEvidence.push('兼透诸干“两不相谋”，须核位置与制化');
  }
  if (reasonsJoined.includes('财印相隔') || (reading.path || '').includes('财印相隔') || (reading.path || '').includes('分在年、时两端')) {
    affectionPos += 1;
    affectionEvidence.push('易相碍之神分居隔位，两不相妨（有情）');
  }
  if (reasonsJoined.includes('财印相碍') || (reading.path || '').includes('位置紧贴')) {
    affectionNeg += 1;
    affectionEvidence.push('财印紧贴相克，配置有碍（偏无情）');
  }
  if ((reading.phaseGod?.warnings || []).length) {
    affectionNeg += 2;
    affectionEvidence.push('相神遇他干五合，须防相神被合伤而转无情');
  }
  if (reading.status === '有破') {
    affectionNeg += 2;
    affectionEvidence.push('原局存在破格因素且未见成局救应');
  } else if (reading.status === '未纯') {
    affectionEvidence.push('格局成败兼见或有救应，情之纯驳须结合力量细核');
  }
  if (reading.climate && (reading.climate.season === '冬' || reading.climate.season === '夏')) {
    if (reading.climate.hasClimateGod) {
      affectionPos += 1;
      affectionEvidence.push(`${reading.climate.season}令得调候五行，气候有情`);
    } else {
      affectionNeg += 1;
      affectionEvidence.push(`${reading.climate.season}令明干及支本气未见调候五行，气候偏枯`);
    }
  }
  if (!affectionEvidence.length) {
    affectionEvidence.push('原局清浊、隔贴与救应情意尚待结合全盘细核');
  }

  const powerLabel = !usefulGod || pillars.length < 4
    ? '待核'
    : powerScore >= 2 ? '有力'
    : powerScore <= -1 ? '力偏轻'
    : '力量待核';

  const affectionLabel = pillars.length < 4
    ? '待核'
    : affectionNeg >= 2 ? '情有碍'
    : affectionPos >= 1 && affectionNeg === 0 ? '有情'
    : '情意待核';

  return {
    powerLabel,
    powerEvidence,
    affectionLabel,
    affectionEvidence,
    summary: `有力维度：${powerLabel}；有情维度：${affectionLabel}`
  };
}

function detectPhaseGodNames(reading) {
  const kind = reading.usefulGod || reading.pattern.replace('格', '');
  if (reading.subPattern?.id === 'yin_use_cai') return WEALTH;
  if (reading.subPattern?.id === 'sha_quguan') return ['伤官'];
  if (reading.subPattern?.id === 'shi_summer') return RESOURCE;
  if (reading.pattern === '阳刃格') return OFFICER;
  if (kind === '正官') return [...WEALTH, ...RESOURCE];
  if (WEALTH.includes(kind)) return ['正官', '食神', ...RESOURCE];
  if (RESOURCE.includes(kind)) return [...OFFICER, '劫财'];
  if (kind === '食神') return [...WEALTH, '七杀'];
  if (kind === '伤官') return [...RESOURCE, ...WEALTH];
  if (kind === '七杀') return ['食神', ...RESOURCE];
  return [];
}

// 三、《论四吉神能破格》《论四凶神能成格》与《论阴阳生死》辨伪
export function analyzeGodShift(pillars, reading) {
  const stems = reading.evidence?.stems || [];
  const branches = pillars.map((p) => p.zhi);
  const kind = reading.usefulGod || reading.pattern.replace('格', '');
  const dayGan = pillars[2].gan;
  const monthZhi = pillars[1].zhi;

  const has = (list) => stems.some((s) => list.includes(s.god));
  const jiBreaks = []; // 四吉神破格
  const xiongMakes = []; // 四凶神成格

  // —— 四吉神能破格（财、官、印、食）——
  if (RESOURCE.includes(kind) && has(WEALTH) && ofGods(stems, WEALTH).some((s) => hasRoot(s.gan, branches))) {
    jiBreaks.push('《论四吉神能破格》：印格逢有根之财，正偏财虽属吉神，于此反成“印用财破”');
  }
  if (kind === '食神' && has(['七杀']) && has(WEALTH)) {
    jiBreaks.push('《论四吉神能破格》：食神带杀而透财，财虽吉神，于此泄食党杀为害（财能破格）');
  }
  if (kind === '七杀' && has(RESOURCE) && has(WEALTH) && !has(['食神'])) {
    jiBreaks.push('《论四吉神能破格》：杀用印化而透财，财坏印星又资七杀（财能破格）');
  }
  if ((kind === '伤官' && has(['正官']) && !has(RESOURCE))
    || (RESOURCE.includes(kind) && has(OUTPUT) && has(['正官']) && !has(['七杀']))
    || (element(dayGan) === '木' && '寅卯辰'.includes(monthZhi) && has(OUTPUT) && has(['正官']))) {
    jiBreaks.push('《论四吉神能破格》：正官虽属吉神，于伤官见官、春木火旺或印用食伤之局反易破格（官能破格）');
  }
  if (kind === '七杀' && has(['食神']) && has(RESOURCE) && reading.subPattern?.id !== 'sha_food_seal') {
    jiBreaks.push('《论四吉神能破格》：杀逢食制而透印，印星虽吉却易克食护杀（印能破格）');
  }
  if ((WEALTH.includes(kind) && has(['正官']) && has(['食神']))
    || (kind === '正官' && has(['食神']) && !has(RESOURCE))) {
    jiBreaks.push('《论四吉神能破格》：财旺生官或正官格露食神，食神虽吉却易混碍官星（食能破格）');
  }

  // —— 四凶神能成格（杀、伤、枭、刃）——
  if (RESOURCE.includes(kind) && has(['七杀']) && !has(WEALTH)) {
    xiongMakes.push('《论四凶神能成格》：印绶透七杀生印，七杀虽凶而能助印成格（煞能成格）');
  }
  if (reading.subPattern?.id === 'cai_shangguan') {
    xiongMakes.push('《论四凶神能成格》：财逢比劫而见一位伤官，若财轻比重，伤官可化劫生财');
  }
  if ((kind === '食神' && has(['七杀']) && has(['偏印']))
    || (kind === '正官' && has(['偏印']) && !has(['食神']))) {
    xiongMakes.push('《论四凶神能成格》：偏印（枭）虽列四凶，于正官护官或弃食就杀时反可成用（官不忌枭 / 灵枭得用）');
  }
  if (reading.pattern === '阳刃格' && has(OFFICER) && !has(['伤官'])) {
    xiongMakes.push('《论四凶神能成格》：月令阳刃配官杀制伏，施之得宜反成大局（煞不忌刃 / 刃能成格）');
  } else if (reading.pattern !== '阳刃格' && reading.strength?.verdict === '偏弱'
    && ['正官', '七杀', ...WEALTH].includes(kind)
    && roots(dayGan, pillars[2].zhi).length > 0 && hideOf(pillars[2].zhi)[0] === dayGan) {
    xiongMakes.push('《论四凶神能成格》：日主偏弱而日支坐同气强根帮身，反可助任财官');
  }

  // —— 《论阴阳生死》辨伪提示 ——
  let yinYangNote = '';
  const pseudoBirth = YIN_BIRTH_BRANCH[dayGan];
  if (pseudoBirth && branches.includes(pseudoBirth)) {
    const hits = branches.flatMap((z, i) => (z === pseudoBirth ? [`${POS_BRANCH[i]}${z}`] : []));
    yinYangNote = `《论阴阳生死》：日主${dayGan}为阴干，${hits.join('、')}在十二长生表中作“长生”（阳顺阴逆、以气机发泄进退论），但${pseudoBirth}支不藏${element(dayGan)}，核对日主根气时不作实根论。`;
  }

  return { jiBreaks, xiongMakes, yinYangNote };
}

// 四、《论杂格》与《附论杂格取运》：严守“月令无用、干头无官煞、财根不深”的准入门槛
export function analyzeSpecialPattern(pillars, reading) {
  if (pillars.length < 4) return null;
  const dayGan = pillars[2].gan;
  const dayEl = element(dayGan);
  const monthZhi = pillars[1].zhi;
  const branches = pillars.map((p) => p.zhi);
  const stems = reading.evidence?.stems || [];
  const groups = completeGroups(branches);

  const hasOfficer = stems.some((s) => OFFICER.includes(s.god));
  const wealthStems = ofGods(stems, WEALTH);
  const wealthRooted = wealthStems.some((s) => hasRoot(s.gan, branches));
  const blockedByOfficial = hasOfficer || wealthStems.length >= 2 || (wealthStems.length > 0 && wealthRooted);

  // 1. 一行得气 / 一方秀气（专旺五格：须月令与日主同类，无官杀，无强财，且全支成方/成局或全土）
  const mono = MONO_SPECS[dayEl];
  if (mono && !blockedByOfficial && mono.seasons.includes(monthZhi)) {
    const hasMonoGroup = dayEl === '土'
      ? branches.filter((z) => '辰戌丑未'.includes(z)).length >= 3
      : groups.some((g) => mono.groups.includes(g.branches));
    const stemsPure = stems.every((s) => {
      const el = element(s.gan);
      return el === dayEl || el === SOURCE[dayEl] || el === SHENG[dayEl];
    });
    if (hasMonoGroup && stemsPure) {
      return {
        kind: 'mono',
        id: 'special_mono',
        label: mono.name,
        targetElement: dayEl,
        chapter: '论杂格取运',
        reason: `《论杂格》：日主${dayGan}${dayEl}生于${monthZhi}月，地支成${dayEl}气专旺之势且干头无官杀破格，符合“五行一方秀气”线索；喜印绶比劫与食伤泄秀，忌官杀逆旺。`
      };
    }
  }

  // 2. 从化取格（化气五格：须日干与月干或时干五合，化神得时乘令，且干头无克化神之官杀）
  const adjacentNeighbors = [pillars[1], pillars[3]].filter(Boolean);
  for (const neighbor of adjacentNeighbors) {
    if (HE[dayGan] !== neighbor.gan) continue;
    const spec = HUA_SPECS[dayGan + neighbor.gan];
    if (!spec || !spec.seasons.includes(monthZhi)) continue;
    const targetEl = spec.target;
    const blockerEl = killerOf(targetEl);
    const hasBlocker = stems.some((s) => element(s.gan) === blockerEl);
    const branchSupport = branches.filter((z) => element(hideOf(z)[0]) === targetEl).length >= 2
      || groups.some((g) => element(hideOf(g.branches[1])[0]) === targetEl);
    if (!hasBlocker && branchSupport) {
      return {
        kind: 'hua',
        id: 'special_hua',
        label: spec.name,
        targetElement: targetEl,
        chapter: '论杂格取运',
        reason: `《论杂格》：日干${dayGan}与邻干${neighbor.gan}五合，化神${targetEl}得${monthZhi}月之气且地支助化、干头无${blockerEl}克损，具备“从化取格”线索（仍须核真化与假化）；运喜所化之${targetEl}及生${targetEl}之${SOURCE[targetEl]}，忌${blockerEl}官杀。`
      };
    }
  }

  // 3. 弃命从格候选线索（仅当日主全无同气藏根、无明印及本气印，且满盘干支气势偏聚于财或官杀或食伤时提示，不武断判从）
  const noSelfRoot = reading.strength?.places?.length === 0;
  const noSupport = !stems.some((s) => [...RESOURCE, ...PEER].includes(s.god))
    && !branches.some((z) => RESOURCE.includes(tenGod(dayGan, hideOf(z)[0])));
  if (noSelfRoot && noSupport) {
    const allMainGods = [
      ...stems.map((s) => s.god),
      ...branches.map((z) => tenGod(dayGan, hideOf(z)[0]))
    ];
    const wealthCount = allMainGods.filter((g) => WEALTH.includes(g)).length;
    const killCount = allMainGods.filter((g) => OFFICER.includes(g)).length;
    const outputCount = allMainGods.filter((g) => OUTPUT.includes(g)).length;
    if (wealthCount >= 5 && !allMainGods.some((g) => PEER.includes(g) || RESOURCE.includes(g))) {
      return {
        kind: 'cong',
        id: 'special_cong_cai',
        label: '从财格线索（待核）',
        targetElement: KE[dayEl],
        chapter: '论杂格取运',
        reason: '《论杂格》：日主四支全无同气藏根且无印比扶助，满盘财气偏旺，具备从财线索；按本站约定不自动判从，须结合原局是否暗藏余气根及行运顺逆复核。'
      };
    }
    if (killCount >= 5 && !allMainGods.some((g) => OUTPUT.includes(g))) {
      return {
        kind: 'cong',
        id: 'special_cong_sha',
        label: '从官杀线索（待核）',
        targetElement: killerOf(dayEl),
        chapter: '论杂格取运',
        reason: '《论杂格》：日主四支全无同气藏根且无印比、无食伤抗杀，满盘官杀偏旺，具备从杀线索；须严格复核支中余气根与行运顺逆。'
      };
    }
    if (outputCount >= 5 && !allMainGods.some((g) => OFFICER.includes(g))) {
      return {
        kind: 'cong',
        id: 'special_cong_er',
        label: '从儿格线索（待核）',
        targetElement: SHENG[dayEl],
        chapter: '论杂格取运',
        reason: '《论杂格》：日主全无根印，满盘食伤偏旺且不见官杀，具备从儿（食伤顺泄）线索；须核有无财星承泄与行运顺逆。'
      };
    }
  }

  return null;
}

// 《附论杂格取运》：对命中杂格线索的盘，逐层核对岁运干支是否顺势或犯逆
export function evaluateSpecialLuck(specialPattern, detail, label) {
  if (!specialPattern || !detail) return [];
  const target = specialPattern.targetElement;
  if (!target) return [];
  const sourceEl = SOURCE[target];
  const childEl = SHENG[target];
  const wealthEl = KE[target];
  const killerEl = killerOf(target);

  const matches = [];
  const checkEl = (el, roleText) => {
    if (specialPattern.kind === 'mono') {
      if (el === killerEl) return `${roleText}属${el}（克旺神）：《论杂格》一方秀气最忌官杀逆旺，须重点核对`;
      if (el === target || el === sourceEl) return `${roleText}属${el}：顺旺神与印比之乡，合《论杂格》“运喜印绶比劫”`;
      if (el === childEl || el === wealthEl) return `${roleText}属${el}：财食泄秀顺气，合“财食亦吉”`;
    } else if (specialPattern.kind === 'hua') {
      if (el === killerEl) return `${roleText}属${el}（克化神${target}）：《论杂格》从化取格不利官杀克损化神`;
      if (el === target || el === sourceEl) return `${roleText}属${el}：助化神${target}及其印绶，合《论杂格》顺化取运`;
      if (el === childEl || el === wealthEl) return `${roleText}属${el}：财伤泄秀亦可，仍须核真化深浅`;
    } else if (specialPattern.kind === 'cong') {
      if (el === target || el === sourceEl) return `${roleText}属${el}：顺偏旺气势，合《论杂格取运》顺势之理`;
      if (el === killerEl) return `${roleText}属${el}：逆旺神气势，若作从格论则忌逆势冲犯，须核原局正从`;
    }
    return '';
  };

  const ganEl = element(detail.gan);
  const zhiEl = element(hideOf(detail.zhi)[0]);
  const ganNote = checkEl(ganEl, `${label}干${detail.gan}`);
  if (ganNote) matches.push(ganNote);
  if (zhiEl !== ganEl) {
    const zhiNote = checkEl(zhiEl, `${label}支${detail.zhi}本气`);
    if (zhiNote) matches.push(zhiNote);
  }
  return matches;
}

// 五、《论宫分用神配六亲》《论妻子》：宫分、用神喜忌与阳干长生查验（不输出宿命断语）
export function analyzeKinship(pillars, reading) {
  const dayGan = pillars[2].gan;
  const stems = reading.evidence?.stems || [];
  const branches = pillars.map((p) => p.zhi);
  const kind = reading.usefulGod || reading.pattern.replace('格', '');

  // 1. 干头已见六亲星（依《论宫分用神配六亲》原文配法）
  const starMap = [
    { role: '母星（正印）', gods: ['正印'] },
    { role: '父星（偏财）', gods: ['偏财'] },
    { role: '妻星（正财）', gods: ['正财'] },
    { role: '子息星（官杀）', gods: OFFICER },
    { role: '兄弟（比肩）', gods: ['比肩'] }
  ];
  const visibleStars = starMap.map(({ role, gods }) => {
    const hits = stems.filter((s) => gods.includes(s.god)).map((s) => `${s.label}${s.gan}`);
    return `${role}：${hits.length ? hits.join('、') : '干头未透'}`;
  });

  // 2. 日支（夫妻宫）与月令格局喜忌互参（《论妻子》核心四例）
  const dayZhi = pillars[2].zhi;
  const dayZhiMain = hideOf(dayZhi)[0];
  const dayZhiGod = tenGod(dayGan, dayZhiMain);
  const spouseNotes = [];
  spouseNotes.push(`日支${dayZhi}（夫妻宫）本气为${dayZhiMain}${dayZhiGod}`);

  if (WEALTH.includes(dayZhiGod) && RESOURCE.includes(kind)) {
    spouseNotes.push('《论妻子》：妻宫坐财而印格逢之，不可执“坐财必吉”，须防财星克印相碍');
  } else if (dayZhiGod === '正官' && kind === '伤官') {
    spouseNotes.push('《论妻子》：妻宫坐官而伤官格逢之，须核印星制伤护官，不可执“坐官必吉”');
  } else if (dayZhiGod === '伤官' && (WEALTH.includes(kind) || kind === '七杀')) {
    spouseNotes.push(`《论妻子》：妻宫坐伤官，然${kind}格逢之反可${kind === '七杀' ? '制杀' : '生财'}，不可执“坐伤必凶”`);
  } else if (PEER.includes(dayZhiGod) && reading.strength?.verdict === '偏弱' && ['正官', '七杀', ...WEALTH, ...OUTPUT].includes(kind)) {
    spouseNotes.push('《论妻子》：日支坐同类帮身，日主偏弱时全凭坐下帮扶任格，反为助力');
  } else if (WEALTH.includes(dayZhiGod) || dayZhiGod === '正官') {
    spouseNotes.push('日支坐财官，仍须与月令用神喜忌并参，不可单凭宫位论得失');
  }

  const dayClash = branches.flatMap((z, i) => (i !== 2 && CLASH[dayZhi] === z ? [`${POS_BRANCH[i]}${z}`] : []));
  if (dayClash.length) {
    spouseNotes.push(`日支${dayZhi}与${dayClash.join('、')}相冲（《论妻子》提示坐下刑冲须加核对）`);
  }

  const hasZhengCai = stems.some((s) => s.god === '正财');
  const hasPianCai = stems.some((s) => s.god === '偏财');
  if (hasZhengCai && hasPianCai) {
    spouseNotes.push('干头正财、偏财并透（《论妻子》提示“妻星两透，偏正杂出”须结合格局喜忌审辨）');
  }

  // 3. 时柱（子女宫）与阳干长生宫位查验（《论妻子》“先看时支，用阳不用阴，次配时干”）
  const childNotes = [];
  if (pillars.length < 4) {
    childNotes.push('时辰不详，暂不核时柱（子女宫）与子星长生宫位');
  } else {
    const hourGan = pillars[3].gan;
    const hourZhi = pillars[3].zhi;
    const hourGod = tenGod(dayGan, hourGan);
    const yangChildStem = YANG_OFFICER_OF_DAY[dayGan];
    const stage = yangStage(yangChildStem, hourZhi);
    childNotes.push(`按《论妻子》“用阳不用阴”法：${dayGan}日以阳干${yangChildStem}（克日之阳干）查时支${hourZhi}，处【${stage}】位`);
    const hourUseful = (
      (WEALTH.includes(kind) && ['食神', '正官'].includes(hourGod))
      || (kind === '正官' && [...WEALTH, ...RESOURCE].includes(hourGod))
      || (RESOURCE.includes(kind) && [...OFFICER, '劫财'].includes(hourGod))
      || (kind === '七杀' && ['食神', ...RESOURCE].includes(hourGod))
      || (kind === '伤官' && [...RESOURCE, ...WEALTH].includes(hourGod))
      || (kind === '食神' && WEALTH.includes(hourGod))
    );
    childNotes.push(
      hourUseful
        ? `时干${hourGan}${hourGod}于${reading.pattern}属相助之字，合《论妻子》“时干有用”线索（仍须合全盘根气与喜忌同看）`
        : `时干为${hourGan}${hourGod}，须结合${reading.pattern}喜忌核对是否助格或碍格`
    );
  }

  return {
    palaces: '年柱祖上 · 月柱提纲父母 · 日支夫妻宫 · 时柱子女宫（《论宫分用神配六亲》）',
    visibleStars,
    spouseNotes,
    childNotes
  };
}
