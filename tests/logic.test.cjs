const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const registry = {};
for (const file of ['logic.js', 'cases.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {window: registry});
}
const { encodeCase, decodeCase, encodePair, decodePair, comparison, summarize, strength } = registry.Between;
const observer = { role: 'other', topic: 'promise', source: 'seen', pattern: 'repeat', reply: 'avoid' };
const choices = [0, 1, 2, 3, 4, 5, 6, 2, 1, 0];
const choiceAt = (index, value) => {
  const values = choices.slice();
  values[index] = value;
  return values;
};

test('旁观者选项逐一往返，含有额外文字的输入只会编码枚举值', () => {
  const codes = new Set();
  for (const topic of ['promise', 'understand', 'effort', 'boundary', 'repair', 'agreement'])
    for (const source of ['both', 'seen', 'told', 'none'])
      for (const pattern of ['kept', 'once', 'repeat', 'mixed', 'unknown'])
        for (const reply of ['fixed', 'explained', 'avoid', 'unknown']) {
          const item = {role: 'other', topic, source, pattern, reply};
          const code = encodeCase(item);
          assert.ok(code);
          assert.equal(encodeCase({...item, danger: false, name: '示例甲', note: '私人备注'}), code);
          assert.deepEqual({...decodeCase('  ' + code.toLowerCase() + ' ')}, item);
          assert.equal(decodePair(code), null);
          codes.add(code);
        }
  assert.equal(codes.size, 480);
});

test('有安全风险、非旁观者、缺项或无效选项都不生成旁观码', () => {
  for (const invalid of [undefined, null, {}, []]) assert.equal(encodeCase(invalid), '');
  for (const role of ['own', 'limited', 'other']) {
    const safety = {...observer, role, danger: true};
    assert.equal(encodeCase(safety), '');
    assert.equal(strength(safety), 'safety');
    assert.equal(strength({...safety, source: 'none', pattern: 'unknown'}), 'safety');
  }
  for (const role of ['own', 'limited']) assert.equal(encodeCase({...observer, role}), '');
  for (const key of Object.keys(observer)) {
    for (const value of [null, undefined, '', -1, '无效']) {
      assert.equal(encodeCase({...observer, [key]: value}), '');
    }
  }
});

test('双人对照码逐题覆盖全部选项，保留跳过项，不能作为旁观码导入', () => {
  for (let index = 0; index < 10; index++) {
    for (let value = 0; value <= 6; value++) {
      const answers = choiceAt(index, value);
      const code = encodePair(answers);
      assert.ok(code);
      assert.deepEqual(Array.from(decodePair('  ' + code.toLowerCase() + '  ')), answers);
      assert.equal(decodeCase(code), null);
    }
  }
});

test('错误版本、长度、角色、超范围选项或混入其他文字时拒绝导入', () => {
  const caseCode = encodeCase(observer);
  const pairCode = encodePair(choices);
  for (const [decode, code] of [[decodeCase, caseCode], [decodePair, pairCode]]) {
    for (const bad of [
      '', '   ', code.slice(0, -1), code + '0', code.replace('1-', '9-'),
      code + ' 备注', '转发 ' + code, code + '\n' + code, code.slice(0, -1) + 'x',
      null, undefined, 42, {}
    ]) assert.equal(decode(bad), null);
  }
  for (const bad of ['BU-O1-00000', 'BU-O1-20000', 'BU-O1-16000', 'BU-O1-10400',
    'BU-O1-10050', 'BU-O1-10004']) assert.equal(decodeCase(bad), null);
  assert.equal(decodePair('BU-P1-0012345670'), null);
});

test('双人码拒绝漏答、非法数字和缺少某项的数组', () => {
  const sparse = choices.slice();
  delete sparse[6];
  for (const bad of [[], choices.slice(1), [...choices, 0], sparse, new Array(10), null, '0000000000']) {
    assert.equal(encodePair(bad), '');
  }
  for (const bad of [null, undefined, false, '0', -1, 7, 0.5, NaN, Infinity]) {
    assert.equal(encodePair(choiceAt(4, bad)), '');
  }
});

test('比较是双向对称的，只有双方都选了具体做法才可能一致', () => {
  const values = [0, 1, 2, 3, 4, 5, 6, null, undefined, -1, 7, '', '0', NaN];
  const valid = [0, 1, 2, 3, 4];
  for (const a of values) {
    for (const b of values) {
      const expected = !valid.includes(a) || !valid.includes(b) ? '跳过对照'
        : a > 2 || b > 2 ? '还需确认'
        : a === b ? '理解相同' : '理解不同';
      assert.equal(comparison(a, b), expected, JSON.stringify([a, b]));
    }
  }
});

test('有限线索、转述、未知或缺少来源不能提升判断强度', () => {
  for (const invalid of [undefined, null, {}, []]) assert.equal(strength(invalid), 'unknown');
  for (const role of ['own', 'other']) {
    for (const pattern of ['kept', 'once', 'repeat', 'mixed']) {
      const item = {...observer, role, pattern};
      for (const source of ['seen', 'both']) assert.equal(strength({...item, source}), pattern);
      for (const source of ['none', 'told', null, undefined, '']) {
        assert.equal(strength({...item, source}), 'unknown');
      }
      assert.equal(strength({...item, role: 'limited'}), 'unknown');
    }
  }
  for (const patch of [{role: undefined}, {pattern: undefined}, {pattern: 'unknown'}, {pattern: 'other'}]) {
    assert.equal(strength({...observer, ...patch}), 'unknown');
  }
});

test('有限线索和转述在本地回顾与后续分析中同样保留不确定性', () => {
  for (const role of ['own', 'other', 'limited'])
    for (const source of ['seen', 'both', 'told', 'none']) {
      if (role !== 'limited' && ['seen', 'both'].includes(source)) continue;
      for (const pattern of ['kept', 'repeat', 'once', 'mixed', 'unknown']) {
        const item = {...observer, role, source, pattern};
        const {heading, finding} = registry.reviewCase(item);
        assert.equal(strength(item), 'unknown');
        assert.match(finding, /不足以确认|无法判断/);
        assert.doesNotMatch(heading + finding, /反复落差|有兑现|提到多次回避/);
      }
    }
});

test('个人自查区分线索有限和不作判断，不将未作答解释为低回应', () => {
  assert.equal(summarize(0), '常有回应');
  for (const x of [1, 2]) assert.equal(summarize(x), '值得聊聊');
  assert.equal(summarize(3), '线索有限');
  for (const x of [4, 5, 6, null, undefined, '', '0']) assert.equal(summarize(x), '不作判断');
});

test('多人约定不计票，撤回优先，未回应或缺项不视为同意', () => {
  const {scopeReview} = registry.Between;
  assert.equal(scopeReview(['yes','yes','yes']), 'yes');
  assert.equal(scopeReview(['yes','yes','conditional']), 'conditional');
  assert.equal(scopeReview(['yes','yes','unknown']), 'unknown');
  assert.equal(scopeReview(['yes','conditional','unknown']), 'unknown');
  assert.equal(scopeReview(['yes','no','yes','yes']), 'no');
  assert.equal(scopeReview(['no','conditional','unknown']), 'no');
  for(const values of [null,[],['yes'],['yes',,'yes'],['yes',true],['yes','false']]) {
    assert.equal(scopeReview(values), 'unknown');
  }
});

test('收到的每种观察都保留来源，不冒充接收人亲历，也不二次生成观察码', () => {
  let n = 0;
  for (const {id:topic} of registry.CASES)
    for (const source of ['both', 'seen', 'told', 'none'])
      for (const pattern of ['kept', 'once', 'repeat', 'mixed', 'unknown'])
        for (const reply of ['fixed', 'explained', 'avoid', 'unknown']) {
          const code = encodeCase({role:'other', topic, source, pattern, reply});
          const received = {...decodeCase(code), imported:true};
          const result = registry.reviewCase(received);
          assert.match(result.limit, /外界观察者.*未经验证/);
          assert.doesNotMatch(Object.values(result).join(''), /据你填写|你描述了|你提到|你作为第三方|你亲身经历/);
          assert.match(result.ask, /自己的经历/);
          assert.equal(encodeCase(received), '');
          n++;
        }
  assert.equal(n, 480);
});

test('线索有限时保留当事人和外界观察者两种可能', () => {
  for (const source of ['both', 'seen', 'told', 'none']) {
    const input = {...observer, role:'limited', source};
    const result = registry.reviewCase(input);
    assert.equal(strength(input), 'unknown');
    assert.match(result.finding, /不足以确认|无法判断/);
    const guide = registry.reviewCase({...input, danger:true});
    assert.match(guide.next, /自己的安全.*担心别人/);
  }
});
