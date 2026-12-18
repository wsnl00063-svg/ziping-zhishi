import { GOOD, BAD } from './luck-stems.js';
import { MIXED, unresolved } from './luck-sequence.js';

// 仅对一个确实未决的前提分开看。不能投票，不能把一种假设下的吉和
// 另一种假设下的凶合称「吉凶并见」。大运证据的去留也必须一致。
export function commonJudgment(paths, title, chapter) {
  if (paths.length < 2) return null;
  const first = paths[0].result;
  const keys = list => [...new Set(list ?? [])].sort().join('|');
  if (![GOOD, BAD, MIXED].includes(first?.tone)) return null;
  for (const { result } of paths) {
    if (!result || result.pending || result.tone !== first.tone ||
        keys(result.replaces) !== keys(first.replaces) || keys(result.held) !== keys(first.held)) return null;
    const facts = result.effects ?? [];
    if (facts.length === 0 || facts.some(e => unresolved(e.tone))) return null;
    const needed = first.tone === MIXED ? [GOOD, BAD] : [first.tone];
    if (needed.some(t => !facts.some(e => e.tone === t))) return null;
  }
  const effects = paths.flatMap(p => p.result.effects);
  // 同一支根在不同假设下只算一次。后层仍按原有来源而非票数复核。
  const distinct = new Map(effects.map(e => [JSON.stringify([e.source, e.reason, e.tone, e.targets]), e]));
  return {
    tone: first.tone, reason: title + '，各条路径均' + first.tone, conditional: true,
    chapters: [...new Set([chapter, ...paths.flatMap(p => p.result.chapters)])],
    evidence: paths.flatMap(({ label, result }) => [label + '，' + result.reason + '。', ...(result.evidence || [])]),
    held: first.held || [], replaces: first.replaces || [], effects: [...distinct.values()]
  };
}

export function compareStrengths(r, main, run) {
  if (r.strength.verdict !== '强弱未定' || !['轻重','无条款'].includes(main.pending) ||
      r.partial || r.reversals.length || r.phaseGod.warnings.length) return main;
  const paths = ['偏强','偏弱'].map(verdict => ({
    label: '若日主' + verdict,
    result: run({ ...r, strength: { ...r.strength, verdict } })
  }));
  return commonJudgment(paths, '身强弱尚未定，分按身强、身弱核对', '论十干得时不旺失时不弱') ||
    { ...main, trials: describeTrials('身强弱', paths) };
}

// 只保留展示所需的事实。假设里的受合位置、替代关系和作用不能流入下一层。
export function describeTrials(kind, paths) {
  return {
    kind,
    paths: paths.map(({ label, result }) => ({
      label, tone: unresolved(result.tone) ? null : result.tone,
      pending: result.pending, reason: result.reason, chapters: result.chapters
    }))
  };
}
