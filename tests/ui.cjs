/* Run with node tests/ui.cjs after installing Playwright and Chromium.
   The suite opens index.html directly. Network access and system clipboard writes are blocked. */
const assert = require('node:assert/strict');
const {existsSync} = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const entry = pathToFileURL(path.resolve(__dirname, '..', 'index.html')).href;
const mock = '虚构记录 <em data-probe>甲 & 乙</em>';
const failures = [];
let browser;

async function create(mobile = false) {
  const context = await browser.newContext({
    viewport: mobile ? {width: 375, height: 812} : {width: 1300, height: 920},
    isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce',
    serviceWorkers: 'block', offline: true, acceptDownloads: true
  });
  await context.route(/^https?:/, route => {
    failures.push('Unexpected network request: ' + new URL(route.request().url()).origin);
    return route.abort();
  });
  const p = await context.newPage();
  p.setDefaultTimeout(3500);
  p.on('pageerror', error => failures.push(error.message));
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true, value: {writeText: async t => { window.testClipboard = t; }}
    });
  });
  await p.goto(entry);
  await p.locator('.menu').waitFor();
  const loc = s => p.locator(s);
  const act = (name, parent = '') => loc(parent + ' [data-act="' + name + '"]');
  const click = (name, parent) => act(name, parent).first().click();
  const assertText = async (selector, pattern) => assert.match(await loc(selector).first().textContent(), pattern);
  const home = async () => {
    await click('clear', '#foot');
    await click('reset', 'dialog');
    assert.equal(await loc('#main .menurow').count(), 5);
    assert.equal(await loc('.report, #source, #memo, #diary, #myplan').count(), 0);
    assert.ok(!(await loc('#main').textContent()).includes(mock));
    assert.deepEqual(await p.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
  };
  const answer = async v => {
    await loc('[data-act="answer"][data-id="' + v + '"]').click();
    assert.equal(await loc('.answers [aria-pressed=true]').count(), 1);
    await click('next');
  };
  const quiz = async values => { for (const v of values) await answer(v); };
  const pick = async (key, v) => {
    const button = loc('[data-key="' + key + '"][data-val="' + v + '"]');
    await button.click();
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
  };
  const counts = async expected => {
    assert.deepEqual((await loc('.counts b').allTextContents()).map(Number), expected);
    assert.equal(await loc('.report details').count(), 10);
  };
  return {p, loc, act, click, assertText, home, answer, quiz, pick, counts};
}

async function download({p, click, assertText}) {
  await click('save');
  await assertText('dialog', /未加密/);
  await click('close', 'dialog');
  await click('save');
  const [item] = await Promise.all([p.waitForEvent('download'), click('saveNow', 'dialog')]);
  assert.ok(item.suggestedFilename().endsWith('.txt'));
  const stream = await item.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  await item.delete();
  return Buffer.concat(chunks).toString('utf8');
}

async function entryPoints({p, loc, act, assertText}) {
  await assertText('.heading h1',/亲密关系打假/);
  await assertText('.scope',/不能测谎/);
  const routes = {
    participant: '我是亲密关系的当事人',
    other: '我是外界观察者',
    public: '我想核实秀恩爱的说法',
    pair: '我们想一起核对约定',
    limited: '我只有少量线索'
  };
  assert.equal(await loc('#main .menurow').count(), Object.keys(routes).length);
  for (const [id, label] of Object.entries(routes)) {
    const route = act(id, '#main');
    assert.ok(await route.isVisible());
    assert.equal(await route.locator('b').textContent(), label);
    assert.ok((await route.locator('small').textContent()).trim());
  }
  for (const [id, label] of Object.entries({
    importCase: '我收到了观察码', pairInvite: '我收到了对照码', safety: '我担心安全'
  })) {
    const shortcut = act(id, '#main');
    assert.ok(await shortcut.isVisible());
    assert.ok((await shortcut.textContent()).includes(label));
  }
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
}

