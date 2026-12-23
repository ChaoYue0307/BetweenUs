(() => {
  'use strict';
  const topics = ['promise', 'understand', 'effort', 'boundary', 'repair', 'agreement'];
  const enums = {
    role: ['own', 'other', 'limited'], topic: topics,
    source: ['both', 'seen', 'told', 'none'],
    pattern: ['kept', 'once', 'repeat', 'mixed', 'unknown'],
    reply: ['fixed', 'explained', 'avoid', 'unknown']
  };
  // 互传码只记录选项，格式校验不证明发送人身份或内容真实性。
  function encodeCase(f) {
    if (!f || f.danger || f.imported || f.role !== 'other') return '';
    const v = Object.keys(enums).map(k => enums[k].indexOf(f[k]));
    return v.includes(-1) ? '' : 'BU-O1-' + v.join('');
  }
  function decodeCase(code) {
    if (typeof code !== 'string') return null;
    const match = /^BU-O1-(1[0-5][0-3][0-4][0-3])$/i.exec(code.trim());
    if (!match) return null;
    return Object.fromEntries(Object.keys(enums).map((k, i) => [k, enums[k][Number(match[1][i])]]));
  }
  function encodePair(answers) {
    if (!Array.isArray(answers) || answers.length !== 10) return '';
    const values = Array.from(answers);
    return values.every(x => Number.isInteger(x) && x >= 0 && x <= 6)
      ? 'BU-P1-' + values.join('') : '';
  }
  function decodePair(code) {
    if (typeof code !== 'string') return null;
    const match = /^BU-P1-([0-6]{10})$/i.exec(code.trim());
    return match ? Array.from(match[1], Number) : null;
  }
  function comparison(a, b) {
    if (![a, b].every(x => Number.isInteger(x) && x >= 0 && x <= 4)) return '跳过对照';
    if (a >= 3 || b >= 3) return '还需确认';
    return a === b ? '理解相同' : '理解不同';
  }
  function summarize(x) {
    if (x === 0) return '常有回应';
    if (x === 1 || x === 2) return '值得聊聊';
    if (x === 3) return '线索有限';
    return '不作判断';
  }
  function strength(f) {
    if (!f) return 'unknown';
    if (f.danger) return 'safety';
    if (!['own', 'other'].includes(f.role) || !['both', 'seen'].includes(f.source)
        || !enums.pattern.includes(f.pattern)) return 'unknown';
    return f.pattern;
  }
  // A single refusal stands independently of the number of positive entries.
  function scopeReview(values) {
    if (!Array.isArray(values) || values.length < 2) return 'unknown';
    if (values.includes('no')) return 'no';
    if (Array.from(values).some(x => !['yes','conditional'].includes(x))) return 'unknown';
    return values.includes('conditional') ? 'conditional' : 'yes';
  }
  window.Between = {scopeReview, encodeCase, decodeCase, encodePair, decodePair, comparison, summarize, strength};
})();
