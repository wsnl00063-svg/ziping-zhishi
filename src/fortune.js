import { knownPillars } from './branches.js';
import { GROUP, GOOD, BAD, rootProfile } from './luck-stems.js';
import { periodVerdict } from './luck-period.js';
import { conditionText } from './luck-conditions.js';
import { reconcile } from './luck-state.js';
import { MIXED, OPEN, STABLE, unresolved } from './luck-sequence.js';

export const FORTUNE_NOTE = '吉凶按《子平真诠》的格局喜忌推演。流年从立春算起，按取运法类推。平稳只指本层有制护，规则未覆盖表示本站尚无足够依据。现实推测是本站的对照假设，不能可靠预知具体事件。';

function natalVerdict(r) {
  const seq = r.sequence;
  const evidence = [];
  const references = new Set(['论用神成败救应']);
  const describe = (tone, reason) => ({ tone, reason, evidence, chapters: [...references] });
  if (r.usefulGod) {
    const helpers = r.phaseGod.candidates.filter(c => !c.boundBy.length)
      .map(c => c.label + c.gan + '（' + c.role + '）');
    evidence.push('取用为' + r.usefulGod + (helpers.length ? '，相神候选有' + helpers.join('、') : '') + '。');
    if (helpers.length) references.add('论相神紧要');
  }
  if (seq) {
    evidence.push(seq.source + ' · ' + seq.positions + (seq.direction ? '，先后这一项' + seq.direction : ''));
    references.add('论生克先后分吉凶');
  }
  if (r.conflict) {
    references.add('论刑冲会合解法');
    if (r.mixedMonth) references.add('论墓库刑冲之说');
    evidence.push(r.conflict.text);
  }
  if (r.reversals.length) {
    references.add('论用神因成得败因败得成');
    evidence.push(...r.reversals.map(item => item.text));
  }
  if (r.phaseGod.warnings.length) {
    evidence.push(...r.phaseGod.warnings);
    references.add('论相神紧要');
  }
  const hurt = r.reversals.some(x => x.type === 'cheng_to_bai');
  const saved = r.reversals.some(x => x.type === 'bai_to_cheng');
  const helper = r.phaseGod.candidates.find(c => c.boundBy.length === 1);
  if (helper && !saved && r.phaseGod.candidates.length === 1 &&
      r.combines.some(pair => !pair.contested && ['adjacent','spaced'].includes(pair.type) &&
        pair.indices.includes(helper.index) && pair.indices.includes(helper.boundBy[0]))) {
    const other = r.evidence.stems.find(s => s.index === helper.boundBy[0]);
    if (r.subPattern?.id === 'guan_shang_yin' && GROUP[other.god] === '财') {
      return describe(BAD, helper.gan + '印被' + other.gan + '财合住，不能再用此印制伤护官。');
    }
    if (r.subPattern?.id === 'cai_sha' && helper.god === '食神') {
      return describe(BAD, helper.gan + '食神被' + other.gan + '合住，制杀生财失去所赖之相。');
    }
  }
  const opposed = (r.conflict && r.conflict.type !== 'earth') || r.phaseGod.warnings.length || hurt;
  if (seq?.direction) {
    const pair = seq.explanation;
    const competing = seq.direction === GOOD ? opposed : saved;
    const more = r.evidence.stems.some(s => s.god === '七杀') && r.pattern === '正官格';
    if (!r.usefulGod) return describe(OPEN, pair + '，单看干位' + seq.direction + '。月令取用未定，不能推及全局。');
    if (['mixed', 'relief', 'tomb'].includes(r.conflict?.type) || r.phaseGod.warnings.length) {
      return describe(OPEN, pair + '。另有冲合或相神去留待核，不能只据干位定向。');
    }
    if (competing || more) return describe(MIXED, pair + '。另有' +
      (more ? '官杀混杂' : r.conflict ? '月令冲合' : saved ? '救应' : '相神或原局受损') + '，两面都要计入。');
    return describe(seq.direction, pair + '。' + (seq.direction === GOOD
      ? '计入先后，原有的牵制有解。' : '计入先后，原有配合受到破坏。'));
  }
  if (!r.usefulGod) return describe(OPEN, r.reasons[0] || '取用尚不明确。');
  if (seq && !seq.direction) return describe(OPEN, seq.explanation + '。');
  const exposed = r.evidence.stems;
  const has = kind => exposed.some(s => GROUP[s.god] === kind);
  const branch = r.subPattern?.id;
  // 《论十干合而不合》特指甲生寅卯、月时两辛而年丙合月辛。
  // 官有留用只说明这一合无伤，不据此宣称全局成格。
  const retained = r.combines.find(pair => pair.retainsOfficer);
  if (retained && r.usefulGod === '正官') {
    references.add('论十干合而不合');
    return describe(OPEN, retained.text + '。其余制护条件仍须另查。');
  }
  const officerHeld = r.usefulGod === '正官' && r.combines.some(pair =>
    ['adjacent', 'spaced'].includes(pair.type) &&
    exposed.some(s => s.god === '正官' && pair.indices.includes(s.index)));
  if (officerHeld) {
    references.add('论十干合而不合');
    return describe(OPEN, '所用正官另逢他干相合，能否继续起作用尚不明确。');
  }
  if (r.conflict?.type === 'water' && !saved && !r.phaseGod.warnings.length) {
    return describe(BAD, r.conflict.text);
  }
  if (r.status === '成格' && !opposed && !saved) {
    return describe(GOOD, r.saves.length ? r.saves.join('，') + '。' : r.reasons.at(-1));
  }
  if (r.status === '有破' && !saved && !r.phaseGod.warnings.length &&
      (!r.conflict || ['direct', 'water', 'earth'].includes(r.conflict.type))) {
    return describe(BAD, (r.conflict?.type !== 'earth' && r.conflict?.text) ||
      (r.breaks.length ? r.breaks.join('，') : r.reasons.at(-1)) + '。');
  }
  if (!opposed && !saved && !r.specialPattern) {
    if (r.saves.length && !r.breaks.length && r.status === '未纯') {
      return describe(GOOD, r.saves.join('，') + '。取配合之利，用神未透，仍未成全。');
    }
    if (r.breaks.length && !r.saves.length && r.status === '未纯') {
      return describe(BAD, r.breaks.join('，') + '。原局有受损条件，未见明确救应。');
    }
    if (branch === 'lujie_cai_shishang' && !has('印')) return describe(GOOD, '禄劫透财，另有食伤化劫生财，取其有助。');
    if (branch === 'cai_guan' && !has('食') && !has('印') && r.strength.verdict === '偏强' &&
        r.phaseGod.candidates.some(c => c.rooted && c.god === '正官')) {
      return describe(GOOD, '财能生官，官有根，日主也有承接的条件。');
    }
    if (branch === 'cai_sha' && !has('印') && !has('食') && !has('伤') &&
        !r.phaseGod.candidates.some(c => c.rescueTarget != null)) {
      return describe(BAD, '财透七杀，未见食伤制杀或合杀存财的配合。');
    }
    if (branch === 'sha_plain' && !has('伤')) {
      return describe(OPEN, '七杀还缺能明确制伏或转化它的配合。');
    }
  }
  if (hurt || saved || r.status === '未纯' || opposed) {
    return describe(OPEN, '原局的配合和限制尚不能分出主次。' + r.reasons.slice(0, 2).map(x => x.replace(/。$/, '')).join('，') + '。');
  }
  return describe(OPEN, r.primaryNote || r.path || r.reasons[0]);
}

