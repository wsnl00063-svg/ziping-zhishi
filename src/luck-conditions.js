// 流年条件推演只解释本层，不参与全年合断。分支无法取向时保留具体缺项，
// 不把「喜甲」反推成「不见甲必凶」，不将两种互斥前提算作同年吉凶并见。
import { element, hideOf, tenGod } from './branches.js';
import { GROUP, GOOD, BAD, compareRoots } from './luck-stems.js';

const trim = s => s.replace(/。+$/, '');
const unique = items => [...new Set(items)];
const resolved = paths => paths.some(p => p.tone);
const comparisons = {
  guan: '官星是否有根，财能否生官，印能否护官、帮身',
  cai: '日主能否承财，比劫是在帮身还是分夺所用之财',
  yin: '印是否足以生身，财是在损印还是调节过重的印',
  shi: '食神能否泄秀或生财，有无印来夺食及财来救应',
  shang: '伤官靠财承接还是靠印制护，两者有无相碍',
  sha: '七杀有无制化，制杀者与七杀谁轻谁重',
  ren: '官杀能否制刃，是制伏不足还是已经过重',
  lujie: '月令以外的财官杀食，哪一项有根且能继续起作用'
};
const specific = {
  sha_cai: '财能助杀，也可能破印，须看食能否制杀或印能否化杀生身',
  sha_guan: '官杀是否取清，合去一位后还有谁能制杀',
  guan_daisha: '官杀能否取清，原来制杀或合杀的那一位是否仍可用',
  cai_sha: '是合杀存财、食神制杀，还是财仍在助杀',
  cai_hurt: '伤官能否把比劫的力量转为生财，日主是否承受得住',
  cai_peiyin: '印能否生身任财，财印是否相碍',
  shi_xiao: '食神是否仍能起作用，有无财来制枭护食',
  yin_shishang: '身与印是否都旺，食伤是在泄秀还是泄身过度',
  yin_sha: '杀能否生印，财有没有同时损印、助杀',
  shang_guan: '官能否留用，财印能否化伤或护官',
  shang_daisha: '伤官和七杀哪一方过重，财会不会转而助杀',
  shang_peiyin: '伤是否旺、身是否稍弱，印有没有根且不受财破',
  lujie_sha: '是否有足够的制杀力量，伤官是在制杀还是与杀相合',
  lujie_shishang: '食伤泄秀是否太重，行印是在扶身还是妨碍泄秀',
  ren_uncontrolled: '官杀能否透出制刃，或有食伤承接再生有根之财'
};

function focus(r) {
  const id = r.subPattern?.id || '';
  return specific[id] || comparisons[id.split('_')[0]] || '月令所藏哪一干能透出或会支成用';
}

function describe(r, state, layer) {
  const { gan, god } = state.incoming;
  const zhi = layer.ganZhi[1];
  const known = r.strength.verdict === '强弱未定' ? '' : '，日主' + r.strength.verdict;
  const same = hideOf(zhi).filter(g => element(g) === r.strength.self);
  const branch = '比劫'.includes(GROUP[god]) ?
    (same.length ? zhi + '中也藏同类的' + same.join('、') : zhi + '中没有与日主同类的藏干，透干相助与得根要分开看') :
    zhi + '中藏' + hideOf(zhi).join('、');
  return (r.subPattern?.label || r.pattern) + known + '。本年' + gan + '为' + god +
    '，' + branch + '。';
}

function present(kind, question, lead, paths, chapters = []) {
  return { kind, question, lead, paths, chapters: unique([...chapters, ...paths.flatMap(p => p.chapters || [])]) };
}

function selection(r, layer, state, result) {
  const { trials } = result;
  if (trials?.kind === '取用') {
    const paths = trials.paths.map(p => ({
      ...p, reason: trim(p.reason).replace('本站还没有能判明这组干支方向的规则', '尚缺对应的取运条款')
    }));
    const shared = paths.every(p => !p.tone && p.reason === paths[0].reason);
    if (shared) {
      const labels = paths.map(p => p.label.slice(2)).join('、');
      return present('取用', '换一种取法，哪个条件仍然没解决？', describe(r, state, layer),
        [{ ...paths[0], label: '无论取' + labels.replace(/、([^、]+)$/, '或$1') }], result.chapters);
    }
    return present('取用', '月令以哪一项为用？', describe(r, state, layer), paths, result.chapters);
  }
  const { day, month } = r.strength;
  const hidden = hideOf(month).map(g => g + tenGod(day, g)).join('、');
  const stems = [...state.before.stems, state.incoming];
  const exposed = stems.filter(s => hideOf(month).includes(s.gan));
  const proof = exposed.length ? '可见同字的有' + exposed.map(s => s.label + s.gan).join('、') + '，还须辨能否留用。' :
    '暂未见这些藏干在可用的明干中同字透出。';
  const lead = month + '月藏' + hidden + '。本年透' + state.incoming.gan + state.incoming.god + '。' + proof;
  const lu = ['建禄格','月劫格'].includes(r.pattern);
  const meet = r.pattern === '月令会支';
  const question = lu ? '离开禄劫，哪一项能另取为用？' : meet ?
    '会支与月令透干能否相用？' : '月令藏干中，哪一项已经透清或会支？';
  const detail = lu ? '取官要查财印，取杀要查制伏，取财要查食伤承接。' : meet ?
    '会支与透干同向时可合看，相互牵制时需先查哪一项仍能发挥作用。' :
    '若仅一干透出，先核这一干。若兼透或另有会支，要查能否相互成就。';
  return present('取用待核', question, lead + detail, [],
    [lu ? '论建禄月劫' : meet ? '论用神变化' : r.pattern === '杂气月' ? '论杂气如何取用' : '论用神变化']);
}

