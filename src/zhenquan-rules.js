import { CLASH, HE, PAIR, binderOf, bindingOf, element, hideOf, isFormation, knownPillars, roots, tenGod } from './branches.js';
import { evaluateLuckMatch } from './subpattern.js';
import { evaluateSpecialLuck } from './zhenquan-advanced.js';

const POS_STEM = ['年干', '月干', '日干', '时干'];
const POS_BRANCH = ['年支', '月支', '日支', '时支'];
const KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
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
export function analyzeStemCombines(input, active = null) {
  const pillars = knownPillars(input);
  const enabled = i => !active || i === 2 || active.has(i);
  const items = [];
  const counts = new Map();
  pillars.forEach((p, idx) => {
    if (!enabled(idx)) return;
    const partner = HE[p.gan];
    const matches = [];
    pillars.forEach((other, j) => {
      if (!enabled(j)) return;
      // 年月两干先合，乙日见年庚月乙、丁日见年丁月壬同理。
      // 日主自身的合仍展示，不能把日主再算作争合的第三干。
      if (j === 2 && idx < 2 && enabled(1 - idx) && pillars[1 - idx].gan === partner) return;
      if (j !== idx && other.gan === partner) matches.push(j);
    });
    if (matches.length > 1) counts.set(idx, matches);
  });

  for (let i = 0; i < pillars.length; i++) {
    for (let j = i + 1; j < pillars.length; j++) {
      if (!enabled(i) || !enabled(j)) continue;
      const a = pillars[i].gan;
      const b = pillars[j].gan;
      if (HE[a] !== b) continue;
      // 《论十干合而不合》年庚、月乙、日甲、时乙。两乙隔日，不以遥合妨碍年月之合。
      const separated = i === 0 && j === 1 && pillars[3]?.gan === b && pillars[2].gan !== b &&
        pillars[2].gan !== a && counts.has(i);
      const pair = { pair: a + b, indices: [i, j], contested: !separated && (counts.has(i) || counts.has(j)) };
      const pairLabel = `${POS_STEM[i]}${a}与${POS_STEM[j]}${b}相合`;
      const isSelf = i === 2 || j === 2;
      const dist = j - i;
      const between = [];
      for (let k = i + 1; k < j; k++) {
        if (!enabled(k)) continue;
        // 《论相神紧要》甲用酉官，丁伤、癸印、戊财，癸被戊合。
        // 不以甲日自身克戊否定该例，也不把年时遥隔当紧贴。
        if (k === 2 && i === 1 && enabled(0) && pillars[2].gan === '甲' && pillars[1].zhi === '酉' &&
            pillars[0].gan === '丁' && a === '癸' && b === '戊') continue;
        const mid = pillars[k].gan;
        if (KE[element(mid)] === element(a) || KE[element(mid)] === element(b)) {
          between.push(`${POS_STEM[k]}${mid}`);
        }
      }
      if (isSelf) {
        items.push({
          type: 'self',
          ...pair,
          text: `${pairLabel}：属本身之合（《论十干合而不合》不作合去论）`
        });
      } else if (dist === 1) {
        items.push({
          type: 'adjacent',
          ...pair,
          text: `${pairLabel}：两干紧贴，合势较直接，合绊或合化仍须另核`
        });
      } else if (between.length) {
        items.push({
          type: 'blocked',
          ...pair,
          text: `${pairLabel}：中隔${between.join('、')}克制，按《论十干合而不合》属“隔于有所间，合而不敢合”`
        });
      } else if (dist >= 3) {
        items.push({
          type: 'far',
          ...pair,
          text: `${pairLabel}：年时遥隔，按《论十干合而不合》属“隔位太远，合而不能合（半合）”`
        });
      } else {
        items.push({
          type: 'spaced',
          ...pair,
          text: `${pairLabel}：中间隔位（未见克干阻隔），合力轻于紧贴`
        });
      }
    }
  }

  // 先排除中隔克制、不能成立的那一合，再判断是否真有两干相争。
  for (const [idx, matches] of counts) {
    const possible = matches.filter(other => !items.some(c => c.type === 'blocked' &&
      c.indices.includes(idx) && c.indices.includes(other)));
    if (possible.length < 2) counts.delete(idx);
    else counts.set(idx, possible);
  }
  for (const item of items) {
    if (item.contested && (item.type === 'blocked' || !item.indices.some(i => counts.has(i)))) {
      item.contested = false;
    }
  }
  counts.forEach((matches, idx) => {
    if (idx === 0 && matches.join() === '1,3' && pillars[2].gan !== pillars[0].gan) {
      const retain = pillars[2].gan === '甲' && '寅卯'.includes(pillars[1].zhi) &&
        pillars[0].gan === '丙' && pillars[1].gan === '辛';
      items.push({ type: 'separated', pair: pillars[0].gan + pillars[1].gan, retainsOfficer: retain,
        text: retain ? '年丙合月辛，时辛留用，合一留一' : '月时两干隔日，年干与月干紧贴，时干遥隔，不作争合' });
      return;
    }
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
      if (['官+财', '财+食', '印+官', '印+杀', '杀+食', '伤+财', '伤+印'].includes(pair)) {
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
export function sequenceEvidence(pattern, stems, day, month) {
  const kind = pattern.replace('格', '');
  const describe = list => list.map(s => s.label + s.gan + s.god).join('、');
  const result = (list, note, direction, direct) => ({
    explanation: note,
    positions: describe(list),
    note: '《论生克先后分吉凶》：' + describe(list) + '，' + note,
    direction, source: direct ? '正文同例' : '同格类推'
  });
  // 篇末另以月干是否隔开两干为断。只比正文点明的日干、月支及干位。
  if (stems.length === 3) {
    const order = stems.map(s => s.gan).join('');
    const position = (note, direction) => result(stems, note, direction, true);
    if (day === '丙' && month === '寅') {
      if (order === '癸甲戊') return position('甲隔在癸戊之间，官能生印，戊难越甲合癸', '偏吉');
      if (['戊癸甲', '癸戊甲', '甲癸戊'].includes(order)) return position('戊癸之间没有甲阻隔，食神合官，官生印受阻', '偏凶');
    }
    if (day === '丙' && month === '酉') {
      if (order === '癸辛己') return position('辛财居中，己伤官难以越财克癸官', '偏吉');
      if (['癸己辛', '己癸辛', '辛癸己', '辛己癸'].includes(order)) return position('癸己之间没有辛财隔开，伤官直接克官', '偏凶');
    }
    if (day === '辛' && month === '申') {
      if (order === '壬戊丙') return position('戊印居中，壬伤官难以越印克丙官', '偏吉');
      if (['丙壬戊', '戊丙壬'].includes(order)) return position('戊印未隔在壬丙之间，壬伤官能克丙官', '偏凶');
    }
  }
  // 只按确实出现的干排序。年、月两干也能分先后，排在后面不等于在时柱。
  function compare(left, right, before, after, example, pair) {
    const a = stems.filter(s => left.includes(s.god));
    const b = stems.filter(s => right.includes(s.god));
    if (!a.length || !b.length) return null;
    const earlier = (x, y) => x.every(s => y.every(t => s.index < t.index));
    const note = earlier(a, b) ? before : earlier(b, a) ? after : '';
    const ordered = [...a, ...b].sort((x, y) => x.index - y.index);
    const direct = example && a.length === 1 && b.length === 1 && a[0].gan + b[0].gan === pair;
    // 四个反例都写到时干，不能把年月二干或反复交错的排列套成反例。
    if (!note || ordered.length > 2) {
      return result(ordered, (note ? note + '。' : '') + '同类重见，不能按一前一后定向', '', false);
    }
    if (note === after && a[0].index !== 3) {
      return result(ordered, note + '。仅见于年月，不套用原书后者在时的反例', '', false);
    }
    return result(ordered, note, stems.length === 3 ? (note === before ? '偏吉' : '偏凶') : '', direct);
  }

  if (kind === '正官') return compare(['伤官'], WEALTH,
    '伤官在先、财星在后，后财可解伤生官', '财星在先、伤官在后，财生官与伤官克官先后出现', day === '甲' && month === '酉', '丁戊');
  if (RESOURCE.includes(kind)) return compare(WEALTH, RESOURCE,
    '财先印后，后印仍可生身', '印先财后，后财有克印之势', day === '甲' && month === '子', '己癸');
  // 壬日寅月甲、丙并透时主次未定，只说明以甲食为用的条件分支。
  const foodOption = pattern === '多干并透' && day === '壬' && month === '寅' &&
    ['甲', '丙', '庚'].every(gan => stems.some(s => s.gan === gan));
  if (kind === '食神' || foodOption) {
    const prefix = foodOption ? '若用甲食，' : '';
    return compare(['偏印'], WEALTH, prefix + '枭先财后，后财可制枭护食',
      prefix + '财先枭后，后枭有夺食之势', day === '壬', '庚丙');
  }
  if (kind === '七杀') return compare(WEALTH, ['食神'],
    '财先食后，先财助杀而后食制杀，先后有情', '食先财后，后财泄食而转助七杀', day === '己' && month === '卯', '癸辛');
  return null;
}

// 保留原有取证接口，取用十神不能替代月令格名。
export function analyzeSequence(pattern, usefulGod, stems) {
  const result = sequenceEvidence(pattern, stems);
  return result ? [result.note] : [];
}

// 四、《论用神配气候得失》：独立核对四季气候与原局调候用字
export function analyzeClimate(input, pattern) {
  const pillars = knownPillars(input);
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
      principle = '《论用神配气候得失》：冬金水冷，伤官带杀时核对火能否暖局，伤官用财时兼查水木相生的条件';
    } else {
      principle = '《论用神配气候得失》：冬令寒凝，以月令用神为主，并参火暖局之有无';
    }
  } else if (season === '夏') {
    targetEl = '水';
    need = '夏月炎燥，须兼看水（壬癸/亥子）润泽调候';
    if (dayEl === '木') {
      principle = '《论用神配气候得失》：夏木火盛，伤官佩印或食神略逢正印时，核对水能否润木济火';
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
export function analyzeTombClash(input, pattern, usefulGod) {
  const pillars = knownPillars(input);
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
        notes.push(`《论墓库刑冲之说》：月令${monthZhi}见${a}${b}相冲，四库本气属土，须核对库中其他藏干是否受冲，不能仅据刑冲认定成格`);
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
// 只在这里选出具体柱位。摘要、合伤与格局高低都使用同一组干和根气。
export function analyzePhaseGod(reading, branches) {
  const { pattern, usefulGod: kind, evidence: { stems }, combines, partial } = reading;
  const branch = reading.subPattern?.id;
  const candidates = [];
  const of = (...gods) => stems.filter(s => gods.includes(s.god));
  const seals = of(...RESOURCE);
  const wealth = of(...WEALTH);
  const kills = of('七杀');
  const hurt = of('伤官');
  const food = of('食神');
  const describe = s => s.label + s.gan + s.god;

  function add(role, sources, target = null) {
    for (const s of sources) {
      if (candidates.some(c => c.index === s.index)) continue;
      candidates.push({ ...s, role, rooted: branches.some(z => roots(s.gan, z).length),
        rescueTarget: target?.index ?? null });
    }
  }

  // 合去所忌正是此字起作用的条件，不能把同一对五合又当成相神受伤。
  function rescue(role, targets) {
    if (targets.length !== 1) return false;
    const helper = binderOf(targets[0], stems, combines);
    if (!helper) return false;
    add(role, [helper], targets[0]);
    return true;
  }

  if (partial) return { candidates, summary: '仅见三柱，相神待核', warnings: [] };
  if (pattern === '阳刃格') {
    add('制刃之相', of('正官', '七杀'));
  } else if (branch === 'yin_use_cai') add('制印之财', wealth);
  else if (branch === 'shi_summer') add('润木之印', of('正印'));
  else if (branch === 'sha_quguan') add('制官之伤', hurt);
  else if (branch === 'sha_food_seal') add('制食之印', seals);
  else if (branch === 'lujie_cai_sha') rescue('合杀存财之相', kills);
  else if (branch === 'lujie_sha_shi') add('制杀之相', food);
  else if (branch === 'lujie_sha' || branch === 'lujie_shishang' || branch === 'lujie_cai') {
    // 未见相应的制杀、化劫配合时，不能把普通格的印星直接移作禄劫之相。
    return { candidates, summary: '禄劫所取之干已见，相神配合仍待核', warnings: [] };
  } else if (branch === 'lujie_sha_cai') rescue('合财存杀之相', wealth);
  else if (branch === 'lujie_guansha') {
    if (!rescue('合杀留官之相', kills) && !rescue('合官留杀之相', of('正官'))) {
      add('制杀留官之相', food);
    }
  } else if (branch === 'lujie_cai_shishang') add('化劫生财之相', of('食神', '伤官'));
  else if (reading.contextBranch?.id === 'guan_yin') {
    rescue('合财之印', wealth);
    add('护官之印', seals);
  } else if (kind === '正官') {
    if (kills.length) rescue('合杀留官之相', kills);
    if (hurt.length) rescue('合伤存官之相', hurt);
    if (hurt.length || branch === 'guan_shang_yin') add('护官之印', seals);
    else if (!candidates.length) {
      add('生官之相', wealth);
      add('护官之相', seals);
    }
  } else if (WEALTH.includes(kind) || kind === '财星') {
    if (kills.length) {
      if (!rescue('合杀存财之相', kills)) add('制杀生财之相', food);
    } else {
      add('生财之相', food);
      if (branch === 'cai_shangguan') add('化劫生财之相', hurt);
      add('财旺生官之相', of('正官'));
      add('财格佩印之相', seals);
    }
  } else if (RESOURCE.includes(kind)) {
    add('生印之相', of('正官', '七杀'));
    if (wealth.length) {
      rescue('合财存印之相', wealth);
      add('护印救应之相', of('劫财'));
    }
    if (branch === 'yin_shishang') add('泄秀之相', of('食神', '伤官'));
  } else if (kind === '食神') {
    if (branch === 'shi_shaying') add('化杀之印', seals);
    else if (wealth.length) add('食神生财/护食之相', wealth);
    else add('食神制杀所对', kills);
  } else if (kind === '伤官') {
    if (seals.length) add('佩印制伤之相', seals);
    if (!seals.length || branch === 'shang_caiyin') add('伤官生财之相', wealth);
  } else if (kind === '七杀') {
    if (food.length) {
      // 《论相神紧要》年食、月印、时财，财印隔日相合。这里只列救应候选，
      // 即使合力因隔位待辨，也不能将制食之印列为助食的相神。
      if (seals.length === 1 && wealth.length === 1 && HE[seals[0].gan] === wealth[0].gan) {
        add('合印存食之相', wealth, seals[0]);
      }
      if (!candidates.length) add('制杀之相', food);
    } else add('化杀之相', seals);
  }

  const summaries = new Map();
  const warnings = [];
  for (const c of candidates) {
    if (!summaries.has(c.role)) summaries.set(c.role, []);
    summaries.get(c.role).push(describe(c));
    const binders = bindingOf(c, stems, combines).partners.filter(s => s.index !== c.rescueTarget);
    c.boundBy = binders.map(s => s.index);
    if (binders.length) {
      warnings.push(`《论相神紧要》：${describe(c)}（${c.role}）遇${binders.map(describe).join('、')}相合，须核是否“相神被合伤”`);
    }
  }
  const summary = [...summaries].map(([role, names]) => role + '：' + names.join('、')).join('；');
  return { candidates, summary: summary || '原局干头未见明确相神或尚待辨别', warnings };
}

// 七、《论喜忌干支有别》与《论行运成格变格》：逐层将岁运拆为“运干 / 运支 / 成格变格线索”
export function analyzeLuckDetailed(input, reading, periodLayers, selectedDetails, report = null) {
  const pillars = knownPillars(input);
  const dayGan = pillars[2].gan;
  const monthZhi = pillars[1].zhi;

  return periodLayers.map((layer, idx) => {
    const detail = selectedDetails[idx];
    if (!detail) {
      return {
        label: layer.label,
        ganZhi: layer.ganZhi,
        stemNote: '童限尚未起运，无大运天干',
        branchNote: '流年直接与原局干支对照',
        transformNotes: [],
        luckMatches: [],
        specialLuckMatches: [],
        headline: layer.headline,
        focus: layer.focus || '',
        links: layer.links || [],
        notes: layer.notes || []
      };
    }

    const { gan, zhi } = detail;
    const god = tenGod(dayGan, gan);
    const stemParts = [`${gan}${god}（天干主动）`];
    if (layer.change.fromMonth) {
      stemParts.push(`自月令${monthZhi}透清`);
    }
    const heNatal = pillars.flatMap((p, i) => (HE[gan] === p.gan ? [`${POS_STEM[i]}${p.gan}`] : []));
    if (heNatal.length) stemParts.push(`与${heNatal.join('、')}五合`);

    const branchParts = [`${zhi}藏${hideOf(zhi).map((g) => g + tenGod(dayGan, g)).join('、')}`];
    const dayRoots = roots(dayGan, zhi);
    if (dayRoots.length) branchParts.push(`${dayRoots.join('、')}与日主同属${element(dayGan)}`);
    if (CLASH[monthZhi] === zhi) branchParts.push(`冲月令提纲${monthZhi}`);
    if (PAIR[monthZhi] === zhi) branchParts.push(`与月令${monthZhi}六合`);

    const formations = layer.groups.filter(isFormation);
    if (formations.length) branchParts.push('补齐' + formations.map((g) => g.name).join('、'));

    // 个人盘以同一份岁运报告为准。月只列干支事实，不能借原局的取运表再断一次。
    if (report && !reading.partial) {
      const verdict = idx === 0 ? report.rows[1] : idx === 1 ? report.rows.at(-1) : null;
      return {
        label: layer.label, ganZhi: layer.ganZhi, verdict,
        stemNote: stemParts.join('，'), branchNote: branchParts.join('，'),
        headline: verdict ? layer.label + '作用 · ' + verdict.tone : '只列干支关系',
        links: layer.facts.filter(line => !formations.some(g => g.name === line)),
        transformNotes: [], luckMatches: [], specialLuckMatches: [], notes: []
      };
    }

    // 《论行运成格变格》线索
    const transformNotes = [];
    if (!reading.partial && !layer.change.wasVisible && reading.status === '待核' && reading.pattern === '杂气月' && layer.change.fromMonth) {
      transformNotes.push(`成格线索：杂气${monthZhi}月原未透干，此层透出月令所藏${gan}${god}（《论行运成格变格》）`);
    } else if (!reading.partial && reading.usefulGod && layer.change.fromMonth && !layer.change.wasVisible &&
        god !== reading.usefulGod && !(reading.usefulGod === '财星' && WEALTH.includes(god)) &&
        !(reading.usefulGod === '食伤' && ['食神', '伤官'].includes(god)) && !['比肩', '劫财'].includes(god)) {
      transformNotes.push(`变格线索：原局取${reading.pattern}，此层透出月令另一藏干${gan}${god}，须核是否变格及原局有无制护`);
    }
    const monthGroups = formations.filter((g) => g.branches.includes(monthZhi));
    if (!reading.partial && monthGroups.length) {
      const formed = monthGroups.map((g) => g.name).join('、');
      transformNotes.push(`成格/变格线索：此支会同月令${monthZhi}成${formed}，须核月令气势是否转化`);
    }

    const luckMatches = evaluateLuckMatch(reading, detail, layer.label);
    const specialLuckMatches = evaluateSpecialLuck(reading.specialPattern, detail, layer.label);

    return {
      label: layer.label,
      ganZhi: layer.ganZhi,
      stemNote: stemParts.join('，'),
      branchNote: branchParts.join('，'),
      transformNotes,
      luckMatches,
      specialLuckMatches,
      headline: layer.headline,
      focus: layer.focus || '',
      // 三合、三会已在运支中列出，保留三刑及其他关系。
      links: layer.links.filter((line) => !formations.some((g) => line === g.name)),
      notes: layer.notes
    };
  });
}
