import { CLASH, HE, element, hideOf, monthMeet, natalEvidence, roots, tenGod } from './relations.js';

const YANG_REN = { 甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子' };
// The yang stem of the stored element can be visible without a literal hidden-stem match.
// 《论财》 gives 甲透未库. Keep this reading distinct from exact exposure.
const STORE = { 辰: '壬', 戌: '丙', 丑: '庚', 未: '甲' };
const QI_ROLE = ['本气', '中气', '余气'];
const LU_PICK = ['正官', '七杀', '正财', '偏财', '食神'];
const WEALTH = ['正财', '偏财'];
const RESOURCE = ['正印', '偏印'];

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

function monthClashed(monthZhi, branches) {
  return branches.some((zhi) => zhi !== monthZhi && CLASH[monthZhi] === zhi);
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
  return { status, reasons: reasons.filter(Boolean) };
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
  if (monthClashed(monthZhi, branches)) reasons.push('月支遇冲，需查有无会合解冲');
  return { usage: '顺用', status: '待核', reasons };
}

function evaluate(kind, stems, branches, monthZhi, usefulSeen) {
  if (WEALTH.includes(kind)) return assessWealth(stems, branches, monthZhi);
  const usage = ['七杀', '伤官'].includes(kind) ? '逆用' : '顺用';
  const notes = [];
  const breaks = [];
  const saves = [];
  let missing = '未见相神';
  if (monthClashed(monthZhi, branches)) breaks.push('提纲被冲');

  const wealth = ofGods(stems, WEALTH);
  const resource = ofGods(stems, RESOURCE);
  const food = ofGods(stems, ['食神']);
  const hurt = ofGods(stems, ['伤官']);
  const officer = ofGods(stems, ['正官']);
  const kill = ofGods(stems, ['七杀']);
  const owl = ofGods(stems, ['偏印']);
  const robbery = ofGods(stems, ['劫财']);

  if (kind === '正官') {
    if (hurt.length) breaks.push('伤官见官');
    if (kill.length) breaks.push('官杀混杂');
    if (!hurt.length && !kill.length && (wealth.length || resource.length)) {
      if (wealth.length && resource.length && !apart(wealth, resource)) {
        saves.push('官逢财印');
        breaks.push('财印相碍');
      } else {
        saves.push(wealth.length && resource.length ? '官逢财印，财印相隔' : wealth.length ? '官逢财相生' : '官逢印相护');
      }
    } else if (!hurt.length && !kill.length) missing = '官星未见财印';
  } else if (kind === '正印' || kind === '偏印') {
    const wealthRooted = wealth.some((stem) => rooted(stem.gan, branches));
    const hasKillOrOfficer = officer.length || kill.length;
    const officerText = kill.length && !officer.length ? '印轻逢煞' : '官印相生';
    if (wealth.length && wealthRooted && !robbery.length) breaks.push('贪财坏印');
    else if (wealth.length && !wealthRooted && hasKillOrOfficer) {
      saves.push(officerText);
      breaks.push('财星透出而根轻');
    } else if (hasKillOrOfficer) saves.push(officerText);
    else if (wealth.length) breaks.push('财星透出');
    else missing = '印绶未见官杀';
  } else if (kind === '食神') {
    if (owl.length && wealth.length) {
      saves.push('财星制枭护食');
      breaks.push('枭神夺食');
    } else if (wealth.length) saves.push('食神生财');
    else if (owl.length) breaks.push('枭神夺食');
    else if (kill.length && resource.length) saves.push('弃食就煞而透印');
    else missing = '食神未见财，也未见弃食就煞';
  } else if (kind === '伤官') {
    const resourceRooted = resource.some((stem) => rooted(stem.gan, branches));
    if (officer.length && !resource.length) breaks.push('伤官见官');
    else if (officer.length && resource.length) saves.push('伤官见官，以印制伤');
    else if (resourceRooted) saves.push('伤官佩印，印有根');
    else if (resource.length) {
      saves.push('伤官佩印');
      breaks.push('印无根');
    } else if (wealth.length) saves.push('伤官生财');
    else if (kill.length) saves.push('伤官带煞而无财');
    else missing = '伤官未见印或财';
  } else if (kind === '七杀') {
    if (food.length && !wealth.length && !resource.length) saves.push('食神制杀');
    else if (food.length) {
      saves.push('食神制杀');
      breaks.push('制杀又见财印资扶');
    } else if (wealth.length) breaks.push('财星资杀');
    else missing = '七杀未见食神制伏';
  }

  return { usage, ...settle({ notes, breaks, saves, missing, unseen: !usefulSeen, soft: false, monthZhi }) };
}

export function judgeChart(pillars) {
  const day = pillars[2].gan;
  const monthZhi = pillars[1].zhi;
  const evidence = natalEvidence(pillars);
  const { stems } = evidence;
  const branches = pillars.map((pillar) => pillar.zhi);
  const qi = hideOf(monthZhi).map((gan, index) => ({
    gan,
    role: QI_ROLE[index] || '余气',
    god: tenGod(day, gan)
  }));
  const monthText = qi.map((item) => `${item.role}${item.gan}${item.god}`).join('、');

  function finish(pattern, usage, usefulGod, usefulState, verdict) {
    return {
      school: '子平真诠', pattern, usage, usefulGod,
      usefulText: usefulGod ? usefulGod + '，' + usefulState : usefulState,
      monthText, evidence, status: verdict.status, reasons: verdict.reasons,
      wealth: WEALTH.includes(usefulGod), mixedMonth: Boolean(STORE[monthZhi])
    };
  }

  const ben = qi[0];
  const direct = qi.filter((item) => stems.some((stem) => stem.gan === item.gan));
  const meet = monthMeet(branches);
  if (meet) {
    const center = hideOf(meet[1])[0];
    const god = tenGod(day, center);
    const feature = { 比肩: '比劫', 劫财: '比劫', 食神: '食伤', 伤官: '食伤', 正财: '财', 偏财: '财', 正官: '官杀', 七杀: '官杀', 正印: '印', 偏印: '印' }[god];
    return finish('月令会支', '待核', '', meet + '，' + element(center) + '属' + feature, {
      status: '待核', reasons: ['原局三支齐见，月令参与' + meet + '，须与透干一起看，暂不判成化或改格']
    });
  }
  const store = STORE[monthZhi];
  const indirect = store && stems.find((s) => s.gan === store);
  if (store && direct.length > 1) {
    return finish('杂气兼透', '待核', '', direct.map((t) => t.gan + t.god).join('、'), {
      status: '待核', reasons: ['《论杂气如何取用》兼看所透之干，须辨彼此生克，不按固定次序取一种']
    });
  }
  if (indirect && !direct.length && ['比肩', '劫财'].includes(indirect.god)) {
    return finish('杂气月', '待核', '', store + indirect.god + '见于' + indirect.label, {
      status: '待核', reasons: ['与库中五行同气的比劫透出，尚不足以确定取格方向']
    });
  }
  if (indirect && !direct.length) {
    evidence.reveals = monthZhi + '为' + element(store) + '库，' + indirect.label + '见' + store;
    const inner = evaluate(indirect.god, stems, branches, monthZhi, true);
    inner.reasons.unshift('按库中五行取' + store + '为候选，与藏干同字透出分开看');
    inner.status = '待核';
    return finish(indirect.god + '格', inner.usage, indirect.god, store + '见于' + indirect.label, inner);
  }
  if (store && !direct.length) {
    return finish('杂气月', '待核', '', '未见透干会支', {
      status: '待核', reasons: ['仅凭月支本气不足以确定取格方向']
    });
  }

  if (YANG_REN[day] === monthZhi) {
    const officer = ofGods(stems, ['正官']);
    const kill = ofGods(stems, ['七杀']);
    const wealth = ofGods(stems, WEALTH);
    const resource = ofGods(stems, RESOURCE);
    const hurt = ofGods(stems, ['伤官']);
    const breaks = [];
    const saves = [];
    let missing = '阳刃已见官杀，财印未露';
    const hasControl = officer.length || kill.length;
    const hasReveal = wealth.length || resource.length;
    if (monthClashed(monthZhi, branches)) breaks.push('提纲被冲');
    if (!hasControl) breaks.push('阳刃不见官杀');
    else if (hurt.length) {
      saves.push(hasReveal ? '阳刃透官杀而露财印' : '阳刃已透官杀');
      breaks.push('阳刃又见伤官');
    } else if (hasReveal) saves.push('阳刃透官杀而露财印');
    const verdict = settle({
      notes: ['月令阳刃，本身逆用'],
      breaks,
      saves,
      missing,
      unseen: false,
      soft: hasControl && !hasReveal && !hurt.length,
      monthZhi
    });
    const usefulGan = (officer[0] || kill[0])?.gan || '';
    const he = heNote(usefulGan, pillars);
    if (he) verdict.reasons.push(he);
    const usefulGod = officer.length ? '正官' : kill.length ? '七杀' : '官杀';
    return finish('阳刃格', '逆用', usefulGod, hasControl ? '透干' : '未见', verdict);
  }

  const active = store ? direct[0] : ben;
  if (active.god === '比肩' || active.god === '劫财') {
    const pattern = active.god === '比肩' && !store ? '建禄格' : '月劫格';
    const picked = LU_PICK.map((name) => ofGods(stems, [name])[0]).find(Boolean);
    if (!picked) {
      return finish(pattern, '月令另取', '', '未取到财官杀食', {
        status: '未成',
        reasons: ['月令与日主同气，不能自为用神', '财官杀食都未透干']
      });
    }
    const inner = evaluate(picked.god, stems, branches, monthZhi, true);
    inner.reasons.unshift(`${pattern}另取${picked.god}`);
    const he = heNote(picked.gan, pillars);
    if (he) inner.reasons.push(he);
    return finish(pattern, '月令另取', picked.god, `${picked.gan}透干`, inner);
  }

  const tou = direct.filter((item) => !['比肩', '劫财'].includes(item.god));
  if (tou.length > 1) {
    return finish('多干并透', '待核', '', tou.map((t) => t.gan + t.god).join('、'), {
      status: '待核',
      reasons: ['月令有多种藏干透出，须比较位置、会支与相互生克，暂不指定主格']
    });
  }
  const chosen = tou[0] || ben;
  const seen = tou.length > 0;
  const inner = evaluate(chosen.god, stems, branches, monthZhi, seen);
  if (WEALTH.includes(chosen.god)) {
    const primary = pillars.flatMap(({ zhi }, i) => element(hideOf(zhi)[0]) === element(chosen.gan)
      ? ['年月日时'[i] + '支' + zhi] : []);
    if (primary.length > 1) inner.reasons.unshift(primary.join('、') + '的本气均属' + element(chosen.gan) + '，财星在地支有多处根气');
  }
  const he = heNote(chosen.gan, pillars);
  if (he) inner.reasons.push(he);
  return finish(chosen.god + '格', inner.usage, chosen.god, chosen.gan + (seen ? '透干' : '未透'), inner);
}