// 相对轻重与日主强弱分开。只在相应配合仍成立、来干自由时说明取运专条。
// 这里的方向限于该项有明文的干上作用，不能代替岁运合判。
function paired(r, state, profile, lead) {
  const id = r.subPattern?.id;
  if (!id || !state.after || state.contacts.length || state.priorUncertain ||
      r.phaseGod.warnings.length || r.reversals.length || r.conflict) return null;
  const { has } = state.before;
  const { gan, god } = state.incoming;
  const role = GROUP[god];
  const actor = gan + god;
  const pair = (question, rows, chapter = r.subPattern.chapter) =>
    present('相对轻重', question, lead, rows.map(([label, tone, reason]) =>
      ({ label: '若' + label, tone, reason, chapters: [chapter] })));
  if (['sha_shizhi','lujie_sha_shi'].includes(id) && has('食') && !has('印财官伤') &&
      compareRoots(profile.杀, profile.食) === '待核' && '杀食比劫'.includes(role)) {
    const rows = [
      ['杀重食轻', role === '食' ? GOOD : null, role === '食' ?
        actor + '补足制杀力量' : '需助食神制杀，不能仅凭' + actor + '判吉凶'],
      ['食重杀轻', role === '杀' ? GOOD : null, role === '杀' ?
        actor + '使偏轻的杀得到补充' : '需助偏轻的杀，不能仅凭' + actor + '反断为凶']
    ];
    if (id === 'sha_shizhi') {
      const helps = '比劫'.includes(role) && profile.byStem[r.strength.day].light && r.strength.verdict !== '偏强';
      rows.push(['食杀相当', helps ? GOOD : null, helps ?
        '日主根轻，' + actor + '可以帮身' : '还须查日主根气，身根轻才取助身']);
    }
    return pair('七杀和制杀的食神，哪一方更重？', rows);
  }
  if (id === 'shang_caiyin' && has('财') && has('印') && '财印'.includes(role) &&
      compareRoots(profile.财, profile.印) === '待核') {
    return pair('伤官兼用财印，哪一方较轻？', [
      ['财多印轻', role === '印' ? GOOD : null, role === '印' ? actor + '补印以制伤' : '此时需补印，再见财仍须查财印是否相碍'],
      ['印多财轻', role === '财' ? GOOD : null, role === '财' ? actor + '补财以承伤' : '此时需补财，再见印还须核泄秀是否受阻']
    ]);
  }
  const wealthOpen = !profile.财.heavy && !profile.财.light;
  if (id === 'lujie_cai_shishang' && has('财') && has('食伤') && !has('印官杀') &&
      '印比财'.includes(role) && wealthOpen) {
    const seal = role === '印', wealth = role === '财';
    return pair('财与食伤的分量如何？', [
      ['财食皆重', seal ? GOOD : null, seal ? actor + '扶身以任财食' :
        wealth ? '宜先有印助身，不能直接取再增财为喜' : '比肩并非所忌，但不能仅凭不忌断吉'],
      ['财食皆轻', wealth ? GOOD : BAD, wealth ? actor + '补原局偏轻的财' :
        actor + '再助禄劫，不利于以食伤生财']
    ]);
  }
  if (['shi_shengcai', 'cai_shisheng'].includes(id) && !has('印官杀伤') &&
      '财食比劫'.includes(role) && r.strength.verdict === '强弱未定' &&
      !profile.财.heavy && !profile.食.heavy && !profile.食.light && !profile.财.light) {
    const helps = '比劫'.includes(role);
    return pair('日主与财、食神相比，哪一方更重？', [
      ['身轻而财食重', helps ? GOOD : null, helps ? actor + '可助身任财食' : '先核帮身条件，不能因财食增加就判吉'],
      ['身重而财食轻', helps ? null : GOOD, helps ? '宜助财食，仍须辨比劫能否转而生财' : actor + '有助于食神生财']
    ]);
  }
  if (id === 'shang_shengcai' && has('财') && !has('官杀印') && r.strength.verdict === '强弱未定' &&
      '财伤比劫印'.includes(role) && wealthOpen) {
    const helps = '比劫印'.includes(role);
    return pair('伤官生财，日主与财谁更有力？', [
      ['财旺身轻', helps ? GOOD : null, helps ? actor + '可助身承财' : '先看印比能否扶身，不能只见生财就取吉'],
      ['身强财浅', helps ? null : GOOD, helps ? '此时宜助财，还要看原来的生财之路是否通畅' : actor + '有助于伤官生财']
    ]);
  }
  if (id === 'guan_cai' && has('财') && role === '财' && !has('伤食杀印') &&
      r.strength.verdict === '强弱未定' && !profile.财.heavy && !profile.官.heavy) {
    return pair('是官轻需要财生，还是身轻难任财官？', [
      ['身旺、财轻官弱', GOOD, actor + '生官，补官星不足'],
      ['财官重而身轻', null, '先看印能否助身。仅知财来，不能据此反断偏凶']
    ]);
  }
  if (id === 'sha_cai' && role === '印' && has('财') && !has('食伤官印') &&
      r.strength.verdict === '偏弱' && profile.杀.deep && profile.印.deep) {
    return pair('来印能否化杀生身？', [
      ['财不破印、杀能生印', GOOD, actor + '有根，能承接七杀而生扶偏弱的日主'],
      ['财破印、转而助杀', BAD, '所赖之印受损，原有财星又资杀，身轻少助']
    ], '论偏官');
  }
  return null;
}