async function solo(ui) {
  const {p, loc, act, click, assertText, home, answer, quiz, counts} = ui;
  await click('walkthrough');
  await assertText('dialog', /哪些还不能判断/);
  await click('startCheck','dialog');
  await assertText('main h1', /你想核对什么？/);
  await assertText('main', /当事人/);
  assert.equal(await loc('#memo').inputValue(), '');
  await home();
  await click('method');
  assert.equal(await loc('dialog .paper').count(), 4);
  await click('close', 'dialog');
  await click('privacy');
  await assertText('dialog', /未加密/);
  await p.keyboard.press('Escape');
  await click('sample');
  await assertText('.report h1', /虚构/);
  await click('solo');
  assert.ok(await act('next').isDisabled());
  await loc('#diary').fill(mock);
  await answer(0);
  await click('prev');
  assert.equal(await loc('#diary').inputValue(), mock);
  assert.ok(await act('next').isEnabled());
  await click('next');
  await quiz([1,2,3,4,0,1,2,3,4]);
  await counts([2,4,2,2]);
  assert.equal(await loc('[data-probe]').count(), 0);
  await loc('details').last().locator('summary').click();
  await loc('[data-act="revisit"][data-id="9"]').click();
  await answer(1);
  await counts([2,5,2,1]);
  await click('newPlan');
  await click('addPlan');
  assert.ok(await loc('dialog').isVisible());
  await loc('#promise').fill(mock);
  await loc('#when').fill('下个休息日');
  await click('addPlan');
  await assertText('#myplan', /下个休息日/);
  assert.equal(await loc('[data-probe]').count(), 0);
  const report = await download(ui);
  assert.ok(report.includes(mock));
  assert.match(report, /下个休息日/);
  assert.match(report, /彼此成长/);
  assert.doesNotMatch(report, /修改这一题/);
  await click('clear', '#foot');
  await click('close', 'dialog');
  assert.ok(await loc('#myplan').isVisible());
  await home();
  await click('participant');
  for (const id of ['own', 'solo', 'notes', 'pair', 'public'])
    assert.ok(await act(id, '#main').isVisible());
  assert.ok((await loc('.menurow b').allTextContents()).every(t => t.endsWith('？')));
  await click('solo');
  assert.equal(await loc('#diary').inputValue(), '');
  await quiz(Array(10).fill(3));
  await counts([0,0,10,0]);
  await assertText('.report', /经历有限/);
  await home();
}

async function sameDevice(ui) {
  const {loc, click, assertText, home, quiz, counts} = ui;
  await click('pair');
  await click('pass');
  await quiz([0,1,2,3,4,5,6,1,0,2]);
  assert.equal(await loc('.answers, .tag, code').count(), 0);
  await click('second');
  assert.equal(await loc('.answers [aria-pressed=true]').count(), 0);
  await quiz([0,2,2,3,2,5,2,0,0,6]);
  await click('compare');
  await counts([3,2,2,3]);
  await assertText('details[open]', /理解不同/);
  await assertText('.report', /第一位/);
  await home();
}

async function remote(a, b) {
  async function enter(ui, vals) {
    if (ui === b) {
      await ui.click('pairInvite');
      await ui.assertText('dialog', /对照码/);
      await ui.click('apart', 'dialog');
      assert.ok(!(await ui.loc('dialog').isVisible()));
      assert.equal(await ui.loc('#paircode').count(), 0);
    } else {
      await ui.click('pair');
      await ui.click('apart');
    }
    await ui.quiz(vals);
    await ui.click('backQuiz');
    await ui.click('next');
    const code = await ui.loc('code').textContent();
    await ui.click('copy');
    assert.equal(await ui.p.evaluate(() => window.testClipboard), code);
    return code;
  }
  const [first, second] = await Promise.all([enter(a, Array(10).fill(0)), enter(b, Array(10).fill(1))]);
  await a.loc('#paircode').fill('BU-P1-9999999999');
  await a.click('receive');
  await a.assertText('.error', /核对/);
  await a.loc('#paircode').fill(first);
  await a.click('receive');
  await a.assertText('dialog', /完全相同/);
  await a.click('close', 'dialog');
  for (const [ui, code] of [[a, second], [b, first]]) {
    await ui.loc('#paircode').fill(code);
    await ui.click('receive');
    await ui.counts([0,10,0,0]);
    await ui.assertText('.report', /对方/);
    await ui.click('exchange');
    await ui.loc('#paircode').fill('BU-P1-6666666666');
    await ui.click('receive');
    await ui.counts([0,0,0,10]);
    await ui.assertText('.report', /没有可比/);
    await ui.home();
  }
}

