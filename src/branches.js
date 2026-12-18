import { LunarUtil } from 'lunar-javascript';

export const CLASH = { 子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅', 卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳' };
export const HE = { 甲: '己', 己: '甲', 乙: '庚', 庚: '乙', 丙: '辛', 辛: '丙', 丁: '壬', 壬: '丁', 戊: '癸', 癸: '戊' };
export const PAIR = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' };
// 同一张表供原局、岁运核对、干支关系与复制文本使用。
const GROUPS = [
  ...['申子辰三合水局', '亥卯未三合木局', '寅午戌三合火局', '巳酉丑三合金局']
    .map((name) => ({ kind: '三合', branches: name.slice(0, 3), name })),
  ...['寅卯辰东方木局', '巳午未南方火局', '申酉戌西方金局', '亥子丑北方水局']
    .map((name) => ({ kind: '三会', branches: name.slice(0, 3), name: name + '（三会）' })),
  ...['寅巳申', '丑未戌'].map((branches) => ({ kind: '三刑', branches, name: branches + '三刑' }))
];
export const tenGod = (day, gan) => LunarUtil.SHI_SHEN[day + gan];
export const hideOf = (zhi) => LunarUtil.ZHI_HIDE_GAN[zhi] || [];
export const element = (gan) => LunarUtil.WU_XING_GAN[gan];

// Same-element hidden stems are evidence to inspect, never a strength score.
export const roots = (gan, zhi) => hideOf(zhi).filter((stem) => element(stem) === element(gan));

// 正午只用来估算历法和起运。保留展示用的时柱占位，但不能当作原局证据。
export function knownPillars(pillars) {
  return pillars[3]?.estimated ? pillars.slice(0, 3) : pillars;
}

export const isFormation = group => group.kind === '三合' || group.kind === '三会';

// 统一干位判据。争合须待核，既不能作已合去，也不能当作自由干提供救应。
export function bindingOf(target, stems, combines) {
  const pairs = combines.filter(c => (c.type === 'adjacent' || c.type === 'spaced') &&
    c.indices.includes(target.index) && stems.some(s => s.index !== target.index && c.indices.includes(s.index)));
  const partners = stems.filter(s => s.index !== target.index && pairs.some(p => p.indices.includes(s.index)));
  const status = !partners.length ? 'free' : partners.length > 1 || pairs.some(c => c.contested) ? 'contested' : 'paired';
  return { status, partners };
}

export function binderOf(target, stems, combines) {
  if (!target) return null;
  const { status, partners } = bindingOf(target, stems, combines);
  return status === 'paired' ? partners[0] : null;
}

export function completeGroups(branches) {
  const seen = new Set(branches);
  return GROUPS.filter((group) => [...group.branches].every((b) => seen.has(b)));
}
