// 先核对月令、透干和根气。只接收命盘事实，不读取命例库或姓名。
import { HE, binderOf, element, hideOf, roots, tenGod } from './branches.js';

const seals = ['正印', '偏印'];
const assets = ['正财', '偏财'];

// 《论建禄月劫》《论建禄月劫取运》按透干与合制关系分辨取用。
// 有去留线索仍须核实制化力量，不能把合的对象与留下的用神颠倒。
export function luJieChoice(stems, combines) {
  const by = (...gods) => stems.filter(s => gods.includes(s.god));
  const officers = by('正官');
  const kills = by('七杀');
  const wealth = by(...assets);
  const output = by('食神', '伤官');
  const food = by('食神')[0];
  const describe = s => s.label + s.gan + s.god;
  const partner = targets => targets.length === 1 && binderOf(targets[0], stems, combines);
  const bindKill = partner(kills);
  const bindWealth = partner(wealth);
  const check = (selected, id, label, note) => ({
    selected, note, branch: id ? { id, label, chapter: '论建禄月劫取运' } : null
  });
  const pair = (binder, target) => describe(binder) + '与' + describe(target) + '相合';

  if (officers.length && kills.length) {
    const bindOfficer = partner(officers);
    const mixed = (selected, detail) => check(selected, 'lujie_guansha', '禄劫官杀并出',
      '官杀并透，' + detail + '，去留仍待核。');
    if (bindKill && !bindOfficer) return mixed(officers, pair(bindKill, kills[0]) + '，核对合杀留官');
    if (bindOfficer && !bindKill) return mixed(kills, pair(bindOfficer, officers[0]) + '，核对合官留杀');
    if (food) return mixed(officers, describe(food) + '可制杀，核对制杀留官');
    return mixed([], '未见明确的合制条件');
  }
  if (officers.length) return { selected: officers };
  if (wealth.length && kills.length) {
    if (bindKill && !bindWealth) {
      return check(wealth, 'lujie_cai_sha', '禄劫用财带杀',
        pair(bindKill, kills[0]) + '，另见' + wealth.map(describe).join('、') + '，核对合杀存财，是否合去仍待核。');
    }
    if (bindWealth && !bindKill) {
      return check(kills, 'lujie_sha_cai', '禄劫用杀带财',
        pair(bindWealth, wealth[0]) + '，另见' + kills.map(describe).join('、') + '，核对合财存杀，另查食伤能否制杀。');
    }
    return check([], null, null, '财杀并透，须分辨合杀存财、合财存杀与食神制杀，现有配合不足以定主次。');
  }
  if (kills.length) return { selected: kills };
  if (wealth.length) return { selected: wealth };
  if (output.length) return { selected: output };
  return null;
}