async function review(ui, mobile) {
  const {p, loc, act, click, assertText, home, pick} = ui;
  await click('participant');
  await click('own');
  await assertText('main', /当事人/);
  await pick('topic','boundary');
  await pick('source','seen');
  await pick('pattern','once');
  await pick('reply','fixed');
  await loc('#memo').fill(mock);
  await click('review');
  await assertText('.report', /无需等它重复/);
  assert.equal(await loc('code, [data-probe]').count(), 0);
  await click('prompt');
  const prompt = await p.evaluate(() => window.testClipboard);
  assert.match(prompt, /当事人/);
  assert.ok(!prompt.includes(mock));
  await click('editCase');
  assert.equal(await loc('#memo').inputValue(), mock);
  await home();
  await click('limited');
  await assertText('main', /线索有限/);
  await click('review');
  await assertText('.report', /来源还不清楚/);
  await click('editCase');
  await pick('source','told');
  await pick('pattern','repeat');
  await click('review');
  await assertText('.report', /转述/);
  await assertText('.quiet', /证据不足/);
  await home();
  await click('other');
  await assertText('main', /外界观察者/);
  await pick('source','both');
  await pick('pattern','mixed');
  await loc('#memo').fill(mock);
  await click('review');
  await assertText('.report', /外界观察者/);
  await loc('details summary').click();
  await click('copy');
  const code = await p.evaluate(() => window.testClipboard);
  assert.match(code, /^BU-O1-1\d{4}$/);
  for (const observation of [code, 'BU-O1-13110']) {
    await mobile.click('importCase');
    if (observation === code) {
      await mobile.loc('#obs').fill('BU-O1-90000');
      await mobile.click('readObs');
      await mobile.assertText('dialog .error', /格式/);
    }
    await mobile.loc('#obs').fill(observation);
    await mobile.click('readObs');
    const received = await mobile.loc('.report').textContent();
    assert.match(received, /观察者/);
    assert.match(received, /未经验证/);
    assert.doesNotMatch(received, /我亲历|我亲眼看到|据你填写|你描述了亲眼|你提到边界|你作为第三方/);
    assert.ok(!(await mobile.loc('#main').textContent()).includes(mock));
    assert.equal(await mobile.loc('code, .ai, [data-act="copy"], [data-act="editCase"]').count(), 0);
    await mobile.home();
  }
  await click('editCase');
  await loc('#danger').check();
  await click('review');
  await assertText('.report', /不要自行对质/);
  assert.ok(!(await loc('.report').textContent()).includes(mock));
  assert.equal(await loc('code, .ai, [data-act="save"], [data-act="newPlan"]').count(), 0);
  await home();
  await click('safety');
  await assertText('.report h1', /安全/);
  assert.equal(await act('save').count(), 0);
  await home();
}

async function notes(ui) {
  const {loc, click, assertText, home} = ui;
  await click('participant');
  await click('notes');
  await click('sort');
  await assertText('.error', /输入/);
  await click('tryNotes');
  await click('sort');
  assert.equal(await loc('#extracted details').count(), 6);
  const input = '我今天很开心，' + mock + '。';
  await loc('#source').fill(input);
  assert.ok(!(await loc('#ok').isChecked()));
  assert.equal(await loc('#extracted details').count(), 0);
  await click('sort');
  await assertText('.error', /确认/);
  await loc('#ok').check();
  await click('sort');
  assert.equal(await loc('[data-probe]').count(), 0);
  assert.equal(await loc('#extracted .snippet').textContent(), input);
  assert.ok((await download(ui)).includes(mock));
  await loc('#source').fill('午安。');
  await loc('#ok').check();
  await click('sort');
  await assertText('#extracted', /没有找到/);
  await click('erase');
  assert.equal(await loc('#source').inputValue(), '');
  assert.equal(await loc('#extracted').textContent(), '');
  await home();
}