// 没有可用的两路结论时，说明真正待比较的两项，不另造强弱结论。
function guide(r, state) {
  const id = r.subPattern?.id;
  const role = GROUP[state.incoming.god];
  if (['shi_shengcai','cai_shisheng'].includes(id) && !state.before.has('官杀印')) {
    return '财食偏重而身轻，先看能否帮身。身能承受而财食偏轻，再看能否助财食。';
  }
  if (id === 'shang_shengcai') return '财旺身轻时看印比能否助身，身强财浅时看能否再生财。';
  if (id === 'sha_shizhi' || id === 'lujie_sha_shi') {
    return '杀重食轻时看能否助食制杀，食重杀轻时看能否助杀。另有财印或官星时，还须查原有制伏是否受损。';
  }
  if (id === 'sha_cai' && role === '印') return '若财不破印，印可化杀生身。若原财损印又助杀，就不能只凭印透取吉。';
  if (id === 'shang_caiyin') return '财多带印时看能否助印，印多带财时看能否助财。';
  if (id === 'guan_cai' || id === 'guan_caiyin') {
    return '身轻先查印比能否助身，官轻先查财能否生官。还须排除伤官、混杀和官星被合。';
  }
  if (id === 'ren_sha') return '杀轻不足以制刃，先查能否助杀。杀太重则先查印比能否扶身。';
  if (id === 'lujie_cai_shishang') return '财食重时喜印扶身，比肩不一定有害。财食轻时宜助财，再助印比则不利。';
  return '还要分辨' + focus(r) + '。';
}

export function explainConditions(r, state, layer, profile, result) {
  if (r.partial || !['分支未合','无分支','轻重','无条款'].includes(result.pending)) return null;
  if (['分支未合','无分支'].includes(result.pending)) return selection(r, layer, state, result);
  const lead = (result.assumption ? '暂按' + result.assumption.name + '取用。' : '') + describe(r, state, layer);
  const trials = result.trials;
  const hint = guide(r, state);
  if (trials?.kind === '身强弱' && resolved(trials.paths)) {
    const paths = trials.paths.map(p => ({
      ...p,
      reason: p.pending === '轻重' ? '还需核对' + focus(r) : p.pending === '无条款' ?
        '该假设下未找到可直接判断本年方向的取运条款' : trim(p.reason)
    }));
    return present('身强弱', '日主能否承受本年的生克？', lead, paths,
      ['论十干得时不旺失时不弱', ...result.chapters]);
  }
  const pair = paired(r, state, profile, lead);
  if (pair) return pair;
  if (result.pending !== '轻重') return null;
  const warning = r.phaseGod.warnings[0] || (r.reversals.length ? '原局另有成败反转，须先辨原有制护是否仍在。' : '');
  return present('轻重待核', r.strength.verdict === '强弱未定' ? '还缺哪项轻重或制护条件？' :
    '日主强弱已判，还要看什么？', lead + hint + (warning ? ' ' + warning : ''), [],
    [...result.chapters, ...(r.subPattern?.id === 'sha_cai' && GROUP[state.incoming.god] === '印' ?
      ['论偏官','论相神紧要'] : [])]);
}

export function conditionText(conditions) {
  if (!conditions) return [];
  return [
    conditions.question, conditions.lead,
    ...conditions.paths.map(p => p.label + ' → ' + (p.tone || '待核') + '。' + trim(p.reason) + '。'),
    conditions.scope,
    '依据　' + conditions.chapters.map(c => '《' + c + '》').join('')
  ];
}
