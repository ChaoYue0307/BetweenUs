const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const api = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'notes.js'), 'utf8'), {window: api});
const kinds = text => Array.from(api.extractNotes(text), note => note.kind);

test('示例覆盖六类线索，时间戳和约定时间分开处理', () => {
  const notes = api.extractNotes(api.NOTE_EXAMPLE);
  assert.deepEqual(kinds(api.NOTE_EXAMPLE), ['愿望', '感受', '具体约定', '行动记录', '边界', '待确认']);
  assert.match(notes[2].why, /周六/);
  assert.doesNotMatch(notes[2].why, /周三/);
  for (const item of notes) {
    assert.deepEqual(Object.keys(item).sort(), ['ask', 'kind', 'quote', 'why']);
    assert.ok(api.NOTE_EXAMPLE.includes(item.quote));
    assert.ok(item.why && item.ask.endsWith('？'));
  }
});

test('愿望、单方计划和已经行动分开处理', () => {
  assert.deepEqual(kinds('我希望我们明天能见面。明天我会给你打电话。昨晚我们已经通了电话。'),
    ['愿望', '具体约定', '行动记录']);
  assert.deepEqual(kinds('周五 · 小羽：我答应和你见面。'), ['待确认']);
  assert.deepEqual(kinds('今晚我想先独处。'), ['边界']);
});

test('否定、条件、提问和取消不能标成已约定或已行动', () => {
  for (const phrase of [
    '难道我们说好周五见面了吗？',
    '我没答应这周去看房。',
    '我不会明天联系你。',
    '如果我明天给你打电话，你方便接吗？',
    '她说：“我们约好周五见面。”但我没答应。',
    '我们约好周五搬家，但后来取消了。',
    '我还没买票。'
  ]) {
    assert.deepEqual(kinds(phrase), ['待确认'], phrase);
    assert.equal(api.extractNotes(phrase)[0].quote, phrase);
  }
});

test('跳过无匹配和无效输入，不改变引文，不保存前一段记录', () => {
  const text = '阿青：我很开心。\r\n小雨：我担心通勤。';
  assert.deepEqual(Array.from(api.extractNotes(text), n => n.quote), text.split('\r\n'));
  for (const value of [null, undefined, 0, {}, '', '早上好。今天晴天！', '昨天看了一本书。']) {
    assert.deepEqual(kinds(value), []);
  }
});

test('只取输入顺序中最先匹配的 30 条', () => {
  const lines = Array.from({length: 50}, (_, i) => '记录' + i + '：我很开心。');
  const result = api.extractNotes(lines.join('\n'));
  assert.deepEqual(Array.from(result, note => note.quote), lines.slice(0, 30));
});

test('称呼与人数不改变行动的识别，提问不会代替各自同意', () => {
  for (const subject of ['TA', 'ta', 'Ta', '伴侣', '彼此', '我们', '大家', '各自', '多方', '各方']) {
    assert.deepEqual(kinds(subject + '整理了下周的计划。'), ['行动记录'], subject);
  }
  assert.deepEqual(kinds('我们说好下周聚餐。大家同意明天公开合照吗？'), ['具体约定', '待确认']);
  assert.deepEqual(kinds('data 整理了。'), []);
});

test('公开范围、撤回授权、居住与婚育选择是当事人的界限', () => {
  for (const phrase of [
    '我不想公开关系。', 'TA 暂时不出柜。', '我不想在朋友圈公开合照。', '我撤回这张照片的授权。',
    '这张合照的授权我已收回。', '我想保持独立住所。', '我们决定各自保留独立的住处。',
    '我希望分开住。', '我不打算生孩子。', '伴侣决定不婚不育。', '我们选择丁克。'
  ]) {
    assert.deepEqual(kinds(phrase), ['边界'], phrase);
    const note = api.extractNotes(phrase)[0];
    assert.equal(note.quote, phrase);
    assert.doesNotMatch(note.ask + note.why, /威胁|欺骗|有问题|虚假|不正常|双方/);
  }
  for (const phrase of ['TA 是不是不想公开关系？', '如果我撤回合照授权呢？', '我们要保持独立住所吗？']) {
    assert.deepEqual(kinds(phrase), ['待确认'], phrase);
  }
});
