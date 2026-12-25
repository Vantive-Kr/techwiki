/* ─────────────────────────────────────────────────────────────────────
 * tw-search.js — Techwiki 통합 검색
 *
 *  메인 화면 검색창 · 헤더 돋보기(PC) · 햄버거 메뉴 맨 위(휴대폰) · 단축키 / 또는 Ctrl·⌘+K
 *  → 알람 5종·CRRT 사례·Spare Parts 품목·Install Base 거래처·가이드 제목·메뉴를 한 번에 검색.
 *  결과를 누르면 그 페이지가 열리고, 페이지 검색창에 검색어가 자동으로 들어갑니다(가이드는 그 제목으로 이동).
 *  색인: tw-search-index.js (처음 검색할 때 불러옴, _tools/build_search_index.js 로 생성)
 *  사용: <script src="tw-search.js" data-edition="staff|asp"></script> (tw-nav.js 다음)
 * ───────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (typeof TREE === 'undefined' || typeof window.loadPage !== 'function') return;
  var me = document.currentScript;
  var INDEX_SRC = (me && me.getAttribute('data-edition')) === 'asp' ? 'tw-search-index-asp.js' : 'tw-search-index.js';

  /* 이 판(직원용/ASP) 메뉴에 있는 파일만 검색 */
  var ALLOWED = {}, LABEL = {};
  TREE.forEach(function (c) { (c.items || []).forEach(function (it) { if (it.file) { var b = it.file.split('?')[0]; ALLOWED[b] = 1; LABEL[b] = it.label.replace(/&amp;/g, '&'); } }); });

  /* ── 스타일 ─────────────────────────────────────────────────────── */
  var css = [
    '.tws-bar{width:100%;max-width:640px;margin:2px auto 16px;display:flex;align-items:center;gap:10px;padding:0 18px;height:48px;border-radius:999px;border:1.5px solid rgba(114,37,107,.18);background:#fff;color:#9B879A;font:500 15px/1 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;cursor:text;box-shadow:0 4px 16px rgba(114,37,107,.06);transition:border-color .15s,box-shadow .15s;text-align:left}',
    '.tws-bar:hover{border-color:rgba(114,37,107,.35);box-shadow:0 6px 20px rgba(114,37,107,.1)}',
    '.tws-bar svg{flex:none;width:19px;height:19px;fill:none;stroke:#72256B;stroke-width:2;stroke-linecap:round}',
    '.tws-bar span{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
    '.tws-bar kbd{flex:none;font:600 11px/1 ui-monospace,Menlo,monospace;color:#9B879A;border:1px solid rgba(114,37,107,.18);border-radius:6px;padding:4px 6px}',
    '@media (max-width:700px){.tws-bar{height:44px;margin:0 auto 12px;font-size:14px}.tws-bar kbd{display:none}}',
    '.tws-hbtn{flex-shrink:0;width:36px;height:36px;margin-left:10px;border-radius:50%;border:1px solid rgba(255,250,235,.16);background:rgba(255,250,235,.09);color:rgba(255,250,235,.9);display:grid;place-items:center;cursor:pointer;padding:0;transition:background .15s}',
    '.tws-hbtn:hover{background:rgba(255,250,235,.18)}',
    '.tws-hbtn svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}',
    '@media (max-width:700px){.tws-hbtn{display:none}}',
    '.tws-side{display:none;margin:10px 14px 0;height:40px;width:calc(100% - 28px);align-items:center;gap:8px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,250,235,.22);background:rgba(255,250,235,.1);color:rgba(255,250,235,.75);font:500 13.5px/1 -apple-system,BlinkMacSystemFont,sans-serif;cursor:pointer;text-align:left}',
    '.tws-side svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}',
    '@media (max-width:700px){.tws-side{display:flex}}',
    '.tws-ov{position:fixed;inset:0;z-index:5000;background:rgba(27,18,25,.42);display:flex;justify-content:center;align-items:flex-start;padding:9vh 16px 16px;opacity:0;transition:opacity .16s}',
    '.tws-ov.show{opacity:1}',
    '.tws-ov[hidden]{display:none}',
    '.tws-pn{width:100%;max-width:720px;max-height:80vh;display:flex;flex-direction:column;background:#FCFAF7;border-radius:18px;box-shadow:0 24px 60px rgba(27,18,25,.3);overflow:hidden;transform:translateY(-8px);transition:transform .2s cubic-bezier(.22,1,.36,1);font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif}',
    '.tws-ov.show .tws-pn{transform:none}',
    '.tws-top{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid rgba(114,37,107,.1);background:#fff}',
    '.tws-top svg{flex:none;width:20px;height:20px;fill:none;stroke:#72256B;stroke-width:2;stroke-linecap:round}',
    '.tws-in{flex:1;min-width:0;border:0;outline:0;background:transparent;font:500 17px/1.3 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;color:#1B1219}',
    '.tws-in::placeholder{color:#B3A3B1}',
    '.tws-x{flex:none;border:0;background:rgba(114,37,107,.08);color:#72256B;border-radius:8px;padding:6px 10px;font:600 12px/1 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;cursor:pointer}',
    '.tws-body{overflow-y:auto;-webkit-overflow-scrolling:touch;padding:6px 0 10px}',
    '.tws-g{padding:10px 18px 4px;font:700 11px/1.3 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;letter-spacing:.06em;color:#9B879A;display:flex;justify-content:space-between;gap:8px}',
    '.tws-g button{border:0;background:none;color:#72256B;font:600 11.5px/1 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;cursor:pointer;letter-spacing:0;padding:0}',
    '.tws-r{display:flex;align-items:flex-start;gap:10px;width:100%;padding:8px 18px;border:0;background:none;text-align:left;cursor:pointer;color:#1B1219;font:inherit}',
    '.tws-r:hover,.tws-r.on{background:rgba(114,37,107,.07)}',
    '.tws-code{flex:none;min-width:58px;max-width:120px;padding:3px 7px;border-radius:7px;background:rgba(16,87,66,.08);color:#105742;font:700 12px/1.35 ui-monospace,Menlo,monospace;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.tws-code.e{background:rgba(114,37,107,.06);color:#9B879A;font-family:inherit;font-weight:600}',
    '.tws-t{flex:1;min-width:0}',
    '.tws-t b{display:block;font:600 14px/1.4 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;word-break:keep-all}',
    '.tws-t i{display:block;font-style:normal;font:normal 12.5px/1.45 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;color:#6B5468;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.tws-t mark{background:#FFF0B8;color:inherit;border-radius:3px;padding:0 1px}',
    '.tws-msg{padding:22px 18px;text-align:center;color:#9B879A;font-size:13.5px;line-height:1.6}',
    '.tws-ft{border-top:1px solid rgba(114,37,107,.1);padding:10px 16px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:#fff}',
    '.tws-ft[hidden]{display:none}',
    '.tws-ft p{margin:0 4px 0 0;font:600 12px/1.3 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;color:#6B5468}',
    '.tws-ft button{border:1px solid rgba(114,37,107,.18);background:#fff;color:#72256B;border-radius:999px;padding:5px 11px;font:600 12px/1.2 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;cursor:pointer}',
    '.tws-ft button:hover{background:rgba(114,37,107,.07)}',
    '.tws-tip{padding:0 18px 12px;color:#9B879A;font-size:12px}',
    '@media (max-width:700px){.tws-ov{padding:0}.tws-pn{max-width:none;max-height:none;height:100%;border-radius:0}.tws-in{font-size:16px}.tws-r{padding:10px 14px}.tws-g{padding:12px 14px 4px}}',
    '@media print{.tws-bar,.tws-hbtn,.tws-side,.tws-ov{display:none!important}}'
  ].join('\n');
  var st = document.createElement('style'); st.id = 'tw-search-style'; st.textContent = css; document.head.appendChild(st);
  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>';
  var HINT = '알람 코드 · 증상 · 부품 코드 · 병원명 · 가이드 검색';

  /* ── 진입점 3곳 ─────────────────────────────────────────────────── */
  var bar = document.createElement('button'); bar.type = 'button'; bar.className = 'tws-bar';
  bar.innerHTML = ICON + '<span>' + HINT + '</span><kbd>/</kbd>';
  bar.setAttribute('aria-label', 'Techwiki 통합 검색');
  var wrap = document.getElementById('welcome-cards-wrap');
  if (wrap && wrap.parentNode) wrap.parentNode.insertBefore(bar, wrap.nextSibling);

  var hbtn = document.createElement('button'); hbtn.type = 'button'; hbtn.className = 'tws-hbtn';
  hbtn.innerHTML = ICON; hbtn.title = '통합 검색 ( / )'; hbtn.setAttribute('aria-label', '통합 검색');
  var header = document.querySelector('header');
  if (header) {
    var anchor = header.querySelector('.twn-acts') || header.querySelector('.twu-bell');
    if (anchor) header.insertBefore(hbtn, anchor); else header.appendChild(hbtn);
    var pill = header.querySelector('.header-pill');   // 알약이 오른쪽으로 밀어 주므로 돋보기는 그 뒤
    if (pill && pill.nextSibling !== hbtn) header.insertBefore(hbtn, pill.nextSibling);
  }
  var side = document.createElement('button'); side.type = 'button'; side.className = 'tws-side';
  side.innerHTML = ICON + '<span>통합 검색</span>';
  var sb = document.getElementById('sidebar');
  if (sb) sb.insertBefore(side, sb.firstChild);

  /* ── 오버레이 ───────────────────────────────────────────────────── */
  var ov = document.createElement('div'); ov.className = 'tws-ov'; ov.hidden = true;
  ov.innerHTML = '<div class="tws-pn" role="dialog" aria-modal="true" aria-label="Techwiki 통합 검색">' +
    '<div class="tws-top">' + ICON + '<input class="tws-in" type="search" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="' + HINT + '"><button type="button" class="tws-x">닫기</button></div>' +
    '<div class="tws-body" role="listbox"></div>' +
    '<div class="tws-ft" hidden></div></div>';
  document.body.appendChild(ov);
  var inp = ov.querySelector('.tws-in'), body = ov.querySelector('.tws-body'), ft = ov.querySelector('.tws-ft');

  var IDX = null, loading = false, waiters = [];
  function loadIndex(cb) {
    if (IDX) return cb();
    waiters.push(cb);
    if (loading) return;
    loading = true;
    var s = document.createElement('script');
    s.src = INDEX_SRC + '?d=' + new Date().toISOString().slice(0, 10);
    s.onload = function () {
      var raw = window.TW_SEARCH_INDEX; if (!raw) { s.onerror(); return; }
      IDX = [];
      raw.r.forEach(function (r) {
        var g = raw.g[r[0]], file = g[1], q = r[5];
        if (q.indexOf('f:') === 0) file = q.slice(2);
        if (!file || !ALLOWED[file.split('?')[0]]) return;
        IDX.push({ g: r[0], gn: g[0], file: file, c: r[1], t: r[2], k: r[3], x: r[4], q: q,
          hay: (r[1] + ' ' + r[2] + ' ' + r[3] + ' ' + r[4]).toLowerCase(),
          cc: norm(r[1]) });
      });
      var w = waiters; waiters = []; w.forEach(function (f) { f(); });
    };
    s.onerror = function () { loading = false; body.innerHTML = '<div class="tws-msg">검색 색인(tw-search-index.js)을 불러오지 못했습니다.<br>인터넷 연결을 확인하거나 잠시 후 다시 시도해 주세요.</div>'; };
    document.head.appendChild(s);
  }
  function norm(s) { return String(s || '').toLowerCase().replace(/[\s\-_/.·]+/g, ''); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function hl(s, toks) {
    var out = esc(s);
    toks.forEach(function (t) {
      if (t.length < 1) return;
      var re = new RegExp('(' + esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
      out = out.replace(re, '<mark>$1</mark>');
    });
    return out;
  }

  var flat = [], sel = -1, lastQ = '';
  function search(q) {
    var ql = q.trim().toLowerCase(); lastQ = q.trim();
    var toks = ql.split(/\s+/).filter(Boolean), qc = norm(ql);
    if (!toks.length) { renderEmpty(); return; }
    var res = [];
    for (var i = 0; i < IDX.length; i++) {
      var r = IDX[i], sc = 0;
      if (r.cc && qc) {
        if (r.cc === qc) sc = 1000; else if (qc.length >= 2 && r.cc.indexOf(qc) === 0) sc = 600;
      }
      var all = true;
      for (var j = 0; j < toks.length; j++) if (r.hay.indexOf(toks[j]) < 0) { all = false; break; }
      if (all) {
        sc += 100;
        var tl = (r.t + ' ' + r.k).toLowerCase();
        if (tl.indexOf(ql) >= 0) sc += 80;
        if (r.t.toLowerCase().indexOf(toks[0]) === 0 || r.k.toLowerCase().indexOf(toks[0]) === 0) sc += 40;
        if (r.x.toLowerCase().indexOf(ql) >= 0) sc += 10;
      }
      if (sc) res.push([sc, r]);
    }
    res.sort(function (a, b) { return b[0] - a[0] || a[1].g - b[1].g; });
    // 그룹별로 묶기 — 그룹 순서는 최고 점수 순
    var groups = [], gm = {};
    res.forEach(function (x) {
      var g = x[1].gn;
      if (!gm[g]) { gm[g] = { name: g, file: x[1].file, items: [], best: x[0] }; groups.push(gm[g]); }
      gm[g].items.push(x[1]);
    });
    render(groups, toks, res.length);
  }

  function render(groups, toks, total) {
    body.innerHTML = ''; flat = []; sel = -1;
    if (!total) {
      body.innerHTML = '<div class="tws-msg">‘' + esc(lastQ) + '’ 결과가 없습니다.<br>시리얼 번호는 아래 <b>Install Base에서 찾기</b>를 눌러 주세요.</div>';
    }
    var shown = 0;
    groups.forEach(function (g) {
      if (shown >= 60) return;
      var lim = groups.length === 1 ? 30 : 6;
      var h = document.createElement('div'); h.className = 'tws-g';
      h.innerHTML = '<span>' + esc(g.name) + ' · ' + g.items.length + '</span>';
      if (g.items.length > lim && g.items[0].q.indexOf('h:') !== 0 && g.items[0].q.indexOf('f:') !== 0) {
        var more = document.createElement('button'); more.type = 'button';
        more.textContent = '페이지에서 모두 보기 ›';
        more.addEventListener('click', function () { go(g.file, 'q', lastQ); });
        h.appendChild(more);
      }
      body.appendChild(h);
      g.items.slice(0, lim).forEach(function (r) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'tws-r'; b.setAttribute('role', 'option');
        var code = r.c ? '<span class="tws-code">' + hl(r.c, toks) + '</span>' : '<span class="tws-code e">' + (r.q.indexOf('h:') === 0 ? '가이드' : r.q.indexOf('f:') === 0 ? '메뉴' : r.gn.indexOf('Install') === 0 ? '거래처' : '—') + '</span>';
        var sub = [r.k, r.x].filter(Boolean).join(' · ');
        b.innerHTML = code + '<span class="tws-t"><b>' + hl(r.t, toks) + '</b>' + (sub ? '<i>' + hl(sub, toks) + '</i>' : '') + '</span>';
        b.addEventListener('click', function () { openRec(r); });
        b.addEventListener('mousemove', function () { setSel(flat.indexOf(b)); });
        body.appendChild(b); flat.push(b); shown++;
      });
    });
    renderFoot();
  }
  function renderEmpty() {
    body.innerHTML = '<div class="tws-msg">' + esc(HINT) + '<br><span style="font-size:12.5px">예) <b>1593</b> · <b>UF</b> · <b>배터리</b> · <b>G5006204</b> · <b>서울대</b></span></div>';
    flat = []; sel = -1; ft.hidden = true;
  }
  /* 아래 줄: 검색어를 그대로 페이지 검색창에 넣어 열기 (시리얼·긴 문장 등 색인에 없는 내용용) */
  var PAGE_FIND = [
    ['equipment_card.html', '장비 카드'], ['Vantive_Equipment_Viewer.html', 'Install Base'], ['Vantive_Device_price_search_v3.html', 'Spare Parts'],
    ['CRRT_inspection.html', 'CRRT 사례'], ['artis_alarm_search.html', 'ARTIS'], ['ak98_alarm_search_eng.html', 'AK98'],
    ['prismax_alarm_search.html', 'PrisMax'], ['prismaflex_alarm_search.html', 'Prismaflex'], ['phoenix_alarm_search.html', 'Phoenix'],
    ['TS_billing_backlog.html', 'Billing Backlog']
  ];
  function renderFoot() {
    if (lastQ.length < 2) { ft.hidden = true; return; }
    ft.innerHTML = '<p>페이지에서 찾기</p>';
    PAGE_FIND.forEach(function (p) {
      if (!ALLOWED[p[0]]) return;
      var b = document.createElement('button'); b.type = 'button'; b.textContent = p[1];
      b.title = p[1] + ' 페이지 검색창에 ‘' + lastQ + '’ 넣어 열기';
      b.addEventListener('click', function () { go(p[0], 'q', lastQ); });
      ft.appendChild(b);
    });
    ft.hidden = false;
  }
  function setSel(i) {
    if (sel >= 0 && flat[sel]) flat[sel].classList.remove('on');
    sel = i;
    if (sel >= 0 && flat[sel]) { flat[sel].classList.add('on'); flat[sel].scrollIntoView({ block: 'nearest' }); }
  }

  function go(file, key, val) {
    close();
    var f = file + (val ? (file.indexOf('?') >= 0 ? '&' : '?') + key + '=' + encodeURIComponent(val) : '');
    if (window.twNav && window.twNav.open) window.twNav.open(f); else window.loadPage(f, null);
  }
  function openRec(r) {
    if (r.q.indexOf('f:') === 0) return go(r.file, '', '');
    if (r.q.indexOf('h:') === 0) return go(r.file, 'h', r.q.slice(2));
    go(r.file, 'q', r.q);
  }

  var lastFocus = null, hideT = 0;
  function open(prefill) {
    clearTimeout(hideT);
    lastFocus = document.activeElement;
    ov.hidden = false;
    requestAnimationFrame(function () { ov.classList.add('show'); });
    if (typeof prefill === 'string') inp.value = prefill;
    inp.focus(); inp.select();
    if (window.innerWidth <= 700 && typeof closeSidebar === 'function') { try { closeSidebar(); } catch (e) {} }
    body.innerHTML = '<div class="tws-msg">검색 준비 중…</div>';
    loadIndex(function () { if (inp.value.trim()) search(inp.value); else renderEmpty(); });
  }
  function close() {
    ov.classList.remove('show');
    clearTimeout(hideT);
    hideT = setTimeout(function () { ov.hidden = true; }, 160);
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }
  var tmr = 0;
  inp.addEventListener('input', function () {
    clearTimeout(tmr);
    tmr = setTimeout(function () { if (IDX) search(inp.value); }, 90);
  });
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel(Math.min(flat.length - 1, sel + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(Math.max(0, sel - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); var b = flat[sel >= 0 ? sel : 0]; if (b) b.click(); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
  });
  ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
  ov.querySelector('.tws-x').addEventListener('click', close);
  bar.addEventListener('click', function () { open(); });
  hbtn.addEventListener('click', function () { open(); });
  side.addEventListener('click', function () { open(); });
  document.addEventListener('keydown', function (e) {
    var t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    var gate = document.getElementById('pw-gate');
    if (gate && getComputedStyle(gate).display !== 'none') return;
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); ov.hidden ? open() : close(); }
    else if (e.key === '/' && !typing && ov.hidden) { e.preventDefault(); open(); }
  });
  window.twSearch = { open: open };

  /* ── 페이지가 열리면 ?q= 는 그 페이지 검색창에, ?h= 는 그 제목으로 ─── */
  var frame = document.getElementById('content-frame');
  function fillPage() {
    var w, d;
    try { w = frame.contentWindow; d = frame.contentDocument; if (!d || w.location.origin !== location.origin) return; } catch (e) { return; }
    var p = new URLSearchParams(w.location.search), q = p.get('q'), h = p.get('h');
    if (q) {
      var el = d.querySelector('#sInp, #si, #q, #mSearch, input[type=search], input.search-input');
      if (!el) return;
      el.value = q;
      ['input', 'change', 'keyup'].forEach(function (ev) { el.dispatchEvent(new Event(ev, { bubbles: true })); });
    }
    if (h) {
      var hs = d.querySelectorAll('h1, h2, h3, h4'), target = null;
      for (var i = 0; i < hs.length; i++) if (hs[i].textContent.replace(/\s+/g, ' ').trim() === h) { target = hs[i]; break; }
      if (!target) return;
      if (!target.offsetParent) {                       // 숨은 탭 안이면 그 탭을 먼저 연다
        var panel = target.closest('[role=tabpanel], .tab-panel, .tab-content, section[id], div[id]');
        while (panel) {
          var id = panel.id;
          var tab = id && d.querySelector('[aria-controls="' + id + '"], [data-tab="' + id + '"], [data-target="#' + id + '"], a[href="#' + id + '"]');
          if (tab) { tab.click(); break; }
          panel = panel.parentElement && panel.parentElement.closest('[role=tabpanel], .tab-panel, .tab-content, section[id], div[id]');
        }
        var det = target.closest('details'); if (det) det.open = true;
      }
      setTimeout(function () {
        var w2 = frame.contentWindow, top = target.getBoundingClientRect().top + w2.scrollY;
        var off = 16;                                   // 위에 붙어 있는 헤더·탭 줄 높이만큼 띄움
        [].forEach.call(d.querySelectorAll('header, nav, [class*=tab], [class*=sticky], [class*=hdr]'), function (el) {
          var cs = w2.getComputedStyle(el);
          if ((cs.position === 'sticky' || cs.position === 'fixed') && el.getBoundingClientRect().top < 40 && !el.contains(target)) off = Math.max(off, el.getBoundingClientRect().bottom + 16);
        });
        w2.scrollTo({ top: Math.max(0, top - off), behavior: 'smooth' });
        var o = target.style.outline, bg = target.style.backgroundColor;
        target.style.transition = 'background-color .6s'; target.style.backgroundColor = '#FFF0B8';
        setTimeout(function () { target.style.backgroundColor = bg; target.style.outline = o; }, 1800);
      }, 120);
    }
  }
  if (frame) frame.addEventListener('load', function () { setTimeout(fillPage, 60); });
})();