// 现代生活中的观察指标是可被反例推翻的假设，不作古文引语，也不反向调整命盘。
const THEMES = {
  官: ['职责与考评', '更可能获得正式分工、通过考评或落实任命', '更可能遇到职责调整、评审退回或任命推迟'],
  财: ['收入与结算', '约定的报酬或款项更可能按期到账', '更可能出现回款延期或实际报酬低于约定'],
  印: ['学习与支持', '申请的培训、资格或协助更可能落实', '学习安排或已申请的支持更可能中断、延期'],
  食: ['成果交付', '准备中的作品或项目更可能如期交付', '交付前更可能反复返工或延后验收'],
  杀: ['任务压力', '限期任务更可能按期完成并通过验收', '限期任务更可能临时加码或未能按期完成']
};

function observation(r, tone) {
  const kind = GROUP[r.usefulGod];
  const topic = THEMES[kind] || (kind === '伤' || r.usefulGod === '食伤' ? THEMES.食 :
    r.usefulGod === '财星' ? THEMES.财 : THEMES.官);
  const [name, good, bad] = topic;
  if (tone === STABLE) return '本层有制护，未见明确的新增顺逆，不能据此推断现实中的事情没有变化。';
  if (!r.usefulGod) return unresolved(tone) ? '取用还未确定，无法从这组条件推出具体事件。'
    : '本层可辨生克方向，尚不能指定某一类现实事件。';
  if (unresolved(tone)) return '对' + name + '缺少可区分顺逆的依据，不作单向预测。';
  if (tone === MIXED) return name + '方面可能有反复，同一件事可能先有进展，又遇到延期或调整。';
  return name + '方面，' + (tone === GOOD ? good : bad) + '。';
}