// 这里处理仅靠「透出哪一干」无法定主次的情况。标记取用方向，不据此断合化。
export function contextualPattern({ strength, stems, branches, qi, direct, meet, store, conflict }) {
  if (branches.length < 4 || conflict) return null;
  const { day, self, factors, verdict } = strength;
  const main = qi[0];
  const of = (...names) => stems.filter(s => names.includes(s.god));
  const seal = of(...seals);
  const wealth = of(...assets);
  const hurt = of('伤官');
  const officer = of('正官');
  const base = branches.map(b => tenGod(day, hideOf(b)[0]));
  const rooted = s => branches.some(b => roots(s.gan, b).length);
  const result = (item, id, label, chapter, note, status = '待核') => ({
    item, branch: { id, label, chapter }, note, status
  });

  if (meet) {
    // 杂气中官透，月令参与的三合又引出伤官。两条线索并列，不宣称已经化局。
    if (store && direct.length === 1 && direct[0].god === '正官' &&
        tenGod(day, hideOf(meet[1])[0]) === '伤官' && seal.length === 2) {
      return result(direct[0], 'guan_shang_yin', '正官遇伤佩印', '论正官取运',
        direct[0].gan + '正官已透，' + meet + '又带来伤官。两处印星能制伤，是否足够还要看根气。');
    }
    return null;
  }

  // 月令本气为官，另有一印合财，另一印仍可护官。不能只因印透就改取印格。
  if (main.god === '正官' && direct.length === 1 && seals.includes(direct[0].god) &&
      seal.length === 2 && wealth.length === 1) {
    const bound = seal.filter(s => HE[s.gan] === wealth[0].gan);
    const free = seal.find(s => HE[s.gan] !== wealth[0].gan);
    if (bound.length === 1 && bound[0].index < 4 && wealth[0].index < 4 && Math.abs(bound[0].index - wealth[0].index) === 1 &&
        free && rooted(free)) {
      return result(main, 'guan_yin', '正官佩印', '论正官取运',
        branches[1] + '月先看正官。' + bound[0].gan + '与' + wealth[0].gan + '相合，另有' +
        free.gan + '印护官。是否合去财星还要另看。');
    }
  }

  if (seals.includes(main.god) && direct.every(i => seals.includes(i.god)) &&
      verdict === '偏强' && factors.deepRoots >= 2 && factors.sealBase.length + seal.length >= 3 &&
      wealth.length === 1 && seal.length && !of('食神', '伤官', '正官', '七杀', '劫财').length && !rooted(wealth[0])) {
    const bound = seal.some(s => HE[s.gan] === wealth[0].gan);
    return result(main, 'yin_use_cai', '印重用财', '论印绶取运',
      '日主有根，印星又多。' + wealth[0].gan + '财可以制印，但在地支没有根。' +
      (bound ? '财星还遇到天干相合，能起多大作用要再看。' : '还要看财星能否得到生扶。'));
  }

  if (main.god === '食神' && self === '木' && '巳午'.includes(branches[1]) &&
      of('正印').length === 1 && seal.length === 1 && of('食神').length &&
      !wealth.length && !of('七杀', '正官').length && rooted(seal[0]) && base.filter(g =>
        ['食神', '伤官'].includes(g)).length >= 2) {
    return result(main, 'shi_summer', '夏木食神见印', '论食神取运',
      '生在夏天，木生火，火又旺。正印属水，在这里能润木，不能见印就说食神受损。');
  }

  if (main.god === '七杀' && officer.length === 1 && hurt.length === 1 &&
      hurt[0].index < 4 && officer[0].index < 4 && Math.abs(hurt[0].index - officer[0].index) === 1 && !wealth.length && !seal.length &&
      direct.every(i => ['七杀', '比肩', '劫财'].includes(i.god))) {
    return result(main, 'sha_quguan', '七杀见官，伤官制官', '论偏官取运',
      '月令以七杀为主，' + hurt[0].gan + '伤官能制' + officer[0].gan +
      '正官。还要看伤官有没有力量，才能判断能否去官留杀。');
  }

  // 建禄无财官，身有多处强根，才单看春木或秋金的食神泄秀。
  if (main.god === '比肩' && !store && verdict === '偏强' && factors.deepRoots >= 2 &&
      of('食神').length >= 2 && !wealth.length && !of('正官', '七杀', '偏印').length &&
      ((self === '木' && '寅卯'.includes(branches[1])) || (self === '金' && '申酉'.includes(branches[1])))) {
    return result(main, 'lujie_shishang', '禄劫用食伤', '论建禄月劫取运',
      (self === '木' ? '春木生火' : '秋金生水') + '，日主有多处根，食神透出，可以泄秀。', '成格');
  }
  return null;
}

// 藏库同五行透出，不能说成同字透出。四支都以食神为本气才考虑印制过旺的食神。
// 月令逢冲仍保留分歧。
export function storeKill({ stems, branches, direct, store, meet }) {
  if (!store || meet || branches.length !== 4 || direct.length !== 1 || direct[0].god !== '食神') return null;
  const kill = stems.find(s => s.gan === store && s.god === '七杀');
  const seal = stems.find(s => seals.includes(s.god));
  const food = stems.find(s => s.god === '食神');
  if (!kill || !food || !seal || seal.index >= food.index ||
      !branches.every(b => element(hideOf(b)[0]) === element(food.gan))) return null;
  return { item: kill, branch: { id: 'sha_food_seal', label: '杀用食制，印制食神', chapter: '论偏官取运' },
    note: branches[1] + '为' + element(store) + '库，天干见' + store + '七杀。四支本气都属' +
      element(food.gan) + '，食神重，' + seal.gan + '印可制食神。', status: '待核' };
}
