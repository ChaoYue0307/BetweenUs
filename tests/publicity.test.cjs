const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const api = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'publicity.js'), 'utf8'), {window: api});
const {fields, examples, assess} = api.PublicReview;
const base = Object.freeze({
  who: 'audience', claimType: 'joint', stake: 'credit',
  permission: 'unsure', basis: 'conflict', scope: 'same'
});
const read = changes => assess({...base, ...changes});

test('片段、隐私和听说的争议都不能直接证明事实冲突', () => {
  const post = read({claimType: 'impression'});
  assert.equal(post.status, 'selective');
  assert.match(post.evidence, /无法证明|不能推翻/);
  assert.equal(read({claimType: 'unsure'}).status, 'unknown');
  assert.equal(read({basis: 'none'}).status, 'unknown');
  const hearsay = read({basis: 'told'});
  assert.equal(hearsay.status, 'unknown');
  assert.match(hearsay.evidence, /转述|截图片段/);
});

test('资料无论支持或反驳，都先检查是否同一时间和语境', () => {
  for (const basis of ['match', 'conflict']) {
    for (const scope of ['different', 'unsure']) {
      const result = read({basis, scope});
      assert.equal(result.status, 'scope');
      assert.match(result.heading, /时间|语境/);
    }
  }
  const conflict = read({});
  assert.equal(conflict.status, 'conflict');
  assert.match(conflict.evidence, /无法确定|不能确定/);
  assert.match(conflict.evidence, /合影.*背书/);
  assert.equal(read({basis: 'match'}).status, 'supported');
});

test('更正事实、撤回授权、两者同时发生分别处理', () => {
  const correction = read({basis: 'withdrawn'});
  assert.equal(correction.status, 'corrected');
  assert.match(correction.evidence, /更正.*不能证明/);
  assert.match(correction.action, /相同范围|原范围/);
  assert.match(correction.consent, /未知/);
  for (const basis of ['match', 'conflict', 'withdrawn']) {
    const denied = read({basis, permission: 'no'});
    const permitted = read({basis, permission: 'yes'});
    assert.equal(denied.status, permitted.status);
    assert.equal(denied.evidence, permitted.evidence);
    assert.match(denied.consent, /撤回.*过去/);
    assert.match(permitted.consent, /不能证明内容属实/);
    assert.match(denied.heading, /拒绝|撤回|授权/);
  }
});

test('授权受到拒绝时，观众、发布者和被展示者各有能做的事', () => {
  const results = ['audience', 'author', 'pictured'].map(who => read({who, permission: 'no'}));
  assert.equal(new Set(results.map(r => r.evidence)).size, 1);
  assert.match(results[0].action, /停止转发/);
  assert.match(results[1].action, /暂停.*移除/);
  assert.match(results[2].action, /安全.*申诉/);
  assert.equal(new Set(results.map(r => r.ask)).size, 3);
});

test('商业依赖和声誉收益只改变影响说明，关系故事不能证明宣传效果', () => {
  const offer = read({claimType: 'offer', basis: 'match', stake: 'money'});
  assert.match(offer.evidence, /不能替代.*效果/);
  assert.match(offer.impact, /暂停.*收款用途/);
  assert.match(read({stake: 'credit'}).impact, /声誉|赞美/);
  assert.match(read({stake: 'pressure'}).impact, /压力|空间/);
  assert.match(read({stake: 'endorse'}).impact, /保证|背书/);
  assert.match(read({stake: 'unsure'}).impact, /还不知道/);
});

test('缺失、无效和可疑输入均保守处理，报告不回显自由文本', () => {
  const fallback = read({claimType: 'unsure', basis: 'none', stake: 'unsure', scope: 'unsure'});
  assert.equal(fallback.status, 'unknown');
  const injection = '<img src=x onerror=alert(1)>';
  for (const value of [null, undefined, 0, false, '', 'constructor', '__proto__', 'hasOwnProperty', injection, ['yes'], {}]) {
    const invalid = Object.fromEntries(Object.keys(fields).map(key => [key, value]));
    assert.deepEqual(assess(invalid), fallback);
  }
  assert.deepEqual(assess(null), fallback);
  assert.deepEqual(assess(), fallback);
  assert.deepEqual(read({memo: injection, text: injection, name: injection}), read({}));
  assert.equal(read({scope: injection}).status, 'scope');
  assert.equal(read({basis: injection}).status, 'unknown');
  assert.deepEqual(read({who: injection}), read({who: 'audience'}));
});

test('遍历 4050 个联合状态，核对证据、授权与影响相互独立', () => {
  const values = key => Object.keys(fields[key][1]);
  const states = new Set();
  const expected = {
    none: 'unknown', told: 'unknown', match: 'supported',
    conflict: 'conflict', withdrawn: 'corrected', admitted: 'admitted'
  };
  let count = 0;
  for (const claimType of values('claimType')) {
    assert.ok(examples[claimType].trim());
    for (const basis of values('basis')) {
      for (const scope of values('scope')) {
        let status = expected[basis];
        if (claimType === 'impression') status = 'selective';
        else if (claimType === 'unsure') status = 'unknown';
        else if (['match', 'conflict'].includes(basis) && scope !== 'same') status = 'scope';
        const reference = read({claimType, basis, scope});
        for (const who of values('who')) {
          for (const permission of values('permission')) {
            for (const stake of values('stake')) {
              const result = assess({who, claimType, stake, permission, basis, scope});
              assert.deepEqual(Object.keys(result).sort(), ['action', 'ask', 'consent', 'evidence', 'heading', 'impact', 'status']);
              assert.equal(result.status, status);
              assert.equal(result.evidence, reference.evidence);
              assert.equal(result.consent, read({permission}).consent);
              assert.equal(result.impact, read({stake}).impact);
              for (const value of Object.values(result)) {
                assert.ok(typeof value === 'string' && value.trim());
                assert.doesNotMatch(value, /undefined|null|%|骗子|构成诈骗/);
              }
              states.add(result.status);
              count += 1;
            }
          }
        }
      }
    }
  }
  assert.equal(count, 4050);
  assert.deepEqual([...states].sort(), ['admitted', 'conflict', 'corrected', 'scope', 'selective', 'supported', 'unknown']);
});

test('仅有声誉收益时也能提出同范围更正，但不推及整段关系', () => {
  const v = read({basis:'admitted', stake:'credit'});
  assert.equal(v.status, 'admitted');
  assert.match(v.evidence, /好名声.*更正.*整段关系/);
  assert.match(v.action, /同一批人/);
  assert.equal(read({basis:'admitted',claimType:'impression'}).status, 'selective');
});

test('公开身份风险独立于授权与事实，任何视角均不得要求公开身份', () => {
  for (const who of ['author','pictured','audience']) {
    for(const permission of ['yes','no','unsure']) {
      const r = read({who,permission,exposure:true});
      assert.equal(r.status,'conflict');
      assert.match(r.heading,/先保护未公开/);
      assert.doesNotMatch(r.action,/向原受众|原渠道补充|向同一批人/);
      assert.match(r.action,/身份|隐私/);
    }
  }
});
