import { ai, router, error, json } from '@appdeploy/sdk';

// Only codes from these closed sets may contribute to a model prompt.
const topics = new Map([
  ['promise', '承诺与行动'],
  ['understand', '被理解'],
  ['effort', '互相投入'],
  ['boundary', '尊重边界'],
  ['repair', '冲突修复'],
  ['agreement', '关系共识'],
]);
const roles = new Map([
  ['own', '亲密关系当事人'],
  ['other', '外界观察者'],
  ['limited', '线索有限的人'],
]);
const contexts = new Map([
  ['unknown', '证据不足'],
  ['kept', '有一致的例子'],
  ['once', '出现一次落差'],
  ['repeat', '反复观察到落差'],
  ['mixed', '同时有一致和不一致的例子'],
]);

export const handler = router({
  'GET /api/_healthcheck': [async () => json({ message: 'Success' })],
  'POST /api/reflect': [
    async ({ body }) => {
      if (!body || typeof body !== 'object' || Object.keys(body).length !== 3)
        return error('Invalid choice', 400);
      const { topic, role, context } = body as Record<string, string>;
      const t = topics.get(topic),
        r = roles.get(role),
        c = contexts.get(context);
      if (!t || !r || !c) return error('Invalid choice', 400);
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const response = await Promise.race([
          ai.generate({
            system:
              '你是中立的中文对话编辑。根据泛化场景给出思考角度，不能推断动机、贴标签、判真假、暗示对方有罪或建议跟踪查证。绝不要求当事人对质。外界观察者只做自我反思，不介入他人生活。线索有限时，不假设提问者在关系中，用自问区分已知和未知。不编造人物和事件。不预设性别、人数、排他性、性接触、同住、婚育或公开身份。不把关系形式作为真实性证据，不要求公开关系来证明感情。用日常中文和第一人称自问，适合亲密关系，不用工作汇报口吻。不要用“执行进度、成果展示、不可抗力、正式说明”等说法。缺少证据时先考虑是否说清过约定，不能默认已存在承诺、落差或过错。简体中文纯文本。
            prompt:
              '从' +
              r +
              '的角度，话题是' +
              t +
              '，当前情况为' +
              c +
              '。分三行写两种不同的可能解释与一句具体、中立、只问自己的开放式问题。对每种解释点明还缺什么证据。每行不超过55字，不用Markdown。',
            cacheTtlSeconds: 604800,
            temperature: 0.3,
            maxTokens: 400,
            thinkingMode: 'NONE',
          }),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new Error('timeout')), 22000);
          }),
        ]);
        const answer = response.text?.trim();
        if (!answer) return error('No suggestion', 503);
        return json({ answer: answer.slice(0, 500) });
      } catch {
        return error('Please retry later', 503);
      } finally {
        if (timer) clearTimeout(timer);
      }
    },
  ],
});
