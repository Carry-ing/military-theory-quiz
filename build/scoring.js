/* 主观题按点给分：题内词频加权，通用词降权 + 分句语义覆盖；答得相近按比例给分 */
(function (global) {
  var PUNC = /[\s\u3000，。、；：""''‘’“”（）()《》〈〉【】\[\]{}<>!?,.;:'"`~@#$%^&*+=|\\/\-—–…·]/g;

  function norm(s) {
    return String(s == null ? '' : s).replace(PUNC, '');
  }

  function bigrams(s) {
    var t = norm(s);
    var arr = [];
    for (var i = 0; i < t.length - 1; i++) arr.push(t.substr(i, 2));
    return arr;
  }

  function uniqBigrams(s) {
    var set = new Set();
    bigrams(s).forEach(function (g) { set.add(g); });
    return set;
  }

  // 普通覆盖率（导出备用）
  function containment(user, ref) {
    var R = uniqBigrams(ref);
    if (!R.size || !norm(user)) return 0;
    var U = uniqBigrams(user);
    var hit = 0;
    R.forEach(function (g) { if (U.has(g)) hit++; });
    return hit / R.size;
  }

  var STOP = new Set([
    '以及', '进行', '实现', '必须', '应该', '就是', '可以', '能够', '通过', '对于', '关于',
    '其中', '这个', '这些', '那些', '各种', '一切', '不是', '而是', '具有', '形成', '成为',
    '作为', '重要', '主要', '基本', '方面', '问题', '内容', '作用', '意义', '要求', '需要',
    '根本', '关键', '基础', '核心', '前提', '条件', '措施', '途径', '目标', '任务', '原则',
    '一是', '二是', '三是', '四是', '五是', '首先', '其次', '最后', '同时', '此外', '因此',
    '所以', '但是', '然而', '并且', '而且', '坚持', '我国', '我们', '他们', '自己', '一个',
    '这种', '那种', '这样', '那样', '不断', '进一步', '情况', '过程', '发展',
    '含义', '实质', '影响', '背景', '表现', '原因', '对策', '特点', '地位', '必要性',
    '可能性', '定义', '概念', '内涵', '理论背景', '战略需求', '现实意义', '时代条件',
  ]);

  // 去掉序号与“含义：”这类小标题，只留要点正文
  function bodyOf(point) {
    var s = String(point || '').replace(/^[①②③④⑤⑥⑦⑧⑨⑩\s]+/, '');
    s = s.replace(/^(含义|实质|影响|背景|意义|表现|原因|对策|特点|内容|作用|地位|定义|概念|内涵|必要性|可能性)[：:]\s*/, '');
    return s;
  }

  // 按标点切成短句：长句会稀释相似度，短句更容易识别“答到这层意思”
  function clauses(text) {
    return clausesRaw(text).filter(function (x) { return x.length >= 4; });
  }
  function clausesRaw(text) {
    return String(text || '').replace(/^[①②③④⑤⑥⑦⑧⑨⑩\s]+/, '')
      .split(/[，。；：!？]/)
      .map(function (x) { return x.trim(); })
      .filter(Boolean);
  }

  // 从要点正文抽核心词，作为命中锚点
  function coreTerms(text) {
    var clean = bodyOf(text);
    var parts = clean.split(/[，。；：、（）()“”《》]/).map(function (s) { return s.trim(); }).filter(Boolean);
    var out = [];
    parts.forEach(function (p0) {
      var p = p0.replace(/^(一是|二是|三是|四是|五是|首先|其次|再次|最后|同时|此外|因此|所以|但是|然而|并且|而且|坚持|必须|应该|要|应|可)/, '');
      if (p.length >= 2 && p.length <= 12) out.push(p);
      p.split(/[是的与和在对为把将使能要应可及以]/).forEach(function (x) {
        x = x.trim();
        if (x.length >= 2 && x.length <= 8) out.push(x);
      });
    });
    var uniq = [];
    for (var i = 0; i < out.length; i++) {
      var t = out[i];
      if (t.length < 2) continue;
      if (STOP.has(t)) continue;
      if (/^\d+$/.test(t)) continue;
      if (/^[一二三四五六七八九十]+$/.test(t)) continue;
      if (uniq.indexOf(t) >= 0) continue;
      uniq.push(t);
    }
    return uniq.slice(0, 8);
  }

  var LABEL = /^(含义|实质|影响|意义|背景|表现|原因|对策|特点|内容|作用|地位|定义|概念|内涵|必要性|可能性|理论背景|战略需求|现实意义|时代条件|从.+看|在.+上)$/;

  // 形如“强军使命：”的小标题必须点到，避免用相邻要点的口号蹭分
  function headingOf(bolds) {
    var arr = (bolds || []).map(function (x) { return String(x).trim(); }).filter(Boolean);
    for (var i = 0; i < arr.length; i++) {
      var x = arr[i];
      if (/[：:]$/.test(x)) {
        var t = x.replace(/[：:]$/, '');
        if (t.length >= 3 && t.length <= 8 && !LABEL.test(t)) return t;
      }
    }
    return '';
  }

  // 词频权重：只在本要点出现的词最值钱，全题都有的套话几乎不算分
  function weightByDf(df, n) {
    if (!df || !n) return 1;
    if (df <= 1) return 1;
    if (df === 2) return 0.45;
    return 0.12;
  }

  function buildContext(points) {
    var bdf = new Map();
    var tdf = new Map();
    points.forEach(function (p) {
      uniqBigrams(p).forEach(function (g) { bdf.set(g, (bdf.get(g) || 0) + 1); });
      new Set(coreTerms(p)).forEach(function (t) { tdf.set(t, (tdf.get(t) || 0) + 1); });
    });
    return { bdf: bdf, tdf: tdf, n: points.length };
  }

  function weightedSim(user, ref, ctx) {
    var grams = bigrams(ref);
    if (!grams.length) return 0;
    var U = new Set(bigrams(user));
    var total = 0, hit = 0;
    for (var i = 0; i < grams.length; i++) {
      var g = grams[i];
      var w = ctx ? weightByDf(ctx.bdf.get(g) || 1, ctx.n) : 1;
      total += w;
      if (U.has(g)) hit += w;
    }
    return total ? hit / total : 0;
  }

  function weightedTermRatio(u, terms, ctx) {
    var total = 0, hit = 0, hits = [];
    terms.forEach(function (t) {
      var w = ctx ? weightByDf(ctx.tdf.get(t) || 1, ctx.n) : 1;
      total += w;
      if (u.indexOf(norm(t)) >= 0) { hit += w; hits.push(t); }
    });
    return { ratio: total ? hit / total : 0, hits: hits };
  }

  function scorePoint(text, point, bolds, ctx) {
    var u = norm(text);
    if (u.length < 6) return { credit: 0, m: 0, terms: coreTerms(point), hits: [] };

    var terms = coreTerms(point);
    var tr = weightedTermRatio(u, terms, ctx);

    var best = 0;
    clauses(point).forEach(function (c) {
      var v = weightedSim(text, c, ctx);
      if (v > best) best = v;
    });
    var whole = weightedSim(text, point, ctx);
    var sim = Math.max(best, whole * 0.95);

    var m = 0.4 * tr.ratio + 0.6 * sim;

    var hd = headingOf(bolds);
    if (hd && String(text).indexOf(hd) < 0) m *= 0.12;

    var credit = 0;
    if (m >= 0.32) credit = 1;
    else if (m >= 0.22) credit = 0.7;
    else if (m >= 0.11) credit = 0.4;
    else if (m >= 0.05) credit = 0.2;

    return { credit: credit, m: m, terms: terms, hits: tr.hits };
  }

  function scoreAnswer(text, points, boldsList, max) {
    var n = points.length || 1;
    var each = max / n;
    var ctx = buildContext(points);
    var sum = 0;
    var detail = [];
    points.forEach(function (p, i) {
      var r = scorePoint(text, p, boldsList ? boldsList[i] : null, ctx);
      sum += r.credit * each;
      detail.push({
        point: p, credit: r.credit, m: r.m,
        hits: r.hits, terms: r.terms,
        got: Math.round(r.credit * each * 10) / 10,
      });
    });
    var score = Math.min(max, sum);
    var whole = weightedSim(text, points.join(''), ctx);
    if (whole > 0.5 && score < max * 0.85) score += max * 0.05;
    score = Math.min(max, score);
    score = Math.round(score * 2) / 2;
    return {
      score: score, max: max, ratio: max ? score / max : 0,
      detail: detail, coverage: whole,
      hits: detail.filter(function (d) { return d.credit > 0; }).length,
      total: n,
    };
  }

  var API = {
    scoreAnswer: scoreAnswer, scorePoint: scorePoint,
    containment: containment, norm: norm, coreTerms: coreTerms,
  };
  global.SCORE = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
