/* ─────────────────────────────────────────────────────────────────────
 * tw-nav.js — Techwiki 페이지 바로가기 링크 · 즐겨찾기 · 최근 본 페이지
 *
 *  - 메뉴 페이지를 열면 주소 끝에 #/파일명 이 붙습니다 (예: …/Vantive_Techwiki_index_pw.html#/artis_alarm_search.html).
 *    이 주소를 보내면 받는 사람은 로그인 후 그 페이지가 바로 열립니다. 새로고침해도 그 페이지가 유지됩니다.
 *  - 헤더의 ☆ 버튼 = 즐겨찾기 추가/해제, 🔗 버튼 = 지금 페이지 링크 복사(휴대폰은 공유 창).
 *  - 메인 화면 메뉴 아래에 '즐겨찾기 · 최근 본 페이지' 칩 줄이 나타납니다(이 기기에만 저장).
 *  - 사용: <script src="tw-nav.js" data-edition="staff|asp"></script> (tw-updates.js 다음)
 *    index 파일의 전역 TREE · loadPage · #logo-btn · #pw-gate · #content-frame 을 사용합니다.
 * ───────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  var me = document.currentScript;
  var ED = (me && me.getAttribute('data-edition')) || 'staff';
  var KEY_FAV = 'tw_nav_fav_v1_' + ED, KEY_REC = 'tw_nav_recent_v1_' + ED;
  var MAX_FAV = 8, MAX_REC = 5;

  if (typeof window.loadPage !== 'function' || typeof TREE === 'undefined') return;

  /* ── 메뉴 목록: 파일 → 이름 ───────────────────────────────────────── */
  var tmp = document.createElement('textarea');
  function dec(s) { tmp.innerHTML = s; return tmp.value; }
  var ITEMS = [];                       // {file, base, label, cat}
  TREE.forEach(function (cat) {
    (cat.items || []).forEach(function (it) {
      if (!it.file) return;
      ITEMS.push({ file: it.file, base: it.file.split('?')[0], label: dec(it.label), cat: dec(cat.label) });
    });
  });
  function findItem(file) {
    if (!file) return null;
    for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].file === file) return ITEMS[i];
    var b = file.split('?')[0];
    for (var j = 0; j < ITEMS.length; j++) if (ITEMS[j].base === b) return ITEMS[j];
    return null;
  }
  function navEl(label) {
    var els = document.querySelectorAll('.nav-item');
    for (var i = 0; i < els.length; i++) if (els[i].textContent.trim() === label) return els[i];
    return null;
  }

  /* ── 저장소 ─────────────────────────────────────────────────────── */
  function load(k) { try { var v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function favs() { return load(KEY_FAV).filter(findItem); }
  function recents() { return load(KEY_REC).filter(findItem); }
  function isFav(f) { var it = findItem(f); return !!it && favs().indexOf(it.file) >= 0; }

  /* ── 스타일 ─────────────────────────────────────────────────────── */
  var css = [
    '.twn-acts{display:flex;align-items:center;gap:8px;margin-left:10px}',
    '.twn-btn{flex-shrink:0;width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,250,235,.16);background:rgba(255,250,235,.09);color:rgba(255,250,235,.9);display:none;place-items:center;cursor:pointer;padding:0;transition:background .15s,border-color .15s}',
    'body.twn-on .twn-btn{display:grid}',
    '.twn-btn:hover{background:rgba(255,250,235,.18);border-color:rgba(255,250,235,.3)}',
    '.twn-btn:focus-visible{outline:2px solid #FFFAEB;outline-offset:2px}',
    '.twn-btn svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}',
    '.twn-btn[aria-pressed="true"]{color:#FFD66B;border-color:rgba(255,214,107,.5)}',
    '.twn-btn[aria-pressed="true"] svg{fill:#FFD66B}',
    '@media (max-width:700px){.twn-acts{display:none}}',
    '.twn-side{display:none;margin:10px 14px 2px;padding:10px 12px;border-radius:12px;background:rgba(255,250,235,.1);border:1px solid rgba(255,250,235,.14)}',
    '@media (max-width:700px){body.twn-on .twn-side{display:block}}',
    '.twn-side p{margin:0 0 2px;font:700 10.5px/1.3 -apple-system,BlinkMacSystemFont,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,250,235,.55)}',
    '.twn-side strong{display:block;margin-bottom:8px;font:700 14px/1.35 -apple-system,BlinkMacSystemFont,sans-serif;color:#FFFAEB;word-break:keep-all}',
    '.twn-side div{display:flex;gap:8px}',
    '.twn-side button{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:36px;border-radius:10px;border:1px solid rgba(255,250,235,.22);background:rgba(255,250,235,.08);color:#FFFAEB;font:600 13px/1 -apple-system,BlinkMacSystemFont,sans-serif;cursor:pointer}',
    '.twn-side button svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.twn-side button[aria-pressed="true"]{color:#FFD66B;border-color:rgba(255,214,107,.5)}',
    '.twn-side button[aria-pressed="true"] svg{fill:#FFD66B}',
    '.twn-row{width:100%;max-width:1280px;margin:-8px 0 18px;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 8px;text-align:left}',
    '.twn-row[hidden]{display:none}',
    '.twn-lbl{font:700 11px/1 -apple-system,BlinkMacSystemFont,sans-serif;letter-spacing:.06em;color:#9B879A;margin:0 2px 0 6px;text-transform:uppercase}',
    '.twn-chip{display:inline-flex;align-items:center;gap:6px;max-width:260px;padding:6px 12px;border-radius:999px;border:1px solid rgba(114,37,107,.16);background:#fff;color:#105742;font:600 12.5px/1.2 -apple-system,BlinkMacSystemFont,sans-serif;cursor:pointer;transition:background .15s,border-color .15s}',
    '.twn-chip:hover{background:rgba(114,37,107,.06);border-color:rgba(114,37,107,.3);color:#72256B}',
    '.twn-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.twn-chip svg{flex:none;width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.twn-chip.fav svg{fill:#E0A82E;stroke:#E0A82E}',
    '.twn-chip.rec{color:#6B5468;background:rgba(255,255,255,.6)}',
    '@media (max-width:700px){.twn-row{margin:-6px 0 14px;justify-content:flex-start}.twn-chip{max-width:200px;font-size:12px;padding:6px 10px}}',
    '.twn-toast{position:fixed;left:50%;bottom:28px;transform:translate(-50%,12px);opacity:0;z-index:9999;max-width:calc(100vw - 32px);padding:10px 16px;border-radius:12px;background:#1B1219;color:#FFFAEB;font:500 13px/1.45 -apple-system,BlinkMacSystemFont,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.22);transition:opacity .2s,transform .2s;pointer-events:none;text-align:center;word-break:keep-all}',
    '.twn-toast.show{opacity:1;transform:translate(-50%,0)}',
    '@media print{.twn-acts,.twn-row,.twn-toast,.twn-side{display:none!important}}'
  ].join('\n');
  var st = document.createElement('style'); st.id = 'tw-nav-style'; st.textContent = css; document.head.appendChild(st);

  var ICON_STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>';
  var ICON_LINK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></svg>';
  var ICON_CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>';

  /* ── 토스트 ─────────────────────────────────────────────────────── */
  var toastEl = null, toastT = 0;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'twn-toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  /* ── 지금 열린 페이지 ───────────────────────────────────────────── */
  var cur = null;                       // 지금 iframe에 열린 파일(메뉴 기준, 쿼리 포함 가능)
  function baseUrl() { return location.href.split('#')[0]; }
  function setHash(file) {
    try { history.replaceState(history.state, '', file ? '#/' + file : baseUrl()); } catch (e) {}
  }
  function linkFor(file) { return baseUrl() + '#/' + file; }

  /* ── 헤더 버튼 ──────────────────────────────────────────────────── */
  var acts = document.createElement('div'); acts.className = 'twn-acts';
  var bStar = document.createElement('button'); bStar.type = 'button'; bStar.className = 'twn-btn'; bStar.innerHTML = ICON_STAR;
  var bLink = document.createElement('button'); bLink.type = 'button'; bLink.className = 'twn-btn'; bLink.innerHTML = ICON_LINK;
  bLink.title = '이 페이지 링크 복사'; bLink.setAttribute('aria-label', '이 페이지 링크 복사');
  acts.appendChild(bStar); acts.appendChild(bLink);
  function placeActs() {
    var header = document.querySelector('header'); if (!header) return;
    var bell = header.querySelector('.twu-bell');
    if (bell) header.insertBefore(acts, bell); else header.appendChild(acts);
  }
  placeActs();

  /* 휴대폰: 헤더가 좁아 사이드바(햄버거 메뉴) 맨 위에 '지금 보는 페이지' 칸 */
  var side = document.createElement('section'); side.className = 'twn-side';
  side.innerHTML = '<p>지금 보는 페이지</p><strong></strong><div>' +
    '<button type="button" data-k="star">' + ICON_STAR + '<span>즐겨찾기</span></button>' +
    '<button type="button" data-k="link">' + ICON_LINK + '<span>링크 공유</span></button></div>';
  var sideName = side.querySelector('strong'), sStar = side.querySelector('[data-k=star]');
  var sb = document.getElementById('sidebar');
  if (sb) sb.insertBefore(side, sb.firstChild);
  sStar.addEventListener('click', function () { bStar.click(); });
  side.querySelector('[data-k=link]').addEventListener('click', function () { bLink.click(); });
  function syncStar() {
    var on = isFav(cur);
    bStar.setAttribute('aria-pressed', on ? 'true' : 'false');
    bStar.title = on ? '즐겨찾기 해제' : '즐겨찾기에 추가';
    bStar.setAttribute('aria-label', bStar.title);
    sStar.setAttribute('aria-pressed', on ? 'true' : 'false');
    sStar.querySelector('span').textContent = on ? '즐겨찾기 ✓' : '즐겨찾기';
    var it = findItem(cur); sideName.textContent = it ? it.label : '';
  }
  bStar.addEventListener('click', function () {
    var it = findItem(cur); if (!it) return;
    var f = favs(), i = f.indexOf(it.file);
    if (i >= 0) { f.splice(i, 1); toast('즐겨찾기에서 뺐습니다'); }
    else {
      if (f.length >= MAX_FAV) { toast('즐겨찾기는 ' + MAX_FAV + '개까지입니다 — 하나를 빼고 다시 눌러 주세요'); return; }
      f.push(it.file); toast('★ 즐겨찾기에 추가했습니다 — 메인 화면에서 바로 열 수 있습니다');
    }
    save(KEY_FAV, f); syncStar(); renderRow();
  });
  bLink.addEventListener('click', function () {
    if (!cur) return;
    var it = findItem(cur), url = linkFor(cur), title = it ? it.label : 'Techwiki';
    var touch = window.matchMedia && window.matchMedia('(hover: none)').matches;
    if (touch && navigator.share) {
      navigator.share({ title: title, text: 'Techwiki · ' + title, url: url }).catch(function () {});
      return;
    }
    function done() { toast('링크를 복사했습니다 — 받는 사람도 로그인하면 이 페이지가 바로 열립니다'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, function () { window.prompt('아래 링크를 복사하세요', url); });
    } else { window.prompt('아래 링크를 복사하세요', url); }
  });

  /* ── 메인 화면 칩 줄 ────────────────────────────────────────────── */
  var row = document.createElement('div'); row.className = 'twn-row'; row.hidden = true;
  row.setAttribute('aria-label', '즐겨찾기와 최근 본 페이지');
  var wrap = document.getElementById('welcome-cards-wrap');
  if (wrap && wrap.parentNode) wrap.parentNode.insertBefore(row, wrap.nextSibling);
  function chip(it, kind) {
    var b = document.createElement('button'); b.type = 'button';
    b.className = 'twn-chip ' + kind;
    b.title = it.cat + ' › ' + it.label;
    b.innerHTML = (kind === 'fav' ? ICON_STAR : ICON_CLOCK) + '<span></span>';
    b.querySelector('span').textContent = it.label;
    b.addEventListener('click', function () { openFile(it.file); });
    return b;
  }
  function renderRow() {
    var f = favs(), r = recents().filter(function (x) { return f.indexOf(x) < 0; }).slice(0, MAX_REC);
    row.innerHTML = '';
    if (f.length) {
      var l = document.createElement('span'); l.className = 'twn-lbl'; l.textContent = '즐겨찾기'; row.appendChild(l);
      f.forEach(function (x) { row.appendChild(chip(findItem(x), 'fav')); });
    }
    if (r.length) {
      var l2 = document.createElement('span'); l2.className = 'twn-lbl'; l2.textContent = '최근'; row.appendChild(l2);
      r.forEach(function (x) { row.appendChild(chip(findItem(x), 'rec')); });
    }
    row.hidden = !(f.length || r.length);
  }
  renderRow();

  /* ── loadPage 감싸기: 주소·최근 기록 ────────────────────────────── */
  function mark(file) {
    var it = findItem(file);
    cur = file;
    document.body.classList.add('twn-on');
    setHash(file);
    if (it) {
      var r = load(KEY_REC).filter(function (x) { return x !== it.file; });
      r.unshift(it.file); save(KEY_REC, r.slice(0, 12));
      renderRow();
    }
    syncStar();
  }
  var origLoad = window.loadPage;
  window.loadPage = function (file, el) {
    var r = origLoad.apply(this, arguments);
    try { mark(file); } catch (e) {}
    return r;
  };
  function openFile(file) {
    var it = findItem(file);
    var el = it ? navEl(it.label) : null;
    window.loadPage(file, el);
    if (el && el.scrollIntoView) { try { el.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
  }
  window.twNav = { open: openFile, link: linkFor };

  /* 홈(로고) → 주소에서 #/ 제거 */
  var logo = document.getElementById('logo-btn');
  if (logo) logo.addEventListener('click', function () {
    cur = null; document.body.classList.remove('twn-on'); setHash(null); renderRow();
  });

  /* iframe 안에서 다른 페이지로 이동한 경우(예: FSE To-Do → Detail) 주소도 따라감 */
  var frame = document.getElementById('content-frame');
  if (frame) frame.addEventListener('load', function () {
    if (!cur) return;
    try {
      var loc = frame.contentWindow.location;
      if (loc.href === 'about:blank' || loc.origin !== location.origin) return;
      var name = decodeURIComponent(loc.pathname.split('/').pop() || '');
      var q = loc.search.replace(/([?&])v=\d+&?/, '$1').replace(/[?&]$/, '');
      var f = name + q;
      if (!name || f === cur || name === cur.split('?')[0]) return;
      if (findItem(f)) { cur = f; setHash(f); syncStar(); }
    } catch (e) {}
  });

  /* ── 시작: 주소에 #/파일 이 있으면 로그인 후 그 페이지 열기 ──────── */
  function hashFile() {
    var h = location.hash || '';
    if (h.indexOf('#/') !== 0) return null;
    try { return decodeURIComponent(h.slice(2)); } catch (e) { return h.slice(2); }
  }
  function gateOpen() {
    var g = document.getElementById('pw-gate');
    return !g || getComputedStyle(g).display === 'none';
  }
  var wanted = hashFile();
  if (wanted) {
    if (!findItem(wanted)) { setHash(null); }
    else {
      var tries = 0;
      (function waitGate() {
        if (gateOpen()) { if (!cur) openFile(wanted); return; }
        if (++tries < 4000) setTimeout(waitGate, 250);   // 로그인할 때까지(최대 약 16분) 기다림
      })();
    }
  }
  window.addEventListener('hashchange', function () {
    var f = hashFile();
    if (f && f !== cur && findItem(f) && gateOpen()) openFile(f);
  });
})();
