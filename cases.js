/* 仅依据本次选择梳理线索。角色、来源和回应均为填写者的报告。 */
(() => {
  'use strict';

  const cases = [
    {
      id: 'promise',
      label: '承诺与行动',
      claim: '我们说好提前确认下一次联系的时间。',
      question: '上次我们各自答应了哪一步，后来有什么变化？',
      check: '找出说好的具体行动、约定的时间，以及后来是否一起改过计划。',
      alternative: '当时说的可能是期待，也可能临时遇到困难，各自对改期的理解不同。',
      signal: '留意是否总由同一个人承担落空的代价，比如反复请假或垫付费用。'
    },
    {
      id: 'understand',
      label: '被理解',
      claim: '我们知道彼此最近最在意的事。',
      question: '我们可以各自说说，那次听到对方最在意的是什么吗？',
      check: '区分当事人说出的需要、对方听到的重点，以及听到纠正后有没有调整。',
      alternative: '有人先出主意，有人更想被倾听，安慰的方式可能没对上。',
      signal: '值得留意的是，当事人已经澄清感受后，另一方仍反复替对方定义感受。'
    },
    {
      id: 'effort',
      label: '互相投入',
      claim: '我们都为相处腾出时间、分担准备工作。',
      question: '最近几次相处，你做了哪些我可能没看到的准备？有哪一步你想换着来？',
      check: '把发起、准备、改期和收尾放在一起看，也看每个人是否认同分工。',
      alternative: '一人常发起，另一人可能负责安排细节。投入未必以同一种方式出现。',
      signal: '留意是否有人明确说过负担太重，却一直独自承担时间或金钱成本。'
    },
    {
      id: 'boundary',
      label: '尊重边界',
      claim: '我们说不愿意时，彼此都会停下来。',
      question: '我说想暂停的时候，你听到了什么？下次能先停下来吗？',
      check: '留意拒绝之后发生了什么，例如是否停止、有没有施压，以及能否安全离开。',
      alternative: '对方可以感到失望，但仍应尊重拒绝。过去答应过，也可以随时改变主意。',
      signal: '一次明确拒绝后仍遭施压就值得认真对待，无需等它重复。'
    },
    {
      id: 'repair',
      label: '冲突修复',
      claim: '有分歧后，我们会再谈并试着改变做法。',
      question: '上次说好试试的办法，后来哪一步有帮助，哪一步还没做到？',
      check: '分清停止争吵、回到话题和落实改变。如果还没有相似情境，效果仍待观察。',
      alternative: '暂停可能是为了平复情绪，之后仍有机会在彼此愿意时继续谈。',
      signal: '留意每次道歉后有没有具体调整，受影响的一方是否还能说出不舒服。'
    },
    {
      id: 'agreement',
      label: '关系共识',
      claim: '我们说好可以把关系告诉哪些人，也谈过是否可以和其他人约会。',
      question: '这条约定涉及谁？每个人明确同意的范围是什么？',
      check: '先确认具体约定和适用范围。有人改变意愿时，可以重新商量。无人能替其他人同意。',
      alternative: '不公开、非排他、不发生性接触、分开住或不婚，都不能单独证明关系虚假。关键在于每个人是否知情、自愿，约定是否得到尊重。',
      signal: '留意是否有人在关键条件仍不清楚时，被催促作出搬家或共同出资等重大决定。'
    }
  ];

  const general = {
    question: '我们各自记得那次说过什么，后来发生了什么？',
    check: '先区分原话、发生的事和旁人的解释。',
    alternative: '不同的人可能对同一件事有不同理解。',
    signal: '值得留意的是，受影响的人能否自由表达和作出选择。'
  };

  const replies = {
    fixed: '记录中提到了补救。它可能带来改变，能否持续还要看之后的经历。',
    explained: '已有解释，实际调整仍待观察。',
    avoid: '记录中提到多次回避，暂时还不知道原因。',
    unknown: '后续回应尚不清楚，不能把空白当成回避。'
  };

  const reflect = {
    promise: '已有的信息能区分“想做”和“答应做”吗？',
    understand: '哪里记录了当事人自己的感受，哪里只是旁人的推测？',
    effort: '哪些投入是已经知道的？还有哪些付出可能没被看见？',
    boundary: '拒绝后的反应有哪些可以确认，还有哪些未知？',
    repair: '已有的信息里，哪些变化发生在道歉之后？',
    agreement: '谁明确同意过这项约定，谁的想法还不清楚？'
  };

  function safety(role) {
    const own = role !== 'other';
    const partial = role === 'limited';
    return {
      heading: '先考虑安全，暂停核对',
      finding: '你标记了威胁、强迫或报复等风险。即使只有一次，也值得认真对待。',
      limit: '这里无法独立核实危险程度。寻求支持无需先证明对方的动机。',
      next: partial
        ? '如果你担心自己的安全，先考虑能否安全离开或联系可信任的人。如果你担心别人，请尊重当事人的选择，不要自行对质或公开材料。有即时危险时，联系当地紧急服务。'
        : own
        ? '先考虑能否安全离开或联系可信任的人。不要为了核实而对质或冒险取证。有即时危险时，联系当地紧急服务。'
        : '不要自行对质、追踪或公开材料。支持当事人自主选择安全的求助方式。有即时危险时，联系当地紧急服务。',
      ask: partial ? '怎样做才能保护自己和相关人的安全与隐私？' : own
        ? '我现在安全吗？用哪种方式联系可信任的人最安全？'
        : '哪些做法能保护当事人的安全和隐私，避免增加风险？'
    };
  }

  function readPattern(pattern, reply, boundary) {
    if (pattern === 'unknown') {
      return ['还缺少可比较的经历', '目前还不清楚约定和行动是否一致。'];
    }
    if (pattern === 'kept') {
      return reply === 'avoid'
        ? ['行动和沟通需要分开看', '这件事有兑现的迹象，但谈及它时仍有疑问。']
        : ['这件事有兑现的迹象', '已有描述支持这项说法，范围仅限提到的情境。'];
    }
    if (boundary) {
      return ['先看拒绝是否得到尊重', '这份记录提到边界方面有落差。其他时候表现良好，也不能抵消某一次越界的影响。'];
    }
    if (pattern === 'once') {
      return ['一次落差值得弄清', '目前有一次与期待不符的经历，尚不足以说明这是惯常做法。'];
    }
    if (pattern === 'mixed') {
      return ['不同经历指向不同结论', '既有相符的例子，也有不相符的例子。可以比较两次的条件和约定有何不同。'];
    }
    if (reply === 'fixed') {
      return ['区分过去的落差和后来的改变', '此前有反复落差。可以把补救前后的经历分开看，避免用过去替现在下结论。'];
    }
    return [
      reply === 'avoid' ? '反复落差仍未谈清' : '这项说法有反复落差',
      '类似落差出现过多次。若涉及重大决定，先别把这项说法当作可靠前提。'
    ];
  }

  function reviewCase(input = {}) {
    const {role, topic, source, pattern, reply, danger} = input || {};
    if (danger === true) return safety(role);
    const item = cases.find(t => t.id === topic) || general;
    const own = role === 'own';
    const other = role === 'other';
    const received = other && input.imported === true;
    const basis = {
      both: received ? '据观察者记录，相关的人都确认过这件事。' : '据你填写，相关的人都确认过这件事。',
      seen: received ? '以下是观察者称自己亲眼看到的部分。' : own ? '你亲身经历了相关情境。' : '你描述了亲眼看到的部分。',
      told: '目前依据的是转述，原话和前后情境可能有遗漏。'
    };
    const known = typeof source === 'string' && Object.hasOwn(basis, source);
    const indirect = source === 'told' || (!own && !other);
    const kind = ['kept', 'once', 'repeat', 'mixed'].includes(pattern) ? pattern : 'unknown';
    const response = typeof reply === 'string' && Object.hasOwn(replies, reply) ? reply : 'unknown';
    const [title, observation] = readPattern(kind, response, item.id === 'boundary');
    let heading = title;
    let finding;
    if (!known) {
      heading = '先分清印象和事实';
      finding = '线索的来源还不清楚。可以把这件事列为疑问，目前无法判断说法和行动是否一致。';
    } else if (indirect) {
      heading = source === 'told' ? '转述中还有待确认的部分' : '目前线索有限';
      finding = (source === 'told' ? basis.told : '目前只掌握部分情况。') +
        '已有信息不足以确认当时怎么约定、后来发生了什么，也无法判断这是否反复出现。';
    } else {
      finding = basis[source] + observation + replies[response];
    }

    const scope = received
      ? '这是外界观察者提供的记录，来源和身份未经验证。接收这份记录不表示你认可其中的说法。'
      : own
      ? '这里只整理你的记录，无法判断另一方的真实动机。'
      : other
        ? '这里只整理你作为第三方提供的说法，未经独立核实。看不到的互动仍是未知。'
        : '目前仅凭有限线索，无法推断整段关系，也无法独立核实当事人的想法。';
    const limit = scope + item.alternative;
    const signal = (item.id === 'boundary' || (known && !indirect))
      && kind !== 'kept' && (kind !== 'unknown' || response === 'avoid');
    const next = (received ? '可以对照自己的经历，保留不同意见，也可以不回应。' :
      other ? '只整理已有且获准使用的信息，不必追问当事人。' : '') +
      item.check + (signal ? item.signal : '');
    let ask = item.question;
    if (received) {
      ask = '哪些内容符合我自己的经历？哪些是观察者的理解，或是我还不确定的部分？';
    } else if (other) {
      ask = reflect[item.id] || '哪些是我直接知道的，哪些是我替当事人作的推测？';
    } else if (!own) {
      ask = reflect[item.id] || '目前能说清哪一件事？哪些空白可以暂时保留，不急着补上？';
    }
    return {heading, finding, limit, next, ask};
  }

  window.CASES = cases;
  window.reviewCase = reviewCase;
})();
