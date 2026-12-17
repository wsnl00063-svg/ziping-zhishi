import assert from 'node:assert/strict';
import test from 'node:test';
import { buildClassicChart, defaultSelection } from '../src/chart.js';
import { CLASSIC_CASES, CLASSIC_GROUPS, classicById, chapterUrl, compareClassic } from '../src/classics.js';
import { formatChartText } from '../src/export.js';
import { analyzePeriods, tenGod } from '../src/relations.js';
import { analyzeLuckDetailed } from '../src/zhenquan.js';

test('《子平真诠》26个原著经典命例均可构盘、排大运与导出', () => {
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

test('原著代表性命例格局、细分支、因败得成、杂格与大运顺逆逐项核对', () => {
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

  // 吴相公（论杂格）：癸年男命逆行，五行一方秀气
  const wu = buildClassicChart(classicById('za-wu'));
  assert.equal(wu.yun.forward, false);
  assert.equal(wu.dayun[0].ganZhi, '甲寅');
  assert.equal(wu.reading.specialPattern?.kind, 'mono');
  assert.match(wu.reading.specialPattern.label, /五行一方秀气.*木.*待核/);

  // 《论杂格》丁壬化木例
  const hua = buildClassicChart(classicById('za-hua'));
  assert.equal(hua.reading.specialPattern?.kind, 'hua');
  assert.match(hua.reading.specialPattern.label, /丁壬化木.*待核/);
});

test('逐例比较取用和明确的强弱，导出与页面共用对照结果', () => {
  for (const example of CLASSIC_CASES) {
    const chart = buildClassicChart(example);
    const r = chart.reading;
    const check = compareClassic(example, r);
    if (example.chapter === '论杂格') {
      assert.equal(r.specialPattern?.kind, example.reference.branch, example.title);
      assert.ok(r.specialPattern.label.includes(example.reference.pattern), example.title);
    } else {
      assert.equal(r.pattern, example.reference.pattern, example.title);
      assert.equal(r.subPattern?.id, example.reference.branch, example.title);
    }
    if (example.reference.strength && r.strength.verdict !== '强弱未定') {
      assert.equal(r.strength.verdict, example.reference.strength, example.title);
    }
    const text = formatChartText({ chart, dayun: chart.dayun[0], layers: [] });
    for (const fragment of [check.state, check.detail, check.actual, chapterUrl(example), example.quote, example.focus]) {
      assert.ok(text.includes(fragment), example.title + ' ' + fragment);
    }
    assert.doesNotMatch(text, /原著摘录|undefined|NaN/);
    assert.match(chapterUrl(example), /^https:\/\/luckclub\.cn\/bazi\/002\/0\d\d\/$/);
  }
});

test('更换书中结论不改变计算，分歧和待核分开显示', () => {
  const example = classicById('yin-wang');
  const changed = { ...example, id: 'other', title: '改名', quote: '', focus: '',
    reference: { pattern: '食神格', branch: 'shi_plain', strength: '偏弱' } };
  const chart = buildClassicChart(example);
  const other = buildClassicChart(changed);
  assert.deepEqual(other.reading, chart.reading);
  assert.equal(compareClassic(changed, other.reading).state, '有分歧');
  assert.equal(compareClassic(example, chart.reading).state, '待核对');
  assert.equal(compareClassic(example, { ...chart.reading, status: '有破' }).state, '有分歧');
  assert.equal(compareClassic(example, { ...chart.reading, status: '成格' }).state, '取格相符');
});

test('26 例逐一移除对照信息，原局和八步大运只依赖四柱与顺逆', () => {
  for (const example of CLASSIC_CASES) {
    const original = buildClassicChart(example);
    const other = buildClassicChart({
      pillars: example.pillars, gender: example.gender, title: '匿名',
      get reference() { assert.fail('构盘不应读取古例参考结论'); }
    });
    assert.deepEqual(other.reading, original.reading, example.id);
    assert.deepEqual(other.dayun, original.dayun, example.id);
  }
});

test('26 例八步大运的页面数据与复制文本共用条款，不将古文吉凶字样用于断语', () => {
  const verdict = /从儿|论杂格取运|其凶立至|反见其灾|财地则凶|逢财即危|反为不吉|皆不吉|遇官非福|晚境受损|财运反吉|坐[财官伤]必[吉凶]|开库必发/;
  for (const example of CLASSIC_CASES) {
    const chart = buildClassicChart(example);
    assert.doesNotMatch(JSON.stringify(chart.reading), verdict, example.id);
    for (const dayun of chart.dayun) {
      const selected = [dayun.detail];
      const layers = analyzePeriods(chart.pillars, selected);
      const [proof] = analyzeLuckDetailed(chart.pillars, chart.reading, layers, selected);
      const text = formatChartText({ chart, dayun, layers });
      const key = example.id + ' ' + dayun.ganZhi;
      assert.doesNotMatch(text, verdict, key);
      for (const note of [...proof.luckMatches, ...proof.specialLuckMatches]) {
        assert.ok(text.includes(note), key + ' ' + note);
      }
      if (example.chapter === '论杂格') {
        assert.ok(proof.specialLuckMatches.length > 0);
        assert.match(text, /按《论杂格》核对岁运/);
      } else {
        assert.deepEqual(proof.specialLuckMatches, [], key);
      }
    }
  }
});

test('阳刃与特殊配合只选一次相神，摘要、根气、合伤和导出同源', () => {
  const expected = new Map([
    ['ren-guan', ['年干己正官']], ['ren-sha', ['时干壬七杀']],
    ['sha-tuo', ['月干甲偏印']], ['sha-yue', ['年干癸伤官']],
    ['shi-qian', ['月干癸正印']], ['yin-wang', ['月干丙偏财']],
    ['guan-xuan', ['月干辛正印', '时干辛正印']]
  ]);
  for (const example of CLASSIC_CASES) {
    const chart = buildClassicChart(example);
    const { phaseGod, quality } = chart.reading;
    const names = phaseGod.candidates.map(c => c.label + c.gan + c.god);
    if (expected.has(example.id)) assert.deepEqual(names, expected.get(example.id));
    const text = formatChartText({ chart, dayun: chart.dayun[0], layers: [] });
    assert.ok(text.includes(phaseGod.summary));
    for (const line of quality.phaseEvidence) {
      assert.ok(quality.powerEvidence.includes(line));
      assert.ok(text.includes(line));
    }
    for (const s of chart.reading.evidence.stems) {
      const name = s.label + s.gan + s.god;
      assert.equal(phaseGod.summary.includes(name), names.includes(name), example.id);
      assert.equal(quality.phaseEvidence.join('').includes(name), names.includes(name), example.id);
    }
    for (const c of phaseGod.candidates) {
      assert.equal(c.rooted, chart.pillars.some(p => p.hide.some(h =>
        ['比肩', '劫财'].includes(tenGod(c.gan, h.gan)))));
    }
  }
});
