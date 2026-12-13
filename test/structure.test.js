import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzePeriods } from '../src/relations.js';
import { analyzeLuckDetailed, judgeChart } from '../src/zhenquan.js';
import { assessStrength, monthConflict, readingRows, rootKind } from '../src/structure.js';

const pillars = text => text.split(' ').map(([gan, zhi]) => ({ gan, zhi }));
const read = text => judgeChart(pillars(text));

// 《论财》按篇内四柱核对取用条件，不把命主身份作为程序输入。
const cases = [
  ['葛参政', '壬申 壬子 戊午 乙卯', '正财格', /财能生官/],
  ['杨侍郎', '壬寅 壬寅 庚辰 辛巳', '偏财格', /符合财用食生/],
  ['吴榜眼', '庚戌 戊子 戊子 丙辰', '正财格', /食神和印分在年、时两端/],
  ['汪学士', '甲子 辛未 辛酉 壬辰', '正财格', /伤官只透一位/],
  ['王太仆', '丙辰 癸巳 壬戌 壬寅', '偏财格', /丙火透出，戊土留在地支/]
];
for (const [name, natal, pattern, path] of cases) {
  test('《论财》' + name + '的取用条件', () => {
    const r = read(natal);
    assert.equal(r.pattern, pattern);
    assert.match(r.path, path);
  });
}

test('原例与反例分开，财用食生须核身强、比劫和官杀', () => {
  assert.equal(read('壬寅 壬寅 庚辰 辛巳').status, '成格');
  assert.notEqual(read('壬寅 壬寅 庚辰 丁巳').status, '成格');
  assert.notEqual(read('壬寅 壬寅 庚寅 辛卯').status, '成格');
  assert.doesNotMatch(read('戊辰 癸巳 壬戌 壬寅').path, /丙火透出/);
});

test('《论十干得时不旺失时不弱》藏干与长生、墓库、余气分开', () => {
  for (const [day, zhi, expected] of [
    ['壬', '申', '长生'], ['壬', '亥', '本气'], ['壬', '辰', '墓库'], ['壬', '丑', '余气'],
    ['甲', '未', '墓库'], ['乙', '辰', '余气'], ['乙', '戌', ''], ['丁', '丑', ''],
    ['乙', '午', ''], ['丁', '酉', '']
  ]) assert.equal(rootKind(day, zhi), expected, day + zhi);
  const spring = assessStrength(pillars('庚申 辛卯 甲子 己丑'));
  const autumn = assessStrength(pillars('甲寅 壬申 乙卯 癸亥'));
  assert.notEqual(spring.verdict, '偏强');
  assert.equal(autumn.verdict, '偏强');
});

test('孤根受冲或缺时柱时，不武断判强弱', () => {
  assert.match(read('丙辰 癸巳 壬戌 壬寅').strength.reason, /逢冲/);
  const r = read('壬寅 壬寅 庚辰');
  assert.equal(r.strength.verdict, '强弱未定');
  assert.equal(r.status, '待核');
  assert.doesNotMatch(r.strength.evidence, /时支|时干/);
});

test('《论用神变化》同一月支，不同透干会改变取用主次', () => {
  for (const [text, main, secondary] of [
    ['甲子 丙寅 辛卯 辛亥', '正财', '正官'],
    ['甲子 丙寅 癸卯 辛亥', '伤官', '正财'],
    ['壬子 戊申 乙卯 乙亥', '正官', '正印'],
    ['壬子 戊申 丙午 乙亥', '偏财', '食神制杀']
  ]) {
    const r = read(text);
    assert.equal(r.usefulGod, main, text);
    assert.equal(r.secondary, secondary);
    assert.ok(r.chapters.includes('论用神变化'));
  }
  assert.equal(read('乙丑 丙寅 辛卯 辛亥').usefulGod, '正官');
  assert.equal(read('甲子 丙寅 辛卯 戊子').pattern, '多干并透');
});

test('《论刑冲会合解法》冲、合、合支另入三合、重复地支分开核对', () => {
  assert.equal(monthConflict([...'卯酉寅巳']).type, 'direct');
  assert.equal(monthConflict([...'卯酉戌巳']).type, 'relief');
  assert.equal(monthConflict([...'卯酉辰巳']).type, 'relief');
  assert.equal(monthConflict([...'卯酉巳丑']).type, 'relief');
  assert.equal(monthConflict([...'子午丑巳']).type, 'relief');
  assert.equal(monthConflict([...'子午丑巳酉']).type, 'competing');
  assert.equal(monthConflict([...'子午丑巳子']).type, 'mixed');
  const prior = pillars('甲子 庚午 乙丑 辛巳');
  const [luck] = analyzePeriods(prior, pillars('癸酉'));
  assert.match(luck.focus, /丑既与子合.*巳酉丑.*相冲仍要保留/);
});

test('《论行运成格变格》丁生辰月，原见壬，戊运伤官与正官并见；重复出现不重报', () => {
  const natal = pillars('壬子 甲辰 丁丑 辛亥');
  const selected = pillars('戊寅 戊午');
  const layers = analyzePeriods(natal, selected);
  const notes = analyzeLuckDetailed(natal, judgeChart(natal), layers, selected);
  assert.match(layers[0].focus, /伤官与先前的正官/);
  assert.doesNotMatch(layers[1].focus, /伤官与先前的正官/);
  assert.doesNotMatch(notes[1].transformNotes.join(''), /另一藏干/);
});

test('财格遇运得根、冲合并见，流年补齐三会不反改原局', () => {
  const natal = pillars('壬寅 乙巳 壬午 乙巳');
  const r = judgeChart(natal);
  const base = structuredClone(r);
  const layers = analyzePeriods(natal, pillars('戊申 丁未 壬寅 癸丑 庚申'));
  const rows = readingRows(r, layers);
  assert.equal(rows[0].title, '壬水偏弱');
  assert.equal(r.pattern, '偏财格');
  assert.match(r.path, /木又生火.*金和水/);
  assert.match(rows[2].body, /申中藏壬.*申冲寅.*与巳合.*戊土又克壬水/);
  assert.match(rows[3].body, /凑齐三会.*火是壬水的财星.*大运申/);
  assert.deepEqual(rows, readingRows(r, layers.slice(0, 3)));
  assert.deepEqual(r, base);
});

test('《论刑冲会合解法》卯日冲酉月、子时刑卯，未知时辰不借用大运作时支', () => {
  const known = read('己巳 辛酉 乙卯 丙子');
  assert.equal(known.conflict.type, 'mixed');
  assert.match(known.conflict.text, /子又与卯相刑/);
  const [luck] = analyzePeriods(pillars('己巳 辛酉 乙卯'), pillars('甲子'));
  assert.equal(luck.change.conflictType, 'direct');
  assert.doesNotMatch(luck.focus, /时支/);
});