const PENDING = {
  无分支: '月令还不能确定取用，这一年也没补足条件。',
  分支未合: '按不同取法核对，尚不能得到一致的年度判断。',
  干合: '有天干相合，合后能否继续制护还需核对。',
  岁运合: '大运与流年两干相合，去留尚难确定。',
  轻重: '正文须先分轻重或辨制护，盘中条件还不能确定。',
  会局: '今年补齐了涉及月令的组合，原来的取用可能变化。',
  运变: '大运已改变月令的配合，须先辨原取用是否仍成立。',
  运中待核: '大运仍有未解的相反作用，不能只按流年一项定向。',
  冲合: '干支作用有冲突，或另有会合、重复，影响尚难分清。',
  库冲: '四库相冲，单凭冲动不足以判定这一年的方向。',
  无条款: '当前规则未能判明这组条件的喜忌，仍需核对原文。'
};

export function annualForecast(input, r, layers, year) {
  const pillars = knownPillars(input);
  if (pillars.length < 4 || r.partial) return null;
  const natal = natalVerdict(r);
  const profile = rootProfile(pillars);
  const fortune = periodVerdict(pillars, r, layers[0], profile);
  // 运支可以给原来的根气增减条件。保留原局强弱，不把运干当作出生时已透。
  const parent = fortune ? { ...layers[0], held: fortune.held, judgment: fortune } : null;
  const yearProfile = parent ? rootProfile(pillars, parent.ganZhi[1],
    !fortune.pending && !fortune.held?.length ? parent.ganZhi[0] : null, fortune.held) : profile;
  const annual = periodVerdict(pillars, r, layers[1], yearProfile, parent);
  const { tone, pending, blocked } = reconcile(fortune, annual);
  if (blocked) {
    annual.evidence = [...(annual.evidence || []), ...new Set(blocked.map(e => '大运仍待核对的作用为“' + e.reason + '”。'))];
    annual.chapters = [...new Set([...annual.chapters, ...blocked.flatMap(e => e.chapters)])];
  }
  const revised = annual.replaces?.length && !annual.pending;
  const summary = pending ? annual.binding?.summary || PENDING[pending]
    : revised ? '流年改变了' + annual.replaces.map(k => k === 'month' ? '月令冲合' : '运干的制护').join('和') +
      '，按变化后仍有效的条件判断。' + (tone === MIXED ? '另有未解的相反作用。' : '')
    : tone === STABLE ? '本年有制护，未见明确的新增顺逆。'
    : annual.conditional && !r.usefulGod ? '原局主次未定，仅就岁运新增的配合判断。'
    : annual.conditional ? '分别核对尚未确定的条件后，流年方向一致。' +
      (tone === MIXED && annual.tone !== MIXED ? '另有大运中的相反作用。' : '')
    : tone === MIXED ? '有利与不利条件各有依据，未见彼此消解。'
    : !fortune ? '尚未起运，流年直接对照原局。'
    : fortune.tone === tone ? '大运与流年指向一致。' : '主要依据这年的变化。';
  const rows = [
    { title: '原局 · ' + r.pattern, ...natal },
    ...(fortune ? [{ title: '大运 · ' + layers[0].ganZhi, ...fortune }] : []),
    { title: '流年 · ' + layers[1].ganZhi + (blocked ? '（仅看流年）' : ''), ...annual }
  ];
  const outlook = pending === '运中待核' ? '大运与流年的证据尚未理清，暂不推测年度事件。'
    : unresolved(tone) && fortune && !unresolved(fortune.tone) && fortune.tone !== STABLE
    ? '仅就这步大运看，' + observation(r, fortune.tone)
    : unresolved(tone) && natal.tone !== OPEN ? '仅就原局长期倾向看，' + observation(r, natal.tone)
    : observation(r, tone);
  // 假设仅供阅读，不能参加 reconcile、现实推测或全年的方向统计。
  const info = pending ? annual.conditions : null;
  const tones = new Set(info?.paths.map(p => p.tone).filter(Boolean));
  const directed = tones.has(GOOD) || tones.has(BAD) || tones.has(MIXED);
  const opposite = tones.has(GOOD) && tones.has(BAD);
  const displayTone = directed ? '条件推演' : tone;
  const reading = opposite ? '两种前提得出的吉与凶不能合并。' :
    directed ? '方向只在相应前提下成立。' : summary;
  const conditions = info ? {
    ...info,
    scope: info.paths.length ? (info.kind === '相对轻重' ? '这里仅看流年天干在各前提下的作用，' : '以上分开看流年的作用，') +
      (fortune?.pending ? '大运另有未决条件，' : '') + '全年方向仍待核。' :
      '这些条件还不足以判断全年方向。'
  } : null;
  return {
    year, heading: year + '年 · ' + layers[1].ganZhi + ' · ' + displayTone, displayTone, conditions,
    tone, pending, basis: '原局' + natal.tone + (fortune ? '，大运' + fortune.tone : '') + '。' + reading, rows, prediction: outlook
  };
}

