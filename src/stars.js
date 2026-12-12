const ZHI = '子丑寅卯辰巳午未申酉戌亥';

const TIAN_YI = {
  甲: '丑未', 戊: '丑未', 庚: '丑未',
  乙: '子申', 己: '子申',
  丙: '亥酉', 丁: '亥酉',
  壬: '卯巳', 癸: '卯巳',
  辛: '午寅'
};

const WEN_CHANG = {
  甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申',
  己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯'
};

const LU = {
  甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳',
  己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子'
};

const YANG_REN = { 甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子' };

const JIN_YU = {
  甲: '辰', 乙: '巳', 丙: '未', 丁: '申', 戊: '未',
  己: '申', 庚: '戌', 辛: '亥', 壬: '丑', 癸: '寅'
};

const GROUP = {
  申: '申子辰', 子: '申子辰', 辰: '申子辰',
  寅: '寅午戌', 午: '寅午戌', 戌: '寅午戌',
  巳: '巳酉丑', 酉: '巳酉丑', 丑: '巳酉丑',
  亥: '亥卯未', 卯: '亥卯未', 未: '亥卯未'
};

const GROUP_STAR = {
  申子辰: { 桃花: '酉', 驿马: '寅', 华盖: '辰', 将星: '子', 劫煞: '巳', 亡神: '亥' },
  寅午戌: { 桃花: '卯', 驿马: '申', 华盖: '戌', 将星: '午', 劫煞: '亥', 亡神: '巳' },
  巳酉丑: { 桃花: '午', 驿马: '亥', 华盖: '丑', 将星: '酉', 劫煞: '寅', 亡神: '申' },
  亥卯未: { 桃花: '子', 驿马: '巳', 华盖: '未', 将星: '卯', 劫煞: '申', 亡神: '寅' }
};

const GU_CHEN = { 亥: '寅', 子: '寅', 丑: '寅', 寅: '巳', 卯: '巳', 辰: '巳', 巳: '申', 午: '申', 未: '申', 申: '亥', 酉: '亥', 戌: '亥' };
const GUA_SU = { 亥: '戌', 子: '戌', 丑: '戌', 寅: '丑', 卯: '丑', 辰: '丑', 巳: '辰', 午: '辰', 未: '辰', 申: '未', 酉: '未', 戌: '未' };

const HONG_LUAN = { 子: '卯', 丑: '寅', 寅: '丑', 卯: '子', 辰: '亥', 巳: '戌', 午: '酉', 未: '申', 申: '未', 酉: '午', 戌: '巳', 亥: '辰' };
const TIAN_XI = { 子: '酉', 丑: '申', 寅: '未', 卯: '午', 辰: '巳', 巳: '辰', 午: '卯', 未: '寅', 申: '丑', 酉: '子', 戌: '亥', 亥: '戌' };

const TIAN_DE = {
  寅: { kind: 'gan', value: '丁' }, 卯: { kind: 'zhi', value: '申' }, 辰: { kind: 'gan', value: '壬' },
  巳: { kind: 'gan', value: '辛' }, 午: { kind: 'zhi', value: '亥' }, 未: { kind: 'gan', value: '甲' },
  申: { kind: 'gan', value: '癸' }, 酉: { kind: 'zhi', value: '寅' }, 戌: { kind: 'gan', value: '丙' },
  亥: { kind: 'gan', value: '乙' }, 子: { kind: 'zhi', value: '巳' }, 丑: { kind: 'gan', value: '庚' }
};

const YUE_DE = {
  寅: '丙', 午: '丙', 戌: '丙',
  申: '壬', 子: '壬', 辰: '壬',
  亥: '甲', 卯: '甲', 未: '甲',
  巳: '庚', 酉: '庚', 丑: '庚'
};

function add(map, pillarIndex, name) {
  if (!map[pillarIndex].includes(name)) map[pillarIndex].push(name);
}

function matchBranch(map, pillars, zhi, name) {
  pillars.forEach((pillar, index) => {
    if (pillar.zhi === zhi) add(map, index, name);
  });
}

export function pillarStars(pillars, dayGan, yearZhi, monthZhi) {
  const found = pillars.map(() => []);
  pillars.forEach((pillar, index) => {
    if (TIAN_YI[dayGan].includes(pillar.zhi)) add(found, index, '天乙贵人');
    if (pillar.zhi === WEN_CHANG[dayGan]) add(found, index, '文昌');
    if (pillar.zhi === LU[dayGan]) add(found, index, '禄神');
    if (pillar.zhi === YANG_REN[dayGan]) add(found, index, '羊刃');
    if (pillar.zhi === JIN_YU[dayGan]) add(found, index, '金舆');
  });

  for (const anchor of [yearZhi, pillars[2].zhi]) {
    const group = GROUP_STAR[GROUP[anchor]];
    if (!group) continue;
    Object.entries(group).forEach(([name, zhi]) => matchBranch(found, pillars, zhi, name));
  }
  matchBranch(found, pillars, GU_CHEN[yearZhi], '孤辰');
  matchBranch(found, pillars, GUA_SU[yearZhi], '寡宿');
  matchBranch(found, pillars, HONG_LUAN[yearZhi], '红鸾');
  matchBranch(found, pillars, TIAN_XI[yearZhi], '天喜');

  const tianDe = TIAN_DE[monthZhi];
  const yueDe = YUE_DE[monthZhi];
  pillars.forEach((pillar, index) => {
    if (tianDe.kind === 'gan' && pillar.gan === tianDe.value) add(found, index, '天德');
    if (tianDe.kind === 'zhi' && pillar.zhi === tianDe.value) add(found, index, '天德');
    if (pillar.gan === yueDe) add(found, index, '月德');
  });
  return found;
}

export function zhiIndex(zhi) {
  const index = ZHI.indexOf(zhi);
  if (index < 0) throw new Error('无效地支');
  return index;
}
