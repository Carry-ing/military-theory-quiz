(function () {
  'use strict';

  var DATA = window.__QUESTIONS__ || { choice: [], judge: [], material: [], discuss: [] };
  var S = window.SCORE;

  /* ================= 基础工具 ================= */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function shuffle(a) {
    var x = a.slice();
    for (var i = x.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = x[i]; x[i] = x[j]; x[j] = t;
    }
    return x;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtTime(ms) {
    var t = Math.max(0, Math.floor(ms / 1000));
    return pad2(Math.floor(t / 60)) + ':' + pad2(t % 60);
  }
  function round1(n) { return Math.round(n * 10) / 10; }
  function fmtScore(n) { return Number.isInteger(n) ? String(n) : n.toFixed(1); }

  /* ================= 图标 ================= */
  var IC = {
    practice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v18H6.5A2.5 2.5 0 0 1 4 18.5z"/><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H19"/><path d="M8 7.5h7M8 11h5"/></svg>',
    exam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="17" rx="2.5"/><path d="M9 2.8h6v3.4H9z"/><path d="M8 11.5h8M8 15.5h5"/></svg>',
    redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.4 6.4"/><path d="M20 4v7h-7"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12h15M13.5 6l6 6-6 6"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 12h-15M10.5 6l-6 6 6 6"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12s3.6-6.5 9.5-6.5S21.5 12 21.5 12s-3.6 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.6"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 6.5"/></svg>',
    cross: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.4l2.95 6.2 6.75.92-4.95 4.72 1.23 6.66L12 17.72 6.02 20.9l1.23-6.66L2.3 9.52l6.75-.92z"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 8v5M12 16.5v.01"/><circle cx="12" cy="12" r="9"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13"/><path d="M10 11v5M14 11v5"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>',
  };

  /* ================= 题库索引 ================= */
  var INDEX = {};
  var LISTS = { choice: [], judge: [], material: [], discuss: [] };
  var TYPE_NAME = { choice: '单选题', judge: '判断题', material: '材料题', discuss: '论述题' };
  var TYPE_ORDER = { choice: 1, judge: 2, material: 3, discuss: 4 };
  var FULL = { choice: 1, judge: 1, material: 2, discuss: 3 };
  var PLAN = { choice: 20, judge: 20, material: 2, discuss: 3 };
  var PRACTICE_PLAN = { choice: 10, judge: 10, material: 3, discuss: 3 };
  var EXAM_COUNT = PLAN.choice + PLAN.judge + PLAN.material + PLAN.discuss;
  var EXAM_MAX = PLAN.choice * FULL.choice + PLAN.judge * FULL.judge + PLAN.material * FULL.material + PLAN.discuss * FULL.discuss;
  var TOTAL_Q = 0;

  DATA.choice.forEach(function (q) { INDEX[q.id] = { type: 'choice', q: q }; LISTS.choice.push(q.id); });
  DATA.judge.forEach(function (q) { INDEX[q.id] = { type: 'judge', q: q }; LISTS.judge.push(q.id); });
  DATA.material.forEach(function (q) { INDEX[q.id] = { type: 'material', q: q }; LISTS.material.push(q.id); });
  DATA.discuss.forEach(function (q) { INDEX[q.id] = { type: 'discuss', q: q }; LISTS.discuss.push(q.id); });
  TOTAL_Q = LISTS.choice.length + LISTS.judge.length + LISTS.material.length + LISTS.discuss.length;

  /* ================= 本地存储 ================= */
  var STORE_KEY = 'mt_trainer_v2';
  var LEGACY_KEY = 'mt_trainer_v1';
  var TYPES = ['choice', 'judge', 'material', 'discuss'];
  var store = loadStore();

  function emptyBook() { return { choice: [], judge: [], material: [], discuss: [] }; }
  function emptyWrong() { return { practice: emptyBook(), exam: emptyBook() }; }

  function normalizeBook(b) {
    var o = {};
    TYPES.forEach(function (t) {
      var arr = (b && Array.isArray(b[t])) ? b[t] : [];
      // 过滤题库里已不存在的题，避免旧数据造成空卡
      o[t] = arr.filter(function (k) { return !!INDEX[k]; });
    });
    return o;
  }

  function loadStore() {
    var base = { wrong: emptyWrong(), best: 0, rounds: 0 };
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && o.wrong && o.wrong.practice && o.wrong.exam) {
          return {
            wrong: { practice: normalizeBook(o.wrong.practice), exam: normalizeBook(o.wrong.exam) },
            best: o.best || 0,
            rounds: o.rounds || 0
          };
        }
      }
      // 旧版错题本不分来源，统一并入「考试模式错题」
      var legacy = localStorage.getItem(LEGACY_KEY);
      if (legacy) {
        var p = JSON.parse(legacy);
        if (p && p.wrong) {
          base.wrong.exam = normalizeBook(p.wrong);
          base.best = p.best || 0;
          base.rounds = p.rounds || 0;
        }
      }
    } catch (e) { /* 隐私模式下退化为内存 */ }
    return base;
  }

  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { }
  }

  function bookCount(b) {
    return b.choice.length + b.judge.length + b.material.length + b.discuss.length;
  }

  function wrongCount() {
    return bookCount(store.wrong.practice) + bookCount(store.wrong.exam);
  }

  function markWrong(key, isWrong, src) {
    var t = INDEX[key] ? INDEX[key].type : null;
    if (!t) return;
    var arr = store.wrong[src][t];
    var i = arr.indexOf(key);
    if (isWrong && i < 0) arr.push(key);
    if (!isWrong && i >= 0) arr.splice(i, 1);
    saveStore();
  }

  /* ================= 状态 ================= */
  var view = 'home';
  var IID = 0;
  function newItem(key) { IID++; return { key: key, iid: 's' + IID }; }

  function blankPractice() {
    return {
      type: null,        // 当前练的题型
      mode: 'normal',    // normal | sprint（错题冲刺）
      queue: [],         // [{ key, iid }]
      idx: 0,
      answers: {},       // iid -> 作答状态
      showPalette: false,
      finished: false,   // 是否已经跳过庆祝页
      baseTotal: 0       // 本次起始题量（冲刺追加后会变）
    };
  }
  var practice = blankPractice();
  var exam = null;
  var reviewKeys = [];
  var timerId = null;

  function go(v) {
    view = v;
    if (v !== 'exam' && v !== 'review') stopTimer();
    window.scrollTo(0, 0);
    render();
  }

  /* ================= 首页 ================= */
  function viewHome() {
    var wc = wrongCount();
    var pc = bookCount(store.wrong.practice);
    var ec = bookCount(store.wrong.exam);
    return '' +
      '<div class="shell">' +
      '<section class="hero">' +
      '<div class="eyebrow">Military Theory · Trainer</div>' +
      '<h1>把题库刷成<em>肌肉记忆</em></h1>' +
      '<p class="lead">单选、判断、材料、论述四类题型分开练。平时按类刷题、错的当场再扫一遍；考前按卷模考；做错的题还能按来源单独回炉。</p>' +
      '<div class="hero-line">' +
      '<span class="chip">题库 <b>' + TOTAL_Q + '</b> 题</span>' +
      '<span class="chip">单选 <b>' + LISTS.choice.length + '</b></span>' +
      '<span class="chip">判断 <b>' + LISTS.judge.length + '</b></span>' +
      '<span class="chip">主观题 <b>' + (LISTS.material.length + LISTS.discuss.length) + '</b></span>' +
      '<span class="chip red">错题本 <b>' + wc + '</b></span>' +
      (store.best ? '<span class="chip gold">历史最好 <b>' + store.best + '%</b></span>' : '') +
      '</div></section>' +

      '<div class="section-h"><h2>选择模式</h2><span>三种练法，建议「分类刷题 → 模考 → 错题回炉」循环</span></div>' +
      '<div class="modes">' +

      '<button class="mode m1" data-act="start-practice">' +
      '<div class="mode-no"><span>01 / PRACTICE</span><span class="ic">' + IC.practice + '</span></div>' +
      '<h3>刷题模式</h3>' +
      '<p>先选题型，一次只刷一类。单选、判断各 10 题，材料、论述各 3 题；做完有结算动画，还能把这一轮错的题接着扫到全对。</p>' +
      '<div class="meta"><span>单选 10</span><span>判断 10</span><span>做完扫错题</span></div>' +
      '<div class="go"><span>选择题型</span>' + IC.arrow + '</div></button>' +

      '<button class="mode m2" data-act="start-exam">' +
      '<div class="mode-no"><span>02 / EXAM</span><span class="ic">' + IC.exam + '</span></div>' +
      '<h3>考试模式</h3>' +
      '<p>按考试配比随机抽题：20 单选、20 判断、2 材料、3 论述。全程不露答案，交卷后统一判分并生成错题回顾。</p>' +
      '<div class="meta"><span>' + EXAM_COUNT + ' 题</span><span>满分 ' + EXAM_MAX + ' 分</span><span>交卷判分</span></div>' +
      '<div class="go"><span>开始模考</span>' + IC.arrow + '</div></button>' +

      '<button class="mode m3' + (wc === 0 ? ' off' : '') + '" data-act="start-redo">' +
      '<div class="mode-no"><span>03 / REVIEW</span><span class="ic">' + IC.redo + '</span></div>' +
      '<h3>错题再刷</h3>' +
      '<p>错题按来源分成两本：刷题时做错的，用刷题方式一题一题过到全对；考试时做错的，按考试标准重新组一张卷。</p>' +
      '<div class="meta"><span>刷题错题 ' + pc + '</span><span>考试错题 ' + ec + '</span></div>' +
      '<div class="go"><span>' + (wc ? '选择错题来源' : '错题本还是空的') + '</span>' + IC.arrow + '</div></button>' +

      '</div>' +

      '<div class="foot-note">' +
      '<span>主观题按要点判分：命中关键词 + 语义相近即得分，答对大意不会因为措辞不同而丢分。</span>' +
      '<span>成绩与错题保存在本机浏览器，换设备不同步。' +
      '<button class="btn ghost sm" data-act="clear-data" style="margin-left:6px">清空记录</button></span>' +
      '</div></div>';
  }

  /* ================= 刷题模式：选题型 ================= */
  var TYPE_CARDS = [
    { t: 'choice', code: '01 / CHOICE', name: '单选题', cls: 'm1', desc: '四个选项挑一个，点完立刻判对错，错了会直接标出正确项。' },
    { t: 'judge', code: '02 / JUDGE', name: '判断题', cls: 'm1', desc: '看题干点 ✓ 或 ✗，不用打字，练的是记忆准头。' },
    { t: 'material', code: '03 / MATERIAL', name: '材料题', cls: 'm2', desc: '读材料、答设问，写完提交，系统按要点给分。' },
    { t: 'discuss', code: '04 / DISCUSS', name: '论述题', cls: 'm2', desc: '长论述，先立论点再分点展开，按参考要点评分。' }
  ];

  function viewTypePick() {
    var cards = TYPE_CARDS.map(function (c) {
      var n = Math.min(PRACTICE_PLAN[c.t], LISTS[c.t].length);
      return '<button class="mode ' + c.cls + '" data-act="pick-type" data-type="' + c.t + '">' +
        '<div class="mode-no"><span>' + c.code + '</span><span class="ic">' + IC.practice + '</span></div>' +
        '<h3>' + c.name + '<span class="mode-count">' + n + ' 题</span></h3>' +
        '<p>' + c.desc + '</p>' +
        '<div class="meta"><span>题库 ' + LISTS[c.t].length + '</span><span>本次 ' + n + ' 题</span><span>做完扫错题</span></div>' +
        '<div class="go"><span>开始</span>' + IC.arrow + '</div></button>';
    }).join('');

    return '<div class="shell">' +
      '<div class="bar"><div class="bar-l"><button class="back" data-act="home">' + IC.back + '首页</button><span class="page-title">刷题模式</span></div></div>' +
      '<div class="section-h" style="margin-top:6px"><h2>选一类开始</h2><span>一次只刷一类，做完当场结算</span></div>' +
      '<div class="modes four">' + cards + '</div>' +
      '<div class="foot-note"><span>单选、判断各 10 题，材料、论述各 3 题。每次从题库里随机抽，题序也会打乱。</span></div>' +
      '</div>';
  }

  /* ================= 错题再刷：选来源 ================= */
  function viewWrongPick() {
    var pc = bookCount(store.wrong.practice);
    var ec = bookCount(store.wrong.exam);
    return '<div class="shell">' +
      '<div class="bar"><div class="bar-l"><button class="back" data-act="home">' + IC.back + '首页</button><span class="page-title">错题再刷</span></div></div>' +
      '<div class="section-h" style="margin-top:6px"><h2>错题从哪来</h2><span>两本错题本分开记、分开刷</span></div>' +
      '<div class="modes two">' +
      '<button class="mode m1' + (pc ? '' : ' off') + '" data-act="redo-practice">' +
      '<div class="mode-no"><span>01 / PRACTICE WRONG</span><span class="ic">' + IC.practice + '</span></div>' +
      '<h3>刷题模式错题<span class="mode-count">' + pc + ' 题</span></h3>' +
      '<p>用刷题的方式一题一题过：答完立刻判对错，做错的题会补到队尾再来一遍，一直做到全对为止。</p>' +
      '<div class="meta"><span>' + pc + ' 题</span><span>即时判定</span><span>错了补到队尾</span></div>' +
      '<div class="go"><span>' + (pc ? '开始回炉' : '这本还是空的') + '</span>' + IC.arrow + '</div></button>' +
      '<button class="mode m2' + (ec ? '' : ' off') + '" data-act="redo-exam">' +
      '<div class="mode-no"><span>02 / EXAM WRONG</span><span class="ic">' + IC.exam + '</span></div>' +
      '<h3>考试模式错题<span class="mode-count">' + ec + ' 题</span></h3>' +
      '<p>按考试标准重新组一张卷：20 单选、20 判断、2 材料、3 论述的配比，不够就有多少出多少，交卷统一判分。</p>' +
      '<div class="meta"><span>' + ec + ' 题</span><span>交卷判分</span><span>错题回顾</span></div>' +
      '<div class="go"><span>' + (ec ? '组卷重考' : '这本还是空的') + '</span>' + IC.arrow + '</div></button>' +
      '</div>' +
      '<div class="foot-note"><span>刷题时做错的进「刷题错题」，考试时做错的进「考试错题」，互不干扰。</span></div>' +
      '</div>';
  }

  /* ================= 刷题模式 ================= */
  function startPracticeType(t) {
    var n = Math.min(PRACTICE_PLAN[t], LISTS[t].length);
    var pool = shuffle(LISTS[t]).slice(0, n);
    practice = blankPractice();
    practice.type = t;
    practice.mode = 'normal';
    practice.queue = pool.map(function (k) { return newItem(k); });
    practice.baseTotal = practice.queue.length;
    go('practice');
  }

  function startSprint(keys) {
    if (!keys.length) { go('redoEmpty'); return; }
    practice = blankPractice();
    practice.type = 'mix';
    practice.mode = 'sprint';
    practice.queue = keys.map(function (k) { return newItem(k); });
    practice.baseTotal = practice.queue.length;
    go('practice');
  }

  function ansOf(it) {
    var st = practice.answers[it.iid];
    if (!st) {
      var n = 1;
      if (INDEX[it.key].type === 'material') n = INDEX[it.key].q.asks.length;
      st = practice.answers[it.iid] = {
        key: it.key, iid: it.iid, pick: null,
        texts: new Array(n).fill(''), graded: null, revealed: false, ok: null
      };
    }
    return st;
  }

  function statusOf(st) {
    if (!st) return '';
    if (st.graded) return st.graded.ratio >= 0.6 ? 'right' : 'wrong';
    if (st.pick !== null && st.pick !== undefined) return st.ok ? 'right' : 'wrong';
    if (st.texts && st.texts.join('').trim()) return 'done';
    return '';
  }

  function practiceAnswered() {
    return practice.queue.filter(function (it) { return statusOf(practice.answers[it.iid]) !== ''; }).length;
  }

  function practiceRight() {
    return practice.queue.filter(function (it) { return statusOf(practice.answers[it.iid]) === 'right'; }).length;
  }

  /* 去重后仍未做对的题（用于结算页与「刷错题」按钮） */
  function practiceWrongKeys() {
    var first = {}, ok = {};
    practice.queue.forEach(function (it) {
      var s = statusOf(practice.answers[it.iid]);
      if (first[it.key] === undefined) first[it.key] = s;
      if (s === 'right') ok[it.key] = 1;
    });
    return Object.keys(first).filter(function (k) { return !ok[k]; });
  }

  function practiceSolvedCount() {
    var ok = {};
    practice.queue.forEach(function (it) {
      if (statusOf(practice.answers[it.iid]) === 'right') ok[it.key] = 1;
    });
    return Object.keys(ok).length;
  }

  /* 错题冲刺里做错的题补到队尾，之后再做一次 */
  function pushRetry(it) {
    if (practice.mode !== 'sprint') return;
    practice.queue.push(newItem(it.key));
  }

  /* 全部答完 → 结算页 */
  function maybeFinish() {
    if (practice.finished) return;
    if (!practice.queue.length) return;
    if (practiceAnswered() < practice.queue.length) return;
    practice.finished = true;
    setTimeout(function () {
      if (view === 'practice') go('celebrate');
    }, 950);
  }

  function viewPractice() {
    if (!practice.queue.length) return '<div class="shell"><div class="empty"><h3>题库为空</h3></div></div>';
    var it = practice.queue[practice.idx];
    var st = ansOf(it);
    var total = practice.queue.length;
    var done = practiceAnswered();
    var rate = done ? Math.round(practiceRight() / done * 100) : 0;
    var isSprint = practice.mode === 'sprint';
    var title = isSprint ? '错题冲刺' : (TYPE_NAME[practice.type] || '刷题');
    var pending = total - done;

    return '' +
      '<div class="shell narrow">' +
      '<div class="bar">' +
      '<div class="bar-l"><button class="back" data-act="home">' + IC.back + '首页</button><span class="page-title">' + title + '</span>' +
      (isSprint ? '<span class="sprint-tag">做错补到队尾</span>' : '') + '</div>' +
      '<div class="bar-r"><button class="btn ghost sm" data-act="end-practice">结束本轮</button></div>' +
      '</div>' +

      '<div class="pbar"><i style="width:' + Math.round((practice.idx + 1) / total * 100) + '%"></i></div>' +
      '<div class="pstat" id="pstat">' +
      '<span>第 <b>' + (practice.idx + 1) + '</b> / ' + total + ' 题</span>' +
      '<span>已作答 <b>' + done + '</b></span>' +
      '<span>正确率 <b>' + rate + '%</b></span>' +
      '<span>' + (isSprint ? '待清 <b>' : '错题本 <b>') + (isSprint ? pending : bookCount(store.wrong.practice)) + '</b></span>' +
      '</div>' +

      '<div style="height:14px"></div>' +
      '<div class="qcard" id="qcard">' + qCardHtml(it.key, st, 'practice') + '</div>' +

      '<div class="pfoot">' +
      '<button class="btn" data-act="prev"' + (practice.idx === 0 ? ' disabled' : '') + '>上一题</button>' +
      '<div class="mid">' +
      '<button class="btn ghost" data-act="toggle-palette">' + IC.grid + '答题卡</button>' +
      '<button class="btn ghost" data-act="shuffle">打乱重来</button>' +
      '</div>' +
      '<button class="btn primary" data-act="next"' + (practice.idx === total - 1 ? ' disabled' : '') + '>下一题</button>' +
      '</div>' +

      (practice.showPalette ? palettePanel() : '') +
      '<div class="foot-note" style="margin-top:22px"><span>快捷键：<span class="kbd">A</span> <span class="kbd">B</span> <span class="kbd">C</span> <span class="kbd">D</span> 选项　<span class="kbd">←</span> <span class="kbd">→</span> 翻页</span><span>主观题写完点「提交批改」，系统按要点给分</span></div>' +
      '</div>';
  }

  function palettePanel() {
    var items = practice.queue.map(function (it, i) {
      var s = statusOf(practice.answers[it.iid]);
      return '<button class="pal ' + s + (i === practice.idx ? ' cur' : '') + '" data-act="goto" data-i="' + i + '">' + (i + 1) + '</button>';
    }).join('');
    return '<div class="side-card" style="margin-top:16px"><div class="side-h">答题卡 <span>' + practice.queue.length + ' 题</span></div><div class="palette">' + items + '</div>' +
      '<div class="legend"><span class="l1"><i></i>未做</span><span class="l2"><i></i>做对</span><span class="l3"><i></i>做错</span></div></div>';
  }

  /* ================= 结算页（庆祝） ================= */
  function viewCelebrate() {
    var total = practice.baseTotal || practice.queue.length;
    var solved = practiceSolvedCount();
    var wrongs = practiceWrongKeys();
    var isSprint = practice.mode === 'sprint';
    var allRight = wrongs.length === 0;
    var rate = total ? Math.round(solved / total * 100) : 100;

    var headline = allRight ? '全对了！' : '这一轮刷完了';
    var sub = allRight
      ? (isSprint ? '错题已经全部拿下，这几道可以放心了。' : total + ' 道题全对，手感正热。')
      : '还有 ' + wrongs.length + ' 道没吃透，趁热再来一遍效果最好。';

    return '<div class="shell narrow celebrate">' +
      '<div class="confetti" id="confetti"></div>' +
      '<div class="cel-box">' +
      '<div class="cel-stamp ' + (allRight ? 'ok' : 'part') + '">' + (allRight ? IC.check : IC.redo) + '</div>' +
      '<div class="eyebrow">Round Complete</div>' +
      '<h2 class="cel-title">' + headline + '</h2>' +
      '<p class="cel-sub">' + sub + '</p>' +

      '<div class="cel-stats">' +
      '<div class="rstat"><b>' + total + '</b><span>本轮题数</span></div>' +
      '<div class="rstat"><b>' + solved + '</b><span>已做对</span></div>' +
      '<div class="rstat"><b>' + wrongs.length + '</b><span>' + (allRight ? '剩余错题' : '待巩固') + '</span></div>' +
      '<div class="rstat"><b>' + rate + '%</b><span>一次通过率</span></div>' +
      '</div>' +

      '<div class="cel-actions">' +
      (allRight
        ? '<button class="btn primary lg" data-act="home">回到主页</button>' +
        '<button class="btn lg" data-act="again-round">再刷一组</button>'
        : '<button class="btn primary lg" data-act="sprint-now">' + IC.redo + '把这几道错的再刷一遍（' + wrongs.length + '）</button>' +
        '<button class="btn lg" data-act="home">回到主页</button>') +
      '</div>' +
      '</div></div>';
  }

  function matHtml(p) {
    var m = String(p).match(/^(材料[一二三四五六七八九十]+)[　\s]*(.*)$/);
    if (m) return '<p><b>' + esc(m[1]) + '</b>　' + esc(m[2]) + '</p>';
    return '<p>' + esc(p) + '</p>';
  }

  function qCardHtml(key, st, mode) {
    var it = INDEX[key];
    var q = it.q;
    var type = it.type;
    var head = '' +
      '<div class="qhead">' +
      '<div class="qmeta">' +
      '<span class="tag ' + type + '">' + TYPE_NAME[type] + '</span>' +
      '<span>' + esc(type === 'material' ? '材料分析' : type === 'discuss' ? '论述' : q.chapter) + '</span>' +
      '<span class="dot"></span>' +
      '<span>' + (mode === 'practice'
        ? '第 ' + (practice.idx + 1) + ' / ' + practice.queue.length + ' 题'
        : '第 ' + (exam.items.findIndex(function (x) { return x.key === key; }) + 1) + ' 题') +
      '</span>' +
      '</div>' +
      (mode === 'practice'
        ? '<button class="btn sm" data-act="reveal">' + IC.eye + (st.revealed ? '收起答案' : '查看答案') + '</button>'
        : '') +
      '</div>';

    var body = '';
    if (type === 'choice') {
      body = '<div class="qstem">' + esc(q.stem) + '</div><div class="opts">' +
        q.options.map(function (o) {
          var cls = 'opt';
          var mark = '';
          var picked = st.pick === o.k;
          if (mode === 'practice') {
            var showRight = st.revealed || (st.pick !== null && st.pick !== undefined && !st.ok);
            if (picked) cls += st.ok ? ' ok' : ' bad';
            else if (showRight && o.k === q.answer) cls += ' ok';
            if (st.pick !== null) cls += ' lock';
            if (picked) mark = '<span class="mark ' + (st.ok ? 'ok' : 'bad') + '">' + (st.ok ? '✓' : '✗') + '</span>';
            else if (showRight && o.k === q.answer) mark = '<span class="mark ok">✓</span>';
          } else {
            if (picked) cls += ' sel';
          }
          return '<button class="' + cls + '" data-act="pick" data-key="' + key + '" data-k="' + o.k + '"' + (mode === 'practice' && st.pick !== null ? ' disabled' : '') + '>' +
            '<span class="k">' + o.k + '</span><span class="t">' + esc(o.t) + '</span>' + mark + '</button>';
        }).join('') + '</div>';
    } else if (type === 'judge') {
      var yesSel = st.pick === true, noSel = st.pick === false;
      var yCls = 'jbtn yes', nCls = 'jbtn no';
      if (mode === 'practice' && st.pick !== null && st.pick !== undefined) {
        if (yesSel) yCls += st.ok ? ' ok' : ' bad';
        if (noSel) nCls += st.ok ? ' ok' : ' bad';
        if (!st.ok) { if (q.answer) yCls += ' ok'; else nCls += ' ok'; }
      } else if (mode !== 'practice') {
        if (yesSel) yCls += ' sel';
        if (noSel) nCls += ' sel';
      }
      body = '<div class="qstem">' + esc(q.stem) + '</div>' +
        '<div class="judge-wrap">' +
        '<button class="' + yCls + '" data-act="judge" data-key="' + key + '" data-v="1"' + (mode === 'practice' && st.pick !== null && st.pick !== undefined ? ' disabled' : '') + '>' +
        '<span class="ic">' + IC.check + '</span><span>正确</span></button>' +
        '<button class="' + nCls + '" data-act="judge" data-key="' + key + '" data-v="0"' + (mode === 'practice' && st.pick !== null && st.pick !== undefined ? ' disabled' : '') + '>' +
        '<span class="ic">' + IC.cross + '</span><span>错误</span></button>' +
        '</div>';
    } else if (type === 'material') {
      body = '<div class="qstem">' + esc(q.title) + '</div>' +
        '<div class="material-box">' + q.material.map(matHtml).join('') + '</div>' +
        q.asks.map(function (a, i) {
          return '<div class="ask"><span class="n">' + (i + 1) + '.</span><span>' + esc(a.q.replace(/^设问（[0-9]+）[：:]?/, '')) + '</span></div>' +
            textareaHtml(key, i, st.texts[i] || '', 150, mode);
        }).join('') +
        (mode === 'practice'
          ? '<div class="actions"><button class="btn primary" data-act="grade">' + (st.graded ? '重新批改' : '提交批改') + '</button><button class="btn" data-act="reveal">' + (st.revealed ? '收起答案' : '查看参考答案') + '</button></div>'
          : '');
    } else {
      body = '<div class="qstem">' + esc(q.title) + '</div>' +
        '<div class="stem-note">要求：先立总论点，再分点展开，最后回扣现实意义；建议 400 字以上。</div>' +
        textareaHtml(key, 0, st.texts[0] || '', 260, mode) +
        (mode === 'practice'
          ? '<div class="actions"><button class="btn primary" data-act="grade">' + (st.graded ? '重新批改' : '提交批改') + '</button><button class="btn" data-act="reveal">' + (st.revealed ? '收起答案' : '查看参考答案') + '</button></div>'
          : '');
    }

    var extra = '';
    if (mode === 'practice' && st.revealed) extra += answerPanel(key, st);

    return head + body + (mode === 'practice' ? gradeStrip(st) : '') + extra;
  }

  function textareaHtml(key, i, val, h, mode) {
    return '<div class="ta-wrap"><textarea data-key="' + key + '" data-ask="' + i + '" style="min-height:' + h + 'px" placeholder="在这里作答，按要点分条写更易得分…">' + esc(val) + '</textarea><span class="count">' + (val ? val.length : 0) + ' 字</span></div>';
  }

  function pointsHtml(points, detail, showMarks) {
    return '<ol class="points">' + points.map(function (p, i) {
      var d = detail ? detail[i] : null;
      var cls = '';
      if (showMarks && d) cls = d.credit >= 0.99 ? 'hit' : d.credit > 0 ? 'half' : '';
      var got = showMarks && d ? '<span class="got">' + (d.credit >= 0.99 ? '已答到' : d.credit > 0 ? '部分分' : '未答到') + '</span>' : '';
      return '<li class="' + cls + '"><span class="idx">' + (i + 1) + '</span><span class="txt">' + esc(p.replace(/^[①②③④⑤⑥⑦⑧⑨⑩]\s*/, '')) + '</span>' + got + '</li>';
    }).join('') + '</ol>';
  }

  function answerPanel(key, st) {
    var it = INDEX[key], q = it.q, type = it.type;
    if (type === 'choice') {
      return '<div class="ans-panel"><div class="ans-head"><span class="lbl">Answer</span><span class="ans-key">正确答案 <b>' + q.answer + '</b></span></div>' +
        (q.explain ? '<div class="ans-note">' + esc(q.explain) + '</div>' : '<div class="ans-note">本题为直接识记型考点，记住正确表述即可。</div>') +
        '</div>';
    }
    if (type === 'judge') {
      return '<div class="ans-panel"><div class="ans-head"><span class="lbl">Answer</span><span class="ans-key">正确答案 <b class="' + (q.answer ? 'tf-yes' : 'tf-no') + '">' + (q.answer ? '√ 正确' : '× 错误') + '</b></span></div>' +
        (q.explain ? '<div class="ans-note">' + esc(q.explain) + '</div>' : '') + '</div>';
    }
    if (type === 'material') {
      return q.asks.map(function (a, i) {
        var det = st.graded ? st.graded.parts[i] : null;
        return '<div class="ans-panel"><div class="ans-head"><span class="lbl">参考答案 · 第 ' + (i + 1) + ' 问</span>' +
          (det ? '<span class="score-pill ' + pillCls(det.ratio) + '">' + fmtScore(det.score) + ' / ' + fmtScore(det.max) + '</span>' : '') +
          '</div>' + pointsHtml(a.points, det ? det.detail : null, !!det) + '</div>';
      }).join('');
    }
    return '<div class="ans-panel"><div class="ans-head"><span class="lbl">参考答案</span>' +
      (st.graded ? '<span class="score-pill ' + pillCls(st.graded.ratio) + '">' + fmtScore(st.graded.score) + ' / ' + fmtScore(st.graded.max) + '</span>' : '') +
      '</div>' +
      (q.framework ? '<div class="ref-framework">答题结构：' + esc(q.framework) + '</div>' : '') +
      pointsHtml(q.points, st.graded ? st.graded.parts[0].detail : null, !!st.graded) + '</div>';
  }

  function pillCls(r) { return r >= 0.85 ? 'good' : r >= 0.6 ? 'mid' : 'low'; }

  function gradeStrip(st) {
    if (!st.graded) return '';
    var r = st.graded.ratio;
    var cls = r >= 0.85 ? 'good' : r >= 0.6 ? 'mid' : 'low';
    var parts = st.graded.parts;
    var hits = parts.reduce(function (a, p) { return a + p.hits; }, 0);
    var totalPt = parts.reduce(function (a, p) { return a + p.total; }, 0);
    return '<div class="score-strip ' + cls + '">' +
      '<div class="big">' + fmtScore(st.graded.score) + '<small> / ' + fmtScore(st.graded.max) + '</small></div>' +
      '<div class="hint">答到 <b>' + hits + '</b> / ' + totalPt + ' 个要点' + (st.graded.score < st.graded.max ? '，与参考答案意思相近的要点已按比例给分' : '，要点齐全') + '。</div>' +
      '<button class="btn sm" data-act="reveal">' + (st.revealed ? '收起评分细则' : '看评分细则') + '</button>' +
      '</div>';
  }

  function gradeCurrent() {
    var it = practice.queue[practice.idx];
    var st = ansOf(it);
    var item = INDEX[it.key];
    var q = item.q;
    if (item.type === 'material') {
      var askFull = FULL.material / q.asks.length;
      var sum = 0, parts = [];
      q.asks.forEach(function (a, i) {
        var r = S.scoreAnswer(st.texts[i] || '', a.points, a.bolds, askFull);
        parts.push(r); sum += r.score;
      });
      var sc = Math.round(sum * 2) / 2;
      st.graded = { score: sc, max: FULL.material, parts: parts, ratio: sc / FULL.material };
    } else {
      var r2 = S.scoreAnswer(st.texts[0] || '', q.points, q.bolds, FULL.discuss);
      st.graded = { score: r2.score, max: FULL.discuss, parts: [r2], ratio: r2.ratio };
    }
    var good = st.graded.ratio >= 0.6;
    markWrong(it.key, !good, 'practice');
    st.revealed = true;
    if (!good) pushRetry(it);
    render();
    var strip = $('.score-strip');
    if (strip) strip.scrollIntoView({ behavior: 'smooth', block: 'center' });
    maybeFinish();
  }

  /* ================= 选项交互 ================= */
  function pickChoice(k) {
    var it = practice.queue[practice.idx];
    var st = ansOf(it);
    if (st.pick !== null && st.pick !== undefined) return;
    var q = INDEX[it.key].q;
    st.pick = k;
    st.ok = (k === q.answer);
    var card = $('#qcard');
    var chosen = card.querySelector('.opt[data-k="' + k + '"]');
    var good = st.ok;
    if (good) {
      chosen.classList.add('ok', 'fx-pop');
    } else {
      chosen.classList.add('bad', 'fx-shake');
    }
    insertMark(chosen, good ? 'ok' : 'bad', good ? '✓' : '✗');
    $$('.opt', card).forEach(function (el) { el.classList.add('lock'); el.disabled = true; });
    watermark(card, good);
    card.classList.add(good ? 'fx-ring-ok' : 'fx-ring-bad');
    setTimeout(function () {
      card.classList.remove('fx-ring-ok', 'fx-ring-bad');
      if (!good) {
        var right = card.querySelector('.opt[data-k="' + q.answer + '"]');
        if (right) {
          right.classList.add('ok');
          if (!right.querySelector('.mark')) insertMark(right, 'ok', '✓');
        }
      }
      updatePracticeChrome();
    }, good ? 60 : 260);
    markWrong(it.key, !good, 'practice');
    if (!good) pushRetry(it);
    updatePracticeChrome();
    maybeFinish();
  }

  function pickJudge(v) {
    var it = practice.queue[practice.idx];
    var st = ansOf(it);
    if (st.pick !== null && st.pick !== undefined) return;
    var q = INDEX[it.key].q;
    st.pick = v;
    st.ok = (v === q.answer);
    var card = $('#qcard');
    var chosen = card.querySelector('.jbtn[data-v="' + (v ? 1 : 0) + '"]');
    var good = st.ok;
    chosen.classList.add(good ? 'ok' : 'bad', good ? 'fx-pop' : 'fx-shake');
    watermark(card, good);
    card.classList.add(good ? 'fx-ring-ok' : 'fx-ring-bad');
    $$('.jbtn', card).forEach(function (el) { el.disabled = true; });
    chosen.classList.remove('dim');
    setTimeout(function () {
      card.classList.remove('fx-ring-ok', 'fx-ring-bad');
      if (!good) {
        var right = card.querySelector('.jbtn[data-v="' + (q.answer ? 1 : 0) + '"]');
        if (right) { right.classList.remove('dim'); right.classList.add('ok'); }
      }
      updatePracticeChrome();
    }, good ? 60 : 260);
    markWrong(it.key, !good, 'practice');
    if (!good) pushRetry(it);
    updatePracticeChrome();
    maybeFinish();
  }

  /* 考试模式下的选择：只标记，不判对错 */
  function examPickChoice(key, k, card) {
    if (!exam || !exam.answers[key]) return;
    exam.answers[key].pick = k;
    $$('.opt', card).forEach(function (o) {
      o.classList.toggle('sel', o.getAttribute('data-k') === k);
    });
    updateExamChrome();
  }

  function examPickJudge(key, v, card) {
    if (!exam || !exam.answers[key]) return;
    exam.answers[key].pick = v;
    $$('.jbtn', card).forEach(function (b) {
      b.classList.toggle('sel', (b.getAttribute('data-v') === '1') === v);
    });
    updateExamChrome();
  }

  function updateExamChrome() {
    var c = $('#examCount');
    if (c && exam) c.textContent = examAnsweredCount() + '/' + exam.items.length;
    $$('.pal[data-i]').forEach(function (p) {
      var idx = parseInt(p.getAttribute('data-i'), 10);
      if (isNaN(idx) || !exam || !exam.items[idx]) return;
      var it = exam.items[idx];
      var a = exam.answers[it.key];
      var done = it.type === 'choice' ? !!a.pick
        : it.type === 'judge' ? (a.pick === true || a.pick === false)
          : a.texts.some(function (t) { return String(t || '').trim(); });
      p.className = 'pal ' + (done ? 'done' : '');
    });
  }

  function insertMark(el, kind, ch) {    var m = document.createElement('span');
    m.className = 'mark ' + kind;
    m.textContent = ch;
    el.appendChild(m);
  }

  function watermark(card, good) {
    if (!card) return;
    var w = document.createElement('div');
    w.className = 'fx-chip ' + (good ? 'ok' : 'bad');
    w.textContent = good ? '✓ 答对了' : '✗ 答错了';
    card.appendChild(w);
    setTimeout(function () { if (w.parentNode) w.parentNode.removeChild(w); }, 900);
  }

  function updatePracticeChrome() {
    var stat = $('#pstat');
    if (!stat) return;
    var done = practiceAnswered(), right = practiceRight();
    var total = practice.queue.length;
    var rate = done ? Math.round(right / done * 100) : 0;
    var isSprint = practice.mode === 'sprint';
    stat.innerHTML = '<span>第 <b>' + (practice.idx + 1) + '</b> / ' + total + ' 题</span>' +
      '<span>已作答 <b>' + done + '</b></span>' +
      '<span>正确率 <b>' + rate + '%</b></span>' +
      '<span>' + (isSprint ? '待清 <b>' + (total - done) + '</b>' : '错题本 <b>' + bookCount(store.wrong.practice) + '</b>') + '</span>';

    // 冲刺模式会把题追加到队尾，答题卡需要跟着变长
    var palBox = $('.palette');
    if (palBox) {
      palBox.innerHTML = practice.queue.map(function (it, i) {
        var s = statusOf(practice.answers[it.iid]);
        return '<button class="pal ' + s + (i === practice.idx ? ' cur' : '') + '" data-act="goto" data-i="' + i + '">' + (i + 1) + '</button>';
      }).join('');
      var hd = $('.side-card .side-h span');
      if (hd) hd.textContent = total + ' 题';
    }
    var bar = $('.pbar i');
    if (bar) bar.style.width = Math.round((practice.idx + 1) / total * 100) + '%';
  }

  /* ================= 考试模式 ================= */
  function buildPaper(mode) {
    var items = [];
    var src = mode === 'redo' ? store.wrong.exam : null;
    ['choice', 'judge', 'material', 'discuss'].forEach(function (t) {
      var pool = shuffle(src ? src[t] : LISTS[t]).slice(0, PLAN[t]);
      pool.forEach(function (k) {
        if (INDEX[k]) items.push({ key: k, type: t, full: FULL[t] });
      });
    });
    items.sort(function (a, b) { return TYPE_ORDER[a.type] - TYPE_ORDER[b.type]; });
    return items;
  }

  function startExam(mode) {
    var items = buildPaper(mode === 'redo' ? 'redo' : 'exam');
    if (!items.length) { go('redoEmpty'); return; }
    exam = {
      mode: mode, items: items, answers: {}, start: Date.now(), submitted: false, result: null,
      max: items.reduce(function (a, it) { return a + it.full; }, 0),
    };
    items.forEach(function (it) {
      var n = 1;
      if (it.type === 'material') n = INDEX[it.key].q.asks.length;
      exam.answers[it.key] = it.type === 'choice' || it.type === 'judge'
        ? { pick: null }
        : { texts: new Array(n).fill('') };
    });
    view = 'exam';
    window.scrollTo(0, 0);
    render();
    startTimer();
  }

  function startTimer() {
    stopTimer();
    timerId = setInterval(function () {
      var el = $('#clock');
      if (!el || !exam) return;
      el.textContent = fmtTime(Date.now() - exam.start);
    }, 1000);
  }
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }

  function examAnsweredCount() {
    if (!exam) return 0;
    return exam.items.filter(function (it) {
      var a = exam.answers[it.key];
      if (it.type === 'choice') return !!a.pick;
      if (it.type === 'judge') return a.pick === true || a.pick === false;
      return a.texts.some(function (t) { return String(t || '').trim().length > 0; });
    }).length;
  }

  function examUnanswered() {
    return exam.items.filter(function (it) {
      var a = exam.answers[it.key];
      if (it.type === 'choice') return !a.pick;
      if (it.type === 'judge') return a.pick !== true && a.pick !== false;
      return !a.texts.some(function (t) { return String(t || '').trim().length > 0; });
    });
  }

  function examItemSt(key, mode) {
    var a = exam.answers[key];
    var it = INDEX[key];
    if (it.type === 'choice' || it.type === 'judge') return { pick: a.pick, texts: [], ok: null, revealed: false, graded: null };
    return { pick: null, texts: a.texts, ok: null, revealed: false, graded: null };
  }

  function viewExam() {
    if (!exam) return '';
    var groups = [
      ['choice', '一、单选题'],
      ['judge', '二、判断题'],
      ['material', '三、材料题'],
      ['discuss', '四、论述题'],
    ];
    var paper = groups.map(function (g) {
      var list = exam.items.map(function (it, i) { return { it: it, i: i }; }).filter(function (x) { return x.it.type === g[0]; });
      if (!list.length) return '';
      return '<section class="paper-sec" id="sec-' + g[0] + '">' +
        '<div class="sec-h"><b>' + g[1] + '</b><span>' + list.length + ' 题 × ' + FULL[g[0]] + ' 分</span></div>' +
        list.map(function (x) {
          return '<div class="qcard" id="qi-' + x.i + '">' + qCardHtml(x.it.key, examItemSt(x.it.key, 'exam'), 'exam') + '</div>';
        }).join('') + '</section>';
    }).join('');

    var pal = groups.map(function (g) {
      var list = exam.items.map(function (it, i) { return { it: it, i: i }; }).filter(function (x) { return x.it.type === g[0]; });
      if (!list.length) return '';
      return '<div style="margin-bottom:10px"><div style="font-size:10.5px;letter-spacing:.1em;color:#9a9384;margin-bottom:5px">' + g[1].slice(0, 1) + '、' + TYPE_NAME[g[0]] + '</div><div class="palette">' +
        list.map(function (x) {
          var a = exam.answers[x.it.key];
          var done = x.it.type === 'choice' ? !!a.pick : x.it.type === 'judge' ? (a.pick === true || a.pick === false) : a.texts.some(function (t) { return String(t || '').trim(); });
          return '<button class="pal ' + (done ? 'done' : '') + '" data-act="jump" data-i="' + x.i + '">' + (x.i + 1) + '</button>';
        }).join('') + '</div></div>';
    }).join('');

    return '' +
      '<div class="exam-shell">' +
      '<div class="exam-head">' +
      '<div><div class="eyebrow">' + (exam.mode === 'redo' ? 'Wrong-Answer Drill' : 'Mock Examination') + '</div>' +
      '<h1>' + (exam.mode === 'redo' ? '错题重做卷' : '军事理论模拟试卷') + '</h1>' +
      '<p>' + exam.items.length + ' 题 · 满分 ' + fmtScore(exam.max) + ' 分 · 交卷后统一判分，考试过程中不显示答案</p></div>' +
      '<div class="exam-timer"><div class="clock" id="clock">00:00</div></div>' +
      '</div>' +

      '<div class="exam-wrap">' +
      '<div class="paper">' + paper +
      '<div class="exam-actions"><button class="btn primary lg" data-act="submit">' + IC.check + '提交试卷</button></div>' +
      '</div>' +

      '<aside class="side">' +
      '<div class="side-card"><div class="side-h">答题卡 <span id="examCount">' + examAnsweredCount() + '/' + exam.items.length + '</span></div>' +
      pal +
      '<div class="legend"><span class="l1"><i></i>未答</span><span class="l2"><i></i>已答</span></div>' +
      '<button class="btn primary" data-act="submit" style="margin-top:6px">提交试卷</button></div>' +
      '<div class="side-card"><div class="side-h" style="margin-bottom:6px">考试说明</div>' +
      '<div class="side-tip">· 主观题按要点判分，尽量分条作答；<br>· 交卷前可随时回看修改；<br>· 交卷后生成成绩单与错题回顾。</div></div>' +
      '</aside></div></div>';
  }

  function submitExam() {
    var un = examUnanswered();
    var byType = { choice: 0, judge: 0, material: 0, discuss: 0 };
    un.forEach(function (it) { byType[it.type]++; });
    var lines = [];
    ['choice', 'judge', 'material', 'discuss'].forEach(function (t) {
      if (byType[t]) lines.push('<div><span>' + TYPE_NAME[t] + '</span><b>' + byType[t] + ' 题未答</b></div>');
    });
    var body = un.length
      ? '<p>还有 <b>' + un.length + '</b> 题没有作答，未答按 0 分计。</p><div class="m-list">' + lines.join('') + '</div>'
      : '<p>全部 ' + exam.items.length + ' 题均已作答，确认交卷？</p>';
    modal('确认交卷', body, [
      { text: '再检查一下', cls: 'btn', act: 'close-modal' },
      { text: '确认交卷', cls: 'btn primary', act: 'do-submit' },
    ]);
  }

  function doSubmit() {
    closeModal();
    var r = gradeExam();
    exam.result = r;
    exam.submitted = true;
    stopTimer();
    store.rounds++;
    var pct = r.max ? Math.round(r.score / r.max * 1000) / 10 : 0;
    if (pct > store.best) store.best = pct;
    saveStore();
    go('result');
  }

  function gradeExam() {
    var byType = {};
    ['choice', 'judge', 'material', 'discuss'].forEach(function (t) { byType[t] = { total: 0, got: 0, right: 0, count: 0, max: 0 }; });
    var wrong = [];
    var details = {};
    var score = 0;

    exam.items.forEach(function (it) {
      var a = exam.answers[it.key];
      var q = INDEX[it.key].q;
      var got = 0, max = it.full, right = false;
      var sub = null;

      if (it.type === 'choice') {
        got = a.pick === q.answer ? max : 0;
        right = got > 0;
        details[it.key] = { mine: a.pick || '未答', right: q.answer, got: got, max: max };
      } else if (it.type === 'judge') {
        got = (a.pick === q.answer) ? max : 0;
        right = got > 0;
        details[it.key] = { mine: a.pick === true ? '√' : a.pick === false ? '×' : '未答', right: q.answer ? '√' : '×', got: got, max: max };
      } else if (it.type === 'material') {
        var askFull = max / q.asks.length;
        var sum = 0, parts = [];
        q.asks.forEach(function (ask, i) {
          var rr = S.scoreAnswer(a.texts[i] || '', ask.points, ask.bolds, askFull);
          parts.push(rr); sum += rr.score;
        });
        got = Math.round(sum * 2) / 2;
        right = got >= max * 0.6;
        sub = { parts: parts };
        details[it.key] = { mineArr: a.texts.slice(), mine: a.texts.join('\n'), right: '', got: got, max: max, sub: sub };
      } else {
        var rd = S.scoreAnswer(a.texts[0] || '', q.points, q.bolds, max);
        got = rd.score;
        right = got >= max * 0.6;
        sub = { parts: [rd] };
        details[it.key] = { mine: a.texts[0] || '', right: '', got: got, max: max, sub: sub };
      }

      score += got;
      var bt = byType[it.type];
      bt.total += 1; bt.max += max; bt.got += got; bt.count += 1; if (right) bt.right += 1;

      if (!right) {
        wrong.push(it.key);
        markWrong(it.key, true, 'exam');
      } else {
        markWrong(it.key, false, 'exam');
      }
    });

    score = Math.round(score * 2) / 2;
    return {
      score: score, max: exam.max, wrong: wrong, details: details, byType: byType,
      time: Date.now() - exam.start, mode: exam.mode,
    };
  }

  /* ================= 成绩页 ================= */
  function viewResult() {
    if (!exam || !exam.result) return '';
    var r = exam.result;
    var pct = r.max ? r.score / r.max * 100 : 0;
    var grade = pct >= 90 ? '优秀' : pct >= 80 ? '良好' : pct >= 70 ? '中等' : pct >= 60 ? '及格' : '不及格';
    var sub = pct >= 90 ? '题库已经很熟了，保持手感即可。' : pct >= 80 ? '基本扎实，重点看错题里的细节表述。' : pct >= 60 ? '及格线上下，建议错题再刷一遍。' : '基础还不牢，先回刷题模式把四类题型过一遍。';
    var C = 2 * Math.PI * 76;
    var offset = C * (1 - pct / 100);
    var color = pct >= 60 ? '#16324f' : '#b4232a';

    var rows = [['choice', '单选题'], ['judge', '判断题'], ['material', '材料题'], ['discuss', '论述题']].map(function (x) {
      var b = r.byType[x[0]];
      if (!b.total) return '';
      var rate = b.total ? Math.round(b.right / b.total * 100) : 0;
      return '<tr><td>' + x[1] + '</td><td class="num">' + b.total + '</td><td class="num">' + fmtScore(round1(b.got)) + ' / ' + fmtScore(b.max) + '</td>' +
        '<td><span class="bar-mini"><i style="width:' + rate + '%"></i></span> <span style="font-size:12px;color:#6f7682">' + rate + '%</span></td></tr>';
    }).join('');

    var objTotal = r.byType.choice.total + r.byType.judge.total;
    var objRight = r.byType.choice.right + r.byType.judge.right;

    return '' +
      '<div class="shell narrow">' +
      '<div class="bar"><div class="bar-l"><button class="back" data-act="home">' + IC.back + '首页</button><span class="page-title">' + (r.mode === 'redo' ? '错题重刷结果' : '考试结果') + '</span></div>' +
      '<div class="bar-r"><button class="btn sm" data-act="again">再考一次</button></div></div>' +

      '<div class="result-hero">' +
      '<div class="ring"><svg width="172" height="172" viewBox="0 0 172 172">' +
      '<circle class="track" cx="86" cy="86" r="76" fill="none" stroke-width="11"/>' +
      '<circle class="val" id="ringVal" cx="86" cy="86" r="76" fill="none" stroke-width="11" style="stroke:' + color + '" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '" data-off="' + offset.toFixed(1) + '"/>' +
      '</svg><div class="core"><div class="num">' + fmtScore(r.score) + '<small> / ' + fmtScore(r.max) + '</small></div><div class="cap">SCORE · ' + Math.round(pct) + '%</div></div></div>' +
      '<div class="result-main"><div class="eyebrow">Result</div><h2 class="grade">本次成绩：<em>' + grade + '</em></h2><p>' + sub + '</p>' +
      '<div class="result-stats">' +
      '<div class="rstat"><b>' + objRight + '/' + objTotal + '</b><span>客观题答对</span></div>' +
      '<div class="rstat"><b>' + r.wrong.length + '</b><span>错题数</span></div>' +
      '<div class="rstat"><b>' + fmtTime(r.time) + '</b><span>用时</span></div>' +
      '<div class="rstat"><b>' + store.best + '%</b><span>历史最好</span></div>' +
      '</div></div></div>' +

      '<div class="table-wrap"><table class="bt"><thead><tr><th>题型</th><th class="num">题数</th><th class="num">得分</th><th>正确率</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +

      '<div class="exam-actions">' +
      (r.wrong.length
        ? '<button class="btn primary lg" data-act="review">' + IC.alert + '查看错题（' + r.wrong.length + '）</button>'
        : '<button class="btn lg" disabled style="opacity:1;color:#1f7a53;border-color:#cfe7da;background:#e9f5ee">✓ 全对，没有错题</button>') +
      '<button class="btn lg" data-act="again">再考一次</button>' +
      '<button class="btn lg ghost" data-act="home">返回首页</button>' +
      '</div></div>';
  }

  /* ================= 错题回顾 ================= */
  function viewReview() {
    if (!exam || !exam.result) return '';
    var r = exam.result;
    var groups = [['choice', '一、单选题'], ['judge', '二、判断题'], ['material', '三、材料题'], ['discuss', '四、论述题']];
    var paper = groups.map(function (g) {
      var keys = reviewKeys.filter(function (k) { return INDEX[k].type === g[0]; });
      if (!keys.length) return '';
      return '<section class="paper-sec"><div class="sec-h"><b>' + g[1] + '</b><span>' + keys.length + ' 题</span></div>' +
        keys.map(function (k) { return '<div class="qcard" id="rk-' + k + '">' + reviewCardHtml(k, r.details[k]) + '</div>'; }).join('') + '</section>';
    }).join('');

    var list = [['choice', '单选题'], ['judge', '判断题'], ['material', '材料题'], ['discuss', '论述题']].map(function (g) {
      var ks = reviewKeys.filter(function (k) { return INDEX[k].type === g[0]; });
      if (!ks.length) return '';
      return '<div style="margin-bottom:10px"><div style="font-size:10.5px;letter-spacing:.1em;color:#9a9384;margin-bottom:5px">' + g[1] + '</div><div class="palette">' +
        ks.map(function (k) {
          return '<button class="pal wrong" data-act="jump-key" data-key="' + k + '">' + (reviewKeys.indexOf(k) + 1) + '</button>';
        }).join('') + '</div></div>';
    }).join('');

    return '' +
      '<div class="exam-shell">' +
      '<div class="exam-head"><div><div class="eyebrow">Review</div><h1>错题回顾</h1>' +
      '<p>只显示做错的 ' + reviewKeys.length + ' 题，含你的作答、正确答案与评分要点</p></div>' +
      '<div class="exam-timer"><button class="btn" data-act="back-result">' + IC.back + '返回成绩</button></div></div>' +
      '<div class="exam-wrap">' +
      '<div class="paper">' +
      '<div class="review-banner"><span class="ico">' + IC.alert + '</span><b>本次共 ' + r.wrong.length + ' 题失分</b><span>逐题对照，重点看标红的表述差异</span></div>' +
      paper +
      '<div class="exam-actions"><button class="btn" data-act="back-result">返回成绩单</button><button class="btn primary" data-act="again">再考一次</button></div>' +
      '</div>' +
      '<aside class="side"><div class="side-card"><div class="side-h">错题清单 <span>' + reviewKeys.length + '</span></div><div class="palette">' + list + '</div>' +
      '<button class="btn" data-act="back-result" style="margin-top:12px">返回成绩单</button></div></aside>' +
      '</div></div>';
  }

  function reviewCardHtml(key, d) {
    var it = INDEX[key], q = it.q, type = it.type;
    var head = '<div class="qhead"><div class="qmeta"><span class="tag ' + type + '">' + TYPE_NAME[type] + '</span><span>' + esc(type === 'material' ? '材料分析' : type === 'discuss' ? '论述' : q.chapter) + '</span>' +
      '<span class="dot"></span><span>得分 ' + fmtScore(d.got) + ' / ' + fmtScore(d.max) + '</span></div>' +
      '<span class="score-pill ' + pillCls(d.max ? d.got / d.max : 0) + '">' + (d.got >= d.max * 0.6 ? '部分得分' : '失分') + '</span></div>';

    if (type === 'choice') {
      var opts = q.options.map(function (o) {
        var cls = 'opt lock';
        var mark = '';
        if (o.k === q.answer) { cls += ' ok'; mark = '<span class="mark ok">✓</span>'; }
        else if (o.k === d.mine) { cls += ' bad'; mark = '<span class="mark bad">✗</span>'; }
        return '<div class="' + cls + '"><span class="k">' + o.k + '</span><span class="t">' + esc(o.t) + '</span>' + mark + '</div>';
      }).join('');
      return head + '<div class="qstem">' + esc(q.stem) + '</div><div class="opts">' + opts + '</div>' +
        '<div class="sol"><div class="sol-h">答案对照</div><p>你的答案：<span class="mine">' + esc(d.mine) + '</span>　正确答案：<span class="right">' + q.answer + '</span></p>' +
        (q.explain ? '<p>解析：' + esc(q.explain) + '</p>' : '') + '</div>';
    }
    if (type === 'judge') {
      var mineYes = d.mine === '√';
      var mineNo = d.mine === '×';
      return head + '<div class="qstem">' + esc(q.stem) + '</div>' +
        '<div class="judge-wrap">' +
        '<div class="jbtn yes lock' + (q.answer ? ' ok' : (mineYes ? ' bad' : '')) + '"><span class="ic">' + IC.check + '</span><span>正确</span></div>' +
        '<div class="jbtn no lock' + (!q.answer ? ' ok' : (mineNo ? ' bad' : '')) + '"><span class="ic">' + IC.cross + '</span><span>错误</span></div>' +
        '</div>' +
        '<div class="sol"><div class="sol-h">答案对照</div><p>你的答案：<span class="' + (d.mine === d.right ? 'right' : 'mine') + '">' + esc(d.mine) + '</span>　正确答案：<span class="right">' + esc(d.right) + '</span></p>' +
        (q.explain ? '<p>解析：' + esc(q.explain) + '</p>' : '') + '</div>';
    }

    if (type === 'material') {
      var asks = q.asks.map(function (a, i) {
        var part = d.sub.parts[i];
        var mine = d.mineArr ? d.mineArr[i] : '';
        return '<div class="ask"><span class="n">' + (i + 1) + '.</span><span>' + esc(a.q.replace(/^设问（[0-9]+）[：:]?/, '')) + '　' +
          '<span class="score-pill ' + pillCls(part.ratio) + '">' + fmtScore(part.score) + '/' + fmtScore(part.max) + '</span></span></div>' +
          '<div class="ans-note" style="font-size:12px;color:#8a8477">你的作答</div>' +
          '<div class="answer-quote' + (String(mine).trim() ? '' : ' empty') + '">' + (String(mine).trim() ? esc(mine) : '未作答') + '</div>' +
          '<div style="font-size:12px;color:#8a8477;margin:6px 0 2px">参考答案（答到 ' + part.hits + '/' + part.total + ' 个要点）</div>' +
          pointsHtml(a.points, part.detail, true);
      }).join('');
      return head + '<div class="qstem">' + esc(q.title) + '</div>' +
        '<div class="material-box">' + q.material.map(matHtml).join('') + '</div>' + asks;
    }

    var r0 = d.sub.parts[0];
    return head + '<div class="qstem">' + esc(q.title) + '</div>' +
      '<div class="ans-note" style="font-size:12px;color:#8a8477">你的作答</div>' +
      '<div class="answer-quote' + (String(d.mine).trim() ? '' : ' empty') + '">' + (String(d.mine).trim() ? esc(d.mine) : '未作答') + '</div>' +
      '<div class="ans-note" style="font-size:12px;color:#8a8477;margin:10px 0 2px">参考答案（答到 ' + r0.hits + '/' + r0.total + ' 个要点，得 ' + fmtScore(r0.score) + ' 分）</div>' +
      (q.framework ? '<div class="ref-framework">答题结构：' + esc(q.framework) + '</div>' : '') +
      pointsHtml(q.points, r0.detail, true);
  }

  /* ================= 错题本空状态 ================= */
  function viewRedoEmpty() {
    return '<div class="shell narrow"><div class="bar"><div class="bar-l"><button class="back" data-act="home">' + IC.back + '首页</button></div></div>' +
      '<div class="empty"><div class="ic">' + IC.redo + '</div><h3>这本错题本还是空的</h3>' +
      '<p>先去做几道题，做错的题会自动收进对应的错题本。刷题做错的进「刷题错题」，考试做错的进「考试错题」。</p>' +
      '<div class="actions"><button class="btn primary" data-act="start-practice">去刷题</button><button class="btn" data-act="start-exam">直接模考</button></div></div></div>';
  }

  /* ================= 顶栏与渲染 ================= */
  function renderTop() {
    var box = $('#topActions');
    if (view === 'home') {
      box.innerHTML = '<button class="tlink" data-act="start-practice">刷题</button>' +
        '<button class="tlink" data-act="start-exam">模考</button>' +
        '<button class="tlink" data-act="start-redo">错题本 ' + wrongCount() + '</button>';
    } else if (view === 'typePick') {
      box.innerHTML = '<button class="tlink" data-act="home">首页</button><button class="tlink on">刷题模式</button>';
    } else if (view === 'wrongPick') {
      box.innerHTML = '<button class="tlink" data-act="home">首页</button><button class="tlink on">错题再刷</button>';
    } else if (view === 'practice') {
      box.innerHTML = '<button class="tlink" data-act="home">首页</button><button class="tlink on">' +
        (practice.mode === 'sprint' ? '错题冲刺' : '刷题模式') + '</button>';
    } else if (view === 'celebrate') {
      box.innerHTML = '<button class="tlink" data-act="home">首页</button><button class="tlink on">本轮结算</button>';
    } else if (view === 'exam') {
      box.innerHTML = '<button class="tlink" data-act="quit-exam">退出考试</button>';
    } else if (view === 'result') {
      box.innerHTML = '<button class="tlink" data-act="home">首页</button><button class="tlink on">成绩单</button>';
    } else if (view === 'review') {
      box.innerHTML = '<button class="tlink" data-act="back-result">成绩单</button><button class="tlink on">错题回顾</button>';
    } else {
      box.innerHTML = '<button class="tlink" data-act="home">首页</button>';
    }
  }

  function render() {
    renderTop();
    var el = $('#view');
    if (view === 'home') el.innerHTML = viewHome();
    else if (view === 'typePick') el.innerHTML = viewTypePick();
    else if (view === 'wrongPick') el.innerHTML = viewWrongPick();
    else if (view === 'practice') el.innerHTML = viewPractice();
    else if (view === 'celebrate') el.innerHTML = viewCelebrate();
    else if (view === 'exam') el.innerHTML = viewExam();
    else if (view === 'result') el.innerHTML = viewResult();
    else if (view === 'review') el.innerHTML = viewReview();
    else if (view === 'redoEmpty') el.innerHTML = viewRedoEmpty();
    afterRender();
  }

  function afterRender() {
    $$('textarea[data-key]').forEach(function (ta) {
      ta.style.height = 'auto';
      ta.style.height = Math.min(520, ta.scrollHeight + 2) + 'px';
    });
    if (view === 'result') {
      var ring = $('#ringVal');
      if (ring) {
        setTimeout(function () { ring.style.strokeDashoffset = ring.getAttribute('data-off'); }, 60);
      }
    }
    if (view === 'celebrate') paintConfetti();
  }

  /* 结算页的纸屑 */
  function paintConfetti() {
    var box = document.getElementById('confetti');
    if (!box) return;
    var colors = ['#b4232a', '#16324f', '#b08a2e', '#1f7a53', '#d24a45', '#5b7d9e', '#d8bb72'];
    var frag = document.createDocumentFragment();
    for (var i = 0; i < 64; i++) {
      var s = document.createElement('i');
      var w = 5 + Math.random() * 6;
      s.style.left = (Math.random() * 100).toFixed(2) + '%';
      s.style.width = w.toFixed(1) + 'px';
      s.style.height = (w * (0.5 + Math.random())).toFixed(1) + 'px';
      s.style.background = colors[Math.floor(Math.random() * colors.length)];
      s.style.animationDuration = (1.6 + Math.random() * 1.6).toFixed(2) + 's';
      s.style.animationDelay = (Math.random() * 0.9).toFixed(2) + 's';
      s.style.opacity = (0.55 + Math.random() * 0.45).toFixed(2);
      s.style.transform = 'rotate(' + Math.floor(Math.random() * 360) + 'deg)';
      frag.appendChild(s);
    }
    box.innerHTML = '';
    box.appendChild(frag);
  }

  /* ================= 弹窗 / toast ================= */
  function modal(title, body, actions) {
    var root = $('#modal-root');
    root.innerHTML = '<div class="overlay" data-act="overlay"><div class="modal"><h3>' + title + '</h3>' + body +
      '<div class="m-actions">' + actions.map(function (a) {
        return '<button class="' + (a.cls || 'btn') + '" data-act="' + a.act + '">' + a.text + '</button>';
      }).join('') + '</div></div></div>';
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    $('#modal-root').innerHTML = '';
    document.body.style.overflow = '';
  }
  function toast(msg) {
    var box = $('#toast');
    var t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 1800);
  }

  /* ================= 事件 ================= */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');

    if (act === 'overlay') { if (e.target === el) closeModal(); return; }

    switch (act) {
      case 'home':
        go('home'); break;

      case 'start-practice':
        go('typePick'); break;

      case 'pick-type':
        startPracticeType(el.getAttribute('data-type')); break;

      case 'start-exam':
        startExam('exam'); break;

      case 'start-redo':
        if (!wrongCount()) { toast('错题本还是空的，先做几道题吧'); go('redoEmpty'); break; }
        go('wrongPick'); break;

      case 'redo-practice': {
        var wp = [];
        TYPES.forEach(function (t) { wp = wp.concat(store.wrong.practice[t]); });
        if (!wp.length) { toast('刷题错题本还是空的'); go('wrongPick'); break; }
        startSprint(shuffle(wp));
        break;
      }

      case 'redo-exam':
        if (!bookCount(store.wrong.exam)) { toast('考试错题本还是空的'); go('wrongPick'); break; }
        startExam('redo');
        break;

      case 'sprint-now': {
        var wk = practiceWrongKeys();
        if (!wk.length) { toast('这一轮已经没有错题了'); break; }
        startSprint(wk);
        break;
      }

      case 'again-round': {
        if (practice.mode === 'sprint' || !practice.type || practice.type === 'mix') {
          var pool = [];
          TYPES.forEach(function (t) { pool = pool.concat(store.wrong.practice[t]); });
          if (pool.length) startSprint(shuffle(pool));
          else { toast('错题本清空了，回首页再刷一组吧'); go('home'); }
        } else {
          startPracticeType(practice.type);
        }
        break;
      }

      case 'end-practice':
        modal('结束本轮', '<p>没答完的题不会计入成绩，已答过的错题仍会保留在错题本里。确定结束吗？</p>', [
          { text: '继续做题', cls: 'btn', act: 'close-modal' },
          { text: '结束本轮', cls: 'btn red', act: 'do-end-practice' },
        ]);
        break;

      case 'do-end-practice':
        closeModal();
        go(practiceAnswered() > 0 ? 'celebrate' : 'home');
        break;

      case 'pick': {
        var pk = el.getAttribute('data-key');
        if (view === 'exam') examPickChoice(pk, el.getAttribute('data-k'), el.closest('.qcard'));
        else pickChoice(el.getAttribute('data-k'));
        break;
      }

      case 'judge': {
        var jk = el.getAttribute('data-key');
        var jv = el.getAttribute('data-v') === '1';
        if (view === 'exam') examPickJudge(jk, jv, el.closest('.qcard'));
        else pickJudge(jv);
        break;
      }

      case 'reveal': {
        var cur = practice.queue[practice.idx];
        if (!cur) break;
        var st = ansOf(cur);
        st.revealed = !st.revealed;
        render(); break;
      }

      case 'grade':
        gradeCurrent(); break;

      case 'prev':
        if (practice.idx > 0) { practice.idx--; render(); window.scrollTo(0, 0); }
        break;

      case 'next':
        if (practice.idx < practice.queue.length - 1) { practice.idx++; render(); window.scrollTo(0, 0); }
        break;

      case 'shuffle':
        practice.queue = shuffle(practice.queue);
        practice.idx = 0;
        render();
        toast('题序已重新打乱');
        break;

      case 'toggle-palette':
        practice.showPalette = !practice.showPalette;
        render();
        if (practice.showPalette) {
          var pp = $('.shell .side-card');
          if (pp) pp.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        break;

      case 'goto':
        practice.idx = parseInt(el.getAttribute('data-i'), 10) || 0;
        render();
        window.scrollTo(0, 0);
        break;

      case 'jump': {
        var i = parseInt(el.getAttribute('data-i'), 10);
        var target = document.getElementById('qi-' + i);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      }

      case 'jump-key': {
        var kk = el.getAttribute('data-key');
        var node = document.getElementById('rk-' + kk);
        if (node) node.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      }

      case 'submit':
        submitExam(); break;

      case 'do-submit':
        doSubmit(); break;

      case 'close-modal':
        closeModal(); break;

      case 'review':
        reviewKeys = exam.result.wrong.slice();
        go('review');
        break;

      case 'back-result':
        go('result'); break;

      case 'again':
        startExam(exam && exam.mode === 'redo' ? 'redo' : 'exam');
        break;

      case 'quit-exam':
        modal('退出考试', '<p>当前作答不会保存，确定退出吗？</p>', [
          { text: '继续答题', cls: 'btn', act: 'close-modal' },
          { text: '退出', cls: 'btn red', act: 'do-quit' },
        ]);
        break;

      case 'do-quit':
        closeModal();
        exam = null;
        stopTimer();
        go('home');
        break;

      case 'clear-data':
        modal('清空记录', '<p>将清空错题本、历史最高分与练习记录，且无法恢复。</p>', [
          { text: '取消', cls: 'btn', act: 'close-modal' },
          { text: '确认清空', cls: 'btn red', act: 'do-clear' },
        ]);
        break;

      case 'do-clear':
        store = { wrong: emptyWrong(), best: 0, rounds: 0 };
        saveStore();
        practice = blankPractice();
        closeModal();
        render();
        toast('记录已清空');
        break;
    }
  });

  document.addEventListener('input', function (e) {
    var ta = e.target.closest ? e.target.closest('textarea[data-key]') : null;
    if (!ta) return;
    var key = ta.getAttribute('data-key');
    var i = parseInt(ta.getAttribute('data-ask'), 10) || 0;
    var wrap = ta.parentElement;
    var cnt = wrap ? wrap.querySelector('.count') : null;
    if (cnt) cnt.textContent = ta.value.length + ' 字';
    ta.style.height = 'auto';
    ta.style.height = Math.min(520, ta.scrollHeight + 2) + 'px';

    if (view === 'practice') {
      var cit = practice.queue[practice.idx];
      if (cit && cit.key === key) {
        var st = practice.answers[cit.iid];
        if (st) { st.texts[i] = ta.value; updatePracticeChrome(); }
      }
    } else if (view === 'exam' && exam) {
      var a = exam.answers[key];
      if (a) {
        a.texts[i] = ta.value;
        var c = $('#examCount');
        if (c) c.textContent = examAnsweredCount() + '/' + exam.items.length;
        $$('.pal').forEach(function (p) {
          var idx = parseInt(p.getAttribute('data-i'), 10);
          if (isNaN(idx)) return;
          var it = exam.items[idx];
          var aa = exam.answers[it.key];
          var done = it.type === 'choice' ? !!aa.pick : it.type === 'judge' ? (aa.pick === true || aa.pick === false) : aa.texts.some(function (t) { return String(t || '').trim(); });
          p.className = 'pal ' + (done ? 'done' : '');
        });
      }
    }
  });

  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'textarea' || tag === 'input' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (view !== 'practice') return;
    var k = e.key.toUpperCase();
    if (k === 'ARROWLEFT') { if (practice.idx > 0) { practice.idx--; render(); window.scrollTo(0, 0); } return; }
    if (k === 'ARROWRIGHT') { if (practice.idx < practice.queue.length - 1) { practice.idx++; render(); window.scrollTo(0, 0); } return; }
    var cur = practice.queue[practice.idx];
    if (!cur) return;
    var it = INDEX[cur.key];
    if (it.type === 'choice' && /^[ABCD]$/.test(k)) {
      e.preventDefault();
      pickChoice(k);
    } else if (it.type === 'judge' && (k === '1' || k === '2')) {
      e.preventDefault();
      pickJudge(k === '1');
    }
  });

  /* ================= 启动 ================= */
  render();
  window.MT_APP = { go: go, startExam: startExam, startPracticeType: startPracticeType, startSprint: startSprint };
})();