async function publicView(ui) {
  const {loc,click,pick,assertText,home}=ui;
  await click('public');
  assert.equal(await loc('#p-who [aria-pressed=true]').count(), 0);
  if (await loc('[data-act="pubNext"]').isEnabled()) await click('pubNext');
  assert.ok(await loc('#p-who').isVisible());
  await click('pubExample');
  await click('pubNext');
  await click('pubNext');
  await click('pubNext');
  await assertText('.report h1',/值得澄清/);
  await assertText('.report', /单独核对商品/);
  await click('pubEdit');
  await pick('claimType','fact');
  await click('pubNext');
  await pick('stake','credit');
  await click('pubNext');
  await pick('basis','admitted');
  assert.ok(!(await loc('#p-scope').isVisible()));
  await click('pubNext');
  await assertText('.report h1',/需要更正/);
  assert.equal(await loc('#aiText').count(),0);
  await home();
  await click('participant');
  await click('public');
  await pick('who','pictured');
  await click('pubNext');
  await pick('permission','no');
  await click('pubNext');
  await click('pubNext');
  await assertText('.report', /停止使用你的形象/);
  await click('pubAgain');
  assert.equal(await loc('#p-who [aria-pressed=true]').getAttribute('data-val'), 'pictured');
  await pick('who','author');
  await click('pubNext');
  await pick('permission','no');
  await click('pubNext');
  await click('pubNext');
  await assertText('.report', /暂停相关展示/);
  await home();
}

async function multiPerson(ui) {
  const {loc,click,pick,assertText,home} = ui;
  await click('pair');
  await click('groupStart');
  assert.equal(await loc('#members fieldset').count(),3);
  await click('moreMember');
  await pick('member0','yes');
  await pick('member1','yes');
  await pick('member2','conditional');
  await click('groupResult');
  await assertText('main h1',/不清楚/);
  await click('groupForm');
  await pick('member3','no');
  await click('groupResult');
  await assertText('main h1',/先停下来/);
  assert.equal(await loc('[data-act="save"]').count(),0);
  await home();
  await click('public');
  await pick('who','audience');
  await loc('#memo').fill(mock);
  await click('pubNext');
  await loc('#exposure').check();
  await click('pubNext');
  await click('pubNext');
  await assertText('.report h1',/先保护/);
  assert.ok(!(await loc('main').textContent()).includes(mock));
  assert.equal(await loc('[data-act="save"]').count(),0);
  await home();
}

async function simulatedAI(ui) {
  const {p, loc, click, assertText, home} = ui;
  await p.evaluate(() => {
    window.calls = [];
    window.askCloud = async data => {
      window.calls.push(data);
      if (window.calls.length === 1) throw new Error('Mock offline');
      return '<em data-probe>模拟回复</em>';
    };
  });
  await click('participant');
  await click('own');
  await loc('#memo').fill(mock);
  await click('review');
  assert.deepEqual(await p.evaluate(() => window.calls), []);
  await click('ai');
  await assertText('#aiText', /暂时无法/);
  await click('ai');
  await assertText('#aiText', /模拟回复/);
  assert.equal(await loc('[data-probe]').count(), 0);
  const category = {role:'own', topic:'promise', context:'unknown'};
  assert.deepEqual(await p.evaluate(() => window.calls), [category, category]);
  await home();
}

(async () => {
  const executablePath = process.env.CHROMIUM_PATH || (
    existsSync('/usr/lib/chromium/chromium') && existsSync('/usr/bin/chromium')
      ? '/usr/bin/chromium'
      : undefined
  );
  browser = await chromium.launch({executablePath, headless:true});
  try {
    const desktop = await create(), mobile = await create(true);
    for (const [label, run] of [
      ['桌面与手机首页按身份和场景分流', () => Promise.all([entryPoints(desktop), entryPoints(mobile)])],
      ['单人、修改、后续、下载、清空', () => solo(desktop)],
      ['同机两人交接', () => sameDevice(desktop)],
      ['手机与桌面交换对照码', () => remote(desktop, mobile)],
      ['三种视角、观察码、线索有限、安全限制', () => review(desktop, mobile)],
      ['手机对话梳理、同意与清空', () => notes(mobile)],
      ['公众信任、更正与授权边界', () => publicView(mobile)],
      ['多人约定与身份隐私', () => multiPerson(mobile)],
      ['仅模拟 AI 接口、核对发送字段和失败重试', () => simulatedAI(desktop)]
    ]) {
      await run();
      assert.deepEqual(failures, []);
      console.log('✓ ' + label);
    }
  } finally {
    await browser.close();
  }
})().catch(e => {console.error(e); process.exitCode = 1;});
