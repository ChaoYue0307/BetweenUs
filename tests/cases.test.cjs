const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const api = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'cases.js'), 'utf8'), {window: api});
const {CASES, reviewCase} = api;
const report = {role: 'other', topic: 'promise', source: 'seen', pattern: 'repeat', reply: 'avoid'};

test('每种场景都有可澄清的问题和替代解释', () => {
  assert.deepEqual(Array.from(CASES, item => item.id),
    ['promise', 'understand', 'effort', 'boundary', 'repair', 'agreement']);
  for (const item of CASES) {
    assert.deepEqual(Object.keys(item).sort(), ['alternative', 'check', 'claim', 'id', 'label', 'question', 'signal']);
    assert.ok(Object.values(item).every(value => typeof value === 'string' && value.trim()));
    assert.ok(item.question.endsWith('？'));
  }
});

test('全部选择组合均有可用的五项输出，安全优先，不打分或定性', () => {
  for (const role of ['own', 'other', 'limited'])
    for (const {id: topic} of CASES)
      for (const source of ['both', 'seen', 'told', 'none'])
        for (const pattern of ['kept', 'once', 'repeat', 'mixed', 'unknown'])
          for (const reply of ['fixed', 'explained', 'avoid', 'unknown'])
            for (const danger of [true, false]) {
              const result = reviewCase({role, topic, source, pattern, reply, danger});
              assert.deepEqual(Object.keys(result).sort(), ['ask', 'finding', 'heading', 'limit', 'next']);
              for (const value of Object.values(result)) {
                assert.ok(typeof value === 'string' && value.trim());
                assert.doesNotMatch(value, /undefined|null|%|撒谎|骗子|真爱|肯定在/);
              }
              assert.match(result.ask, /？$/);
              if (danger) {
                assert.match(result.heading, /安全/);
                assert.match(result.next, /紧急服务/);
                assert.doesNotMatch(result.finding, /兑现|补救/);
              }
            }
});

test('旁观材料即便声称双方确认也不视作独立核实，不鼓励追问或对质', () => {
  for (const item of CASES) {
    const result = reviewCase({...report, topic: item.id, source: 'both'});
    assert.match(result.limit, /第三方.*未经独立核实/);
    assert.match(result.next, /获准使用.*不必追问/);
    assert.notEqual(result.ask, item.question);
  }
  assert.match(reviewCase({...report, danger: true}).next, /不要自行对质/);
});

test('缺失或无效来源不因其他选项而生成肯定结论', () => {
  for (const value of [null, undefined, {}, {...report, source: 'none'},
    {...report, source: 'constructor', topic: '__proto__', reply: 'toString'}]) {
    const result = reviewCase(value);
    assert.match(result.finding, /来源还不清楚/);
    assert.doesNotMatch(result.finding, /反复落差|双方都确认|回避/);
  }
  assert.match(reviewCase({...report, role: 'limited', source: 'told'}).finding, /转述/);
});

test('当事人、单次边界事件、事后修复及矛盾例子分别处理', () => {
  const own = {...report, role: 'own'};
  assert.equal(reviewCase(own).ask, CASES[0].question);
  assert.match(reviewCase({...own, pattern: 'once'}).finding, /一次/);
  assert.match(reviewCase({...own, pattern: 'once', topic: 'boundary'}).next, /无需等它重复/);
  assert.match(reviewCase({...own, reply: 'fixed'}).finding, /补救前后/);
  assert.match(reviewCase({...own, pattern: 'mixed'}).finding, /不相符的例子/);
  assert.match(reviewCase({...own, pattern: 'unknown', reply: 'unknown'}).finding, /不能把空白当成回避/);
});
