import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addChartEvent,
  exportSavedPayload,
  importSavedPayload,
  normalizeSavedList,
  removeChartEvent,
  removeSaved,
  updateSavedNote,
  upsertSaved
} from '../src/storage.js';

const sampleA = {
  name: '甲盘',
  gender: 'male',
  calendar: 'solar',
  year: 1990,
  month: 1,
  day: 27,
  hour: 8,
  minute: 30,
  leap: false,
  unknownHour: false,
  placeId: 'jingdezhen',
  longitude: 117.18,
  sect: 2,
  yunSect: 1
};

const sampleB = {
  ...sampleA,
  name: '乙盘',
  gender: 'female',
  year: 1995,
  month: 6,
  day: 12,
  hour: 14,
  minute: 15,
  placeId: 'shanghai',
  longitude: 121.47
};

test('保存同一出生记录会去重更新并保留原有备注', () => {
  const first = upsertSaved([], sampleA, { now: 1000, id: 'a1' });
  assert.equal(first.updated, false);
  assert.equal(first.saved.length, 1);

  const withNote = updateSavedNote(first.saved, 'a1', '本人留档');
  assert.equal(withNote[0].note, '本人留档');

  const second = upsertSaved(withNote, { ...sampleA, name: '甲盘重命名' }, { now: 2000, id: 'a2' });
  assert.equal(second.updated, true);
  assert.equal(second.saved.length, 1);
  assert.equal(second.saved[0].id, 'a1');
  assert.equal(second.saved[0].input.name, '甲盘重命名');
  assert.equal(second.saved[0].note, '本人留档');
});

test('支持单条修改备注、清空备注和删除记录', () => {
  let list = upsertSaved([], sampleA, { now: 1000, id: 'a1' }).saved;
  list = upsertSaved(list, sampleB, { now: 2000, id: 'b1' }).saved;
  assert.equal(list.length, 2);

  list = updateSavedNote(list, 'b1', '  参考命例  ');
  assert.equal(list.find((item) => item.id === 'b1').note, '参考命例');

  list = updateSavedNote(list, 'b1', '   ');
  assert.equal('note' in list.find((item) => item.id === 'b1'), false);

  list = removeSaved(list, 'a1');
  assert.deepEqual(list.map((item) => item.id), ['b1']);
});

test('导出与导入 JSON 支持合并去重与兼容旧数组格式', () => {
  let local = upsertSaved([], sampleA, { now: 1000, id: 'a1', note: '旧备注' }).saved;
  const exported = exportSavedPayload(
    upsertSaved(local, sampleB, { now: 3000, id: 'b1', note: '新盘备注' }).saved,
    '2026-12-12T15:00:00.000Z'
  );
  const parsed = JSON.parse(exported);
  assert.equal(parsed.app, 'zipan');
  assert.equal(parsed.version, 1);
  assert.equal(parsed.charts.length, 2);

  // 导入合并：sampleA 更新，sampleB 新增，且保留备注
  const imported = importSavedPayload(local, exported);
  assert.equal(imported.imported, 2);
  assert.equal(imported.added, 1);
  assert.equal(imported.updated, 1);
  assert.equal(imported.saved.length, 2);
  assert.equal(imported.saved[0].input.name, '乙盘');
  assert.equal(imported.saved[0].note, '新盘备注');
  assert.equal(imported.saved[1].note, '旧备注');

  // 兼容直接导出数组格式的旧数据
  const legacy = importSavedPayload([], JSON.stringify([{ id: 'old', savedAt: 500, input: sampleA }]));
  assert.equal(legacy.added, 1);
  assert.equal(legacy.saved[0].input.year, 1990);
});

test('非法 JSON 或缺少有效记录时给出明确提示', () => {
  assert.throws(() => importSavedPayload([], '{bad json'), /JSON/);
  assert.throws(() => importSavedPayload([], '{"foo":1}'), /排盘记录列表/);
  assert.throws(() => importSavedPayload([], '{"charts":[{"input":{"year":"bad"}}]}'), /有效排盘记录/);
  assert.deepEqual(normalizeSavedList([{ input: { year: 1800 } }, { input: sampleA }]).length, 1);
});

test('支持为命盘增删流年实事标注、自动建档、保留备注并在 JSON 备份中合并去重', () => {
  // 未存盘时添加事件自动建档并按年升序排列
  const first = addChartEvent([], sampleA, { year: 2024, tag: '变动', text: '调岗搬家' }, { now: 1000, id: 'e1' });
  assert.equal(first.createdChart, true);
  assert.equal(first.saved.length, 1);
  assert.equal(first.item.events.length, 1);

  const second = addChartEvent(first.saved, sampleA, { year: 2018, tag: '顺遂', text: '升职加薪' }, { now: 2000, id: 'e2' });
  assert.equal(second.createdChart, false);
  assert.deepEqual(second.item.events.map((e) => e.year), [2018, 2024]);

  // 晚子时切 sect 时签名一致，保留全部事件
  const afterSwitch = upsertSaved(second.saved, { ...sampleA, sect: 1 }, { now: 3000 });
  assert.equal(afterSwitch.updated, true);
  assert.equal(afterSwitch.item.events.length, 2);

  // JSON 导出与导入合并保留双方事件并去重
  const backup = exportSavedPayload(afterSwitch.saved, '2026-12-13T14:00:00.000Z');
  const otherLocal = addChartEvent([], sampleA, { year: 2026, tag: '节点', text: '置业定居' }, { now: 4000, id: 'e3' }).saved;
  const merged = importSavedPayload(otherLocal, backup);
  assert.deepEqual(merged.saved[0].events.map((e) => e.year), [2018, 2024, 2026]);

  // 删除单条与全部事件
  const chartId = merged.saved[0].id;
  let afterDel = removeChartEvent(merged.saved, chartId, 'e2');
  assert.deepEqual(afterDel[0].events.map((e) => e.year), [2024, 2026]);
  afterDel = removeChartEvent(afterDel, chartId, 'e1');
  afterDel = removeChartEvent(afterDel, chartId, 'e3');
  assert.equal('events' in afterDel[0], false);
});
