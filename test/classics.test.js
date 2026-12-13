import assert from 'node:assert/strict';
import test from 'node:test';
import { buildClassicChart, defaultSelection } from '../src/chart.js';
import { CLASSIC_CASES, CLASSIC_GROUPS, classicById } from '../src/classics.js';
import { formatChartText } from '../src/export.js';
import { analyzePeriods } from '../src/relations.js';

test('《子平真诠》26个原著经典命例均可正确构盘、排大运与完整核对', () => {
  assert.equal(CLASSIC_CASES.length, 26);
  const seenIds = new Set();

  for (const example of CLASSIC_CASES) {
    assert.ok(!seenIds.has(example.id), '重复 id: ' + example.id);
    seenIds.add(example.id);
    assert.ok(CLASSIC_GROUPS.includes(example.chapter), '未分组篇目: ' + example.chapter);

    const chart = buildClassicChart(example);
    assert.equal(chart.isClassic, true);
    assert.equal(chart.pillars.length, 4);
    assert.equal(chart.dayun.length, 8);
    assert.ok(chart.reading.pattern);
    assert.ok(chart.reading.quality);
    assert.ok(chart.reading.kinship);

    // 验证默认选中与纯文本导出无异常
    const sel = defaultSelection(chart);
    assert.equal(sel.dayun, 0);
    const dayun = chart.dayun[sel.dayun];
    const layers = analyzePeriods(chart.pillars, [dayun.detail]);
    const text = formatChartText({ chart, dayun, layers });
    assert.match(text, /【《子平真诠》原著命例研学】/);
    assert.match(text, new RegExp(`出处：《${example.chapter}》 · ${example.title.replace(/[()（）]/g, '.')}`));
    assert.doesNotMatch(text, /undefined|NaN/);
  }
});

test('原著代表性命例格局、细分支、因败得成、杂格与大运顺逆严格对齐原著', () => {
  // 李参政（论正官）：庚年男命顺行，乙合庚杀（合杀留官）
  const li = buildClassicChart(classicById('guan-li'));
  assert.equal(li.yun.forward, true);
  assert.equal(li.dayun[0].ganZhi, '丙戌');
  assert.equal(li.reading.pattern, '正官格');
  assert.equal(li.reading.subPattern.id, 'guan_daisha');
  assert.ok(li.reading.reasons.some((r) => /合杀留官/.test(r)));

  // 朱尚书（论印绶）：年丙时壬中隔月干戊印 -> 因败得成
  const zhu = buildClassicChart(classicById('yin-zhu'));
  assert.equal(zhu.reading.pattern, '正印格');
  assert.ok(zhu.reading.reversals.some((r) => r.type === 'bai_to_cheng' && /中隔月干戊正印阻挡/.test(r.text)));

  // 李状元（论印绶）：印格用食伤
  const liZhuangyuan = buildClassicChart(classicById('yin-li'));
  assert.equal(liZhuangyuan.reading.pattern, '正印格');
  assert.equal(liZhuangyuan.reading.subPattern.id, 'yin_shishang');

  // 蔡贵妃（论伤官）：己年女命顺行（阴女顺行），伤官用杀印
  const cai = buildClassicChart(classicById('shang-cai'));
  assert.equal(cai.gender, '女');
  assert.equal(cai.yun.forward, true);
  assert.equal(cai.dayun[0].ganZhi, '丁丑');
  assert.equal(cai.reading.pattern, '伤官格');
  assert.equal(cai.reading.subPattern.id, 'shang_shaying');

  // 金丞相（论建禄月劫）：建禄用官佩印
  const jin = buildClassicChart(classicById('lu-jin'));
  assert.equal(jin.reading.pattern, '建禄格');
  assert.equal(jin.reading.subPattern.id, 'lujie_guan_yin');

  // 吴相公（论杂格）：癸年男命逆行，曲直格（木方秀气）
  const wu = buildClassicChart(classicById('za-wu'));
  assert.equal(wu.yun.forward, false);
  assert.equal(wu.dayun[0].ganZhi, '甲寅');
  assert.equal(wu.reading.specialPattern?.kind, 'mono');
  assert.match(wu.reading.specialPattern.label, /曲直格/);

  // 一品贵格（论杂格）：丁壬化木格
  const hua = buildClassicChart(classicById('za-hua'));
  assert.equal(hua.reading.specialPattern?.kind, 'hua');
  assert.match(hua.reading.specialPattern.label, /丁壬化木格/);
});
