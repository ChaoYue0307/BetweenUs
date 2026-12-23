(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const main = $('#main'),
    modal = $('#dialog'),
    notice = $('#notice');
  const Q = window.QUESTIONS,
    topics = window.CASES,
    core = window.Between;
  const esc = val =>
    String(val ?? '').replace(
      /[&<>"']/g,
      ch =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[ch]
    );
  const paths = {
    public: '<path d="M3 9h5l12-5v16L8 15H3ZM8 9v6M5 15l2 6h4l-2-6M22 10v4"/>',
    book: '<path d="M2 4q5-2 10 1 5-3 10-1v16q-5-2-10 1-5-3-10-1ZM12 5v16"/>',
    lock: '<rect x="4" y="10" width="16" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v2"/>',
    arrow: '<path d="M3 12h18m-7-7 7 7-7 7"/>',
    out: '<path d="M5 19 19 5M6 5h13v13"/>',
    back: '<path d="M21 12H3l7-7m-7 7 7 7"/>',
    focus:
      '<circle cx="10.5" cy="10" r="7.5"/><path d="m16 15.5 5.5 6M7.5 10l2.1 2.2 4.1-4.3"/>',
    one: '<circle cx="12" cy="6" r="4"/><path d="M4 22v-1a8 8 0 0 1 16 0v1"/>',
    circle: '<circle cx="12" cy="5" r="3"/><circle cx="5" cy="17" r="3"/><circle cx="19" cy="17" r="3"/><path d="M3 12a9 9 0 0 1 4-6m10 0a9 9 0 0 1 4 6M9 20a9 9 0 0 0 6 0"/>',
    pair: '<circle cx="6.5" cy="7" r="3.5"/><circle cx="17.5" cy="7" r="3.5"/><path d="M1 20v-1a5.5 5.5 0 0 1 11 0v1m0-1a5.5 5.5 0 0 1 11 0v1"/>',
    text: '<rect x="3" y="2" width="18" height="20" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/>',
    shield:
      '<path d="M12 2C9 4 6 4.5 3 5v6c0 5 4 9 9 11 5-2 9-6 9-11V5q-5-1-9-3Z"/>',
    x: '<path d="m5 5 14 14M5 19 19 5"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    down: '<path d="m5 9 7 7 7-7"/>',
    spark:
      '<path d="M10 3Q10 12 1 13q9 0 9 9 1-9 9-9-8-1-9-10ZM19 1v7m-3.5-3.5h7"/>',
  };
  const ico = key =>
    `<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[key]}</svg>`;
  const logo = `<svg viewBox="0 0 64 42" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><ellipse cx="21" cy="18" rx="21" ry="12" transform="rotate(-32 21 18)"/><ellipse cx="43" cy="24" rx="21" ry="12" transform="rotate(-32 43 24)"/></svg>`;
  const btn = (id, label, style = 'plain', att = '') =>
    `<button type="button" class="${style}" data-act="${id}" ${att}>${label}</button>`;
  const action = (id, label, att = '') =>
    btn(id, label + ico('arrow'), 'solid', att);
  const parts = (title, text) =>
    `<section class="part"><h3>${title}</h3><p>${text}</p></section>`;
  const tools = [
    ['case', 'focus', '答应的事，兑现了吗？', '核对一件事，亲历或转述都能开始'],
    ['public', 'public', '晒出的恩爱可信吗？', '看公开说法有何依据、谁同意展示'],
    ['solo', 'one', '我的需要有回应吗？', '单人回顾，用 10 个问题看日常相处'],
    ['pair', 'pair', '我们说好的是同一件事吗？', '约定对照，比较两份回答或梳理多人意愿'],
    ['notes', 'text', '这句话算承诺吗？', '对话梳理，从原话区分愿望、约定和行动'],
  ];
  const menu = (id, icon, label, sub) =>
    btn(
      id,
      `<span class="round ${icon}">${ico(icon)}</span><span class="rowtext"><b>${label}</b><small>${sub}</small></span>${ico('arrow')}`,
      'menurow'
    );
  let s = {},
    current = 'home',
    timer;
  const notify = text => {
    clearTimeout(timer);
    notice.textContent = text;
    timer = setTimeout(() => (notice.textContent = ''), 2700);
  };
  const popup = (title, html) => {
    modal.innerHTML = `<div class="topline"><h2 id="dialogTitle">${title}</h2>${btn('close', ico('x'), 'close', 'aria-label="关闭"')}</div>${html}`;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
  };
  modal.onclose = () => {
    if (!modal.open) modal.replaceChildren();
  };
  const privacy = () =>
    popup(
      '你的资料，由你决定',
      parts(
        '本页处理',
        '应用不要求账号，不在本地存储或数据库保存你的答案、笔记和粘贴的原文。刷新会丢失当前进度。「清空并退出」会清除当前填写内容。浏览器、输入法、扩展或托管平台仍可能保留访问记录。'
      ) +
        parts(
          '可选的 AI 追问',
          window.askCloud
            ? '仅在核对报告中主动点击生成时，才把视角、主题、情况这三个预设类别发往 AppDeploy 后端及其 AI 服务。原文、备注、答题明细和分享码均不发送。相同类别的建议可由平台缓存 7 天。'
            : '本地版可以复制提示词。只有你自行提交到其他服务时，该服务才会接收提示词中的信息。'
        ) +
        parts(
          '自愿分享',
          '对照码和观察码直接包含选项，未加密。知道代码的人可读取选择。只分享给相关人都认可的对象。不要贴出别人的隐私。剪贴板和下载文件需自行清理。'
        ) +
        parts(
          '安全优先',
          '可以跳过任何问题。如果有人强迫你出示回答，请优先考虑安全。遇到即时危险时联系当地紧急服务。'
        ) +
        btn('clear', '清空并退出', 'outline')
    );
  const method = () =>
    popup(
      '方法与依据',
      '<p>「亲密关系打假」从一句具体的话开始。它可能是愿望、约定，也可能是对外的宣传。「之间」根据你提供的线索，帮你看哪些说法有行动支持、哪些相互矛盾、哪些仍然未知。它无法独立查证事实、测谎或判定爱意。</p>' +
        parts(
          '由你定义这段关系',
          '不必说明性别、性取向或关系类型。是否排他、有性接触、同住、结婚、生育或对外公开，都不决定关系的真诚程度。留意每个人是否能自由表达、拒绝和改变决定。'
        ) +
        parts(
          '核对一件事',
          '先看视角和来源，再看约定、兑现、例外和回应。转述会保留来源限制。未知不计作反证。威胁或强迫会优先显示安全提示。AI 只补充其他解释，不参与定性。'
        ) +
        parts(
          '公开展示与信任',
          '分别看公开说法、当事人授权和第三方依赖。掌声多少不会改变事实结论。核对只在本页进行，备注不参与判断。'
        ) +
        parts(
          '单人回顾和约定对照',
          '单人按自己感受到的频率整理 10 个维度。双人比较双方记得的约定，只有两人都选了具体做法才判断同异。没谈过、跳过和不适用各自保留。多人梳理针对一件事，拒绝和未确认都不能被多数意见覆盖。没有总分或诊断阈值。'
        ) +
        parts(
          '对话线索',
          '本地关键词与句式规则整理中文。会识别时间、行动、愿望、否定和疑问等线索，可能误解反话或漏掉上下文，以当事人的说明为准。'
        ) +
        '<h3>延伸阅读</h3><p>下列研究启发了设计。这里的题目与规则为原创，未经过量表信效度验证。</p>' +
        [
          ['9599440', 'Laurenceau 等 · 自我表达与回应如何影响亲密感'],
          ['32719123', 'Joel 等 · 43 组纵向研究与预测的局限'],
          ['32673005', 'Righetti 等 · 付出意愿与实际代价'],
          ['41886588', 'Cheng 等 · 警惕 AI 迎合提问者'],
        ]
          .map(
            ([id, label]) =>
              `<a class="paper" rel="noopener noreferrer" target="_blank" href="https://pubmed.ncbi.nlm.nih.gov/${id}/">${label}${ico('out')}</a>`
          )
          .join('')
    );
  const mast = () => {
    $('#mast').innerHTML =
      btn(
        'home',
        logo + '<strong>之间</strong><em>Between Us</em>',
        'brand',
        'aria-label="之间，回到首页"'
      ) +
      `<nav>${btn('method', ico('book') + '方法与依据')}${btn('privacy', ico('lock') + '隐私')}</nav>`;
  };
  function page(key, content, wide = false) {
    current = key;
    $('#site').className = key === 'home' ? 'home' : 'inside';
    main.innerHTML =
      key === 'home'
        ? content
        : `<div class="work${wide ? ' wide' : ''}">${content}</div>`;
    $('#foot').innerHTML =
      btn('privacy', ico('shield') + '原文与笔记留在本页') +
      (key === 'home'
        ? btn('sample', '查看示例报告' + ico('out'))
        : btn('clear', '清空并退出'));
    if (s.plan && $('.report') && !s.danger) {
      const [plan, time, seen] = s.plan;
      $('.report').insertAdjacentHTML(
        'beforeend',
        `<section class="part usertext" id="myplan"><h3>后续记录</h3><p>${esc(plan)}<br>回顾时间 · ${esc(time || '未定')}<br>实际行动 · ${esc(seen || '待观察')}</p></section>`
      );
    }
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
  const bar = (area, id = 'home', label = '首页') =>
    `<div class="bar">${btn(id, ico('back') + label)}<span>${area}</span></div>`;
  const intro = (title, body) => `<h1>${title}</h1><p class="lead">${body}</p>`;
  const row = (...items) => `<div class="row">${items.join('')}</div>`;
  const disclosure = (title, body, open = false) =>
    `<details ${open ? 'open' : ''}><summary>${title}${ico('down')}</summary><div class="detail">${body}</div></details>`;
  const copyCode = (value, label = '复制代码') =>
    `<div class="codebox"><code>${value}</code>${btn('copy', label, 'outline', `data-text="${value}"`)}</div>`;
  const field = (id, title, holder) =>
    `<label class="field">${title}<input id="${id}" placeholder="${holder}" autocomplete="off" maxlength="40" spellcheck="false"></label>`;
  const blurb = text => `<p class="note">${text}</p>`;
  function home() {
    s = {};
    notice.textContent = '';
    if (modal.open) modal.close();
    page(
      'home',
      `<section class="cover">
      <div class="copy"><div class="heading">
        <h1>亲密关系<i>打假</i></h1>
        <p>把说过的话和做过的事对一对。</p>
        <p class="scope">根据你的线索找出矛盾，不能测谎。</p>
        ${btn('walkthrough','看示例 · 说好见面却总爽约'+ico('out'),'demoLink')}
        </div>
        <div class="menu">${tools.map(t => menu(...t)).join('')}</div>
      </div>
      <img class="arch" src="./public/resources/lake.webp" alt="夕阳映在湖面上，几圈水纹在远山前交叠" width="1122" height="1402">
    </section>`
    );
  }
  function walkthrough() {
    popup('说好见面，却总是爽约',
      '<p class="exampleLabel">虚构示例 · 承诺与行动</p>' +
      '<blockquote>“以后每周六一起吃晚饭，我来订位。”</blockquote>' +
      parts('实际发生了什么', '我们都同意了。过去四个周六，只有一次如约见面。另三次对方都在当天取消，说工作忙，之后没有另约时间。') +
      parts('哪些地方对不上', '约定是每周见面，实际只见了一次。解释了取消的原因，原来的约定仍然没有落实。') +
      parts('哪些还不能判断', '这段经历能说明约定多次落空。仅凭这些信息，无法确认对方是否说谎，或是否在乎这段关系。') +
      parts('下一步可以问', '“每周六见面对你来说还现实吗？如果临时有事，我们能不能当天就约好下一次？”') +
      row(action('startCheck','核对我的经历'),btn('close','返回首页','outline')));
  }
  const confirmClear = () => {
    if (current === 'home' || s.demo) return home();
    popup(
      '清空本页并回到首页？',
      '<p>已填答案、输入内容和本页报告将被清除。自行保存的副本不受影响。</p>' +
        row(
          btn('close', '继续留在这里', 'outline'),
          btn('reset', '确认清空', 'solid')
        )
    );
  };
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      notify('已复制，请妥善保管');
    } catch {
      popup(
        '请手动复制',
        `<textarea readonly aria-label="要复制的内容">${esc(text)}</textarea>`
      );
      $('#dialog textarea').select();
    }
  }
  function save() {
    const target = main.querySelector('.report');
    const cloned = target.cloneNode(true);
    cloned.querySelectorAll('button,.omit,svg').forEach(el => el.remove());
    cloned.querySelectorAll('details').forEach(el => (el.open = true));
    cloned.classList.add('export');
    document.body.appendChild(cloned);
    const output = cloned.innerText.trim();
    cloned.remove();
    const url = URL.createObjectURL(
      new Blob(['之间 · Between Us\n\n', output], {
        type: 'text/plain;charset=utf-8',
      })
    );
    const a = document.createElement('a');
    a.download = 'BetweenUs-回顾.txt';
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  const exportBtn = () => btn('save', '下载文字报告', 'outline');
  function confirmExport() {
    popup(
      '保存到这台设备？',
      '<p>报告包含本次显示的个人内容，保存为未加密的文字文件。如果涉及他人，请先获得同意。</p>' +
        row(
          btn('close', '取消', 'outline'),
          btn('saveNow', '确认下载', 'solid')
        )
    );
  }
  const pick = (val, options, key) =>
    options
      .map(([v, t]) =>
        btn(
          'pick',
          esc(t),
          'chip',
          `data-key="${key}" data-val="${v}" aria-pressed="${v === val}"`
        )
      )
      .join('');
  const roles = { own: '当事人', other: '旁观者', limited: '线索很少' };
  const fieldsets = {
    source: [
      '你从哪里知道这件事？',
      {
        seen: '我亲历或亲眼看到',
        both: '相关的人都确认过',
        told: '听别人说的',
        none: '来源不清楚',
      },
    ],
    pattern: [
      '说法和实际行动相符吗？',
      {
        kept: '有相符的例子',
        once: '有过一次落差',
        repeat: '反复出现落差',
        mixed: '两种情况都有',
        unknown: '还不知道',
      },
    ],
    reply: [
      '后来有过怎样的回应？',
      {
        fixed: '有实际补救',
        explained: '有解释，待行动',
        avoid: '多次回避',
        unknown: '没谈过或不清楚',
      },
    ],
  };
  function rolePage() {
    s = {};
    page(
      'role',
      bar('核对一件事') +
        intro(
          '你从哪个角度看？',
          '选一个最接近的情况。可以保留不确定，也可以中途退出。'
        ) +
        menu(
          'own',
          'one',
          '我是当事人',
          '把我的感受、对方的说法和发生的事分开'
        ) +
        menu(
          'other',
          'pair',
          '我是旁观者',
          '只整理获准使用的线索，可把观察交给当事人'
        ) +
        menu(
          'limited',
          'focus',
          '我只有少量线索',
          '没有完整记录，先看哪些判断可以暂缓'
        ) +
        menu('public','public','我看到了公开秀恩爱','区分选择性展示、个人授权和公众信任') +
        row(
          btn('importCase', '我收到了观察码 ' + ico('arrow'), 'link'),
          btn('safety', '我担心安全', 'link')
        )
    );
  }
  function caseStart(role) {
    s = {
      role,
      topic: 'promise',
      source: 'none',
      pattern: 'unknown',
      reply: 'unknown',
      danger: false,
      memo: '',
    };
    caseForm();
  }
  function caseForm() {
    const descr =
      s.role === 'other'
        ? '只使用获准分享的资料。转述保留为转述，无法替当事人下结论。'
        : s.role === 'limited'
          ? '不必补齐每一个答案。缺少信息时，我们会列出还不知道的部分。'
          : '选一件真实发生的事。以相关的人自愿商量过的约定为准。';
    page(
      'form',
      bar(roles[s.role], 'case', '更换视角') +
        intro('你想核对什么？', descr) +
        `<fieldset><legend>选择一个主题</legend><div class="chips">${pick(
          s.topic,
          topics.map(i => [i.id, i.label]),
          'topic'
        )}</div>
        <p id="claim" class="quote">例子 · ${topics.find(t => t.id === s.topic).claim}</p></fieldset>` +
        Object.entries(fieldsets)
          .map(
            ([k, [label, dict]]) =>
              `<fieldset><legend>${label}</legend><div class="chips">${pick(s[k], Object.entries(dict), k)}</div></fieldset>`
          )
          .join('') +
        `<label class="field">留给自己的一句记录（可选）<textarea id="memo" rows="2" maxlength="500" placeholder="当时的原话、行动或仍然不确定的事。请隐去身份信息。" autocomplete="off" spellcheck="false">${esc(s.memo)}</textarea></label>
      <label class="tick safe"><input type="checkbox" id="danger" ${s.danger ? 'checked' : ''}>涉及威胁、强迫、报复或人身安全</label>` +
        row(
          action('review', '查看核对结果'),
          btn('caseDemo', '试试虚构示例', 'link')
        )
    );
  }
  const contextLabel = {
    unknown: '证据不足',
    kept: '有相符的例子',
    once: '出现一次落差',
    repeat: '反复出现落差',
    mixed: '同时有相符和不符的例子',
  };
  function reportCase() {
    const t = topics.find(i => i.id === s.topic),
      r = window.reviewCase(s),
      observer = s.role === 'other';
    const ref = core.encodeCase(s);
    const title = s.imported
      ? '收到的旁观者记录'
      : roles[s.role] + ' · ' + t.label;
    const basis = Object.entries(fieldsets)
      .map(([k, [, opts]]) => opts[s[k]])
      .join(' / ');
    const labels = [
      roles[s.role],
      t.label,
      contextLabel[core.strength(s)],
    ].join('、');
    const aiBlock = s.danger
      ? ''
      : `<section class="ai omit"><h3>${ico('spark')} 换个角度想</h3>
      <p>${window.askCloud ? '点击后仅将以下三项发给云端 AI，不含原文和笔记。' : '可复制一段只含类别的提示词，自行交给 AI。'}建议可能有误。</p>
      <p class="quiet">${labels}</p><div id="aiText" aria-live="polite"></div>
      ${window.askCloud ? btn('ai', '生成 AI 追问', 'outline') : btn('prompt', '复制 AI 提示词', 'outline')}</section>`;
    const more =
      !ref || s.imported
        ? ''
        : disclosure(
            '给当事人一份观察记录',
            '<p>经同意后再分享。请对方在「核对一件事」选择「我收到了观察码」。码里只含主题和选项，能被还原，不含文字笔记，不能验证发送者身份。</p>' +
              copyCode(ref, '复制观察码')
          );
    page(
      'caseResult',
      bar(
        title,
        s.imported ? 'case' : 'editCase',
        s.imported ? '选择视角' : '修改选项'
      ) +
        `<article class="report">
      ${s.imported ? blurb('此记录只是他人提供的一种视角，来源和身份未经验证。主题为「' + t.label + '」。') : ''}
      ${intro(r.heading, s.danger ? '不需要证明发生过什么，才有资格获得帮助。' : basis)}
      ${s.memo && !s.danger ? `<p class="quote usertext">${esc(s.memo)}</p>` : ''}
      ${parts('目前能说什么', r.finding)}${parts('还无法确认什么', r.limit)}
      ${parts(s.danger ? '优先做什么' : '下一步', r.next)}
      <blockquote>${r.ask}</blockquote>${aiBlock}</article>${more}` +
        row(
          btn('reset', '重新开始', 'outline'),
          s.danger ? '' : exportBtn(),
          s.danger ? '' : btn('newPlan', '记录一次后续', 'solid')
        )
    );
  }
  function openImport() {
    popup(
      '读取观察码',
      '<p>请只使用对方自愿分享的代码。观察码包含选项，不含原话，任何人都能生成。</p>' +
        field('obs', '观察码', 'BU-O1-…') +
        '<p class="error" role="alert"></p>' +
        row(action('readObs', '查看这份观察'))
    );
  }
  function readObs() {
    const data = core.decodeCase($('#obs').value);
    if (!data) {
      $('#dialog .error').textContent =
        '代码格式不对，请核对 BU-O1- 后的 5 位数字。';
      return;
    }
    s = { ...data, imported: true };
    modal.close();
    reportCase();
  }
  async function ai(button) {
    const out = $('#aiText');
    const data = { role: s.role, topic: s.topic, context: core.strength(s) };
    button.disabled = true;
    out.textContent = '正在准备其他可能的解释…';
    try {
      const answer = await window.askCloud(data);
      if (!answer || typeof answer !== 'string') throw new Error();
      out.textContent = answer;
      button.remove();
    } catch {
      out.textContent = '暂时无法生成建议。本页的核对结果仍可使用。';
      button.disabled = false;
      button.textContent = '重试 AI 追问';
    }
  }
  function newPlan() {
    popup(
      '记录一次后续',
      '<p>只写相关的人自愿商量的行动。下载后可在下次核对时参考，应用不替你保存或发送。</p>' +
        field('promise', '想尝试的事', '例如，周末分别说说对下个月的安排') +
        field('when', '何时回顾', '例如，两周后') +
        field('seen', '实际发生了什么（可以稍后再写）', '也可以保留未知') +
        row(action('addPlan', '加入报告'))
    );
    if (s.plan)
      ['promise', 'when', 'seen'].forEach(
        (k, i) => ($('#' + k).value = s.plan[i])
      );
  }
  function addPlan() {
    if (!$('#promise').value.trim()) return $('#promise').focus();
    s.plan = ['promise', 'when', 'seen'].map(k => $('#' + k).value);
    $('#myplan')?.remove();
    $('.report').insertAdjacentHTML(
      'beforeend',
      `<section class="part usertext" id="myplan"><h3>后续记录</h3><p>${esc($('#promise').value)}<br>回顾时间 · ${esc($('#when').value || '未定')}<br>实际行动 · ${esc($('#seen').value || '待观察')}</p></section>`
    );
    modal.close();
    $('#myplan').scrollIntoView({ block: 'center' });
    notify('已加入本页报告，请下载保留');
  }

  const frequency = ['经常如此', '有时如此', '很少如此', '信息不足', '不适用'];
  const chooseFrom = q =>
    q.choices.concat(['没谈过', '还不确定或另有约定', '不适用', '跳过']);
  function pairIntro() {
    s = {};
    page(
      'duo',
      bar('约定对照') +
        intro(
          '想一起确认哪件事？',
          '双人模式逐题对照两份回忆。如果一项约定涉及更多人，可以单独梳理每个人的意愿。'
        ) +
        menu(
          'pass',
          'pair',
          '双人 · 在同一台设备上',
          '第一位完成后交给第二位，最后一起查看'
        ) +
        menu(
          'apart',
          'text',
          '双人 · 在不同设备上',
          '双方各自作答，再自愿交换对照码'
        ) +
        menu('groupStart','circle','多人 · 梳理一项约定','逐一确认意愿，保留条件、未知和拒绝') +
        blurb(
          '双人模式请先确认两个人都愿意作答和查看结果。同机作答仅隐藏第一人的界面。对照码可还原选择，未加密，也不能验证身份。'
        )
    );
  }
  function quizStart(mode) {
    s = { mode, step: 0, a: [], b: [], memos: [], second: false };
    quiz();
  }
  function quiz() {
    const i = s.step,
      q = Q[i],
      pair = s.mode !== 'solo';
    const answer = (s.second ? s.b : s.a)[i];
    const choices = pair ? chooseFrom(q) : frequency;
    const who = pair
      ? s.mode === 'pass'
        ? s.second
          ? '第二位'
          : '第一位'
        : '独立作答'
      : '单人回顾';
    const hint = pair
      ? '选择你记得双方明确同意过的做法。不确定时可以选「没谈过」或「跳过」。'
      : (i===0 ? '先选一位你想回顾的对象，不用说明关系类型。' : '') + q.hint;
    const label =
      i !== 9
        ? '下一题'
        : !pair
          ? '查看回顾'
          : s.mode === 'apart'
            ? '生成对照码'
            : s.second
              ? '准备对照'
              : '完成并交接';
    page(
      'quiz',
      bar(who) +
        `<div class="meter"><span>${q.label}</span><b>${i + 1} / 10</b></div>
      <div class="strips" aria-hidden="true">${Q.map((_, j) => `<i class="${j <= i ? 'fill' : ''}"></i>`).join('')}</div>
      <h1 class="question">${pair ? q.pair : q.title}</h1>
      <p class="lead">${pair ? hint : '回顾最近一个月。' + hint}</p>
      <div class="answers" role="group" aria-label="${q.label}">${choices
        .map((t, j) =>
          btn(
            'answer',
            `<span>${t}</span><span class="mark">${ico('check')}</span>`,
            'answer',
            `data-id="${j}" aria-pressed="${answer === j}"`
          )
        )
        .join('')}</div>` +
        (pair
          ? ''
          : `<label class="field minor">记录一个片段（可选）<textarea autocomplete="off" spellcheck="false" maxlength="360" rows="2" id="diary" placeholder="只写自己愿意回顾的细节">${esc(s.memos[i])}</textarea></label>`) +
        `<div class="qactions">${i ? btn('prev', ico('back') + '上一题') : '<span></span>'}${action('next', label, answer == null ? 'disabled' : '')}</div>`
    );
  }
  function advance() {
    if ((s.second ? s.b : s.a)[s.step] == null) return;
    if (s.step < 9) {
      s.step++;
      return quiz();
    }
    if (s.mode === 'solo') return reportSolo();
    if (s.mode === 'apart') return exchange();
    const label = s.second ? '两份回答都完成了' : '第一份回答已收好';
    page(
      'handoff',
      bar('双人对照') +
        intro(
          label,
          s.second
            ? '请先确认两个人都愿意看结果。你们会看到每一题的选择。'
            : '请将设备交给第二位。前一份回答已从界面隐藏，对照时会显示。'
        ) +
        row(
          s.second
            ? action('compare', '一起看结果')
            : action('second', '开始第二份回答'),
          btn('clear', '退出并清空', 'outline')
        )
    );
  }
  function exchange() {
    page(
      'exchange',
      bar('双人对照', 'backQuiz', '检查回答') +
        intro(
          '交换两份对照码',
          '让对方也打开「约定对照 → 双人 · 在不同设备上」，独立完成回答后再互相发送代码。'
        ) +
        '<h3>我的对照码</h3>' +
        copyCode(core.encodePair(s.a), '复制对照码') +
        blurb(
          '持码人能还原全部选项。代码不包含身份，未加密，无法验证来源。请用双方认可的私密渠道传递。'
        ) +
        field('paircode', '对方的对照码', 'BU-P1-…') +
        '<p class="error" role="alert"></p>' +
        row(action('receive', '对照回答'))
    );
  }
  function receive() {
    const data = core.decodePair($('#paircode').value);
    if (!data) {
      $('.error').textContent = '对照码需要 BU-P1- 和 10 位选项数字，请核对。';
      return;
    }
    if (s.b.join() !== data.join()) delete s.plan;
    s.b = data;
    if (core.encodePair(s.a) === core.encodePair(data)) {
      popup(
        '两份代码完全相同',
        '<p>可能是选择一致，也可能误复制了自己的代码。请确认来源。</p>' +
          row(
            btn('close', '返回检查', 'outline'),
            btn('compare', '确认对照', 'solid')
          )
      );
    } else compare();
  }
  const tag = (status, index) => `<span class="tag c${index}">${status}</span>`;
  const counts = (values, categories) =>
    `<div class="counts">${categories
      .map(
        (v, i) =>
          `<span>${tag(v, i)}<b>${values.filter(x => x === v).length}</b></span>`
      )
      .join('')}</div>`;
  const detailTitle = (q, status, cats) =>
    `<span class="detailTitle">${q.label}${tag(status, cats.indexOf(status))}</span>`;
  function compare() {
    if (modal.open) modal.close();
    const cats = ['理解相同', '理解不同', '还需确认', '跳过对照'];
    const status = Q.map((q, i) => core.comparison(s.a[i], s.b[i]));
    const first = [1, 2, 0, 3]
      .map(i => status.indexOf(cats[i]))
      .find(x => x >= 0);
    const names = s.mode === 'apart' ? ['我', '对方'] : ['第一位', '第二位'];
    const body = Q.map((q, i) => {
      const c = chooseFrom(q);
      const values = [s.a[i], s.b[i]]
        .map((v, j) => `<div><small>${names[j]}</small><p>${c[v]}</p></div>`)
        .join('');
      return disclosure(
        detailTitle(q, status[i], cats),
        `<p>${q.pair}</p><div class="twocol">${values}</div>` +
          (status[i] === '跳过对照'
            ? '<p>尊重暂时不谈的选择，这一题不作比较。</p>'
            : parts('可以一起试试', q.action)),
        i === first
      );
    }).join('');
    page(
      'comparison',
      bar('双人对照') +
        '<article class="report">' +
        intro(
          '我们各自记得什么？',
          '这次只对照两位作答者的理解，不能代替其他人的意愿。不同的答案也可能来自时间或情境差异。'
        ) +
        counts(status, cats) +
        (cats.indexOf(status[first]) === 3
          ? blurb('本次没有可比的答案，可以等双方都愿意时再谈。')
          : `<blockquote>${Q[first].ask}</blockquote>`) +
        body +
        '</article>' +
        row(
          exportBtn(),
          btn('newPlan', '写下新约定', 'solid'),
          s.mode === 'apart' ? btn('exchange', '换一份对照码', 'link') : ''
        )
    );
  }
  function reportSolo() {
    const cats = ['常有回应', '值得聊聊', '线索有限', '不作判断'];
    const status = Q.map((q, i) => core.summarize(s.a[i]));
    const first = [2, 1, 0, 3, 4].map(i => s.a.indexOf(i)).find(x => x >= 0);
    const title = s.demo ? '一份虚构的回顾' : '我的关系回顾';
    const details = Q.map((q, i) =>
      disclosure(
        detailTitle(q, status[i], cats),
        `<p>${q.title} <strong>${frequency[s.a[i]]}</strong></p>` +
          (s.memos[i]
            ? `<p class="quote usertext">${esc(s.memos[i])}</p>`
            : '') +
          (s.a[i] === 4
            ? ''
            : s.a[i] === 3
              ? parts('暂时保留未知', '有些事还没约定过，也可能近期没有碰到。等自然发生时再看，无需安排试探。')
              : parts('另一种解释', q.counter) + parts('可以试试', q.action)) +
          (s.demo
            ? ''
            : btn('revisit', '修改这一题', 'link', `data-id="${i}"`)),
        i === first
      )
    ).join('');
    page(
      'report',
      bar(s.demo ? '示例报告' : '单人回顾') +
        '<article class="report">' +
        intro(
          title,
          '这是你对最近一个月的回忆。每一项都可以展开查看。频率受距离、精力和相处方式影响，不能衡量爱的多少。'
        ) +
        counts(status, cats) +
        (s.a[first] >= 3
          ? blurb('这次可用的经历有限，可以从下一次自然发生的互动观察起。')
          : `<blockquote>${Q[first].ask}</blockquote>`) +
        details +
        '</article>' +
        row(
          s.demo ? action('solo', '开始我的回顾') : exportBtn(),
          s.demo ? '' : btn('newPlan', '记录一次后续', 'solid')
        )
    );
  }
  function sample() {
    s = {
      demo: true,
      mode: 'solo',
      a: [0, 1, 2, 0, 4, 3, 1, 0, 0, 3],
      memos: [],
    };
    s.memos[2] = '约好月底一起视频。两次改期后，还没定下一次时间。';
    reportSolo();
  }
  function notes() {
    s = {};
    page(
      'notes',
      bar('对话梳理') +
        intro(
          '这句话，意味着什么？',
          '粘贴几句中文对话或自己的事件记录。逐行保留原话，按关键词标出愿望、约定、行动、感受和边界。'
        ) +
        '<label class="field"><span class="topline">对话片段 <span id="length">0 / 10000</span></span><textarea id="source" maxlength="10000" rows="7" placeholder="例如，周末我们说好一起订票。请删去人名、地址和联系方式。" autocomplete="off" spellcheck="false"></textarea></label>' +
        row(
          btn('tryNotes', '填入虚构示例', 'link'),
          btn('erase', '清空片段', 'link')
        ) +
        '<label class="tick"><input id="ok" type="checkbox">这些内容由我写下，或已获相关人的同意，并已隐去身份信息。</label>' +
        '<p class="error" role="alert"></p>' +
        row(action('sort', '在本页梳理')) +
        '<div id="extracted" tabindex="-1"></div>'
    );
  }
  function changeNotes() {
    $('#length').textContent = $('#source').value.length + ' / 10000';
    $('#ok').checked = false;
    $('#extracted').replaceChildren();
    $('.error').textContent = '';
  }
  function sort() {
    const text = $('#source').value.trim();
    if (!text || !$('#ok').checked) {
      $('.error').textContent = text
        ? '请先确认你有权使用这些片段，并已隐去身份信息。'
        : '请先输入一段文字，或试试虚构示例。';
      return;
    }
    $('.error').textContent = '';
    const lines = window.extractNotes(text);
    const out = $('#extracted');
    const all = lines
      .map((line, i) =>
        disclosure(
          `<span class="detailTitle">${tag(line.kind, i % 3)}<span class="snippet">${esc(line.quote)}</span></span>`,
          parts('分类依据', esc(line.why)) +
            parts('留给自己的问题', esc(line.ask)),
          i === 0
        )
      )
      .join('');
    out.innerHTML = lines.length
      ? `<article class="report"><h2>整理出 ${lines.length} 条线索</h2>
      <p class="lead">按原文顺序显示前 30 条命中结果。分类可能遗漏语境，也不能证明约定成立或行动已完成。</p>${all}</article>${row(exportBtn())}`
      : parts(
          '没有找到明确线索',
          '未匹配到关键词。可以补充具体时间、原话或行动，这个结果不说明关系好坏。'
        );
    out.focus({ preventScroll: true });
    out.scrollIntoView({ block: 'start' });
  }

  // Public review is local. Financial or social stakes change the advice, never the factual standard.
  const pub = window.PublicReview;
  function publicStart() {
    s = {who:'audience',claimType:'unsure',stake:'unsure',permission:'unsure',
      basis:'none',scope:'unsure',memo:'',danger:false};
    publicPage(0);
  }
  const publicSections = [
    ['这条动态说了什么？','分享幸福可能赢得羡慕和信任。先分清对方说了什么，以及我们从画面里推断了什么。',['who','claimType']],
    ['谁借出了自己的信任？','有时只是点个赞，有时朋友会替人作保，甚至有人因此花钱。选影响最大的一项。',['stake','permission']],
    ['哪些信息能互相印证？','只用已经公开或经同意取得的信息。真实的过去和改变了的现在，可以同时成立。',['basis','scope']]
  ];
  const needScope = () => ['match','conflict'].includes(s.basis) &&
    ['fact','joint','offer'].includes(s.claimType);
  function publicPage(step) {
    s.step=step;
    const [title,sub,keys] = publicSections[step];
    const fields=keys.map(k=>{
      const [label,opts] = pub.fields[k];
      return `<fieldset id="p-${k}" ${k==='scope'&&!needScope()?'hidden':''}>
        <legend>${label}</legend><div class="chips">${pick(s[k],Object.entries(opts),k)}</div>
        ${k==='claimType'?`<p class="quote" id="publicExample">${pub.examples[s.claimType]}</p>`:''}
        </fieldset>`;
    }).join('');
    const line = step===0 ? `<label class="field">一句公开说法（可选）
      <textarea id="memo" rows="2" maxlength="320" autocomplete="off" spellcheck="false" placeholder="只给自己看。请隐去人名和账号，不要粘贴私聊。">${esc(s.memo)}</textarea></label>` : '';
    const protect = step===2 ? `<label class="tick safe"><input id="danger" type="checkbox" ${s.danger?'checked':''}>我担心被威胁、强迫或报复</label>`:'';
    const exposure=step===1 ? `<label class="tick"><input id="exposure" type="checkbox" ${s.exposure?'checked':''}>这次分享可能暴露尚未公开的身份或关系</label>
      <p class="note">同意拍照、同意发给朋友和同意公开身份，需要分别确认。</p>` : '';
    page('publicForm',bar('公开展示与信任 · '+(step+1)+' / 3',step?'pubPrev':'home',step?'上一步':'首页')+
      intro(title,sub)+fields+line+exposure+protect+
      row(action('pubNext',step===2?'查看核对结果':'下一步'),
        step===0?btn('pubExample','试试虚构示例','link'):'')+
      (step===0?disclosure('秀恩爱，什么时候值得核对？',
        parts('晒幸福','朋友只发纪念日的照片，不必同时公开争吵。没有公开的部分仍是未知。')+
        parts('代表他人表态','“我觉得我们很幸福”和“我们都同意以伴侣名义推荐这项服务”，需要的依据不同。')+
        parts('借信任作担保','名声是实在的回报。点赞数不能用来证明真假。有人因此替人作保、站队或付款时，需要弄清他们依赖了哪句话。')):''));
  }
  function publicReport() {
    const r=pub.assess(s);
    let body;
    if (s.danger) {
      const safety=window.reviewCase({role:s.who==='audience'?'other':'own',danger:true});
      body=intro(safety.heading,safety.finding)+parts('优先做什么',safety.next)+blurb('暂时不必联系发布人或公开回应。本页已隐藏私密记录与下载选项。');
    } else {
      const selected=Object.keys(pub.fields).filter(k=>k!=='scope'||needScope())
        .map(k=>pub.fields[k][1][s[k]]).join(' · ');
      body=intro(r.heading,selected)+
        (s.exposure ? blurb('已隐藏笔记和下载。不要公开或暗示未获准披露的姓名、关系、性取向或其他身份信息。') : '')+
        (s.memo&&!s.exposure?`<p class="quote usertext">${esc(s.memo)}</p>`:'')+
        parts('公开说法有多少依据',r.evidence)+
        parts('谁的信任受到影响',r.impact)+
        parts('每个人是否同意',r.consent)+
        parts('可以怎么做',r.action)+
        `<blockquote>${r.ask}</blockquote>`+
        blurb('本次只依据你的选择整理，未独立查证。请勿把这份报告当作指控、曝光或评判他人关系的证据。');
    }
    page('publicResult',bar('公开展示与信任','pubEdit','修改选项')+
      '<article class="report">'+body+'</article>'+
      row(btn('pubAgain','核对另一条','outline'),(s.danger||s.exposure)?'':exportBtn(),btn('clear','清空并退出','link')));
  }


  const matters = {
    privacy: ['公开范围', '合照只发在约好的群里，不标注姓名或关系。'],
    connection: ['异地与联系', '没空通话时，可以用留言或自己方便的方式回应。'],
    care: ['照护分工', '临时需要照顾时，先问谁方便，其他人可以明确说这次做不到。'],
    home: ['居住与家庭', '我们各自保留住处，需要过夜时提前确认。'],
    intimacy: ['身体亲密', '每一次身体接触都先确认意愿，任何人随时可以停下。'],
    scope: ['交往边界', '如果想改变和其他人约会的约定，先和受影响的人重新商量。'],
    other: ['其他约定', '选一件具体的事，想想分享范围、时间和各自愿意承担的部分。']
  };
  const positions = [
    ['unknown','未确认'], ['yes','已同意'], ['conditional','有条件'], ['no','不同意或已撤回']
  ];
  function memberLine(i, val) {
    return `<fieldset class="member"><legend>第 ${i + 1} 位</legend>
      <div class="chips">${pick(val,positions,'member'+i)}</div></fieldset>`;
  }
  function groupStart() {
    s = {matter:'privacy',members:['unknown','unknown','unknown']};
    groupForm();
  }
  function groupForm() {
    page('group',bar('多人约定','pair','约定对照') +
      intro('这件事，谁同意了什么？','选一件具体的事，给每位相关的人留一行。不用填姓名或关系类型。只记录本人明确表达的意愿，没说过就保留「未确认」。') +
      `<fieldset><legend>想核对哪件事？</legend>
      <div class="chips">${pick(s.matter,Object.entries(matters).map(([k,m])=>[k,m[0]]),'matter')}</div>
      <p id="matterExample" class="quote">例子 · ${matters[s.matter][1]}</p></fieldset>` +
      blurb('请以你想到的实际约定为准。更换主题会重置各人的选择。所有内容仅在本页，其他人看屏幕时也能看到。') +
      '<div id="members">'+s.members.map((v,i)=>memberLine(i,v)).join('')+'</div>' +
      row(btn('moreMember','＋ 添加一位','link'),btn('lessMember','移除最后一位','link',s.members.length<=2?'disabled':''))+
      row(action('groupResult','查看梳理'),btn('clear','清空并退出','outline')));
  }
  function groupResult() {
    const result = core.scopeReview(s.members);
    const advice = {
      no:['有人不同意，先停下来','把涉及这位当事人的部分停下，尊重拒绝或撤回。其他人同意也无法替代这份意愿。'],
      unknown:['还有人的意愿不清楚','沉默、缺席和由他人代答都不能算同意。可以把这部分留空，不必催促回答。'],
      conditional:['约定还有条件','分别核对每个人同意的用途、对象、时限和例外。只有在条件得到满足且意愿仍然有效时，才考虑下一步。'],
      yes:['目前记录的意愿一致','这里只整理你记录的意愿。再确认大家说的是同一件事、同一范围，且没有遗漏其他受影响的人。任何人都可以改变主意。']
    };
    const [title,body] = advice[result];
    const extra = [];
    if (s.members.includes('unknown') && result==='no') extra.push('还有人的意愿未确认。');
    if (s.members.includes('conditional') && result!=='conditional') extra.push('也有人提出了条件，需要单独尊重。');
    page('groupReport',bar(matters[s.matter][0],'groupForm','修改选择')+
      intro(title,body+extra.join(''))+
      parts('留意范围','同意私下交流、同意见面和同意公开身份是三件独立的事。不要把其中一项推到另一项。')+
      '<blockquote>这份约定里，哪些只涉及我自己，哪些还需要其他人亲自决定？</blockquote>'+
      blurb('这份梳理没有投票结果，也不能作为同意凭证。没有生成可分享的代码或报告文件。')+
      row(btn('groupStart','换一件事','outline'),btn('clear','清空并退出','solid')));
  }


  const actions = {
    walkthrough,
    startCheck: () => { modal.close(); rolePage(); },
    groupStart, groupForm, groupResult,
    moreMember: () => {
      const i=s.members.push('unknown')-1;
      $('#members').insertAdjacentHTML('beforeend',memberLine(i,'unknown'));
      $('[data-act="lessMember"]').disabled=false;
      $('#members fieldset:last-child button').focus();
    },
    lessMember: () => {
      if(s.members.length<=2) return;
      if(s.members.at(-1)!=='unknown' && !confirm('移除最后一位及这一行的记录？')) return;
      s.members.pop();
      $('#members').lastElementChild.remove();
      $('[data-act="lessMember"]').disabled=s.members.length<=2;
    },
    public:publicStart, pubAgain:publicStart, pubEdit:()=>publicPage(0),
    pubNext:()=>s.step===2?publicReport():publicPage(s.step+1),
    pubPrev:()=>publicPage(s.step-1),
    pubExample:()=>{
      if ((s.memo || s.danger) && !confirm('用虚构示例替换本页已填内容？')) return;
      s={who:'audience',claimType:'joint',stake:'money',permission:'unsure',
         basis:'conflict',scope:'same',danger:false,
         memo:'【虚构】账号说“两个人都同意为这门课背书”，另一位同期公开表示只同意拍照。'};
      publicPage(0);
    },
    home: confirmClear,
    clear: confirmClear,
    reset: home,
    close: () => modal.close(),
    method,
    privacy,
    sample,
    save: confirmExport,
    saveNow: () => {
      modal.close();
      save();
    },
    newPlan,
    addPlan,
    copy: b => copy(b.dataset.text),
    case: rolePage,
    own: () => caseStart('own'),
    other: () => caseStart('other'),
    limited: () => caseStart('limited'),
    pick: b => {
      const k = b.dataset.key;
      if (k==='matter' && s.matter!==b.dataset.val) {
        if (s.members.some(x=>x!=='unknown') && !confirm('更换主题会重置各人的选择。继续吗？')) return;
        s.matter=b.dataset.val;
        s.members.fill('unknown');
        groupForm();
        $('.chip[data-key="matter"][aria-pressed="true"]').focus();
        return;
      }
      if(k.startsWith('member')) s.members[Number(k.slice(6))]=b.dataset.val;
      else s[k] = b.dataset.val;
      b.closest('fieldset')
        .querySelectorAll('button')
        .forEach(c => c.setAttribute('aria-pressed', String(b === c)));
      if (k === 'claimType') {
        $('#publicExample').textContent = pub.examples[s.claimType];
        s.scope='unsure';
      }
      if (k === 'basis') $('#p-scope').hidden = !needScope();
      if (k === 'topic')
        $('#claim').textContent =
          '例子 · ' + topics.find(t => t.id === s.topic).claim;
    },
    safety: () => {
      s = { role: 'limited', topic: 'boundary', danger: true };
      reportCase();
    },
    editCase: () => (s.source ? caseForm() : rolePage()),
    caseDemo: () => {
      if ((s.memo || s.danger) && !confirm('用虚构示例替换本页已填内容？'))
        return;
      s = {
        role: s.role,
        topic: 'promise',
        source: 'seen',
        pattern: 'mixed',
        reply: 'explained',
        memo: '【虚构】上次按时见面，这次临时取消。对方解释了原因，还没约下次。',
        danger: false,
      };
      caseForm();
    },
    review: () => {
      s.danger = $('#danger').checked;
      reportCase();
    },
    importCase: openImport,
    readObs,
    ai,
    prompt: () =>
      copy(
        '请就' +
          topics.find(t => t.id === s.topic).label +
          '，从' +
          roles[s.role] +
          '视角思考，现有线索为' +
          contextLabel[core.strength(s)] +
          '。不要预设性别、人数、排他性、性接触、婚育、同住或公开身份。给出两种可能解释和各自缺少的证据，再提出一句中立的自问。不猜测动机，不诊断，不安排试探或对质。'
      ),
    solo: () => quizStart('solo'),
    pair: pairIntro,
    pass: () => quizStart('pass'),
    apart: () => quizStart('apart'),
    answer: b => {
      (s.second ? s.b : s.a)[s.step] = Number(b.dataset.id);
      document
        .querySelectorAll('.answer')
        .forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      $('[data-act="next"]').disabled = false;
    },
    prev: () => {
      s.step--;
      quiz();
    },
    next: advance,
    second: () => {
      s.step = 0;
      s.second = true;
      quiz();
    },
    backQuiz: () => {
      s.step = 9;
      quiz();
    },
    revisit: b => {
      s.step = Number(b.dataset.id);
      quiz();
    },
    exchange,
    receive,
    compare,
    notes,
    sort,
    tryNotes: () => {
      if ($('#source').value && $('#source').value !== window.NOTE_EXAMPLE)
        s.original = $('#source').value;
      $('#source').value = window.NOTE_EXAMPLE;
      changeNotes();
      $('#ok').checked = true;
      if (s.original && !$('[data-act="undoDemo"]'))
        $('[data-act="tryNotes"]').insertAdjacentHTML(
          'afterend',
          btn('undoDemo', '还原我的片段', 'link')
        );
    },
    undoDemo: () => {
      $('#source').value = s.original;
      delete s.original;
      $('[data-act="undoDemo"]').remove();
      changeNotes();
    },
    erase: () => {
      delete s.original;
      $('[data-act="undoDemo"]')?.remove();
      $('#source').value = '';
      changeNotes();
      $('#source').focus();
    },
  };
  document.addEventListener('click', e => {
    const target = e.target.closest('button[data-act]');
    if (target && !target.disabled) actions[target.dataset.act](target);
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'memo') s.memo = e.target.value;
    if (e.target.id === 'diary') s.memos[s.step] = e.target.value;
    if (e.target.id === 'source') changeNotes();
    if (e.target.id === 'exposure') s.exposure=e.target.checked;
    if (e.target.id === 'danger') s.danger = e.target.checked;
  });
  window.addEventListener('pageshow', e => {
    if (e.persisted) home();
  });
  mast();
  home();
})();