export function periodReason(row) {
  // 合前、不同留法、原局可能是三个不同分支。不能把原局篇名冠在合后判断上。
  if (row.review) {
    const { kind, before, paths } = row.review;
    const name = view => view.branch || view.pattern;
    const candidates = [...new Set(paths.map(p => name(p.after)))];
    const type = ({ 原运同字: '原局和运干同字', 原局多位: '原局有多位可合',
      运干待核: '运中配合仍待核', 原食已合: '原局食神已合' })[kind] || kind;
    const changes = candidates.length ? '，合后候选为' + candidates.join('、') : '';
    return type + '（合前为' + name(before) + changes + '）。' + row.reason;
  }
  const source = row.basisPattern;
  return (source ? '依格取运（《' + source.chapter + '》 · ' + source.label + '）：' : '') + row.reason;
}

export function forecastText(report) {
  return [report.heading, report.basis, ...conditionText(report.conditions),
    (report.trial ? '试算说明　' : '现实推测（待验证）　') + report.prediction,
    ...report.rows.flatMap(row => [
      '〔' + row.tone + '〕' + row.title + '　' + periodReason(row),
      ...(row.evidence || []),
      ...(row.review?.evidence || []),
      '依据　' + row.chapters.map(name => '《' + name + '》').join('、')
    ]), FORTUNE_NOTE].join('\n');
}
