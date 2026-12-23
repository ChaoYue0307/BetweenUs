/* 仅整理措辞。原句是用户输入，展示时请用 textContent。 */
(() => {
  'use strict';

  window.NOTE_EXAMPLE = [
    '周一 · 阿言：我们以后一定会住在一起。',
    '周二 · 小乔：我有点担心搬家后没有自己的空间。',
    '周三 · 阿言：我们说好这周六下午一起看两套房。',
    '周六 · 小乔：我们一起看了两套房，记下了各自的通勤时间。',
    '周六 · 小乔：我想先独处一会儿，今晚先不讨论搬家。',
    '周日 · 阿言：下个月要不要续租，我们还没决定。'
  ].join('\n');

  const time = /今天|今晚|明天|明晚|后天|本周|周末|周[一二三四五六日天]|星期[一二三四五六日天]|下周|下个?月|每[天周月晚]|下班后|睡前|到家后|[零一二三四五六七八九十两\d]{1,3}[时点号日]|\d{1,2}[:：]\d{2}/;
  const activity = /联系|电话|通话|视频|打给|回复|回消息|聊|见[面你我]|见[！。!？?]|看.{0,4}房|租房|搬家|搬到|住在一起|一起住|同居|商量|讨论|确认|安排|接你|找[你我]|陪[你我]|散步|吃饭|做饭|订票|买票|转账|分担|照顾|探望|约会|家务|结婚|订婚|领证|见家长|道歉|旅游|旅行|生孩子|团聚|同城/;
  const agreed = /约定|约好了?|说好了?|商量好|达成一致|答应|承诺|保证|定好了?|决定/;
  const uncertain = /不一定|说不准|再说|不确定|不能|不会|不想|不打算|不希望|并不|不是|没法|做不到|还没|尚未|没能|未能|没有|并非|[没未不](?:再|曾|敢)?(?:订|买|打|去|来|约|见|谈|说|答应|决定|保证|确认|接|发|回|聊|做|联系|承诺|同意|视频|搬|看|陪|商量|安排|完成|履行|兑现)|取消|推迟|延期|失约|改期|改天|可能|也许|看情况|如果|假如|要是|考虑一下|再看看|本来|原本|反悔/;
  const question = /[？?]|难道|怎么会|要不要|能不能|是不是|可不可以|有没有|是否|什么时候|吗[。！…」”]*$|么[。！…」”]*$/;
  const boundary = /我不愿意|我不接受|我不同意|请别|请不要|别再|我的底线|我的隐私|我的界限|我的边界|先不聊|先不谈|先不讨论|先暂停|不想再|不想被|不想谈|独处|一个人静|征得.{0,4}同意|未经.{0,4}同意|需要.{0,5}空间/;
  const feeling = /不开心|不安|难过|寂寞|紧张|委屈|担心|害怕|焦虑|失落|失望|孤独|孤单|难受|疲惫|无助|心累|沮丧|生气|愤怒|开心|幸福|高兴|感动|安心|踏实|放松|感激|感到.{0,3}压力|想念|我很想你|爱[你我]|被忽略|被理解|被尊重/;
  const wish = /希望|但愿|盼着|期待|梦想|总有一天|以后|将来|迟早|有朝一日|未来|我想(?:和|跟|与|要|搬|住|去|做|一起|陪|见|听|聊)|我想有|我们想|我想让|一定会/;
  const done = /(?:订|见|陪|搬|讨论|商量|分担|确认|安排|兑现|联系|见面|回复|道歉|沟通)(?:到|完|好|清楚)?(?:过了?|了)|(?:打|通|买|见|看|吃)了.{0,7}(?:电话|票|面|房|饭)|发给[你我]了|已经.{0,12}(?:完成|见面|履行|兑现|搬到|订好|买好|谈妥|发给|回复|联系|安排|做到)/;
  const together = /我们|一起|双方|彼此|两个人|[跟和给向陪对帮][你他她我]/;
  const sharedAction = /(?:看|做|买|发|转|付|去|来|接|聊|谈|完成|整理|签|视频)(?:到|完|好|清楚)?(?:过了?|了)/;

  const ask = {
    '具体约定': '双方当时各自答应了什么？如果安排有变，打算怎么通知彼此？',
    '愿望': '这件事目前是一个期待，还是已经商量过下一步？',
    '待确认': '现在能确定的部分有哪些？还有哪些事需要双方再确认？',
    '行动记录': '这件事和当时商量的一样吗？你们各自怎么记得这件事？',
    '边界': '这里表达了什么界限？怎样做能尊重当事人说“不”的选择？',
    '感受': '那一刻你最希望我理解什么？怎样回应对你更有帮助？'
  };

  function classify(quote) {
    // 说话前的时间戳不应充当约定的时间。展示时保留原文。
    const body = quote.replace(/^[^：:，。？！,?!]{1,18}[：:](?!\d)\s*/, '')
      .replace(/^\[?\d{1,2}[:：]\d{2}\]?\s+/, '');
    const find = re => (body.match(re) || [])[0];
    const note = (kind, why) => ({kind, quote, why, ask: ask[kind]});
    const limit = find(boundary), mood = find(feeling), action = find(activity);
    const doubt = find(uncertain), hope = find(wish), when = find(time), pledge = find(agreed);
    const past = find(done) || (find(together) && find(sharedAction));
    if (limit) return note('边界', `「${limit}」涉及拒绝或个人空间。`);
    if (find(question)) {
      return action || pledge || mood || hope || past
        ? note('待确认', '句中有提问或反问，不能当作双方已经同意。') : null;
    }
    if (mood) return note('感受', `原句用到「${mood}」，具体感受由说话人确认。`);
    if (doubt && (action || pledge || past || hope)) {
      return note('待确认', `「${doubt}」可能表示否定、条件或变化。`);
    }
    if (hope && (!pledge || /希望|但愿|期待|我想|我们想/.test(hope))) {
      return note('愿望', `「${hope}」指向期待或未来，未必已有共识。`);
    }
    if (when && action && (pledge || (!past && /我.{0,8}(?:会|负责|来|去|给你)|我俩一起/.test(body)))) {
      return note('具体约定', `同时出现「${when}」和「${pledge || action}」，仍需核实双方理解。`);
    }
    if (past) return note('行动记录', `「${past}」像是在回顾行动，仅代表这段记录的说法。`);
    if (pledge || (when && action)) {
      return note('待确认', `提到「${pledge || action}」，还需核对具体安排。`);
    }
    return null;
  }

  window.extractNotes = function extractNotes(text) {
    if (typeof text !== 'string') return [];
    const notes = [];
    // 保留输入顺序及逗号后的转折。带引语时整行保留以免截掉引号后的澄清。
    for (const line of text.matchAll(/[^\r\n]+/gu)) {
      const parts = /["“「『]/.test(line[0]) ? [line] : line[0].matchAll(/[^。！？!?]+[。！？!?]*/gu);
      for (const match of parts) {
        const result = classify(match[0].trim());
        if (result) notes.push(result);
        if (notes.length === 30) return notes;
      }
    }
    return notes;
  };
})();
