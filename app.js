/* 方向 13 · AI 产品与 B 端交互模式库（无依赖） */
(function () {
  'use strict';

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var PAT = window.PAT;
  if (!PAT || !PAT.cards) return;
  var THUMBS = window.THUMBS || {};
  var PROJECTS = window.PROJECTS || [];
  var CARDS = PAT.cards;
  var MVP = PAT.mvp || [];
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var SCENE_META = {
    'AI 对话': { a: '#0a84ff', k: '#0066d6', t: '#e1efff' },
    '生成等待': { a: '#ff9f0a', k: '#a85600', t: '#ffefd9' },
    '结果编辑': { a: '#30d158', k: '#137a39', t: '#e0f6e6' },
    '引用溯源': { a: '#64d2ff', k: '#087a92', t: '#dff5fa' },
    '失败重试': { a: '#ff453a', k: '#c42b22', t: '#ffe5e2' },
    '权限审批': { a: '#bf5af2', k: '#7a3bb5', t: '#f0e5ff' },
    '批量操作': { a: '#ffd60a', k: '#7d5f00', t: '#fff5cf' },
    '表格筛选': { a: '#5e5ce6', k: '#3f3fb6', t: '#e7e7ff' },
    '空状态': { a: '#98989f', k: '#5c5c64', t: '#ebebef' }
  };
  var STATE_COLORS = { '超时': '#ff9f0a', '拒答': '#ff453a', '可能不准确': '#ffd60a', '转人工': '#0a84ff' };
  var DEMO = {
    'chat-stream': { href: 'demos.html#d-stream', label: '打开流式停止线框' },
    'cite-inline': { href: 'demos.html#d-cite', label: '打开行内引用线框' },
    'approve-agent': { href: 'demos.html#d-approve', label: '打开确认弹窗线框' },
    'batch-select': { href: 'demos.html#d-batch', label: '打开批量选择线框' },
    'table-filter': { href: 'demos.html#d-batch', label: '打开筛选线框' },
    'empty-no-result': { href: 'demos.html#d-batch', label: '打开无结果线框' }
  };
  var FINDINGS = {
    1: '加载气泡没有 aria-busy，页面没有 aria-live 区域；停止按钮的可见文字是英文；axe 报 3 处对比度问题。',
    2: '停止与首字超时都只触发 onAbort；中途出错 finishReason=error；拒答 finishReason=content-filter。',
    3: '按 APG Dialog 规范实测审批弹窗：焦点进入、Tab 循环、Esc 关闭、焦点回到触发按钮，4/4 通过。'
  };

  var BY_ID = {};
  CARDS.forEach(function (c, i) { c._i = i; BY_ID[c.id] = c; });

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function meta(scene) {
    var m = SCENE_META[scene] || SCENE_META['空状态'];
    var h = m.a.replace('#', '');
    var rgb = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)].join(',');
    return { a: m.a, k: m.k, t: m.t, soft: 'rgba(' + rgb + ',.15)', rgb: rgb };
  }
  function stateLabel(s) { return s === '幻觉提示' ? '可能不准确' : s === '人工接管' ? '转人工' : s; }
  function slideHtml(c) {
    var m = meta(c.scene);
    var fn = THUMBS[c.id];
    return '<div class="slide" style="--accent:' + m.a + ';--accent-ink:' + m.k + ';--tint:' + m.t + ';--soft:' + m.soft + '" aria-hidden="true">' + (fn ? fn() : '') + '</div>';
  }

  /* ---------- state ---------- */
  var MKEY = 'pat13-marks-v2', PKEY = 'pat13-product-v2', OLDKEY = 'pat13-marks';
  var marks = {}, productName = '', cmp = [];
  try {
    var raw = localStorage.getItem(MKEY) || localStorage.getItem(OLDKEY);
    marks = JSON.parse(raw || '{}') || {};
    if (typeof marks !== 'object' || Array.isArray(marks)) marks = {};
    Object.keys(marks).forEach(function (k) { if (!BY_ID[k] || ['已具备', '缺失', '不适用'].indexOf(marks[k]) < 0) delete marks[k]; });
  } catch (e) { marks = {}; }
  try { productName = localStorage.getItem(PKEY) || ''; } catch (e) { productName = ''; }
  function saveMarks() { try { localStorage.setItem(MKEY, JSON.stringify(marks)); } catch (e) {} }
  function saveProduct() { try { localStorage.setItem(PKEY, productName); } catch (e) {} }

  /* ---------- scene controls ---------- */
  var scene = '全部';
  var sideScenes = $('#sideScenes'), sceneFilter = $('#sceneFilter');
  function sceneCount(s) {
    if (s === '全部') return CARDS.length;
    if (s === 'MVP 10') return CARDS.filter(function (c) { return MVP.indexOf(c.id) >= 0; }).length;
    return CARDS.filter(function (c) { return c.scene === s; }).length;
  }
  function renderSceneControls() {
    var scenes = ['全部'].concat(PAT.scenes, ['MVP 10']);
    sceneFilter.innerHTML = scenes.map(function (s) {
      var m = SCENE_META[s];
      return '<button class="filter-pill" type="button" data-scene="' + esc(s) + '" aria-pressed="' + (s === scene) + '"' +
        (m ? ' style="--c:' + m.a + '"' : '') + '>' +
        (m ? '<span class="f-dot" aria-hidden="true"></span>' : '') + esc(s) +
        '<em>' + sceneCount(s) + '</em></button>';
    }).join('');
    var sideHtml = PAT.scenes.map(function (s) {
      var m = SCENE_META[s] || {};
      return '<button class="side-link" type="button" data-side-scene="' + esc(s) + '" aria-pressed="false"' +
        (m.a ? ' style="--c:' + m.a + '"' : '') + '><span class="s-dot" aria-hidden="true"></span>' + esc(s) + '<em>' + sceneCount(s) + '</em></button>';
    }).join('') +
      '<button class="side-link" type="button" data-side-scene="MVP 10" aria-pressed="false"><span class="s-dot" style="background:#f5f5f7" aria-hidden="true"></span>MVP 10<em>' + sceneCount('MVP 10') + '</em></button>';
    sideScenes.innerHTML = sideHtml;
  }
  function setScene(next, jump) {
    scene = next;
    $$('.filter-pill', sceneFilter).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-scene') === scene)); });
    $$('[data-side-scene]', sideScenes).forEach(function (b) {
      var on = b.getAttribute('data-side-scene') === scene;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    var cover = $('.side-cover');
    if (cover) cover.classList.toggle('is-active', scene === '全部');
    applyFilter();
    if (jump) {
      var g = $('#gallery');
      if (g) g.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
    }
  }

  /* ---------- gallery ---------- */
  var deck = $('#deck'), q = $('#q'), hits = $('#hits'), noHit = $('#noHit'), noHitText = $('#noHitText'), clearFilter = $('#clearFilter');
  function hay(c) {
    return [c.title, c.scene, c.problem, c.anti, c.hmi]
      .concat(c.solution, c.a11y, c.checks, c.refs.map(function (r) { return r.label; }))
      .concat(c.states.map(function (s) { return stateLabel(s[0]) + ' ' + s[1]; }))
      .join(' ').toLowerCase();
  }
  function renderCards() {
    deck.innerHTML = CARDS.map(function (c, i) {
      var m = meta(c.scene);
      var isMvp = MVP.indexOf(c.id) >= 0;
      var demo = DEMO[c.id];
      return '<article class="pcard" id="p-' + c.id + '" data-id="' + c.id + '" style="--i:' + i + ';--accent:' + m.a + ';--accent-ink:' + m.k + ';--tint:' + m.t + ';--soft:' + m.soft + '">' +
        '<div class="pcard-visual">' +
          '<div class="pcard-visual-art" role="img" aria-label="线框示意：' + esc(c.title) + '">' + slideHtml(c) + '</div>' +
          '<button class="pcard-visual-hit" type="button" data-action="open" aria-label="查看《' + esc(c.title) + '》完整拆解"></button>' +
        '</div>' +
        '<div class="pcard-body">' +
          '<div class="pcard-kicker"><span class="pcard-scene-inline"><i aria-hidden="true"></i>' + esc(c.scene) + '</span><span class="pcard-kicker-no">No.' + pad(i + 1) + '</span></div>' +
          '<div class="pcard-title-row">' +
            '<h3><button class="pcard-title" type="button" data-action="open">' + esc(c.title) + '</button></h3>' +
            (isMvp ? '<span class="pcard-badge">MVP</span>' : '') +
          '</div>' +
          '<p class="pcard-problem">' + esc(c.problem) + '</p>' +
          '<div class="pcard-foot">' +
            '<span class="pcard-meta">' + c.checks.length + ' 项检查' + (demo ? ' · 可运行' : '') + '<span class="pcard-mark" data-mark></span></span>' +
            '<span class="pcard-actions">' +
              '<button class="mini-btn" type="button" data-action="compare" aria-pressed="false" aria-label="将《' + esc(c.title) + '》加入对照">对照</button>' +
              '<button class="mini-btn mini-btn--arrow" type="button" data-action="open" aria-label="打开《' + esc(c.title) + '》" title="查看拆解">→</button>' +
            '</span>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
    CARDS.forEach(function (c) { c._hay = hay(c); });
  }
  function applyFilter() {
    var term = (q.value || '').trim().toLowerCase();
    var tokens = term ? term.split(/\s+/).filter(Boolean) : [];
    var n = 0;
    CARDS.forEach(function (c) {
      var el = document.getElementById('p-' + c.id);
      if (!el) return;
      var okScene = scene === '全部' || (scene === 'MVP 10' ? MVP.indexOf(c.id) >= 0 : c.scene === scene);
      var okTerm = !tokens.length || tokens.every(function (t) { return c._hay.indexOf(t) >= 0; });
      var show = okScene && okTerm;
      el.hidden = !show;
      if (show) n++;
    });
    hits.textContent = '显示 ' + n + ' / ' + CARDS.length;
    var active = Boolean(term) || scene !== '全部';
    clearFilter.hidden = !active;
    noHit.hidden = n > 0;
    if (!n) {
      var bits = [];
      if (term) bits.push('没有匹配「' + term + '」的卡片');
      if (scene !== '全部') bits.push('当前场景：' + scene);
      noHitText.textContent = (bits.join('，') || '没有符合条件的卡片') + '。换个词，或清除筛选。';
    }
  }
  function clearAllFilters() { q.value = ''; setScene('全部', false); }

  /* ---------- hero mosaic ---------- */
  $$('.mosaic-tile[data-open]').forEach(function (tile) {
    var c = BY_ID[tile.getAttribute('data-open')];
    if (!c) return;
    var slot = $('.slide-slot', tile);
    if (slot) slot.innerHTML = slideHtml(c);
  });

  /* ---------- projects ---------- */
  function segBar(scores, cls) {
    var names = ['seg-a', 'seg-b', 'seg-c', 'seg-d'];
    return '<div class="' + (cls || 'seg-bar') + '" aria-hidden="true">' + scores.map(function (v, i) {
      return '<i class="' + names[i] + '" style="width:' + v + '%"></i>';
    }).join('') + '</div>';
  }
  function shortLic(s) { return String(s).replace(/^NOASSERTION.*$/, 'NOASSERTION'); }
  function renderProjects() {
    if (!PROJECTS.length) return;
    var podium = $('#podium'), list = $('#repoList');
    if (podium) {
      podium.innerHTML = PROJECTS.slice(0, 3).map(function (p) {
        var tested = p.status === '实测通过';
        var finding = FINDINGS[p.rank] || p.evidence;
        return '<article class="repo-card">' +
          '<div class="repo-rank"><span class="num">#' + pad(p.rank) + '</span><span class="cat">' + esc(p.category) + '</span></div>' +
          '<h3>' + esc(p.name) + '</h3>' +
          '<p class="repo-borrow">' + esc(p.borrow) + '</p>' +
          '<div class="repo-score-row">' +
            '<div class="repo-score"><b>' + p.total + '</b><span>/ 100</span></div>' + segBar(p.scores) +
          '</div>' +
          '<div class="repo-evidence"><b>' + (tested ? '实测发现' : '核心机制') + '</b><p>' + esc(finding) + '</p></div>' +
          '<div class="repo-foot">' +
            '<span class="stars">★ ' + p.stars.toLocaleString('en-US') + '</span>' +
            '<span class="status-chip ' + (tested ? 'tested' : 'visible') + '">' + esc(p.status) + '</span>' +
            '<span class="lic" title="' + esc(p.license) + '">' + esc(shortLic(p.license)) + '</span>' +
            '<a class="go" href="' + esc(p.url) + '" target="_blank" rel="noopener">GitHub ↗</a>' +
          '</div>' +
        '</article>';
      }).join('');
    }
    if (list) {
      list.innerHTML = PROJECTS.slice(3).map(function (p) {
        var tested = p.status === '实测通过';
        return '<a class="repo-row" href="' + esc(p.url) + '" target="_blank" rel="noopener" aria-label="' + esc(p.name + '，' + p.total + ' 分，' + p.borrow) + '">' +
          '<span class="rr-rank">' + pad(p.rank) + '</span>' +
          '<span class="rr-main"><b>' + esc(p.name) + '</b><em class="' + (tested ? 'tested' : '') + '">' + esc(p.category) + (tested ? ' · 实测通过' : '') + '</em></span>' +
          '<span class="rr-borrow">' + esc(p.borrow) + '</span>' +
          segBar(p.scores, 'rr-bar') +
          '<span class="rr-score">' + p.total + '</span>' +
          '<span class="rr-stars">★ ' + p.stars.toLocaleString('en-US') + '</span>' +
        '</a>';
      }).join('');
    }
    var summary = $('#moreRepos summary');
    if (summary) {
      var metaEl = $('.more-meta', summary);
      if (metaEl) metaEl.textContent = '#04 – #' + pad(PROJECTS.length);
    }
  }

  /* ---------- gap / marks UI ---------- */
  function markCounts() {
    var c = { '缺失': 0, '已具备': 0, '不适用': 0, '未标注': 0 };
    CARDS.forEach(function (card) { c[marks[card.id] || '未标注']++; });
    c.marked = c['缺失'] + c['已具备'] + c['不适用'];
    c.missing = c['缺失'];
    return c;
  }
  function setMark(id, value) {
    if (!BY_ID[id]) return;
    var current = marks[id] || '未标注';
    if (value === '未标注' || value === current) delete marks[id];
    else marks[id] = value;
    saveMarks();
    syncGapUI(id);
  }
  function updateCardMark(id) {
    var card = document.getElementById('p-' + id);
    if (!card) return;
    var mark = $('.pcard-mark', card);
    if (!mark) return;
    var v = marks[id] || '';
    mark.textContent = v;
    mark.setAttribute('data-mark', v);
    mark.classList.toggle('is-on', Boolean(v));
  }
  function syncGapUI(changedId) {
    var c = markCounts();
    var pct = Math.round(c.marked / CARDS.length * 100);
    ['#sideGapRing', '#topGapRing', '#dockRing'].forEach(function (sel) {
      var el = $(sel);
      if (el) el.style.setProperty('--p', pct);
    });
    var sideNum = $('#sideGapNum'); if (sideNum) sideNum.textContent = c.marked;
    var sideText = $('#sideGapText');
    if (sideText) sideText.textContent = c.marked ? ('已标 ' + c.marked + ' / ' + CARDS.length + ' · 缺失 ' + c.missing) : '尚未标注';
    var topCount = $('#topGapCount'); if (topCount) topCount.textContent = c.marked + ' / ' + CARDS.length;
    var dockText = $('#dockGapText');
    if (dockText) dockText.textContent = c.marked ? ('已标 ' + c.marked + ' / ' + CARDS.length + ' · 缺失 ' + c.missing) : '尚未标注';
    if (changedId !== undefined) updateCardMark(changedId);
    else CARDS.forEach(function (card) { updateCardMark(card.id); });
    var detailId = currentDetailId;
    if (detailId) {
      $$('.seg-btn[data-mark-set]').forEach(function (b) {
        b.setAttribute('aria-pressed', String((marks[detailId] || '未标注') === b.getAttribute('data-mark-set')));
      });
    }
    $$('.gap-toggle[data-gap-set]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(marks[b.getAttribute('data-id')] === b.getAttribute('data-gap-set')));
    });
    renderGapOverview();
    updateDock();
  }
  function renderGapOverview() {
    var box = $('#gapOverview');
    if (!box) return;
    var c = markCounts();
    box.innerHTML = '<div class="gap-donut" style="--g:' + c['已具备'] + ';--m:' + c['缺失'] + ';--n:' + c['不适用'] + '" aria-hidden="true">' +
        '<div><b>' + c.marked + '</b><span>/ ' + CARDS.length + ' 已标注</span></div></div>' +
      '<div class="gap-counts">' +
        '<div><span><i style="--c:#ff453a"></i>缺失</span><b>' + c['缺失'] + '</b></div>' +
        '<div><span><i style="--c:#30d158"></i>已具备</span><b>' + c['已具备'] + '</b></div>' +
        '<div><span><i style="--c:#63636b"></i>不适用</span><b>' + c['不适用'] + '</b></div>' +
        '<div><span><i style="--c:#3a3a42"></i>未标注</span><b>' + c['未标注'] + '</b></div>' +
      '</div>';
  }
  function gapRowsHtml() {
    return CARDS.map(function (c, i) {
      return '<div class="gap-row" data-gap-row="' + c.id + '">' +
        '<div class="gap-row-info"><b>' + pad(i + 1) + ' ' + esc(c.title) + '</b><span>' + esc(c.scene) + (MVP.indexOf(c.id) >= 0 ? ' · MVP' : '') + '</span></div>' +
        '<div class="gap-row-btns" role="group" aria-label="' + esc(c.title) + ' 的情况">' +
          ['已具备', '缺失', '不适用'].map(function (v) {
            return '<button class="gap-toggle" type="button" data-gap-set="' + v + '" data-id="' + c.id + '" data-v="' + v + '" aria-pressed="' + (marks[c.id] === v) + '" aria-label="' + esc(c.title) + '：' + v + '">' + v + '</button>';
          }).join('') +
        '</div>' +
      '</div>';
    }).join('');
  }

  /* ---------- compare UI ---------- */
  function updateCompareButtons() {
    $$('.pcard').forEach(function (card) {
      var id = card.getAttribute('data-id');
      var btn = $('[data-action="compare"]', card);
      if (!btn) return;
      var on = cmp.indexOf(id) >= 0;
      var title = BY_ID[id] ? BY_ID[id].title : '';
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', '将《' + title + '》' + (on ? '移出对照' : '加入对照'));
    });
    var dbtn = $('[data-sheet-compare]', sheetRoot);
    if (dbtn && currentDetailId) {
      var on = cmp.indexOf(currentDetailId) >= 0;
      dbtn.setAttribute('aria-pressed', String(on));
      dbtn.textContent = on ? '已加入对照' : '加入对照';
    }
  }
  function toggleCompare(id) {
    if (!BY_ID[id]) return;
    var i = cmp.indexOf(id), replaced = null;
    if (i >= 0) {
      cmp.splice(i, 1);
      showToast('已从对照移除');
    } else {
      if (cmp.length >= 2) replaced = cmp.shift();
      cmp.push(id);
      if (replaced) showToast('已替换最早选择的一张，当前对照 2 张');
      else if (cmp.length === 2) showToast('已选 2 张，可并排对照');
      else showToast('已加入对照，再选 1 张');
    }
    updateCompareButtons();
    updateDock();
  }
  function renderCompareDock() {
    var chips = $('#dockChips');
    if (chips) {
      chips.innerHTML = cmp.map(function (id) {
        var c = BY_ID[id];
        return '<span class="dock-chip"><span>' + esc(c.title) + '</span><button type="button" data-cmp-remove="' + id + '" aria-label="将《' + esc(c.title) + '》移出对照">×</button></span>';
      }).join('');
    }
    var go = $('#dockCompareGo');
    if (go) {
      go.disabled = cmp.length !== 2;
      go.textContent = cmp.length === 2 ? '并排对照 →' : '再选 1 张';
    }
  }
  function updateDock() {
    var dock = $('#bottomDock');
    if (!dock) return;
    var c = markCounts();
    var showGap = c.marked > 0;
    var showCmp = cmp.length > 0;
    dock.hidden = !(showGap || showCmp);
    var gapPill = $('#dockGap');
    if (gapPill) gapPill.hidden = !showGap;
    var cmpPill = $('#dockCompare');
    if (cmpPill) cmpPill.hidden = !showCmp;
    renderCompareDock();
  }

  /* ---------- toast ---------- */
  var toastTimer = null;
  function showToast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2400);
  }

  /* ---------- sheet infrastructure ---------- */
  var app = $('#app'), bottomDock = $('#bottomDock'), sheetRoot = $('#sheetRoot');
  var sheetOpen = false, sheetType = null, lastFocus = null, currentDetailId = null;
  var sheetSeq = 0, sheetTimer = null;
  function focusables(panel) {
    return $$('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', panel)
      .filter(function (el) { return el.offsetParent !== null || el.getClientRects().length; });
  }
  function openSheet(opts) {
    clearTimeout(sheetTimer);
    var toastEl = $('#toast');
    if (toastEl) toastEl.classList.remove('is-on');
    var seq = ++sheetSeq;
    lastFocus = opts.returnFocus || document.activeElement;
    sheetType = opts.type || null;
    sheetRoot.hidden = false;
    sheetRoot.innerHTML = '<div class="sheet-backdrop" data-sheet-close></div>' +
      '<section class="sheet-panel ' + (opts.panelClass || '') + '" role="dialog" aria-modal="true" aria-labelledby="' + opts.labelId + '" tabindex="-1"' + (opts.panelStyle ? ' style="' + opts.panelStyle + '"' : '') + '>' + opts.html + '</section>';
    app.setAttribute('inert', '');
    if (bottomDock) bottomDock.setAttribute('inert', '');
    document.body.style.overflow = 'hidden';
    sheetOpen = true;
    var panel = $('.sheet-panel', sheetRoot);
    requestAnimationFrame(function () {
      if (seq !== sheetSeq) return;
      sheetRoot.classList.add('is-open');
      if (panel) panel.focus({ preventScroll: true });
      if (opts.onReady) opts.onReady(panel);
    });
  }
  function closeSheet() {
    if (!sheetOpen) return;
    var seq = ++sheetSeq;
    sheetRoot.classList.remove('is-open');
    app.removeAttribute('inert');
    if (bottomDock) bottomDock.removeAttribute('inert');
    document.body.style.overflow = '';
    sheetOpen = false;
    sheetType = null;
    currentDetailId = null;
    var restore = lastFocus;
    lastFocus = null;
    clearTimeout(sheetTimer);
    sheetTimer = setTimeout(function () {
      if (seq !== sheetSeq) return;
      sheetRoot.hidden = true;
      sheetRoot.innerHTML = '';
      if (restore && document.contains(restore)) {
        try { restore.focus({ preventScroll: true }); } catch (e) { restore.focus(); }
      }
    }, RM ? 0 : 320);
  }

  /* ---------- detail sheet ---------- */
  function detailHtml(c) {
    var i = c._i;
    var prev = CARDS[(i - 1 + CARDS.length) % CARDS.length];
    var next = CARDS[(i + 1) % CARDS.length];
    var demo = DEMO[c.id];
    var states = c.states.map(function (s) {
      var label = stateLabel(s[0]);
      return '<div class="dstate" style="--c:' + (STATE_COLORS[label] || '#98989f') + '"><div class="dstate-head"><i aria-hidden="true"></i>' + esc(label) + '</div><p>' + esc(s[1]) + '</p></div>';
    }).join('');
    var current = marks[c.id] || '未标注';
    return '<header class="sheet-top">' +
        '<div class="sheet-top-left">' +
          '<span class="sheet-scene"><i aria-hidden="true"></i>' + esc(c.scene) + '</span>' +
          '<span class="sheet-pos">' + pad(i + 1) + ' / ' + CARDS.length + '</span>' +
        '</div>' +
        '<div class="sheet-top-actions">' +
          '<button class="pill-btn" type="button" data-sheet-compare aria-pressed="' + (cmp.indexOf(c.id) >= 0) + '">' + (cmp.indexOf(c.id) >= 0 ? '已加入对照' : '加入对照') + '</button>' +
          '<button class="icon-close" type="button" data-sheet-close aria-label="关闭详情">×</button>' +
        '</div>' +
      '</header>' +
      '<div class="sheet-scroll" id="sheetScroll">' +
        '<div class="sheet-visual">' + slideHtml(c) + '</div>' +
        '<div class="sheet-heading">' +
          '<h2 id="sheetTitle">' + esc(c.title) + '</h2>' +
          '<p class="sheet-problem">' + esc(c.problem) + '</p>' +
        '</div>' +
        '<div class="sheet-tags">' +
          (MVP.indexOf(c.id) >= 0 ? '<span class="tag mvp">MVP 10</span>' : '') +
          '<span class="tag">4 个异常状态</span>' +
          '<span class="tag">' + c.checks.length + ' 项检查</span>' +
          '<span class="tag">' + c.refs.length + ' 条依据</span>' +
          (demo ? '<a href="' + demo.href + '">' + esc(demo.label) + ' →</a>' : '') +
        '</div>' +
        '<section class="sheet-section">' +
          '<h3>标准解法</h3>' +
          '<ol class="solution-list">' + c.solution.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' +
        '</section>' +
        '<section class="sheet-section">' +
          '<h3>四个异常状态</h3>' +
          '<div class="detail-states">' + states + '</div>' +
        '</section>' +
        '<div class="detail-two">' +
          '<section class="sheet-section anti"><h3>反例</h3><p>' + esc(c.anti) + '</p></section>' +
          '<section class="sheet-section hmi"><h3>座舱语音助手迁移</h3><p>' + esc(c.hmi) + '</p></section>' +
        '</div>' +
        '<section class="sheet-section">' +
          '<h3>可访问性要点</h3>' +
          '<ul class="plain-list">' + c.a11y.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '</section>' +
        '<section class="sheet-section">' +
          '<h3>评审检查项</h3>' +
          '<ul class="plain-list check-list">' + c.checks.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '</section>' +
        '<section class="sheet-section">' +
          '<h3>依据</h3>' +
          '<div class="ref-links">' + c.refs.map(function (r) {
            return '<a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.label) + ' <span aria-hidden="true">↗</span></a>';
          }).join('') + '</div>' +
        '</section>' +
        '<section class="mark-box">' +
          '<div><h3>自家产品情况</h3><p>只保存在本机浏览器，用来生成缺口清单。</p></div>' +
          '<div class="segmented" role="group" aria-label="标记《' + esc(c.title) + '》在自家产品的情况">' +
            ['未标注', '已具备', '缺失', '不适用'].map(function (v) {
              return '<button class="seg-btn" type="button" data-mark-set="' + v + '" data-v="' + v + '" aria-pressed="' + (current === v) + '">' + v + '</button>';
            }).join('') +
          '</div>' +
        '</section>' +
        '<div class="sheet-pager">' +
          '<button class="pager-btn" type="button" data-sheet-nav="-1" aria-label="上一张：' + esc(prev.title) + '">← <span>' + esc(prev.title) + '</span></button>' +
          '<button class="pager-btn" type="button" data-sheet-nav="1" aria-label="下一张：' + esc(next.title) + '"><span>' + esc(next.title) + '</span> →</button>' +
        '</div>' +
      '</div>';
  }
  function openDetail(id, opener) {
    var c = BY_ID[id];
    if (!c) return;
    currentDetailId = id;
    var m = meta(c.scene);
    openSheet({
      type: 'detail',
      labelId: 'sheetTitle',
      panelClass: '',
      panelStyle: '--accent:' + m.a + ';--accent-ink:' + m.k + ';--tint:' + m.t + ';--soft:' + m.soft,
      html: detailHtml(c),
      returnFocus: opener && opener.focus ? opener : null,
      onReady: function (panel) {
        var sc = $('.sheet-scroll', panel);
        if (sc) sc.scrollTop = 0;
      }
    });
  }
  function navigateDetail(dir) {
    if (!currentDetailId) return;
    var c = BY_ID[currentDetailId];
    var nx = CARDS[(c._i + dir + CARDS.length) % CARDS.length];
    var panel = $('.sheet-panel', sheetRoot);
    if (!panel) return;
    currentDetailId = nx.id;
    var m = meta(nx.scene);
    panel.style.cssText = '--accent:' + m.a + ';--accent-ink:' + m.k + ';--tint:' + m.t + ';--soft:' + m.soft;
    panel.innerHTML = detailHtml(nx);
    panel.focus({ preventScroll: true });
    var sc = $('.sheet-scroll', panel);
    if (sc) sc.scrollTop = 0;
  }

  /* ---------- gap sheet ---------- */
  function openGapSheet(opener) {
    var html = '<header class="sheet-top">' +
        '<div class="sheet-top-left"><span class="sheet-pos">MY PRODUCT · GAP LIST</span></div>' +
        '<div class="sheet-top-actions"><button class="icon-close" type="button" data-sheet-close aria-label="关闭缺口清单">×</button></div>' +
      '</header>' +
      '<div class="sheet-scroll">' +
        '<div class="sheet-heading"><h2 id="gapTitle">我的缺口清单</h2></div>' +
        '<p class="gap-lead">把 20 张卡对照你的产品。标记「已具备 / 缺失 / 不适用」，未标注的会单列。下载的清单可直接贴进 PRD 或评审记录。</p>' +
        '<div class="gap-overview" id="gapOverview"></div>' +
        '<div class="gap-form"><label for="pname">产品名（可选，用于下载文件标题）</label><input id="pname" type="text" maxlength="40" placeholder="例如：报销助手" autocomplete="off" value="' + esc(productName) + '"></div>' +
        '<div class="gap-actions">' +
          '<button class="btn btn-light btn-sm" type="button" id="dlMd">下载缺口清单 .md</button>' +
          '<button class="btn btn-outline btn-sm" type="button" id="dlCsv">下载 .csv</button>' +
          '<button class="btn-danger-text" type="button" id="clearMark">清空标注</button>' +
        '</div>' +
        '<div class="gap-list-head"><span>逐张标记</span><span>再点一次已选按钮可取消</span></div>' +
        '<div class="gap-rows" id="gapRows">' + gapRowsHtml() + '</div>' +
        '<p class="gap-privacy">文件在浏览器本地生成；标注只存在本机 localStorage，不上传。依据来自公开规范与个人整理，不代表任何行业标准。</p>' +
      '</div>';
    openSheet({ type: 'gap', labelId: 'gapTitle', panelClass: 'sheet-gap', html: html, returnFocus: opener || null, onReady: function () { renderGapOverview(); } });
  }

  /* ---------- compare sheet ---------- */
  function compareCol(c) {
    var demo = DEMO[c.id];
    var states = c.states.map(function (s) {
      var label = stateLabel(s[0]);
      return '<div><b>' + esc(label) + '</b>：' + esc(s[1]) + '</div>';
    }).join('');
    return '<article class="cmp-col" data-cmp-col="' + c.id + '">' +
      '<div class="cmp-col-head">' +
        '<div class="cmp-col-head-top"><span class="sheet-scene"><i aria-hidden="true"></i>' + esc(c.scene) + '</span><button class="cmp-remove" type="button" data-cmp-remove-sheet="' + c.id + '">移出对照</button></div>' +
        '<h3>' + esc(c.title) + '</h3><p>' + esc(c.problem) + '</p>' +
      '</div>' +
      '<div class="sheet-visual">' + slideHtml(c) + '</div>' +
      '<div class="cmp-body">' +
        '<div class="cmp-block"><h4>标准解法</h4><ol>' + c.solution.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></div>' +
        '<div class="cmp-block"><h4>四个异常状态</h4><div class="cmp-state-list">' + states + '</div></div>' +
        '<div class="cmp-block"><h4>反例</h4><p>' + esc(c.anti) + '</p></div>' +
        '<div class="cmp-block"><h4>可访问性要点</h4><ul>' + c.a11y.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="cmp-block"><h4>座舱语音助手迁移</h4><p>' + esc(c.hmi) + '</p></div>' +
        '<div class="cmp-block"><h4>检查项</h4><ul>' + c.checks.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="cmp-block"><h4>依据</h4><ul>' + c.refs.map(function (r) { return '<li><a href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.label) + '</a></li>'; }).join('') + '</ul></div>' +
        (demo ? '<div class="cmp-block"><h4>可运行线框</h4><p><a href="' + demo.href + '">' + esc(demo.label) + ' →</a></p></div>' : '') +
      '</div>' +
    '</article>';
  }
  function openCompareSheet(opener) {
    if (cmp.length !== 2) { showToast('请先选两张模式卡'); return; }
    var cols = cmp.map(function (id) {
      var c = BY_ID[id];
      var m = meta(c.scene);
      var wrap = compareCol(c);
      return wrap.replace('<article class="cmp-col"', '<article class="cmp-col" style="--accent:' + m.a + ';--soft:' + m.soft + '"');
    }).join('');
    var html = '<header class="sheet-top">' +
        '<div class="sheet-top-left"><span class="sheet-pos">COMPARE · 并排对照</span></div>' +
        '<div class="sheet-top-actions"><button class="icon-close" type="button" data-sheet-close aria-label="关闭对照">×</button></div>' +
      '</header>' +
      '<div class="sheet-scroll">' +
        '<div class="cmp-head"><h2 id="cmpTitle">两张卡，并排看。</h2><p>同一组字段左右对齐。关闭后底部仍保留对照选择，可以继续替换。</p></div>' +
        '<div class="cmp-grid">' + cols + '</div>' +
      '</div>';
    openSheet({ type: 'compare', labelId: 'cmpTitle', panelClass: 'sheet-wide', html: html, returnFocus: opener || null });
  }

  /* ---------- gap downloads ---------- */
  function today() {
    var d = new Date(Date.now() + 8 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }
  function buildMd() {
    var name = (productName.trim() || '自家产品');
    var miss = CARDS.filter(function (c) { return marks[c.id] === '缺失'; });
    var un = CARDS.filter(function (c) { return !marks[c.id]; });
    var L = ['# ' + name + ' · 交互模式缺口清单', '', '生成日期：' + today() + '（上海时间）· 来源：方向 13 模式检索与对照台（https://wulinjun007.github.io/sidebiz-13-ai-b2b-pattern-library/）', '', '> 这是一份自查清单，依据是公开规范与个人整理，不代表任何行业标准。', ''];
    L.push('## 缺失（' + miss.length + '）', '');
    miss.forEach(function (c) {
      L.push('### ' + c.title + '（' + c.scene + '）', '', c.problem, '', '检查项：');
      c.checks.forEach(function (x) { L.push('- [ ] ' + x); });
      L.push('', '异常状态：');
      c.states.forEach(function (s) { L.push('- ' + stateLabel(s[0]) + '：' + s[1]); });
      L.push('', '可访问性：');
      c.a11y.forEach(function (x) { L.push('- ' + x); });
      L.push('', '依据：');
      c.refs.forEach(function (r) { L.push('- [' + r.label + '](' + r.url + ')'); });
      L.push('');
    });
    ['已具备', '不适用'].forEach(function (s) {
      var g = CARDS.filter(function (c) { return marks[c.id] === s; });
      L.push('## ' + s + '（' + g.length + '）', '');
      g.forEach(function (c) { L.push('- ' + c.title + '（' + c.scene + '）'); });
      L.push('');
    });
    L.push('## 未标注（' + un.length + '）', '');
    un.forEach(function (c) { L.push('- ' + c.title + '（' + c.scene + '）'); });
    return L.join('\n');
  }
  function csvq(s) { return '"' + String(s).replace(/"/g, '""') + '"'; }
  function buildCsv() {
    var L = ['id,场景,模式,自家情况,检查项'];
    CARDS.forEach(function (c) {
      L.push([c.id, c.scene, c.title, marks[c.id] || '未标注', c.checks.join('；')].map(csvq).join(','));
    });
    return '\ufeff' + L.join('\r\n');
  }
  function download(name, text, type) {
    var b = new Blob([text], { type: type }), u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 600);
  }

  /* ---------- event wiring ---------- */
  renderSceneControls();
  renderCards();
  renderProjects();
  syncGapUI();
  setScene('全部', false);
  q.addEventListener('input', applyFilter);
  q.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && q.value) { e.preventDefault(); q.value = ''; applyFilter(); }
  });
  sceneFilter.addEventListener('click', function (e) {
    var b = e.target.closest('.filter-pill');
    if (b) setScene(b.getAttribute('data-scene'), false);
  });
  sideScenes.addEventListener('click', function (e) {
    var b = e.target.closest('[data-side-scene]');
    if (b) setScene(b.getAttribute('data-side-scene'), true);
  });
  var coverBtn = $('.side-cover');
  if (coverBtn) coverBtn.addEventListener('click', function () { setScene('全部', true); });
  clearFilter.addEventListener('click', clearAllFilters);
  $('#noHitClear').addEventListener('click', clearAllFilters);
  noHit.addEventListener('click', function (e) {
    var b = e.target.closest('[data-suggest]');
    if (!b) return;
    q.value = b.getAttribute('data-suggest');
    if (scene !== '全部') setScene('全部', false); else applyFilter();
    q.focus();
  });
  deck.addEventListener('click', function (e) {
    var actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    var card = actionEl.closest('.pcard');
    if (!card) return;
    var id = card.getAttribute('data-id');
    var action = actionEl.getAttribute('data-action');
    if (action === 'open') openDetail(id, actionEl);
    else if (action === 'compare') toggleCompare(id);
  });
  $$('.mosaic-hit').forEach(function (btn) {
    btn.addEventListener('click', function () { openDetail(btn.getAttribute('data-mosaic-open'), btn); });
  });
  function focusSearch() {
    if (sheetOpen) closeSheet();
    var g = $('#gallery');
    if (g) g.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
    setTimeout(function () { q.focus({ preventScroll: true }); q.select(); }, RM ? 0 : 380);
  }
  var topSearch = $('#topSearch');
  if (topSearch) topSearch.addEventListener('click', focusSearch);
  ['#sideGap', '#topGap', '#heroGapBtn'].forEach(function (sel) {
    var el = $(sel);
    if (el) el.addEventListener('click', function () { openGapSheet(el); });
  });
  var dockGap = $('#dockGap');
  if (dockGap) dockGap.addEventListener('click', function () { openGapSheet(dockGap); });
  var dockCompareGo = $('#dockCompareGo');
  if (dockCompareGo) dockCompareGo.addEventListener('click', function () { openCompareSheet(dockCompareGo); });
  var dockCompareClear = $('#dockCompareClear');
  if (dockCompareClear) dockCompareClear.addEventListener('click', function () { cmp = []; updateCompareButtons(); updateDock(); showToast('已清空对照'); });
  var dockChips = $('#dockChips');
  if (dockChips) dockChips.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cmp-remove]');
    if (b) toggleCompare(b.getAttribute('data-cmp-remove'));
  });

  sheetRoot.addEventListener('click', function (e) {
    var closeEl = e.target.closest('[data-sheet-close]');
    if (closeEl) { e.preventDefault(); closeSheet(); return; }
    var cmpBtn = e.target.closest('[data-sheet-compare]');
    if (cmpBtn && currentDetailId) { toggleCompare(currentDetailId); return; }
    var markBtn = e.target.closest('[data-mark-set]');
    if (markBtn && currentDetailId) {
      setMark(currentDetailId, markBtn.getAttribute('data-mark-set'));
      var v = marks[currentDetailId] || '未标注';
      showToast(v === '未标注' ? '已取消标注' : '已标记为「' + v + '」');
      return;
    }
    var navBtn = e.target.closest('[data-sheet-nav]');
    if (navBtn) { navigateDetail(parseInt(navBtn.getAttribute('data-sheet-nav'), 10)); return; }
    var gapBtn = e.target.closest('[data-gap-set]');
    if (gapBtn) {
      setMark(gapBtn.getAttribute('data-id'), gapBtn.getAttribute('data-gap-set'));
      return;
    }
    var rmCmp = e.target.closest('[data-cmp-remove-sheet]');
    if (rmCmp) {
      toggleCompare(rmCmp.getAttribute('data-cmp-remove-sheet'));
      closeSheet();
      return;
    }
  });
  sheetRoot.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'pname') { productName = e.target.value; saveProduct(); }
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('#dlMd, #dlCsv, #clearMark');
    if (!t) return;
    if (t.id === 'dlMd') download('pattern-gap-list-' + today() + '.md', buildMd(), 'text/markdown;charset=utf-8');
    else if (t.id === 'dlCsv') download('pattern-gap-list-' + today() + '.csv', buildCsv(), 'text/csv;charset=utf-8');
    else if (t.id === 'clearMark') {
      marks = {}; saveMarks(); syncGapUI();
      if ($('#gapRows')) $('#gapRows').innerHTML = gapRowsHtml();
      showToast('已清空所有标注');
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && sheetOpen) { e.preventDefault(); closeSheet(); return; }
    if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      if (sheetOpen) closeSheet();
      focusSearch();
      return;
    }
    var typing = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable);
    if (e.key === '/' && !typing && !sheetOpen) { e.preventDefault(); focusSearch(); return; }
    if (e.key === 'Tab' && sheetOpen) {
      var panel = $('.sheet-panel', sheetRoot);
      if (!panel) return;
      var f = focusables(panel);
      if (!f.length) { e.preventDefault(); panel.focus(); return; }
      var first = f[0], last = f[f.length - 1];
      var active = document.activeElement;
      if (e.shiftKey) {
        if (active === first || active === panel) { e.preventDefault(); last.focus(); }
      } else {
        if (active === last) { e.preventDefault(); first.focus(); }
      }
    }
  });

  var topbar = $('#topbar');
  function onScroll() { if (topbar) topbar.classList.toggle('is-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if ('IntersectionObserver' in window) {
    var linkMap = {};
    $$('.top-links a[data-toplink]').forEach(function (a) { linkMap[a.getAttribute('data-toplink')] = a; });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (ent) {
        if (!ent.isIntersecting) return;
        var id = ent.target.id;
        Object.keys(linkMap).forEach(function (k) { linkMap[k].classList.toggle('is-active', k === id); });
      });
    }, { rootMargin: '-32% 0px -58% 0px', threshold: 0 });
    ['states', 'gallery', 'repos', 'refs'].forEach(function (id) { var el = document.getElementById(id); if (el) obs.observe(el); });
  }

  window.PAT13 = {
    buildMd: buildMd, buildCsv: buildCsv,
    state: function () { return { scene: scene, marks: Object.assign({}, marks), cmp: cmp.slice(), productName: productName }; },
    openDetail: openDetail, openGapSheet: openGapSheet, openCompareSheet: openCompareSheet
  };
})();
