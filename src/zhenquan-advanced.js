// 《子平真诠》高阶辨析模块：
// 1. 《论用神因成得败、因败得成》三层连锁推演
// 2. 《论用神格局高低》有力/无力、有情/无情客观核对
// 3. 《论四吉神能破格》《论四凶神能成格》《论阴阳生死》辨伪
// 4. 《论杂格》一方秀气、从化、弃命从财与弃命从煞
// 5. 《论宫分用神配六亲》《论妻子》宫位、用神与阳干长生查验
import { CLASH, HE, binderOf, element, hideOf, isFormation, knownPillars, roots, tenGod } from './branches.js';

const WEALTH = ['正财', '偏财'];
const RESOURCE = ['正印', '偏印'];
const PEER = ['比肩', '劫财'];
const OUTPUT = ['食神', '伤官'];
const OFFICER = ['正官', '七杀'];
const KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const killerOf = (el) => Object.keys(KE).find((k) => KE[k] === el);
const POS_BRANCH = ['年支', '月支', '日支', '时支'];

// 阴干传统十二长生表中的“长生”支（《论阴阳生死》辨伪用）
const YIN_BIRTH_BRANCH = { 乙: '午', 丁: '酉', 己: '酉', 辛: '子', 癸: '卯' };

// 阳干顺行十二长生起点（《论妻子》“用阳不用阴”子息宫位查验用）
const YANG_OFFICER_OF_DAY = { 甲: '庚', 乙: '庚', 丙: '壬', 丁: '壬', 戊: '甲', 己: '甲', 庚: '丙', 辛: '丙', 壬: '戊', 癸: '戊' };
const YANG_BIRTH_IDX = { 甲: 11, 丙: 2, 戊: 2, 庚: 5, 壬: 8 }; // 亥(11), 寅(2), 寅(2), 巳(5), 申(8)
const BRANCH_ORDER = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const LIFE_STAGES = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];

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
export function analyzeReversal(input, reading) {
  const pillars = knownPillars(input);
  if (pillars.length < 4) return [];
  const items = [];
  const dayGan = pillars[2].gan;
  const dayEl = element(dayGan);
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

  // 刑不作会局，半合也不能代替三支齐见。天干透财是另一条独立证据。
  const wealthGroup = groups.find(g => isFormation(g) &&
    element(hideOf(g.branches[1])[0]) === KE[dayEl]);

  // 【因成得败 1】原著例：化伤为财本成，却兼见七杀而以财党杀（如辛生亥月透丁，卯未会财党杀）
  const monthMainGod = tenGod(dayGan, hideOf(pillars[1].zhi)[0]);
  const isOutputMonth = kind === '伤官' || kind === '食神'
    || (reading.pattern === '月令会支' && ['伤官', '食神'].includes(monthMainGod));
  if (isOutputMonth && killStems.length && (wealthStems.length || wealthGroup)) {
    const outName = ['伤官', '食神'].includes(kind) ? kind : monthMainGod;
    const facts = [
      wealthStems.length && '透财（' + wealthStems.map(s => s.label + s.gan).join('、') + '）',
      wealthGroup && '地支财局（' + wealthGroup.name + '）'
    ].filter(Boolean).join('、');
    items.push({
      type: 'cheng_to_bai',
      tag: '因成得败',
      text: `${outName}与七杀并见，另见${facts}，须核对财星党杀的条件（《论用神因成得败因败得成》）`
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
    const sealBound = reading.phaseGod.candidates.some(c => RESOURCE.includes(c.god) && c.boundBy.length);
    const wealthAdjacent = wealthStems.length && !apart(wealthStems, sealStems);
    if (wealthAdjacent || sealBound) {
      items.push({
        type: 'cheng_to_bai',
        tag: '因成得败',
        text: `正官逢伤透印本可护官，偏又见${wealthAdjacent ? '财星紧贴克印' : '印星遇他干五合'}，须核对护官相神是否受损`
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
    const officerBinder = binderOf(officerStems[0], stems, reading.combines);
    const killBinder = binderOf(killStems[0], stems, reading.combines);
    if (officerBinder && !killBinder) {
      const b = officerBinder;
      items.push({
        type: 'bai_to_cheng',
        tag: '因败得成',
        text: `原局官杀并透本为混杂，另见${b.label}${b.gan}${b.god}与正官相合（合官留杀），去留能否取清仍须核对`
      });
    } else if (killBinder && !officerBinder) {
      const b = killBinder;
      items.push({
        type: 'bai_to_cheng',
        tag: '因败得成',
        text: `原局官杀并透本为混杂，另见${b.label}${b.gan}${b.god}与七杀相合（合杀留官），去留能否取清仍须核对`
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
export function analyzeQuality(input, reading) {
  const pillars = knownPillars(input);
  if (pillars.length < 4) return {
    powerLabel: '待核', affectionLabel: '待核', phaseEvidence: [], summary: '仅据已知三柱，格局高低待核',
    powerEvidence: ['缺少时柱，已知三支的根气见强弱依据。'],
    affectionEvidence: ['时辰不详，暂不定配合与救应。']
  };
  const branches = pillars.map((p) => p.zhi);
  const stems = reading.evidence?.stems || [];
  const usefulGod = reading.usefulGod;
  const powerEvidence = [];
  const phaseEvidence = [];
  const affectionEvidence = [];

  // 1. 有力与无力：核查用神透出/根气、月令是否受冲、以及所有相神天干是否有地支根气
  let powerScore = 0; // 仅用于内部划分“有力 / 力偏轻 / 待核”，不对外显示分数
  if (!usefulGod) {
    powerEvidence.push('月令用神主次尚未单一确定，力量须随主格定后再核');
  } else {
    const usefulStems = stems.filter(s => s.god === usefulGod ||
      (usefulGod === '财星' && WEALTH.includes(s.god)) || (usefulGod === '食伤' && OUTPUT.includes(s.god)));
    if (reading.pattern === '阳刃格') {
      // 制刃官杀按相神核根，不能把同一干再当普通官格、杀格的用神重复计入。
      powerEvidence.push('月令阳刃当令，另核制刃官杀有无根气');
    } else if (usefulStems.length) {
      const rootedUseful = usefulStems.filter((s) => hasRoot(s.gan, branches));
      if (rootedUseful.length) {
        powerScore += 1;
        powerEvidence.push(`用神${usefulStems.map((s) => s.label + s.gan).join('、')}透干且地支有根`);
      } else {
        powerScore -= 1;
        powerEvidence.push(`用神${usefulStems.map((s) => s.label + s.gan).join('、')}透出但四支根气偏浅`);
      }
    } else {
      powerEvidence.push(`用神${usefulGod}居于月令未透干，力潜于支`);
    }

    if (reading.conflict) {
      if (['direct', 'competing', 'water'].includes(reading.conflict.type)) {
        powerScore -= 2;
        powerEvidence.push(`月令提纲逢冲（${reading.conflict.text.replace(/。$/, '')}），用神根基受损`);
      } else if (['earth', 'tomb'].includes(reading.conflict.type)) {
        powerEvidence.push(reading.conflict.text);
      } else {
        powerEvidence.push('提纲虽遇冲而另有合/刑牵制，根基轻重待核');
      }
    }

    const rooted = reading.phaseGod.candidates.filter(s => s.rooted);
    const shallow = reading.phaseGod.candidates.filter(s => !s.rooted);
    const names = items => items.map(s => s.label + s.gan + s.god).join('、');
    if (rooted.length) {
      powerScore += 1;
      phaseEvidence.push(`相神${names(rooted)}在地支有根（有力）`);
    }
    if (shallow.length) {
      powerScore -= 1;
      phaseEvidence.push(`相神${names(shallow)}地支无根虚浮（力轻）`);
    }
  }

  // 2. 有情与无情：核查配合顺逆、相神是否被合伤、紧贴交战、隔位救应与调候
  let affectionPos = 0;
  let affectionNeg = 0;
  const wealth = ofGods(stems, WEALTH);
  const seals = ofGods(stems, RESOURCE);
  const food = ofGods(stems, ['食神']);
  const wealthSeal = ['正官', '伤官'].includes(usefulGod) && wealth.length && seals.length;
  const distantFoodSeal = reading.wealth && food.length && seals.length &&
    food.every(f => seals.every(s => Math.abs(f.index - s.index) === 3));

  if (reading.status === '成格') {
    affectionPos += 1;
    affectionEvidence.push('原局所见配合符合当前分支的成格条件');
  }
  if ((reading.purityNotes || []).some((n) => n.includes('两相得'))) {
    affectionPos += 1;
    affectionEvidence.push('兼透诸干互用而“两相得”');
  }
  if ((reading.purityNotes || []).some((n) => n.includes('两不相谋'))) {
    affectionNeg += 1;
    affectionEvidence.push('兼透诸干“两不相谋”，须核位置与制化');
  }
  if ((wealthSeal && apart(wealth, seals)) || distantFoodSeal) {
    affectionPos += 1;
    affectionEvidence.push('易相碍之神分居隔位，两不相妨（有情）');
  }
  if (wealthSeal && !apart(wealth, seals)) {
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

  const powerLabel = !usefulGod
    ? '待核'
    : powerScore >= 2 ? '有力'
    : powerScore <= -1 ? '力偏轻'
    : '力量待核';

  const affectionLabel = affectionNeg >= 2 ? '情有碍'
    : affectionPos >= 1 && affectionNeg === 0 ? '有情'
    : '情意待核';

  return {
    powerLabel,
    powerEvidence: [...powerEvidence, ...phaseEvidence],
    phaseEvidence,
    affectionLabel,
    affectionEvidence,
    summary: `有力维度：${powerLabel}；有情维度：${affectionLabel}`
  };
}

// 三、《论四吉神能破格》《论四凶神能成格》与《论阴阳生死》辨伪
export function analyzeGodShift(pillars, reading) {
  if (knownPillars(pillars).length < 4) return { jiBreaks: [], xiongMakes: [], yinYangNote: '' };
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
    xiongMakes.push('《论四凶神能成格》：印绶透七杀生印，核对七杀生印的条件（煞能成格）');
  }
  if (reading.subPattern?.id === 'cai_shangguan') {
    xiongMakes.push('《论四凶神能成格》：财逢比劫而见一位伤官，若财轻比重，伤官可化劫生财');
  }
  if ((kind === '食神' && has(['七杀']) && has(['偏印']))
    || (kind === '正官' && has(['偏印']) && !has(['食神']))) {
    xiongMakes.push('《论四凶神能成格》：偏印（枭）虽列四凶，于正官护官或弃食就杀时反可成用（官不忌枭 / 灵枭得用）');
  }
  if (reading.pattern === '阳刃格' && has(OFFICER) && !has(['伤官'])) {
    xiongMakes.push('《论四凶神能成格》：月令阳刃配官杀制伏，须核对官杀与刃的轻重（煞不忌刃 / 刃能成格）');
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
    yinYangNote = `《论阴阳生死》论阴干长生，力较阳干轻，仍有力。${hits.join('、')}为${dayGan}的长生位。本站另按藏干查根，${pseudoBirth}支不藏${element(dayGan)}，不作实根论。`;
  }

  return { jiBreaks, xiongMakes, yinYangNote };
}

// 四、《论杂格》。只列正文能逐项核对的条件，不替换月令取格，不以破格充当月令无用。
export function analyzeSpecialPattern(pillars, reading) {
  if (knownPillars(pillars).length !== 4) return null;
  const day = pillars[2].gan;
  const month = pillars[1].zhi;
  const branches = pillars.map(p => p.zhi);
  const { stems, groups } = reading.evidence;
  const has = gods => stems.some(s => gods.includes(s.god));
  const mainGods = branches.map(zhi => tenGod(day, hideOf(zhi)[0]));
  const clue = (kind, id, label, targetElement, reason) => ({
    kind, id, label, targetElement, chapter: '论杂格', reason
  });

  // 弃命两条各有专文。以四支本气逐支核对，日主同气根查全部藏干。
  // 不把官杀排除条件套到从煞，也不把官杀混入从财。
  if (!hasRoot(day, branches) && !has(RESOURCE)) {
    if (mainGods.every(g => WEALTH.includes(g)) && has(WEALTH) && !has(OFFICER) && !has(PEER)) {
      return clue('cong', 'special_cong_cai', '弃命从财（待核）', KE[element(day)],
        '四支本气均为财且财透干，日主无同气藏根，天干未见印、比劫或官杀。仅核对从财条件。');
    }
    if (mainGods.every(g => OFFICER.includes(g)) && mainGods.includes('七杀') && !has(OUTPUT)) {
      return clue('cong', 'special_cong_sha', '弃命从煞（待核）', killerOf(element(day)),
        '四支本气均为官杀且见七杀，日主无同气藏根，天干未见印或食伤。仅核对从煞条件。');
    }
  }

  // 一方秀气、从化仅按正文明确列出的木局核对。四支须齐见一组，
  // 地支本气数量、半合、三刑均不能替代。财根深暂按地支本气见财拦截。
  if (reading.usefulGod && stems.some(s => s.god === reading.usefulGod)) return null;
  const wood = groups.find(g => g.branches === '亥卯未' || g.branches === '寅卯辰');
  if (!wood || has(OFFICER)) return null;
  const wealth = ofGods(stems, WEALTH);
  if (wealth.length > 1 || (wealth.length && mainGods.some(g => WEALTH.includes(g)))) return null;

  const spring = '寅卯辰'.includes(month);
  if (element(day) === '木' && spring && !reading.usefulGod && !wealth.length && !has(OUTPUT)) {
    return clue('mono', 'special_mono', '五行一方秀气（木，待核）', '木',
      `${day}日生于${month}月，${wood.name}齐见，干头只见印比。按春木一方秀气核对，成局仍待辨。`);
  }

  // 丁日透壬为正官，已在上方排除。壬日合丁只取紧邻的一处，另一壬争合也暂缓。
  const partner = wealth[0];
  if (day === '壬' && (spring || '亥未'.includes(month)) &&
      partner?.gan === HE[day] && Math.abs(partner.index - 2) === 1 &&
      !stems.some(s => s.gan === day || element(s.gan) === '金')) {
    return clue('hua', 'special_hua', '丁壬化木（待核）', '木',
      `日干${day}与${partner.label}${partner.gan}相合，${month}月见${wood.name}。仅列从化条件，是否化木仍待核。`);
  }
  return null;
}

// 只用《论杂格》各段自带的取运文字。按候选分别核对，不向未知类型套用通则。
export function evaluateSpecialLuck(specialPattern, detail, label) {
  if (!specialPattern || !detail) return [];
  const { id, targetElement: target } = specialPattern;
  if (!target) return [];

  function relation(el) {
    if (target === '木' && (id === 'special_mono' || id === 'special_hua')) {
      const subject = id === 'special_hua' ? '所化之木' : '木局';
      if (el === target) return `与${subject}同气`;
      if (SHENG[el] === target) return `${el}生木，核对印绶对${subject}的作用`;
      if (KE[el] === target) return `${el}克木，核对官杀与${subject}的关系`;
      if (SHENG[target] === el) return '木生火，核对食伤泄木';
      if (KE[target] === el) return '木克土，核对财星与木的关系';
    } else if (id === 'special_cong_cai') {
      if (el === target) return '与财星同气';
      if (SHENG[el] === target) return '食伤生财';
      if (KE[el] === target) return '与日主同气，须复核从财条件';
    } else if (id === 'special_cong_sha') {
      if (el === target) return '与官杀同气';
      if (SHENG[el] === target) return '财生官杀';
      if (KE[el] === target) return '食伤制杀，须复核从煞条件';
      if (KE[target] === el) return '与日主同气，须复核从煞条件';
    }
    return '';
  }

  const gan = element(detail.gan);
  const zhi = element(hideOf(detail.zhi)[0]);
  const parts = [[`干${detail.gan}`, gan]];
  if (zhi !== gan) parts.push([`支${detail.zhi}本气`, zhi]);
  return parts.flatMap(([position, el]) => {
    const note = relation(el);
    return note ? [`${label}${position}属${el}，${note}`] : [];
  });
}

// 五、《论宫分用神配六亲》《论妻子》：宫分、用神喜忌与阳干长生查验（不输出宿命断语）
export function analyzeKinship(input, reading) {
  const pillars = knownPillars(input);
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
    return `${role}：${hits.length ? hits.join('、') : pillars.length < 4 ? '已知干头未透' : '干头未透'}`;
  });

  // 2. 日支（夫妻宫）与月令格局喜忌互参（《论妻子》核心四例）
  const dayZhi = pillars[2].zhi;
  const dayZhiMain = hideOf(dayZhi)[0];
  const dayZhiGod = tenGod(dayGan, dayZhiMain);
  const spouseNotes = [];
  spouseNotes.push(`日支${dayZhi}（夫妻宫）本气为${dayZhiMain}${dayZhiGod}`);

  if (WEALTH.includes(dayZhiGod) && RESOURCE.includes(kind)) {
    spouseNotes.push('《论妻子》：妻宫坐财而印格逢之，核对财星是否克印');
  } else if (dayZhiGod === '正官' && kind === '伤官') {
    spouseNotes.push('《论妻子》：妻宫坐官而伤官格逢之，核对印星能否制伤护官');
  } else if (dayZhiGod === '伤官' && (WEALTH.includes(kind) || kind === '七杀')) {
    spouseNotes.push(`《论妻子》：妻宫坐伤官，然${kind}格逢之反可${kind === '七杀' ? '制杀' : '生财'}`);
  } else if (PEER.includes(dayZhiGod) && reading.strength?.verdict === '偏弱' && ['正官', '七杀', ...WEALTH, ...OUTPUT].includes(kind)) {
    spouseNotes.push('《论妻子》：日支坐同类帮身，核对日支根气与月令取用的关系');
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
    palaces: pillars.length < 4 ? '年柱祖上 · 月柱提纲父母 · 日支夫妻宫（仅已知三柱）'
      : '年柱祖上 · 月柱提纲父母 · 日支夫妻宫 · 时柱子女宫（《论宫分用神配六亲》）',
    visibleStars,
    spouseNotes,
    childNotes
  };
}
