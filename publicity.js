// Public truth, permission and impact are independent questions.
// Notes never enter this function, and returns are fixed strings, not assertions about identifiable people.
(() => {
  'use strict';
  const fields = {
    who: ['你站在哪个位置？', {
      audience: '朋友或公众', pictured: '被展示的人', author: '发布的人'
    }],
    claimType: ['大家看到的是什么？', {
      impression: '只晒甜蜜片段', fact: '具体的事实说法', joint: '代表他人表态', offer: '借关系推销或募款', unsure: '还说不清'
    }],
    stake: ['这次展示带来了什么？', {
      credit: '点赞、羡慕或好名声', endorse: '有人转发、担保或站队', pressure: '有人因此承受压力', money: '涉及购买、捐款或合作', unsure: '还不知道'
    }],
    permission: ['每位被展示的人都同意这次用途和范围吗？', {
      yes: '每个人都明确同意', no: '有人反对或已撤回', unsure: '还有人没确认或不清楚'
    }],
    basis: ['目前能核实到哪一步？', {
      none: '只有印象', told: '听别人说或看到截图片段', match: '可用原始资料支持', conflict: '可用原始资料有矛盾', withdrawn: '发布者已公开更正这句话', admitted: '发布者已明确承认这句失实'
    }],
    scope: ['两份信息说的是同一时间、同一件事吗？', {
      same: '时间、对象和语境都一致', different: '时间或语境不同', unsure: '还无法对上'
    }]
  };
  const examples = {
    impression:'“和你在一起的周末真开心。” 对方没晒争吵，不等于这句话是假的。',
    fact:'“这就是我们每天的真实生活，绝无摆拍。” 现在可以核对的是具体拍摄说法。',
    joint:'“我们两个人都同意为这门课背书。” 合影本身无法代表每个人的意愿。',
    offer:'“照着我们的方法做，就能挽回关系。” 即使当事人很幸福，也不能证明方法有效。',
    unsure:'试着找出一句能被证据支持或推翻的公开原话。只有氛围和印象也可以继续。'
  };
  const impacts = {
    credit:'羡慕、关注和“好伴侣”的声誉都是社会回报。得到赞美本身不能证明有人欺骗，也不让观众有权查看私生活。',
    endorse:'有人可能把自己的信誉借给了这段叙述。提醒直接依赖这句话的人留意不确定性，暂缓替他人作保证。',
    pressure:'“大家都觉得你们很幸福”可能让当事人更难说出不适。给对方保留不配合、不回应和改变决定的空间。',
    money:'有人可能据此付费、捐助或合作。先暂停依赖这句话的决定，单独核对商品承诺、收款用途和可验证的依据。',
    unsure:'还不知道谁依赖了这条信息。把“看过、点赞”和“因此作出决定”分开。'
  };
  function assess(input = {}) {
    const v = {};
    for (const [key, [,opts]] of Object.entries(fields)) {
      const raw = input?.[key];
      v[key] = typeof raw === 'string' && Object.hasOwn(opts, raw) ? raw :
        (key === 'who' ? 'audience' : key === 'basis' ? 'none' : 'unsure');
    }
    const {who, claimType, stake, permission, basis, scope} = v;
    const own = who === 'author', shown = who === 'pictured';
    const denied = permission === 'no';
    const specific = ['fact','joint','offer'].includes(claimType);
    let status = 'unknown', heading = '先找到可以核对的原话';
    let evidence = '只凭别人留下的印象，还无法判断哪项事实有误。先分开对方明确说过的话和观众自己的推断。';
    if (claimType === 'impression') {
      status = 'selective';
      heading = '有选择地展示，能说明什么？';
      evidence = '照片可以记录一个真实的幸福瞬间，也可以经过摆拍。它无法证明一段关系一直幸福。私下发生争执也不能推翻那一刻。';
    } else if (specific && basis === 'admitted') {
      status = 'admitted';
      heading = '失实的公开说法需要更正';
      evidence = '据你填写，发布者已明确承认这句说法不实。即使得到的只是好名声，也有理由在原受众中更正。先确认承认所指的确是同一句话，不能延伸到其他内容或整段关系。';
    } else if (specific && basis === 'withdrawn') {
      status = 'corrected';
      heading = '原说法已有更正';
      evidence = '据你提供的信息，发布者已修正相关说法。要看更正覆盖了哪一句、谁还在依据旧说法作决定。更正本身不能证明当初有意欺骗。';
    } else if (specific && ['match','conflict'].includes(basis) && scope !== 'same') {
      status = 'scope';
      heading = '先核对时间和语境';
      evidence = '后来分开，不能推翻当时的关系。旧合影、不同时间的说法或不同用途的授权，都不宜直接相互印证或反驳。';
    } else if (specific && basis === 'conflict') {
      status = 'conflict';
      heading = '这句公开说法值得澄清';
      evidence = '据你选择，同一时间、对象和语境下的原始资料存在冲突。应核对这项具体说法。还无法确定哪一方准确、是否有意误导，或私下感情如何。';
    } else if (specific && basis === 'match') {
      status = 'supported';
      heading = '资料只支持这项具体说法';
      evidence = '你描述的原始资料与该说法相符。支持范围止于当时的事实，不能据此推断长期关系质量、所有人的授权或其他宣传效果。';
    } else if (specific) {
      heading = '目前无法判定这句说法';
      evidence = basis === 'told' ? '转述和截图片段可能缺少上下文。暂缓传播，优先看已有的公开原文或获准使用的资料。' :
        '一条具体说法可以核对，但目前只有印象。可以暂不把它当作依据，也无需要求当事人公开隐私来自证。';
    }
    if (claimType === 'offer') evidence += '关系故事不能替代效果证据或资金去向说明。';
    if (claimType === 'joint') evidence += '同意合影不等于同意共同背书。';
    const consent = denied
      ? '你标记了拒绝或撤回。即使内容属实，继续展示或代言仍值得单独处理。撤回不自动推翻过去的同意。'
      : permission === 'yes' ? '你记录了明确授权。留意它是否仅限某次发布、特定受众或非商业用途。授权本身不能证明内容属实。'
      : '授权情况未知。没有公开回应不能当作默认同意，也不能据此断言遭到强迫。';
    let action, ask;
    if (denied) {
      heading = '先处理被拒绝的展示';
      action = own ? '先暂停相关展示和推广，移除超出授权的内容。若曾代表他人表态，向原受众澄清。' :
        shown ? '安全时可以明确撤回同意，要求停止使用你的形象或名义。也可以直接使用平台隐私申诉。' :
        '停止转发相关内容。尊重当事人希望的处理方式，不代替对方爆料或公开争议。';
      ask = own ? '我已停止使用这段内容，也请大家不要再转发。' : shown ? '我不同意继续这样展示我，请移除相关内容，也不要再用我的名义。' :
        '我可以先不转发，也不去打扰当事人。如果对方主动求助，我能做什么？';
    } else if (['conflict','corrected','admitted'].includes(status)) {
      action = own ? '在原渠道补充已核实的信息，写清改了哪一句。直接通知曾据此作决定的人，避免再披露伴侣隐私。' :
        shown ? '安全时只澄清本人参与或同意的部分。可以请原发布者在原范围更正，保留不谈私生活的权利。' :
        status === 'admitted' ? '若你转发或推荐过，向同一批人说明哪句话已被发布者否认。涉及交易时，可就这项具体说法向原平台反馈，无需公布私生活。' :
        status === 'corrected' ? '如果你转发过旧说法，在相同范围补上已有更正，避免再放大旧信息。' :
        '先暂停传播。若你曾经背书，可在原范围撤回自己的保证。涉及交易时，用原平台渠道就具体宣传提出核查。';
      ask = own ? '我想把之前那条内容说准确，哪些是我能确认的，哪些还需要更正？' :
        shown ? '我只能说明自己的参与范围，其他私人细节我希望保留。' :
        status === 'admitted' ? '发布者已说明先前的这项说法不实。我收回基于它作出的推荐，请别再把它当作依据。' :
        status === 'corrected' ? '原发布者已更新了这条信息，请以更正后的内容为准。' :
        '这句话的依据还没有对上，我先收回自己的保证，等事实澄清。';
    } else {
      action = own ? '区分“我感到幸福”和“我们共同保证”。涉及他人的姓名、照片或观点，先确认这次用途和受众。' :
        shown ? '可以只谈展示的边界。决定哪些能发、给谁看、哪些话只能代表发布者本人。' :
        '只对能确认的部分负责。如果这条信息影响你的决定，可以询问相关的公开依据。无需查手机、拼凑行踪或发动围观。';
      ask = own ? '我准备发给谁看？这段话有没有替另一个人作出承诺？' :
        shown ? '这段话里哪些只代表你的感受，哪些需要我们一起同意？' :
        '我愿意给出的信任，依据的是哪一句事实？有哪些是我自己补出来的？';
    }
    // Clarifying a claim must not expose someone else's identity or relationship.
    if (input?.exposure === true) {
      heading = '先保护未公开的身份和关系';
      action = own ? '先停止展示并缩小可见范围，移除可识别的内容。需要更正时只谈具体事实，不补充当事人的身份。' :
        shown ? '你可以保留隐私。安全时可要求移除相关内容或使用平台隐私申诉，不必公开说明身份。' :
        '不要转发、标记、联系他人求证或把线索拼成身份。若你需要收回推荐，只说明自己无法核实这项说法。';
      ask = own ? '我已移除相关内容。请不要继续转发或猜测当事人的身份。' :
        shown ? '请移除涉及我的内容。我的身份和关系由我自己决定是否公开。' :
        '我能否只说明自己能核实的事，并保留其他人的隐私？';
      return {status,heading,evidence,consent,impact:'公开照片、标记和关系说明的受众可能不同。即使某人已向朋友说明关系，也不能推断其愿意让家人、同事或所有人知道。',action,ask};
    }
    return {status,heading,evidence,consent,impact:impacts[stake],action,ask};
  }
  window.PublicReview = {fields,examples,assess};
})();
