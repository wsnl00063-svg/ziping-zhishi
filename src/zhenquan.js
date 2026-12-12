import { LunarUtil } from 'lunar-javascript';

const CLASH = { 子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅', 卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳' };
const HE = { 甲: '己', 己: '甲', 乙: '庚', 庚: '乙', 丙: '辛', 辛: '丙', 丁: '壬', 壬: '丁', 戊: '癸', 癸: '戊' };
const YANG_REN = { 甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子' };
const LU = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' };
const QI_ROLE = ['本气', '中气', '余气'];
const TOU_PRIORITY = ['正官', '七杀', '正财', '偏财', '正印', '偏印', '食神', '伤官'];
const LU_PICK = ['正官', '七杀', '正财', '偏财', '食神'];
const WEALTH = ['正财', '偏财'];
const RESOURCE = ['正印', '偏印'];
const OUTPUT = ['食神', '伤官'];

function tenGod(day, gan) {
  return LunarUtil.SHI_SHEN[day + gan];
}

function hideOf(zhi) {
  return LunarUtil.ZHI_HIDE_GAN[zhi] || [];
}

function rooted(gan, branches) {
  return branches.some((zhi) => hideOf(zhi)[0] === gan || LU[gan] === zhi);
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
  if (!gan || !pillars.some((pillar) => pillar.gan === HE[gan])) return '';
  return `${gan}与${HE[gan]}相合，只记合绊，不写作合化`;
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

function profile(kind) {
  if (kind === '正官') return { usage: '顺用', support: ['财', '印'], supportGods: WEALTH.concat(RESOURCE), taboo: ['伤官', '七杀'], tabooGods: ['伤官', '七杀'] };
  if (kind === '正财' || kind === '偏财') return { usage: '顺用', support: ['食伤', '官'], supportGods: OUTPUT.concat(['正官']), taboo: ['比劫'], tabooGods: ['比肩', '劫财'] };
  if (kind === '正印' || kind === '偏印') return { usage: '顺用', support: ['官杀', '劫财'], supportGods: ['正官', '七杀', '劫财'], taboo: ['财'], tabooGods: WEALTH };
  if (kind === '食神') return { usage: '顺用', support: ['财'], supportGods: WEALTH, taboo: ['偏印'], tabooGods: ['偏印'] };
  if (kind === '伤官') return { usage: '逆用', support: ['印', '财'], supportGods: RESOURCE.concat(WEALTH), taboo: ['正官'], tabooGods: ['正官'] };
  if (kind === '七杀') return { usage: '逆用', support: ['食神'], supportGods: ['食神'], taboo: ['财', '印'], tabooGods: WEALTH.concat(RESOURCE) };
  return null;
}

function evaluate(kind, stems, branches, monthZhi, usefulSeen) {
  const rule = profile(kind);
  const notes = [];
  const breaks = [];
  const saves = [];
  let missing = '未见相神';
  if (monthClashed(monthZhi, branches)) breaks.push('提纲被冲');

  const wealth = ofGods(stems, WEALTH);
  const resource = ofGods(stems, RESOURCE);
  const output = ofGods(stems, OUTPUT);
  const food = ofGods(stems, ['食神']);
  const hurt = ofGods(stems, ['伤官']);
  const officer = ofGods(stems, ['正官']);
  const kill = ofGods(stems, ['七杀']);
  const peer = ofGods(stems, ['比肩', '劫财']);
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
  } else if (kind === '正财' || kind === '偏财') {
    if (peer.length && !output.length) breaks.push('比劫夺财');
    else if (peer.length && output.length) {
      saves.push('食伤化劫生财');
      breaks.push('比劫透出');
    }
    else if (output.length) saves.push('财逢食伤相生');
    else if (officer.length) saves.push('财生官护财');
    else if (resource.length && apart(resource, wealth)) saves.push('财印相隔，两不相碍');
    else missing = '财星未见食伤或官';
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

  return { ...rule, ...settle({ notes, breaks, saves, missing, unseen: !usefulSeen, soft: false, monthZhi }) };
}

function stemList(pillars, day) {
  return [0, 1, 3].map((index) => ({ index, gan: pillars[index].gan, god: tenGod(day, pillars[index].gan) }));
}

function finish(pattern, usage, usefulGod, usefulState, support, taboo, verdict, monthText, gods) {
  const rule = gods || profile(usefulGod) || { supportGods: [], tabooGods: [] };
  return {
    school: '子平真诠',
    pattern,
    usage,
    usefulGod,
    usefulText: usefulGod ? `${usefulGod}，${usefulState}` : '未取到财官杀食',
    supportText: support.length ? support.join('、') : '无',
    tabooText: taboo.length ? taboo.join('、') : '无',
    supportGods: rule.supportGods,
    tabooGods: rule.tabooGods,
    status: verdict.status,
    reasons: verdict.reasons,
    monthText
  };
}

export function judgeChart(pillars) {
  const day = pillars[2].gan;
  const monthZhi = pillars[1].zhi;
  const stems = stemList(pillars, day);
  const branches = pillars.map((pillar) => pillar.zhi);
  const qi = hideOf(monthZhi).map((gan, index) => ({
    gan,
    role: QI_ROLE[index] || '余气',
    god: tenGod(day, gan)
  }));
  const monthText = qi.map((item) => `${item.role}${item.gan}${item.god}`).join('、');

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
    return finish('阳刃格', '逆用', usefulGod, hasControl ? '透干' : '未见', ['官杀', '财印'], ['伤官'], verdict, monthText, {
      supportGods: ['正官', '七杀', '正财', '偏财', '正印', '偏印'],
      tabooGods: ['伤官']
    });
  }

  const ben = qi[0];
  if (ben.god === '比肩' || ben.god === '劫财') {
    const pattern = ben.god === '比肩' ? '建禄格' : '月劫格';
    const picked = LU_PICK.map((name) => ofGods(stems, [name])[0]).find(Boolean);
    if (!picked) {
      return finish(pattern, '月令另取', '', '未透', [], [], {
        status: '未成',
        reasons: ['月令与日主同气，不能自为用神', '财官杀食都未透干']
      }, monthText);
    }
    const inner = evaluate(picked.god, stems, branches, monthZhi, true);
    inner.reasons.unshift(`${pattern}另取${picked.god}`);
    const he = heNote(picked.gan, pillars);
    if (he) inner.reasons.push(he);
    return finish(pattern, '月令另取', picked.god, `${picked.gan}透干`, inner.support, inner.taboo, inner, monthText);
  }

  const tou = qi.filter((item) => stems.some((stem) => stem.gan === item.gan) && TOU_PRIORITY.includes(item.god));
  let chosen = ben;
  if (!tou.some((item) => item.gan === ben.gan) && tou.length) {
    chosen = [...tou].sort((a, b) => TOU_PRIORITY.indexOf(a.god) - TOU_PRIORITY.indexOf(b.god))[0];
  }
  const seen = stems.some((stem) => stem.gan === chosen.gan);
  const inner = evaluate(chosen.god, stems, branches, monthZhi, seen);
  const he = heNote(chosen.gan, pillars);
  if (he) inner.reasons.push(he);
  return finish(`${chosen.god}格`, inner.usage, chosen.god, seen ? `${chosen.gan}透干` : `${chosen.gan}未透`, inner.support, inner.taboo, inner, monthText);
}

export function luckRelation(reading, ganGod) {
  if (!reading || !ganGod || ganGod === '日主') return '平';
  if (reading.usefulGod && ganGod === reading.usefulGod) return '助用';
  if (reading.supportGods?.includes(ganGod)) return '助用';
  if (reading.tabooGods?.includes(ganGod)) return '犯忌';
  return '平';
}
